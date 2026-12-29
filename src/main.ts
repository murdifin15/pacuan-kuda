import { Balapan } from "./balapan/balapan.ts";
import { lajuWaktu, MULAI_LAMBAT } from "./balapan/gerakLambat.ts";
import { bandingkan, susunHasil } from "./balapan/hasil.ts";
import { kudaBaru } from "./balapan/kuda.ts";
import { Lawan, WATAK } from "./balapan/lawan.ts";
import { PANJANG } from "./balapan/lintasan.ts";
import { LANGKAH } from "./balapan/setelan.ts";
import { GESER_GERBANG } from "./dunia/bangunan.ts";
import { type Kualitas, KUALITAS, kualitasUntuk, PengawasKelancaran } from "./dunia/kualitas.ts";
import { Panggung } from "./dunia/panggung.ts";
import "./gaya.css";
import { LayarAwal } from "./layar/awal.ts";
import { LayarHasil } from "./layar/hasil.ts";
import { LayarJeda } from "./layar/jeda.ts";
import { Kendali } from "./layar/kendali.ts";
import { PapanBalapan } from "./layar/papanBalapan.ts";
import type { Pengaturan } from "./layar/pengaturan.ts";
import { PapanUji } from "./layar/uji.ts";
import { tulisDetik } from "./layar/unsur.ts";
import { kepayahan } from "./dunia/uap.ts";
import { Suara } from "./suara/suara.ts";
import { bulatkanWaktu, kirimSelesai, kirimSiap } from "./platform.ts";

const kanvas = document.querySelector<HTMLCanvasElement>("#dunia")!;
const layar = document.querySelector<HTMLDivElement>("#layar")!;
const param = new URLSearchParams(location.search);

// Nomor 4 adalah pemain dan selalu di urutan pertama. ?kuda=1 untuk berlari sendirian.
const NOMOR = [4, 1, 2, 3, 5, 6].slice(0, Number(param.get("kuda") ?? 6));
const PETAK = NOMOR.map((nomor) => GESER_GERBANG[nomor - 1]!);
const DARI = Number(param.get("dari") ?? 0); // untuk menguji satu bagian lintasan saja
/** Jarak dan geser tiap kuda di layar mulai, urutannya sama dengan NOMOR. */
const LETAK_MODEL = [[60, 4], [62.7, 12.2], [48.3, 12], [66.4, 12.6], [51.4, 11.2], [58.8, 10.8]] as const;
const JEDA_HASIL = 1.3; // detik setelah garis finis, supaya pemain sempat melihat kudanya lewat

let waktuTerbaik: number | null = null;
let panggungSiap: Panggung | null = null;
let perluGambar = true; // selama jeda, dunia cukup digambar sekali supaya HP tidak panas
let otomatis = true; // sampai pemain memilih grafisnya sendiri
const suara = new Suara();
const pengaturan: Pengaturan = {
  bacaGrafis: () => panggungSiap?.kualitas ?? "seimbang",
  pilihGrafis: (nilai) => {
    otomatis = false;
    pakaiGrafis(nilai);
  },
  bacaBisu: () => suara.bisu,
  pilihBisu: (bisu) => (suara.bisu = bisu),
};
const awal = new LayarAwal(pengaturan);
layar.before(awal.judul);
layar.append(awal.wujud);
kirimSiap(({ skorTerbaik }) => {
  waktuTerbaik = skorTerbaik;
  awal.terbaik = skorTerbaik;
});

if (document.createElement("canvas").getContext("webgl2")) void muat();
else awal.gagal("Browser ini belum mendukung grafis 3D. Buka dengan Chrome, Edge, Firefox, atau Safari terbaru.");

