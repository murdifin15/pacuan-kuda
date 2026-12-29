import type { BarisHasil } from "../balapan/hasil.ts";
import { kotakNomor } from "./pagarJarak.ts";
import { tulisDetik, unsur } from "./unsur.ts";

export class LayarHasil {
  readonly wujud: HTMLElement;
  readonly #urutan = unsur("h2", { class: "urutan-akhir" });
  readonly #waktu = unsur("p", { class: "waktu-akhir" });
  readonly #banding = unsur("p", { class: "banding" });
  readonly #daftar = unsur("ol", { class: "daftar", "aria-label": "Urutan finis" });
  readonly #lagi = unsur("button", { class: "tombol-utama", type: "button" }, "Balapan lagi");
  #nomor: readonly number[];
  #sidik = "";

  constructor(nomor: readonly number[], saatLagi: () => void, saatMenu: () => void) {
    this.#nomor = nomor;
    this.#lagi.addEventListener("click", saatLagi);
    const menu = unsur("button", { class: "tombol-biasa", type: "button" }, "Menu utama");
    menu.addEventListener("click", saatMenu);
    // Tiga tulisan ini dibacakan sekaligus oleh pembaca layar saat hasilnya muncul.
    const ringkasan = unsur("div", { class: "ringkasan", role: "status" }, this.#urutan, this.#waktu, this.#banding);
    this.wujud = unsur("section", { class: "panel panel-hasil", "aria-label": "Hasil balapan", hidden: "" }, ringkasan, this.#daftar, unsur("div", { class: "baris" }, this.#lagi, menu));
  }

  /** Urutannya sama dengan urutan kuda di balapan, pemain lebih dulu. */
  set nomor(nilai: readonly number[]) {
    this.#nomor = nilai;
  }

  tampilkan(urutan: number, waktu: number, banding: string): void {
    this.wujud.hidden = false;
    this.#urutan.textContent = this.#nomor.length > 1 ? `Finis ke-${urutan} dari ${this.#nomor.length}` : "Finis";
    this.#waktu.textContent = `${tulisDetik(waktu)} detik`;
    this.#banding.textContent = banding;
    this.#lagi.focus({ preventScroll: true });
  }

  sembunyikan(): void {
    this.wujud.hidden = true;
    for (const tulisan of [this.#urutan, this.#waktu, this.#banding]) tulisan.textContent = "";
    this.#sidik = "";
  }

  /** Dipanggil terus sampai semua kuda finis, karena yang tertinggal masih berlari saat hasil muncul. */
  perbarui(baris: readonly BarisHasil[]): void {
    const sidik = baris.map(({ ke, waktu }) => `${ke}:${waktu}`).join();
    if (sidik === this.#sidik) return;
    this.#sidik = sidik;
    this.#daftar.replaceChildren(
      ...baris.map(({ ke, waktu }, i) =>
        unsur(
          "li",
          ke === 0 ? { class: "kamu" } : {},
          unsur("span", { class: "peringkat" }, String(i + 1)),
          kotakNomor(this.#nomor[ke]!, ke === 0),
          unsur("span", { class: "catatan-waktu" }, waktu === null ? "Masih berlari" : tulisDetik(waktu)),
          ...(ke === 0 ? [unsur("span", { class: "kata-kamu" }, "kamu")] : []),
        ),
      ),
    );
  }
}
