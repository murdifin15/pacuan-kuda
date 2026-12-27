import { PANJANG } from "../balapan/lintasan.ts";
import { bukaKertas, CARA_MAIN, KREDIT } from "./kertas.ts";
import { PagarJarak } from "./pagarJarak.ts";
import { type Pengaturan, tombolPengaturan } from "./pengaturan.ts";
import { tulisDetik, unsur } from "./unsur.ts";

/** Memuat, mulai, dan pesan kegagalan. Letaknya sama, jadi tulisan tidak meloncat saat kuda selesai dimuat. */
export class LayarAwal {
  readonly wujud: HTMLElement;
  readonly #kabar = unsur("p", { class: "kabar", role: "status" });
  /** Disembunyikan dari pembaca layar, supaya tidak dibacakan setiap satu persen. */
  readonly #persen = unsur("span", { "aria-hidden": "true" });
  readonly #tombol = unsur("button", { class: "tombol-utama", type: "button" }, "Mulai balapan");
  readonly #terbaik = unsur("p", { class: "terbaik" }, "Belum ada waktu terbaik");
  /** Kemajuan memuat memakai pagar jarak yang sama dengan balapan: kuda nomor 4 berlari sampai siap. */
  readonly #kemajuan = new PagarJarak([4]);
  readonly #bawah: HTMLElement;
  #saatTekan: () => void = () => {};

  constructor(pengaturan: Pengaturan) {
    const tautan = (tulisan: string, isi: () => Node[]) => {
      const tombol = unsur("button", { class: "tombol-biasa", type: "button" }, tulisan);
      tombol.addEventListener("click", () => bukaKertas(tulisan, isi()));
      return tombol;
    };
    this.#bawah = unsur("div", { class: "baris" }, tautan("Cara main", CARA_MAIN), tombolPengaturan(pengaturan), tautan("Kredit", KREDIT));
    this.#tombol.addEventListener("click", () => this.#saatTekan());
    this.wujud = unsur(
      "main",
      { class: "layar-awal" },
      unsur("h1", {}, "Pacuan Kuda"),
      unsur("p", { class: "pembuka" }, "Atur tenaga kudamu sampai garis finis."),
      this.#kabar,
      this.#kemajuan.wujud,
      this.#tombol,
      this.#terbaik,
      this.#bawah,
      unsur("p", { class: "miringkan" }, "Miringkan HP untuk pandangan lebih luas"),
    );
    this.memuat(0);
  }

  memuat(bagian: number): void {
    this.#persen.textContent = `, ${Math.round(bagian * 100)}%`;
    if (!this.#kabar.contains(this.#persen)) this.#kabar.replaceChildren("Menyiapkan kuda", this.#persen);
    this.#kemajuan.perbarui([bagian * PANJANG]);
    this.#tampilkan(true);
    this.#kemajuan.wujud.hidden = false;
    this.#tombol.hidden = true;
  }

  siap(saatMulai: () => void): void {
    this.#kabar.textContent = "";
    this.#tampilkan(false);
    this.#tombol.hidden = false;
    this.#tombol.textContent = "Mulai balapan";
    this.#saatTekan = saatMulai;
    this.#tombol.focus({ preventScroll: true });
  }

  /** `ulangi` kosong berarti tidak ada gunanya mencoba lagi, misalnya browser terlalu lama. */
  gagal(pesan: string, ulangi?: () => void): void {
    this.#kabar.textContent = pesan;
    this.#tampilkan(true);
    this.#tombol.hidden = !ulangi;
    this.#tombol.textContent = "Coba lagi";
    if (ulangi) this.#saatTekan = ulangi;
  }

  set terbaik(detik: number | null) {
    this.#terbaik.textContent = detik === null ? "Belum ada waktu terbaik" : `Terbaik ${tulisDetik(detik)} detik`;
  }

  #tampilkan(kabar: boolean): void {
    this.#kemajuan.wujud.hidden = true;
    this.wujud.classList.toggle("belum-siap", kabar);
    this.#kabar.hidden = !kabar;
    this.#terbaik.hidden = kabar;
    this.#bawah.hidden = kabar;
  }
}
