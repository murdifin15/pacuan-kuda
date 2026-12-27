// Bentuk lintasan: oval 1.200 meter, dua sisi lurus dan dua tikungan setengah lingkaran.
//
// Letak kuda ditulis dengan dua angka saja:
//   jarak  meter yang sudah ditempuh di sepanjang garis ukur, 0 di garis mulai dan finis
//   geser  meter ke arah luar dari garis ukur. Pagar dalam ada di sisi negatif.
// Kuda berlari berlawanan arah jarum jam, jadi pagar dalam selalu di kiri joki.

export const PANJANG = 1200;
export const RADIUS = 100; // tikungan, diukur di garis ukur
export const PAGAR_DALAM = -1.5;
export const PAGAR_LUAR = 13.5;

const TIKUNGAN = Math.PI * RADIUS;
export const LURUS = (PANJANG - 2 * TIKUNGAN) / 2;
/** Garis finis terletak 205 meter setelah tikungan terakhir, supaya ada ruang untuk adu cepat. */
const AWAL = 205;

export type Letak = {
  x: number;
  z: number;
  /** Arah hadap dalam radian. 0 menghadap +Z, dan bertambah saat berbelok ke kiri. */
  arah: number;
};

/** Bagian oval tempat sebuah jarak berada, dihitung dari awal sisi lurus depan. */
function bagian(jarak: number): { nomor: 0 | 1 | 2 | 3; sisa: number } {
  let sisa = (((jarak + AWAL) % PANJANG) + PANJANG) % PANJANG;
  if (sisa < LURUS) return { nomor: 0, sisa };
  sisa -= LURUS;
  if (sisa < TIKUNGAN) return { nomor: 1, sisa };
  sisa -= TIKUNGAN;
  if (sisa < LURUS) return { nomor: 2, sisa };
  return { nomor: 3, sisa: sisa - LURUS };
}

export function letakDi(jarak: number, geser: number): Letak {
  const { nomor, sisa } = bagian(jarak);
  const r = RADIUS + geser;
  const sudut = sisa / RADIUS;
  switch (nomor) {
    case 0:
      return { x: -r, z: sisa - LURUS / 2, arah: 0 };
    case 1:
      return { x: -r * Math.cos(sudut), z: LURUS / 2 + r * Math.sin(sudut), arah: sudut };
    case 2:
      return { x: r, z: LURUS / 2 - sisa, arah: Math.PI };
    case 3:
      return { x: r * Math.cos(sudut), z: -LURUS / 2 - r * Math.sin(sudut), arah: Math.PI + sudut };
  }
}

export function diTikungan(jarak: number): boolean {
  return bagian(jarak).nomor % 2 === 1;
}

/**
 * Berapa jarak yang bertambah untuk tiap meter yang benar-benar dilari.
 * Di tikungan, kuda di jalur luar menempuh lingkaran yang lebih besar, jadi nilainya di bawah 1.
 */
export function kemajuanPerMeter(jarak: number, geser: number): number {
  return diTikungan(jarak) ? RADIUS / (RADIUS + geser) : 1;
}

/** Kebalikan dari letakDi, hanya untuk gesernya: seberapa jauh sebuah titik dari garis ukur. */
export function geserDari(x: number, z: number): number {
  return Math.hypot(x, Math.max(0, Math.abs(z) - LURUS / 2)) - RADIUS;
}
