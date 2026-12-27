import { CanvasTexture, SRGBColorSpace } from "three";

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
  const kertas = document.createElement("canvas");
  kertas.width = 512;
  kertas.height = 256;
  const kuas = kertas.getContext("2d")!;
  kuas.fillStyle = kain;
  kuas.fillRect(0, 0, 512, 256);

  // Garis jahitan di sepanjang tepi
  kuas.strokeStyle = angka;
  kuas.globalAlpha = 0.55;
  kuas.lineWidth = 4;
  kuas.strokeRect(8, -20, 240, 266);
  kuas.strokeRect(264, -20, 240, 266);
  kuas.globalAlpha = 1;

  // Angka digeser ke arah ekor supaya tidak tertutup kaki joki.
  kuas.fillStyle = angka;
  kuas.textAlign = "center";
  kuas.font = "800 128px 'Archivo Variable', sans-serif";
  for (const x of [78, 434]) kuas.fillText(String(nomor), x, 212);
  return jadikanGambar(kertas);
}

/**
 * Seragam joki: badan di separuh atas, lengan di bawahnya, lalu helm. Letaknya
 * sama dengan yang ditulis alat/olah-joki.ts. Polanya berbeda supaya joki dikenali
 * bukan dari warna saja.
 */
export function buatGambarSeragam(nomor: number): CanvasTexture {
  const { kain, angka } = WARNA_NOMOR[nomor]!;
  const L = 512;
  const kertas = document.createElement("canvas");
  kertas.width = kertas.height = L;
  const kuas = kertas.getContext("2d")!;
  kuas.fillStyle = kain;
  kuas.fillRect(0, 0, L, L);
  kuas.fillStyle = angka;
  kuas.strokeStyle = angka;

  // Badan: x 0 di dada, L/2 di punggung. Punggung paling sering terlihat pemain.
  const badan = L / 2;
  if (nomor % 3 === 0) {
    for (const y of [70, 140, 210]) kuas.fillRect(0, y, L, 30);
  } else if (nomor % 3 === 1) {
    kuas.lineWidth = 34;
    for (const x of [0, L / 2, L]) {
      kuas.beginPath();
      kuas.moveTo(x - 100, 40);
      kuas.lineTo(x, 150);
      kuas.lineTo(x + 100, 40);
      kuas.stroke();
    }
  } else {
    kuas.fillRect(0, 0, L / 4, badan);
    kuas.fillRect(L / 2, 0, L / 4, badan);
  }

  // Lengan: gelang di atas siku dan manset
  kuas.fillRect(0, L * 0.6, L, L * 0.04);
  kuas.fillRect(0, L * 0.72, L, L * 0.03);

  // Helm: potongan berselang-seling, lidah topi mengikuti warna kain
  for (let i = 0; i < 4; i++) kuas.fillRect(((i * 2 + 0.5) * L) / 8, L * 0.76, L / 8, L * 0.14);
  // Bagian bawah dibiarkan putih: dipakai celana dan sepatu, yang warnanya sudah ada di model.
  kuas.fillStyle = "#ffffff";
  kuas.fillRect(0, L * 0.95, L, L * 0.05);

  return jadikanGambar(kertas);
}

function jadikanGambar(kertas: HTMLCanvasElement): CanvasTexture {
  const gambar = new CanvasTexture(kertas);
  gambar.flipY = false; // model GLB menghitung letak gambar dari atas
  gambar.colorSpace = SRGBColorSpace;
  gambar.anisotropy = 8;
  return gambar;
}
