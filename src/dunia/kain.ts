import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { lapisHelm, TINGGI_HELM } from "./helm.ts";

/** Warna kain tiap nomor, sesuai StyleGuide bagian 2. Nomor 4 dipakai pemain. */
export const WARNA_NOMOR: Record<number, { kain: string; angka: string }> = {
  1: { kain: "#c4202b", angka: "#ffffff" },
  2: { kain: "#ffffff", angka: "#1b322e" },
  3: { kain: "#1f4fa3", angka: "#ffffff" },
  4: { kain: "#ffc629", angka: "#1b322e" },
  5: { kain: "#1e7a46", angka: "#ffffff" },
  6: { kain: "#17191b", angka: "#ffffff" },
};

/** Gambar kedua sisi kain: sisi kanan kuda di separuh kiri, sisi kirinya di separuh kanan. */
export function buatGambarKain(nomor: number): CanvasTexture {
  const { kain, angka } = WARNA_NOMOR[nomor]!;
  const [kertas, kuas] = siapkanKertas(512, 256);
  kuas.fillStyle = kain;
  kuas.fillRect(0, 0, 512, 256);

  // Garis jahitan mengikuti sudut kain yang membulat
  kuas.strokeStyle = angka;
  kuas.lineWidth = 5;
  for (const x of [0, 256]) {
    kuas.beginPath();
    kuas.roundRect(x + 13, -40, 230, 282, 22);
    kuas.stroke();
  }

  // Angka digeser ke arah ekor supaya tidak tertutup kaki joki.
  kuas.fillStyle = angka;
  kuas.textAlign = "center";
  kuas.font = "800 128px 'Archivo Variable', sans-serif";
  for (const x of [84, 428]) kuas.fillText(String(nomor), x, 210);
  return jadikanGambar(kertas);
}

const LEBAR = 1024;
const TINGGI = 512;

/**
 * Seragam joki: badan, lengan, helm, lalu dua warna polos untuk sepatu. Letaknya sama dengan
 * uv_seragam di alat/blender/ekspor.py. Polanya berbeda supaya joki dikenali bukan dari warna saja.
 */
export function buatGambarSeragam(nomor: number): CanvasTexture {
  const { kain, angka } = WARNA_NOMOR[nomor]!;
  const [kertas, kuas] = siapkanKertas(LEBAR, TINGGI);
  kuas.fillStyle = kain;
  kuas.fillRect(0, 0, LEBAR, TINGGI);
  kuas.fillStyle = kuas.strokeStyle = angka;

  // Badan: x 0 di dada, setengah lebar di punggung. Punggung paling sering terlihat pemain.
  const BADAN = TINGGI * 0.4;
  gambarPola(kuas, nomor, BADAN);
  kuas.fillStyle = kain;
  kuas.fillRect(0, BADAN, LEBAR, TINGGI - BADAN);
  kuas.fillStyle = angka;
  kuas.fillRect(0, 0, LEBAR, 11); // kerah

  // Lengan: gelang di atas siku dan manset
  kuas.fillRect(0, TINGGI * 0.45, LEBAR, TINGGI * 0.023);
  kuas.fillRect(0, TINGGI * 0.566, LEBAR, TINGGI * 0.02);

  kuas.putImageData(gambarHelm(kuas, nomor), 0, Math.round(TINGGI * 0.6));

  // Kulit sepatu. Di sebelahnya warna kain, untuk pita atas sepatu.
  kuas.fillStyle = "#1c1a1b";
  kuas.fillRect(0, TINGGI * 0.93, LEBAR / 2, TINGGI * 0.07);
  kuas.fillStyle = kain;
  kuas.fillRect(LEBAR / 2, TINGGI * 0.93, LEBAR / 2, TINGGI * 0.07);

  const gambar = jadikanGambar(kertas);
  gambar.wrapS = RepeatWrapping; // kainnya melingkari badan
  return gambar;
}

