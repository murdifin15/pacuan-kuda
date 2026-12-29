import { type Pengaturan, tombolPengaturan } from "./pengaturan.ts";
import { unsur } from "./unsur.ts";

export class LayarJeda {
  readonly wujud: HTMLElement;
  readonly #lanjut = unsur("button", { class: "tombol-utama", type: "button" }, "Lanjutkan");

  constructor(saatLanjut: () => void, saatUlang: () => void, saatMenu: () => void, pengaturan: Pengaturan) {
    const ulang = unsur("button", { class: "tombol-biasa", type: "button" }, "Ulangi balapan");
    this.#lanjut.addEventListener("click", saatLanjut);
    ulang.addEventListener("click", saatUlang);
    const menu = unsur("button", { class: "tombol-biasa", type: "button" }, "Menu utama");
    menu.addEventListener("click", saatMenu);
    this.wujud = unsur(
      "section",
      { class: "panel panel-jeda", "aria-labelledby": "judul-jeda", hidden: "" },
      unsur("h2", { id: "judul-jeda" }, "Balapan dijeda"),
      unsur("div", { class: "baris" }, this.#lanjut, ulang, tombolPengaturan(pengaturan), menu),
    );
  }

  set tampil(nilai: boolean) {
    this.wujud.hidden = !nilai;
    if (nilai) this.#lanjut.focus({ preventScroll: true });
  }
}