async function muat(): Promise<void> {
  awal.memuat(0);
  let panggung: Panggung;
  let gagal = false;
  try {
    // Bila satu file gagal, unduhan lain masih berjalan dan tidak boleh menimpa pesan gagalnya.
    panggung = await Panggung.siapkan(kanvas, NOMOR, (bagian) => gagal || awal.memuat(bagian));
  } catch (sebab) {
    gagal = true;
    console.error(sebab);
    return awal.gagal("Kuda gagal dimuat. Periksa koneksi, lalu coba lagi.", () => void muat());
  }
  panggungSiap = panggung;
  await pilihGrafisAwal(panggung);
  await suara.siapkanBunyi();
  jalankan(panggung);
}

function pakaiGrafis(nilai: Kualitas): void {
  if (panggungSiap) panggungSiap.kualitas = nilai;
  perluGambar = true;
}

/** Mengukur kemampuan perangkat dengan enam kuda berjajar, keadaan terberat dalam balapan. */
async function pilihGrafisAwal(panggung: Panggung): Promise<void> {
  const diminta = param.get("kualitas");
  const berjajar = PETAK.map((geser, i) => ({ ...kudaBaru(geser), jarak: 300 + i, laju: 16 }));
  if (diminta && diminta in KUALITAS) {
    otomatis = false;
    panggung.kualitas = diminta as Kualitas;
  } else {
    await panggung.siapkanBahan();
    panggung.kualitas = kualitasUntuk(panggung.ukurBeban(berjajar));
    if (panggung.kualitas === "seimbang") return;
  }
  // Tanpa bayangan, bahannya berbeda, jadi perlu disiapkan lagi.
  await panggung.siapkanBahan();
  panggung.ukurBeban(berjajar);
}

type Tahap = "awal" | "balapan" | "jeda" | "finis" | "hasil";

