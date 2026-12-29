import { MathUtils, Object3D, Scene, Vector3, WebGLRenderer } from "three";
import type { KeadaanKuda } from "../balapan/kuda.ts";
import { diTikungan, letakDi, RADIUS } from "../balapan/lintasan.ts";
import type { Langkah } from "../suara/langkah.ts";
import { waktuAngin } from "./angin.ts";
import { Bangunan } from "./bangunan.ts";
import { BULU } from "./bulu.ts";
import { buatCahayaLangit, buatMatahari, sorotkan } from "./cahaya.ts";
import { Joki, muatJoki } from "./joki.ts";
import { buatGambarKain, buatGambarSeragam } from "./kain.ts";
import { KameraBalap, type Pandangan } from "./kamera.ts";
import { ketajamanUntuk, KUALITAS, tingkatUntuk, type Kualitas } from "./kualitas.ts";
import { Kuda, muatKuda } from "./kuda.ts";
import { Pagar } from "./pagar.ts";
import { geserParade, PARADE } from "./parade.ts";
import { Pemandangan } from "./pemandangan.ts";
import { Debu } from "./debu.ts";
import { gambarTeduhPenonton, Penonton } from "./penonton.ts";
import { type GambarPinus, gambarTeduhPinus, LUAS_TEDUH, muatPinus } from "./pinus.ts";
import { Serpihan } from "./serpihan.ts";
import { Sorot } from "./sorot.ts";
import { buatTanah, RumputDekat, Teduhan, TeduhPohon } from "./tanah.ts";
import { catatKamera } from "./tembus.ts";
import { gambarTeduhTenda, Tenda } from "./tenda.ts";
import { gambarUap, kepayahan, Uap } from "./uap.ts";
import { PETA_WARNA } from "./warna.ts";

/** Ukuran file dalam bita, diisi oleh vite.config.ts. */
declare const UKURAN_KUDA: number;
declare const UKURAN_JOKI: number;
declare const UKURAN_PINUS: number;

/** Sudut pandang selain kamera balapan: mata dan sasaran diukur dari kuda, +X kiri dan +Z depan. */
export type SudutLain = readonly [mata: Vector3, sasaran: Vector3];

type Peserta = { nomor: number; kuda: Kuda; joki: Joki; miring: number; serong: number };

/** Seluruh dunia 3D. Menerima keadaan balapan, lalu menggambarnya. Tidak mengenal aturan main. */
export class Panggung {
  readonly penggambar: WebGLRenderer;
  sudutLain: SudutLain | null = null;
  readonly #dunia = new Scene();
  readonly #kameraBalap = new KameraBalap();
  readonly #matahari = buatMatahari();
  readonly #pemandangan: Pemandangan;
  readonly #pagar: Pagar;
  readonly #bangunan: Bangunan;
  readonly #tenda: Tenda;
  readonly #penonton: Penonton;
  readonly #rumput: RumputDekat;
  readonly #teduhan: Teduhan;
  readonly #uap: Uap;
  readonly #serpihan: Serpihan;
  readonly #debu: Debu;
  readonly #sorot = new Sorot();
  #peserta: Peserta[];
  #kualitas: Kualitas = "seimbang";

  static async siapkan(kanvas: HTMLCanvasElement, nomor: readonly number[], saatMaju: (bagian: number) => void): Promise<Panggung> {
    const terunduh = { kuda: 0, joki: 0, pinus: 0 };
    const catat = (bagian: keyof typeof terunduh) => (bita: number) => {
      terunduh[bagian] = bita;
      saatMaju(Math.min(1, (terunduh.kuda + terunduh.joki + terunduh.pinus) / (UKURAN_KUDA + UKURAN_JOKI + UKURAN_PINUS)));
    };
    const [bahanKuda, bahanJoki, , alam] = await Promise.all([
      muatKuda(catat("kuda")),
      muatJoki(catat("joki")),
      document.fonts.load("800 100px 'Archivo Variable'"),
      buatAlam(muatPinus(catat("pinus"))), // tanahnya dibuat sambil menunggu unduhan
    ]);
    await selaNafas();
    const peserta = nomor.map((satu, i) => {
      const kuda = new Kuda(bahanKuda, satu, buatGambarKain(satu), (i * 0.37) % 1);
      const joki = new Joki(bahanJoki, kuda, buatGambarSeragam(satu));
      kuda.wujud.rotation.order = "YXZ";
      kuda.wujud.scale.setScalar(BULU[satu]?.ukuran ?? 1);
      return { nomor: satu, kuda, joki, miring: 0, serong: 0 };
    });
    await selaNafas();
    return new Panggung(kanvas, peserta, alam);
  }

