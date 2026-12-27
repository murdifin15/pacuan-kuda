import { PANJANG } from "../balapan/lintasan.ts";
import { WARNA_NOMOR } from "../dunia/kain.ts";
import { unsur } from "./unsur.ts";

/** Kotak nomor yang warnanya sama dengan kain pelana kudanya. */
export function kotakNomor(nomor: number, pemain: boolean): HTMLElement {
  const { kain, angka } = WARNA_NOMOR[nomor]!;
  const kotak = unsur("span", { class: pemain ? "nomor nomor-pemain" : "nomor" }, String(nomor));
  kotak.style.background = kain;
  kotak.style.color = angka;
  return kotak;
}

/** Pagar lintasan yang diluruskan: tiang tiap 200 meter, dan nomor kuda di tempatnya masing-masing. */
export class PagarJarak {
  readonly wujud: HTMLElement;
  readonly #kuda: HTMLElement[];
  readonly #letak: number[];

  constructor(nomor: readonly number[]) {
    const tiang: HTMLElement[] = [];
    for (let meter = 0; meter <= PANJANG; meter += 200) {
      const satu = unsur("span", { class: "tiang" }, unsur("span", {}, meter === PANJANG ? "Finis" : String(meter)));
      satu.style.left = `${(meter / PANJANG) * 100}%`;
      tiang.push(satu);
    }
    this.#letak = nomor.map(() => -1);
    this.#kuda = nomor.map((satu, i) => unsur("span", { class: "di-pagar" }, kotakNomor(satu, i === 0)));
    // Pemain ditaruh terakhir, supaya tidak pernah tertutup kuda lain.
    this.wujud = unsur("div", { class: "pagar-jarak", "aria-hidden": "true" }, ...tiang, ...[...this.#kuda].reverse());
  }

  perbarui(jarak: readonly number[]): void {
    jarak.forEach((meter, i) => {
      // Per sepersepuluh persen sudah halus di mata, dan jauh lebih jarang mengubah halaman.
      const letak = Math.round((Math.min(PANJANG, Math.max(0, meter)) / PANJANG) * 1000) / 10;
      if (letak === this.#letak[i]) return;
      this.#letak[i] = letak;
      this.#kuda[i]!.style.transform = `translateX(${letak}%)`;
    });
  }
}