function jalankan(panggung: Panggung): void {
  const kendali = new Kendali();
  const papan = new PapanBalapan(kendali, NOMOR, jeda);
  const layarJeda = new LayarJeda(lanjut, mulai, pengaturan);
  const layarHasil = new LayarHasil(NOMOR, mulai);
  const uji = param.has("uji") ? new PapanUji(panggung, param) : null;
  papan.wujud.hidden = true;
  layar.append(papan.wujud, layarJeda.wujud, layarHasil.wujud);
  if (uji) layar.append(uji.wujud);

  let tahap: Tahap = "awal";
  let balapan = new Balapan(PETAK, 0);
  let lawan: Lawan[] = [];
  let pertama = true;
  let pengawas = new PengawasKelancaran();
  let mendekatiFinis = false;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");

  // Di layar mulai kuda pemain berdiri paling depan, dan para lawan menunggu di belakangnya.
  const model = LETAK_MODEL.slice(0, NOMOR.length).map(([jarak, geser]) => ({ ...kudaBaru(geser), jarak }));
  panggung.pasangJudul(awal.kata);
  panggung.pindah("mulai");
  awal.siap(mulai);

  addEventListener("resize", () => (perluGambar = true));
  addEventListener("blur", jeda);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      jeda();
      suara.jeda();
    } else if (tahap !== "jeda") suara.lanjut();
    perluGambar = true;
  });
  addEventListener("keydown", (event) => {
    if (document.querySelector("dialog[open]")) return; // Esc di sini menutup lembarnya, bukan jedanya
    if (event.repeat || (event.code !== "KeyP" && event.code !== "Escape")) return;
    if (tahap === "balapan") jeda();
    else if (tahap === "jeda") lanjut();
  });

  function mulai(): void {
    balapan = new Balapan(PETAK, 2 + Math.random());
    const benih = Number(param.get("benih") ?? Math.floor(Math.random() * 1e6));
    lawan = NOMOR.map((nomor, i) => new Lawan(i, WATAK[nomor] ?? WATAK[1]!, PETAK[i]!, benih));
    if (DARI > 0) {
      balapan.waktu = 0;
      for (const kuda of balapan.kuda) Object.assign(kuda, { jarak: DARI - (kuda.geser % 3) * 2, laju: 16, stamina: Number(param.get("stamina") ?? 100) });
    }
    awal.sembunyikan();
    layarHasil.sembunyikan();
    papan.mulaiUlang(pertama);
    suara.mulaiUlang();
    void suara.nyalakan();
    pengawas = new PengawasKelancaran();
    pertama = false;
    mendekatiFinis = false;
    panggung.pindah("balapan");
    berlari();
  }

  function berlari(): void {
    tahap = "balapan";
    layarJeda.tampil = false;
    papan.wujud.hidden = false;
    kendali.lepaskan();
    kendali.aktif = true;
  }

  function jeda(): void {
    if (tahap !== "balapan") return;
    tahap = "jeda";
    perluGambar = true;
    kendali.aktif = false;
    papan.wujud.hidden = true;
    layarJeda.tampil = true;
    suara.jeda();
  }

  function lanjut(): void {
    if (tahap !== "jeda") return;
    suara.lanjut();
    berlari();
  }

  function finis(): void {
    tahap = "finis";
    kendali.aktif = false;
  }

  function tampilkanHasil(waktu: number): void {
    tahap = "hasil";
    papan.wujud.hidden = true;
    panggung.pindah("hasil");
    layarHasil.tampilkan(balapan.urutan(0), waktu, bandingkan(waktu, waktuTerbaik, tulisDetik));
    if (waktuTerbaik === null || waktu < waktuTerbaik) waktuTerbaik = waktu;
  }

  let sebelum = performance.now();
  panggung.penggambar.setAnimationLoop((kini) => {
    // Setelah pekerjaan berat, waktu gambar pertama bisa lebih awal daripada catatan terakhir.
    const ms = Math.max(0, kini - sebelum);
    sebelum = kini;
    if (tahap === "jeda" && !perluGambar) return;
    const dtNyata = tahap === "jeda" ? 0 : Math.min(ms / 1000, 0.1);
    perluGambar = false;
    if (tahap === "awal") return panggung.gambar(dtNyata, 1, model);

    const sisa = PANJANG - balapan.kuda[0]!.jarak;
    if (!mendekatiFinis && sisa < MULAI_LAMBAT && !tenang.matches) {
      mendekatiFinis = true;
      panggung.pindah("finis");
    }
    const lewat = balapan.finis[0] == null ? null : balapan.waktu - balapan.finis[0];
    const dt = dtNyata * (tenang.matches ? 1 : lajuWaktu(sisa, lewat));

    const { perintah } = kendali;
    if (dt > 0) balapan.maju(dt, (ke) => (ke === 0 ? perintah : lawan[ke]!.perintah(balapan.kuda, LANGKAH)));
    const keadaan = NOMOR.map((_, i) => balapan.gambaran(i));
    panggung.gambar(dt, balapan.waktu, keadaan, dtNyata);
    uji?.catat(ms, keadaan[0]!.jarak);
    suara.perbarui(dt, { waktu: balapan.waktu, keadaan, payah: kepayahan(keadaan[0]!), ...panggung.gerakPemain });
    if (tahap === "balapan" && otomatis && panggung.kualitas !== "hemat" && pengawas.catat(ms)) pakaiGrafis("hemat");

    const catatan = balapan.finis[0];
    const waktu = catatan == null ? null : bulatkanWaktu(catatan);
    papan.perbarui(waktu ?? balapan.waktu, keadaan, perintah, NOMOR.length > 1 ? balapan.urutan(0) : null);
    if (waktu === null) return;
    if (tahap === "balapan") {
      finis();
      if (DARI === 0) kirimSelesai(waktu); // potongan untuk uji tidak dihitung sebagai skor
    }
    if (tahap === "finis" && balapan.waktu > waktu + JEDA_HASIL) tampilkanHasil(waktu);
    if (tahap === "hasil") layarHasil.perbarui(susunHasil(balapan.finis, balapan.kuda.map(({ jarak }) => jarak)));
  });
}
