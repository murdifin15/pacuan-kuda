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
  readonly #ajakan = unsur("span", { class: "ajakan" });
  readonly #terbaik = unsur("span", { class: "terbaik" }, "1.200 meter, lima lawan");
  /** Tombolnya kain pelana, sama dengan yang dipakai kuda pemain. */
  readonly #tombol = unsur(
    "button",
    { class: "tombol-utama tombol-kain", type: "button" },
    unsur("span", { class: "angka-kain", "aria-hidden": "true" }, "4"),
    this.#ajakan,
    this.#terbaik,
  );
  readonly kata = ["Pacuan", "Kuda"].map((satu) => unsur("span", {}, satu));
  /** Di luar #layar, karena ukurannya mengikuti lebar layar. Setelah siap, digantikan judul di dunia 3D. */
  readonly judul = unsur("h1", { class: "judul-game" }, this.kata[0]!, " ", this.kata[1]!);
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
    this.#bawah = unsur("div", { class: "pilihan-awal" }, tautan("Cara main", CARA_MAIN), tombolPengaturan(pengaturan), tautan("Kredit", KREDIT));
    this.#tombol.addEventListener("click", () => this.#saatTekan());
    this.wujud = unsur(
      "main",
      { class: "layar-awal" },
      this.#kabar,
      this.#kemajuan.wujud,
      unsur("div", { class: "mulai" }, this.#tombol, this.#bawah),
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
    this.#ajakan.textContent = "Mulai balapan";
    this.#saatTekan = saatMulai;
    this.judul.classList.add("di-dunia");
    // Spasi atau Enter langsung memulai. Garis fokusnya baru terlihat setelah keyboard dipakai.
    this.#tombol.classList.add("tanpa-garis");
    this.#tombol.focus({ preventScroll: true });
    addEventListener("keydown", () => this.#tombol.classList.remove("tanpa-garis"), { once: true });
  }

  /** `ulangi` kosong berarti tidak ada gunanya mencoba lagi, misalnya browser terlalu lama. */
  gagal(pesan: string, ulangi?: () => void): void {
    this.#kabar.textContent = pesan;
    this.#tampilkan(true);
    this.#tombol.hidden = !ulangi;
    this.#ajakan.textContent = "Coba lagi";
    if (ulangi) this.#saatTekan = ulangi;
  }

  set terbaik(detik: number | null) {
    if (detik !== null) this.#terbaik.textContent = `Terbaikmu ${tulisDetik(detik)} detik`;
  }

  sembunyikan(): void {
    this.wujud.hidden = true;
    this.judul.hidden = true;
  }

  #tampilkan(kabar: boolean): void {
    this.#kemajuan.wujud.hidden = true;
    this.wujud.classList.toggle("belum-siap", kabar);
    this.#kabar.hidden = !kabar;
    this.#terbaik.hidden = kabar;
    this.#bawah.hidden = kabar;
  }
}