/** Nomor 4 polos. Yang lain masing-masing punya satu pola yang mudah dibedakan dari jauh. */
function gambarPola(kuas: CanvasRenderingContext2D, nomor: number, tinggi: number): void {
  if (nomor === 1) {
    kuas.lineWidth = 34;
    for (const x of [0, LEBAR / 2, LEBAR]) {
      kuas.beginPath();
      kuas.moveTo(x - 170, 20);
      kuas.lineTo(x, 130);
      kuas.lineTo(x + 170, 20);
      kuas.stroke();
    }
  } else if (nomor === 2) {
    kuas.fillRect(0, 0, LEBAR / 4, tinggi);
    kuas.fillRect(LEBAR / 2, 0, LEBAR / 4, tinggi);
  } else if (nomor === 3) {
    for (const y of [34, 88, 142]) kuas.fillRect(0, y, LEBAR, 26);
  } else if (nomor === 5) {
    for (const x of [0, LEBAR / 2, LEBAR]) {
      kuas.beginPath();
      kuas.moveTo(x, 30);
      kuas.lineTo(x + 82, 95);
      kuas.lineTo(x, 160);
      kuas.lineTo(x - 82, 95);
      kuas.fill();
    }
  } else if (nomor === 6) {
    for (let i = 0; i <= 16; i++) {
      for (let j = 0; j < 4; j++) {
        kuas.beginPath();
        kuas.arc((i + (j % 2) / 2) * (LEBAR / 16), 34 + j * 44, 11, 0, 2 * Math.PI);
        kuas.fill();
      }
    }
  }
}

/** Warna helm tiap nomor: dasar, tiga sapuan, garis tengah dan tepinya, bintang, lalu bibir. */
const HELM: Record<number, readonly string[]> = {
  1: ["#8c1620", "#1b1b20", "#ffffff", "#f0a020", "#ffffff", "#1b1b20", "#ffffff", "#1b1b20"],
  2: ["#eeece6", "#1b322e", "#c9ccc8", "#3f7d73", "#1b322e", "#3f7d73", "#1b322e", "#1b322e"],
  3: ["#173f8a", "#e8edf5", "#6fb2ea", "#ffc629", "#e8edf5", "#6fb2ea", "#ffffff", "#0d1f45"],
  4: ["#141a34", "#d8262f", "#ffffff", "#1f7fd1", "#d8262f", "#ffc629", "#ffffff", "#c21f2b"],
  5: ["#14592f", "#ffc629", "#ffffff", "#7cc36a", "#ffffff", "#ffc629", "#ffffff", "#0c2f19"],
  6: ["#1c1e21", "#8d9296", "#ffffff", "#d9622b", "#d9622b", "#ffffff", "#ffffff", "#8d9296"],
};

/**
 * Mewarnai lapisan helm. Tepi garisnya dirata-rata dengan tetangganya supaya tidak bergerigi.
 * Titik yang sewarna dengan sekitarnya, yaitu hampir semuanya, langsung disalin: ini berjalan
 * enam kali saat memuat, dan menghitung semuanya menambah beberapa detik di HP.
 */
function gambarHelm(kuas: CanvasRenderingContext2D, nomor: number): ImageData {
  const tinta = HELM[nomor]!.map((hex) => parseInt(hex.slice(1), 16));
  const lapis = lapisHelm(LEBAR);
  const isi = kuas.createImageData(LEBAR, TINGGI_HELM);
  const { data } = isi;
  const akhir = lapis.length - 1;
  for (let i = 0; i <= akhir; i++) {
    const ini = lapis[i]!;
    const kiri = lapis[Math.max(0, i - 1)]!;
    const kanan = lapis[Math.min(akhir, i + 1)]!;
    const atas = lapis[Math.max(0, i - LEBAR)]!;
    const bawah = lapis[Math.min(akhir, i + LEBAR)]!;
    const polos = ini === kiri && ini === kanan && ini === atas && ini === bawah;
    for (let k = 0; k < 3; k++) {
      const geser = 16 - 8 * k;
      const warna = (ke: number) => (tinta[ke]! >> geser) & 255;
      data[i * 4 + k] = polos ? warna(ini) : (2 * warna(ini) + warna(kiri) + warna(kanan) + warna(atas) + warna(bawah)) / 6;
    }
    data[i * 4 + 3] = 255;
  }
  return isi;
}

function siapkanKertas(lebar: number, tinggi: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const kertas = document.createElement("canvas");
  kertas.width = lebar;
  kertas.height = tinggi;
  return [kertas, kertas.getContext("2d")!];
}

function jadikanGambar(kertas: HTMLCanvasElement): CanvasTexture {
  const gambar = new CanvasTexture(kertas);
  gambar.flipY = false; // model GLB menghitung letak gambar dari atas
  gambar.colorSpace = SRGBColorSpace;
  gambar.anisotropy = 8;
  return gambar;
}
