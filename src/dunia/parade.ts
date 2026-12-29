import { type KeadaanKuda, kudaBaru } from "../balapan/kuda.ts";

/** Barisan kuda di layar pilih kuda, tidak jauh di depan gerbang. */
export const PARADE = { jarak: 60, tengah: 6, sela: 1.75 };
const MAJU = 1.4; // meter, kuda yang dipilih keluar dari barisan

/** Nomor 1 di kiri layar. Kameranya menghadap kuda, jadi kiri layar adalah sisi luar lintasan. */
export function geserParade(nomor: number): number {
  return PARADE.tengah + (3.5 - nomor) * PARADE.sela;
}

/** Kuda yang dipilih melangkah maju, dan yang tadinya dipilih mundur lagi ke barisan. */
export class Parade {
  readonly #maju = new Map<number, number>();

  /** `langsung` memindahkannya tanpa berjalan. Nomor pertama adalah yang dipilih. */
  gerakkan(dt: number, nomor: readonly number[], langsung: boolean): KeadaanKuda[] {
    return nomor.map((satu, i) => {
      const tujuan = i === 0 ? MAJU : 0;
      const tadi = langsung ? tujuan : (this.#maju.get(satu) ?? 0);
      const laju = Math.min(1.5, Math.max(-1.1, (tujuan - tadi) * 3.5));
      const kini = tadi + laju * dt;
      this.#maju.set(satu, kini);
      return { ...kudaBaru(geserParade(satu)), jarak: PARADE.jarak + kini, laju };
    });
  }
}
