/** Meter sebelum garis finis saat gerakannya mulai melambat. */
export const MULAI_LAMBAT = 10;
const PALING_LAMBAT = 0.28;

/**
 * Seberapa cepat waktu berjalan di sekitar garis finis: 1 biasa, 0,28 paling lambat.
 * Yang melambat hanya tontonannya. Balapan tetap dihitung dengan langkah yang sama, jadi catatan
 * waktunya tidak berubah.
 */
export function lajuWaktu(sisaMeter: number, sejakFinis: number | null): number {
  const lambat = sejakFinis === null
    ? jepit((MULAI_LAMBAT - sisaMeter) / 3)
    : 1 - jepit((sejakFinis - 0.35) / 0.45);
  return 1 - (1 - PALING_LAMBAT) * lambat * lambat * (3 - 2 * lambat);
}

function jepit(nilai: number): number {
  return Math.min(1, Math.max(0, nilai));
}
