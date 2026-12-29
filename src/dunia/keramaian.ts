// Letak tenda dan penonton. Hanya angka, tanpa gambar, jadi mudah diuji dan bisa dipakai oleh suara.
import { buatAcak, halus } from "../acak.ts";
import { letakDi, PAGAR_LUAR, PANJANG } from "../balapan/lintasan.ts";

/** Meter. Sisi depan tenda adalah sisi yang menghadap lintasan. */
export const TENDA = { panjang: 16, dalam: 6.4, geser: PAGAR_LUAR + 4.2 } as const;
/** Panggung bertingkat di dalam tenda, supaya yang di belakang tetap bisa melihat. */
export const TINGKAT = [
  { mundur: 0.9, tinggi: 0.35 },
  { mundur: 2.5, tinggi: 0.8 },
  { mundur: 4.1, tinggi: 1.25 },
] as const;

/** Tengah tiap tenda di sepanjang lintasan. Kebanyakan di sisi lurus menjelang finis, sisanya di seberangnya. */
export const LETAK_TENDA: readonly number[] = [
  1013, 1031, 1057, 1075, 1101, 1119, 1145, 1163, 1184, 18, 36, 62,
  432, 450, 512, 592, 610,
];

export type Orang = {
  jarak: number;
  geser: number;
  tinggi: number; // lantai tempatnya berdiri
  besar: number; // 1 untuk orang dewasa
  berteduh: boolean;
};

function selisih(a: number, b: number): number {
  const jauh = Math.abs(((a - b) % PANJANG + PANJANG) % PANJANG);
  return Math.min(jauh, PANJANG - jauh);
}

const RAPAT = 0.62; // meter, jarak terdekat dua penonton di tepi pagar

function tentukanPenonton(): Orang[] {
  const acak = buatAcak(64);
  const orang: Orang[] = [];
  const besar = () => (acak() < 0.2 ? 0.66 + acak() * 0.16 : 0.93 + acak() * 0.13);
  for (const tengah of LETAK_TENDA) {
    for (const { mundur, tinggi } of TINGKAT) {
      for (let maju = -TENDA.panjang / 2 + 1; maju < TENDA.panjang / 2 - 0.8; maju += 0.8 + acak() * 0.75) {
        if (acak() < 0.12) continue;
        orang.push({ jarak: tengah + maju, geser: TENDA.geser + mundur + acak() * 0.5, tinggi, besar: besar(), berteduh: true });
      }
    }
  }
  // Di tepi pagar mereka bergerombol: padat di dekat finis dan tenda, sisanya kelompok kecil.
  const tepi: Orang[] = [];
  const berdiri = (jarak: number) => {
    const geser = PAGAR_LUAR + 0.62 + 1.5 * acak() ** 1.6;
    if (tepi.some((lain) => selisih(lain.jarak, jarak) < RAPAT && Math.abs(lain.geser - geser) < RAPAT)) return;
    if (selisih(jarak, 0) < 0.9) return; // tiang papan finis
    tepi.push({ jarak: ((jarak % PANJANG) + PANJANG) % PANJANG, geser, tinggi: 0, besar: besar(), berteduh: false });
  };
  for (let jarak = 1006; jarak < PANJANG + 76; jarak += 0.55 + acak() * 0.9) if (acak() < 0.8) berdiri(jarak);
  for (let jarak = 424; jarak < 622; jarak += 0.9 + acak() * 2.2) if (acak() < 0.6) berdiri(jarak);
  for (let kelompok = 0; kelompok < 44; kelompok++) {
    const tengah = 80 + acak() * 920;
    const isi = 3 + Math.floor(acak() * 6);
    for (let i = 0; i < isi; i++) berdiri(tengah + (acak() + acak() - 1) * 4.5);
  }
  return [...orang, ...tepi];
}

export const PENONTON: readonly Orang[] = tentukanPenonton();

const RUAS = 10;
const kepadatan = new Float32Array(PANJANG / RUAS);
for (const { jarak } of PENONTON) kepadatan[Math.floor((((jarak % PANJANG) + PANJANG) % PANJANG) / RUAS)]! += 1;

/** Seberapa ramai penonton yang terdengar dari sebuah tempat, 0 sampai 1. */
export function keramaian(jarak: number): number {
  const ke = Math.floor((((jarak % PANJANG) + PANJANG) % PANJANG) / RUAS);
  let jumlah = 0;
  for (let i = -2; i <= 3; i++) jumlah += kepadatan[(ke + i + kepadatan.length) % kepadatan.length]!;
  return halus(jumlah / 130);
}

/** Benar bila titik itu terlalu dekat dengan sebuah tenda untuk ditumbuhi pohon. */
export function kenaTenda(x: number, z: number): boolean {
  return LETAK_TENDA.some((jarak) => {
    const tengah = letakDi(jarak, TENDA.geser + TENDA.dalam / 2);
    return Math.hypot(tengah.x - x, tengah.z - z) < TENDA.panjang / 2 + 3.5;
  });
}
