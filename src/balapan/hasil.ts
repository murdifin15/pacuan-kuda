export type BarisHasil = { ke: number; waktu: number | null };

/**
 * Daftar peserta menurut urutan finis. Yang belum finis menyusul di bawah, diurutkan menurut jaraknya.
 * `ke` adalah letak kuda di daftar peserta, bukan nomor punggungnya.
 */
export function susunHasil(finis: readonly (number | null)[], jarak: readonly number[]): BarisHasil[] {
  return finis
    .map((waktu, ke) => ({ ke, waktu }))
    .sort((a, b) => {
      if (a.waktu !== null && b.waktu !== null) return a.waktu - b.waktu;
      if (a.waktu !== null || b.waktu !== null) return a.waktu !== null ? -1 : 1;
      return jarak[b.ke]! - jarak[a.ke]!;
    });
}

/** Kalimat perbandingan dengan waktu terbaik sebelumnya. Kedua waktu sudah dibulatkan dua desimal. */
export function bandingkan(waktu: number, terbaik: number | null, tulis: (detik: number) => string): string {
  if (terbaik === null) return "Ini waktu terbaik pertamamu";
  if (waktu < terbaik) return `Lebih cepat ${tulis(terbaik - waktu)} detik dari waktu terbaikmu`;
  return `Waktu terbaikmu ${tulis(terbaik)} detik`;
}
