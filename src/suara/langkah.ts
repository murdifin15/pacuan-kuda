// Kapan kuku kuda menyentuh tanah. Angkanya diukur dari animasi modelnya, jadi bunyinya pas dengan kakinya.

/** Saat keempat kuku mendarat, dalam bagian dari satu putaran langkah (0 sampai 1). */
const PENDARATAN = {
  Idle: [],
  Walk: [0, 0.24, 0.5, 0.74],
  Trot: [0, 0.03, 0.5, 0.53],
  Gallop: [0, 0.13, 0.41, 0.53],
} as const;

export type NamaLangkah = keyof typeof PENDARATAN;

/** `fase` 0 sampai 1, `irama` adalah banyaknya putaran langkah per detik. */
export type Langkah = { nama: NamaLangkah; fase: number; irama: number };

/**
 * Kuku yang mendarat sejak gambar sebelumnya. Hasilnya sudah berapa detik yang lalu tiap kuku mendarat,
 * supaya bunyinya tetap teratur walaupun gambarnya tersendat.
 */
export function kukuMendarat(faseLama: number, { nama, fase, irama }: Langkah): number[] {
  if (irama <= 0) return [];
  const maju = (((fase - faseLama) % 1) + 1) % 1;
  return PENDARATAN[nama]
    .map((saat) => (((fase - saat) % 1) + 1) % 1)
    .filter((lewat) => lewat < maju)
    .map((lewat) => lewat / irama);
}
