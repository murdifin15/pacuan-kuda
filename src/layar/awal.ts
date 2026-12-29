import { PANJANG } from "../balapan/lintasan.ts";
import { bukaKertas, CARA_MAIN, KREDIT } from "./kertas.ts";
import { kotakNomor, PagarJarak } from "./pagarJarak.ts";
import { bukaPengaturan, type Pengaturan } from "./pengaturan.ts";
import { bukaRekor, type Rekor } from "./rekor.ts";
import { tulisDetik, unsur } from "./unsur.ts";

/** Memuat, menu utama, dan pesan kegagalan. Letaknya sama, jadi tulisan tidak meloncat saat kuda selesai dimuat. */
export class LayarAwal {
  readonly wujud: HTMLElement;
  readonly #kabar = unsur("p", { class: "kabar", role: "status" });
  /** Disembunyikan dari pembaca layar, supaya tidak dibacakan setiap satu persen. */
  readonly #persen = unsur("span", { "aria-hidden": "true" });
  /** Kemajuan memuat memakai pagar jarak yang sama dengan balapan: kuda nomor 4 berlari sampai siap. */
  readonly #kemajuan = new PagarJarak([4]);
  readonly #ulangi = unsur("button", { class: "tombol-utama", type: "button" }, "Coba lagi");
  readonly #balapan = tombolMenu("Balapan", "1.200 meter", "tombol-kain");
  readonly #pilih = tombolMenu("Pilih kuda");
  readonly #rekor = tombolMenu("Rekor");
  readonly #menu: HTMLElement;
  #saatUlang: () => void = () => {};

  constructor(pengaturan: Pengaturan, rekor: Rekor) {
    const buka = (tombol: HTMLButtonElement, saatBuka: () => void) => {
      tombol.addEventListener("click", saatBuka);
      return tombol;
    };
    this.#menu = unsur(
      "nav",
      { class: "menu", "aria-label": "Menu utama" },
      this.#balapan,
      this.#pilih,
      buka(this.#rekor, () => bukaRekor(rekor)),
      buka(tombolMenu("Pengaturan"), () => bukaPengaturan(pengaturan)),
      buka(tombolMenu("Cara main"), () => bukaKertas("Cara main", CARA_MAIN())),
      buka(tombolMenu("Kredit"), () => bukaKertas("Kredit", KREDIT())),
    );
    this.#ulangi.addEventListener("click", () => this.#saatUlang());
    this.wujud = unsur(
      "main",
      { class: "layar-awal" },
      unsur(
        "div",
        { class: "papan-menu" },
        unsur("h1", {}, unsur("span", {}, "Pacuan"), " ", unsur("span", {}, "Kuda")),
        this.#kabar,
        this.#kemajuan.wujud,
        this.#ulangi,
        this.#menu,
      ),
      unsur("p", { class: "miringkan" }, "Miringkan HP untuk pandangan lebih luas"),
    );
    this.memuat(0);
  }

  memuat(bagian: number): void {
    this.#persen.textContent = `, ${Math.round(bagian * 100)}%`;
    if (!this.#kabar.contains(this.#persen)) this.#kabar.replaceChildren("Menyiapkan kuda", this.#persen);
    this.#kemajuan.perbarui([bagian * PANJANG]);
    this.#tampilkan("memuat");
  }

  /** Dipanggil sekali, setelah kudanya selesai dimuat. */
  siap(saatBalapan: () => void, saatPilih: () => void): void {
    this.#balapan.addEventListener("click", saatBalapan);
    this.#pilih.addEventListener("click", saatPilih);
    this.#kabar.textContent = "";
    // Spasi atau Enter langsung memulai. Garis fokusnya baru terlihat setelah keyboard dipakai.
    this.#balapan.classList.add("tanpa-garis");
    addEventListener("keydown", () => this.#balapan.classList.remove("tanpa-garis"), { once: true });
  }

  /** `dariPilih` mengembalikan fokus ke tempat pemain tadi berada. */
  tampilkanMenu(nomor: number, terbaik: number | null, dariPilih = false): void {
    this.wujud.hidden = false;
    this.#tampilkan("menu");
    this.#pilih.lastElementChild!.replaceChildren(kotakNomor(nomor, false));
    this.terbaik = terbaik;
    (dariPilih ? this.#pilih : this.#balapan).focus({ preventScroll: true });
  }

  /** `ulangi` kosong berarti tidak ada gunanya mencoba lagi, misalnya browser terlalu lama. */
  gagal(pesan: string, ulangi?: () => void): void {
    this.#kabar.textContent = pesan;
    this.#tampilkan("gagal");
    this.#ulangi.hidden = !ulangi;
    if (ulangi) this.#saatUlang = ulangi;
  }

  set terbaik(detik: number | null) {
    this.#rekor.lastElementChild!.textContent = detik === null ? "" : `${tulisDetik(detik)} detik`;
  }

  sembunyikan(): void {
    this.wujud.hidden = true;
  }

  #tampilkan(keadaan: "memuat" | "gagal" | "menu"): void {
    this.wujud.classList.toggle("belum-siap", keadaan !== "menu");
    this.#kabar.hidden = keadaan === "menu";
    this.#kemajuan.wujud.hidden = keadaan !== "memuat";
    this.#ulangi.hidden = keadaan !== "gagal";
    this.#menu.hidden = keadaan !== "menu";
  }

  /** Panah atas dan bawah berpindah menu, seperti di game konsol. Tab juga tetap berfungsi. */
  tombol(event: KeyboardEvent): void {
    const arah = { ArrowDown: 1, ArrowUp: -1 }[event.code];
    if (!arah) return;
    event.preventDefault();
    const tombol = [...this.#menu.children] as HTMLElement[];
    const kini = tombol.indexOf(document.activeElement as HTMLElement);
    // Setelah latar diklik tidak ada menu yang terpilih, jadi mulai lagi dari yang pertama.
    tombol[kini < 0 ? 0 : (kini + arah + tombol.length) % tombol.length]!.focus();
  }
}

function tombolMenu(tulisan: string, nilai = "", kelas = ""): HTMLButtonElement {
  return unsur("button", { class: `pilihan-menu ${kelas}`.trim(), type: "button" }, unsur("span", {}, tulisan), unsur("span", { class: "nilai" }, nilai));
}