  private constructor(kanvas: HTMLCanvasElement, peserta: Peserta[], alam: Alam) {
    this.#pemandangan = alam.pemandangan;
    this.#pagar = alam.pagar;
    this.#tenda = alam.tenda;
    this.#penonton = alam.penonton;
    this.#rumput = alam.rumput;
    this.#bangunan = new Bangunan(); // papan nomornya memerlukan huruf yang sudah dimuat
    this.#peserta = peserta;
    this.#teduhan = new Teduhan(peserta.length);
    const gumpalan = gambarUap();
    this.#uap = new Uap(peserta.length, gumpalan);
    this.#serpihan = new Serpihan(peserta.length);
    this.#debu = new Debu(peserta.length, gumpalan);
    this.penggambar = new WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: "high-performance" });
    this.penggambar.debug.checkShaderErrors = import.meta.env.DEV; // memeriksanya memaksa browser menunggu
    this.penggambar.toneMapping = PETA_WARNA;
    const dunia = this.#dunia;
    dunia.environment = buatCahayaLangit(this.penggambar);
    dunia.fog = this.#pemandangan.kabut;
    dunia.add(
      this.#pemandangan.wujud, this.#matahari, this.#matahari.target, alam.tanah, this.#pagar.wujud,
      this.#bangunan.wujud, this.#rumput.wujud, this.#teduhan.wujud, this.#uap.wujud,
      this.#serpihan.wujud, this.#debu.wujud, this.#sorot.wujud, this.#tenda.wujud, this.#penonton.wujud,
      ...peserta.map(({ kuda }) => kuda.wujud),
    );
    // Yang bergerak memperbarui letaknya sendiri. Benda lain diam, jadi cukup dihitung sekali.
    dunia.updateMatrixWorld(true);
    dunia.matrixWorldAutoUpdate = false;
    this.sesuaikan();
    addEventListener("resize", () => this.sesuaikan());
  }

  get kualitas(): Kualitas {
    return this.#kualitas;
  }

  /** Kuda yang disebut pertama menjadi kuda pemain. Urutan keadaan di gambar() mengikuti urutan ini. */
  urutkan(nomor: readonly number[]): void {
    this.#peserta = nomor.map((satu) => this.#peserta.find((peserta) => peserta.nomor === satu)!);
  }

  /** Nomor di atas tiap petak gerbang, dari jalur dalam ke luar. */
  nomoriGerbang(nomor: readonly number[]): void {
    this.#bangunan.nomoriGerbang(nomor);
  }

  /** Letak kuda itu di layar saat parade, dari 0 di kiri sampai 1 di kanan. */
  letakParade(nomor: number): number {
    const { x, z } = letakDi(PARADE.jarak, geserParade(nomor));
    return this.#kameraBalap.diLayar(v1.set(x, 1, z));
  }

  /** Menyiapkan bahan di belakang layar, supaya halaman tidak membeku saat pertama kali menggambar. */
  async siapkanBahan(): Promise<void> {
    await this.penggambar.compileAsync(this.#dunia, this.#kameraBalap.kamera);
  }

  /**
   * Menggambar beberapa kali di belakang layar memuat, lalu mengukur lamanya dalam milidetik.
   * Sekaligus pemanasan: kartu grafis menyiapkan semua bahan sekarang, bukan saat gerbang terbuka.
   */
  ukurBeban(keadaan: readonly KeadaanKuda[]): number {
    const gl = this.penggambar.getContext();
    const titik = new Uint8Array(4);
    const lama: number[] = [];
    this.pindah("balapan");
    for (let i = 0; i < 9; i++) {
      const mulai = performance.now();
      this.gambar(1 / 60, 5, keadaan);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, titik); // menunggu kartu grafis benar-benar selesai
      if (i >= 4) lama.push(performance.now() - mulai);
    }
    return Math.min(...lama); // yang tercepat, supaya gangguan sesaat dari program lain tidak ikut terhitung
  }

  set kualitas(nilai: Kualitas) {
    this.#kualitas = nilai;
    this.sesuaikan();
  }

  /** Menyesuaikan ukuran gambar dan bayangan dengan layar serta pilihan kualitas. */
  sesuaikan(): void {
    const { bayangan, sorot } = KUALITAS[this.#kualitas];
    this.#sorot.jumlah = sorot;
    this.penggambar.setPixelRatio(ketajamanUntuk(innerWidth, innerHeight, devicePixelRatio, this.#kualitas));
    this.penggambar.setSize(innerWidth, innerHeight, false);
    this.penggambar.shadowMap.enabled = bayangan > 0;
    const { shadow } = this.#matahari;
    this.#matahari.castShadow = bayangan > 0;
    if (bayangan > 0 && shadow.mapSize.x !== bayangan) {
      shadow.mapSize.set(bayangan, bayangan);
      shadow.map?.dispose();
      shadow.map = null;
    }
    this.#kameraBalap.ukuran(innerWidth, innerHeight);
  }

  /** Dipanggil saat kuda dipindahkan jauh atau pandangan berganti, supaya kamera tidak meluncur mengejarnya. */
  pindah(pandangan: Pandangan): void {
    this.#kameraBalap.pandangan = pandangan;
    // Di menu dan parade kudanya membelakangi matahari, jadi cahaya dari langit ditambah supaya wajahnya terbaca.
    this.#dunia.environmentIntensity = pandangan === "mulai" || pandangan === "parade" ? 1.25 : 0.7;
    if (pandangan === "finis" || pandangan === "hasil") return; // kudanya masih berlari di tempat yang sama
    this.#uap.bersihkan();
    this.#serpihan.bersihkan();
    this.#debu.bersihkan();
    for (const { kuda } of this.#peserta) kuda.basah.value = 0;
  }

  /** `waktu` negatif berarti gerbang masih tertutup. Peserta pertama adalah pemain. Kamera tidak ikut gerak lambat. */
  gambar(dt: number, waktu: number, keadaan: readonly KeadaanKuda[], dtKamera = dt): void {
    const pemain = keadaan[0]!;
    const { kamera } = this.#kameraBalap;
    waktuAngin.value += dt;
    this.#kameraBalap.perbarui(dtKamera, { ...pemain, pacu: pemain.memacu ? 1 : 0, siap: waktu < 0 });
    this.#peserta.forEach((satu, i) => this.#gambarKuda(dt, i, satu, keadaan[i], pemain));
    this.#teduhan.wujud.instanceMatrix.needsUpdate = true;
    this.#uap.perbarui(dt);
    this.#serpihan.perbarui(dt);
    this.#debu.perbarui(dt);

    if (this.sudutLain) {
      const { matrixWorld } = this.#peserta[0]!.kuda.wujud;
      kamera.position.copy(v1.copy(this.sudutLain[0]).applyMatrix4(matrixWorld));
      kamera.lookAt(v2.copy(this.sudutLain[1]).applyMatrix4(matrixWorld));
      kamera.updateMatrixWorld();
    }

    const { bayangan, rumput, penonton } = KUALITAS[this.#kualitas];
    const depan = letakDi(pemain.jarak + 5, pemain.geser);
    sorotkan(this.#matahari, v1.set(depan.x, 0, depan.z));
    this.#rumput.perbarui(v1, rumput);
    catatKamera(kamera.position.x, kamera.position.z);
    this.#pagar.perbarui(kamera.position, bayangan > 0);
    this.#tenda.perbarui(kamera.position);
    // Di menu mereka menunggu, sebelum gerbang terbuka mulai ramai, dan selama balapan bersorak.
    const menunggu = this.#kameraBalap.pandangan === "mulai" || this.#kameraBalap.pandangan === "parade";
    this.#penonton.perbarui(dt, kamera.position, v1, menunggu ? 0.2 : waktu < 0 ? 0.45 : 1, penonton);
    this.#bangunan.bukaGerbang(MathUtils.clamp(waktu / 0.35, 0, 1));
    this.#bangunan.tampilkanGerbang(pemain.jarak < 100);
    this.#bangunan.perbarui(dt);
    this.#pemandangan.perbarui(kamera);
    this.penggambar.render(this.#dunia, kamera);
  }

  /** Gerak kuda pemain yang ikut terdengar. */
  get gerakPemain(): { langkah: Langkah; menghembus: boolean } {
    return { langkah: this.#peserta[0]!.kuda.langkah, menghembus: this.#uap.menghembus(0) };
  }

  /** Kuda yang berada di antara kamera dan pemain disembunyikan, supaya pemain tidak kehilangan pandangan. */
  #menghalangi(kuda: KeadaanKuda, pemain: KeadaanKuda): boolean {
    if (kuda === pemain || this.#kameraBalap.pandangan === "parade") return false;
    const belakang = pemain.jarak - kuda.jarak;
    // Saat finis lawan harus tetap terlihat, kecuali yang persis di depan kamera.
    if (this.#kameraBalap.pandangan === "finis") return pemain.geser - kuda.geser > 2.6 && Math.abs(belakang + 1.2) < 2.6;
    // Dari samping, yang menutupi adalah kuda di jalur yang lebih dalam.
    if (this.#kameraBalap.pandangan !== "balapan") return kuda.geser < pemain.geser && belakang > -7.5 && belakang < 3;
    return belakang > 2 && belakang < 8 && Math.abs(kuda.geser - pemain.geser) < 0.95;
  }

  #gambarKuda(dt: number, ke: number, satu: Peserta, keadaan: KeadaanKuda | undefined, pemain: KeadaanKuda): void {
    const { kuda, joki } = satu;
    const { wujud } = kuda;
    if (!keadaan) {
      wujud.visible = false;
      penanda.scale.setScalar(0);
      penanda.updateMatrix();
      this.#teduhan.wujud.setMatrixAt(ke, penanda.matrix);
      return;
    }
    const { jarak, geser, laju, lajuGeser, memacu } = keadaan;
    const { x, z, arah } = letakDi(jarak, geser);
    // Badan miring ke dalam di tikungan, dan menghadap sedikit ke arah geserannya.
    const tikungan = diTikungan(jarak) ? 0.45 * Math.atan(laju ** 2 / (9.8 * (RADIUS + geser))) : 0;
    const serong = laju > 1 ? Math.atan2(lajuGeser, laju) : 0;
    satu.miring = MathUtils.damp(satu.miring, -tikungan + serong * 0.35, 3, dt);
    satu.serong = MathUtils.damp(satu.serong, -serong * 0.9, 8, dt);
    wujud.position.set(x, 0, z);
    wujud.rotation.set(0, arah + satu.serong, satu.miring);
    wujud.visible = this.sudutLain !== null || (this.#kameraBalap.melihat(wujud.position) && !this.#menghalangi(keadaan, pemain));

    penanda.position.set(x, 0.01, z);
    penanda.rotation.y = arah + satu.serong;
    penanda.scale.setScalar(1);
    penanda.updateMatrix();
    this.#teduhan.wujud.setMatrixAt(ke, penanda.matrix);
    // Berkeringat saat tenaganya menurun, dan mengering lebih pelan.
    const payah = laju > 5 ? Math.min(1, kepayahan(keadaan) * 1.15) : 0;
    kuda.basah.value = MathUtils.damp(kuda.basah.value, payah, payah > kuda.basah.value ? 0.7 : 0.16, dt);
    if (!wujud.visible) return;
    kuda.pakaiTingkat(tingkatUntuk(wujud.position.distanceTo(this.#kameraBalap.kamera.position), this.#kualitas));
    kuda.perbarui(dt, laju);
    joki.perbarui(dt, laju, memacu ? 1 : 0);
    this.#uap.hembuskan(ke, dt, kuda, keadaan, arah);
    const kuku = this.#serpihan.lemparkan(ke, kuda, keadaan, arah);
    if (kuku) this.#debu.kepulkan(kuku, arah, laju, memacu, KUALITAS[this.#kualitas].debu);
  }
}

type Alam = Awaited<ReturnType<typeof buatAlam>>;

/** Pemandangan, tanah, dan pagar. Dicicil, supaya persen di layar memuat tetap bergerak. */
async function buatAlam(pinus: Promise<GambarPinus>) {
  await selaNafas();
  const teduh = new TeduhPohon();
  const tanah = buatTanah(teduh);
  await selaNafas();
  const gambarPinus = await pinus;
  const gambarTeduh = gambarTeduhPinus(gambarPinus, (kuas) => {
    gambarTeduhTenda(kuas);
    gambarTeduhPenonton(kuas);
  });
  teduh.isi(gambarTeduh, LUAS_TEDUH);
  await selaNafas();
  const pemandangan = new Pemandangan(gambarPinus);
  const pagar = new Pagar();
  const tenda = new Tenda();
  await selaNafas();
  return { pemandangan, tanah, rumput: new RumputDekat(teduh), pagar, tenda, penonton: new Penonton() };
}

/** Memberi browser kesempatan memperbarui halaman di antara dua pekerjaan berat. */
function selaNafas(): Promise<void> {
  return new Promise((lanjut) => setTimeout(lanjut));
}

const penanda = new Object3D();
const v1 = new Vector3();
const v2 = new Vector3();
