import type { KeadaanKuda } from "./kuda.ts";
import { BADAN, GESER, LINDUNGAN } from "./setelan.ts";

/** Apakah ada kuda lain tepat di depan yang menahan angin. */
export function adaPelindung(kuda: KeadaanKuda, semua: readonly KeadaanKuda[]): boolean {
  return semua.some((lain) => {
    if (lain === kuda) return false;
    const celah = lain.jarak - kuda.jarak - BADAN.panjang;
    return celah > -0.5 && celah <= LINDUNGAN.paling && Math.abs(lain.geser - kuda.geser) <= LINDUNGAN.samping;
  });
}

/**
 * Mencegah kuda saling menembus. Yang menabrak dari belakang tertahan di belakang,
 * sedangkan yang bersenggolan dari samping terdorong menjauh dan sedikit melambat.
 */
export function pisahkan(semua: readonly KeadaanKuda[], dt: number): void {
  const tersenggol = new Set<KeadaanKuda>();
  // Mendorong satu kuda bisa membuatnya menyentuh kuda ketiga, jadi diulang beberapa kali.
  for (let putaran = 0; putaran < 6; putaran++) {
    let tenang = true;
    for (let i = 0; i < semua.length; i++) {
      for (let j = i + 1; j < semua.length; j++) {
        const [a, b] = [semua[i]!, semua[j]!];
        const [depan, belakang] = a.jarak >= b.jarak ? [a, b] : [b, a];
        const tumpukPanjang = BADAN.panjang - (depan.jarak - belakang.jarak);
        const tumpukLebar = BADAN.lebar - Math.abs(a.geser - b.geser);
        if (tumpukPanjang <= 1e-6 || tumpukLebar <= 1e-6) continue;
        tenang = false;
        if (tumpukPanjang < 0.6) {
          belakang.jarak = depan.jarak - BADAN.panjang;
          belakang.laju = Math.min(belakang.laju, depan.laju);
          continue;
        }
        const [luar, dalam] = a.geser >= b.geser ? [a, b] : [b, a];
        // Kuda yang sudah menempel di pagar tidak bisa terdorong lagi, jadi yang lain mengalah.
        const ruangDalam = Math.max(0, dalam.geser - GESER.palingDalam);
        const ruangLuar = Math.max(0, GESER.palingLuar - luar.geser);
        const keDalam = Math.min(ruangDalam, Math.max(tumpukLebar / 2, tumpukLebar - ruangLuar));
        dalam.geser -= keDalam;
        luar.geser += tumpukLebar - keDalam;
        dalam.lajuGeser = Math.min(0, dalam.lajuGeser);
        luar.lajuGeser = Math.max(0, luar.lajuGeser);
        tersenggol.add(a).add(b);
      }
    }
    if (tenang) break;
  }
  for (const kuda of tersenggol) kuda.laju = Math.max(0, kuda.laju - BADAN.rugiSenggolan * dt);
}
