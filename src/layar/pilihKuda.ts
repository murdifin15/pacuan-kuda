import { kotakNomor } from "./pagarJarak.ts";
import { tulisDetik, unsur } from "./unsur.ts";

const RUPA: Record<number, [bulu: string, ciri: string]> = {
  1: ["Hitam", "Kaus kaki putih, seragam merah"],
  2: ["Abu-abu", "Kaki gelap, seragam putih"],
  3: ["Cokelat tua", "Surai dan kaki hitam, seragam biru"],
  4: ["Cokelat kemerahan", "Kaus kaki putih, seragam kuning"],
  5: ["Keemasan", "Surai putih gading, seragam hijau"],
  6: ["Krem", "Surai dan kaki hitam, seragam hitam"],
};

/** Barisan kuda untuk dipilih. Nomornya berada tepat di bawah kudanya, dan kudanya sendiri juga bisa ditekan. */
export class LayarPilihKuda {
  readonly wujud: HTMLElement;
  readonly #label = new Map<number, HTMLElement>();
  readonly #tombol = new Map<number, HTMLInputElement>();
  readonly #bulu = unsur("p", { class: "nama-kuda" });
  readonly #ciri = unsur("p", {});
  readonly #terbaik = unsur("p", { class: "nama-kuda" });
  readonly #saatBalapan: () => void;
  readonly #saatKembali: () => void;

  constructor(nomor: readonly number[], saatPilih: (nomor: number) => void, saatBalapan: () => void, saatKembali: () => void) {
    this.#saatBalapan = saatBalapan;
    this.#saatKembali = saatKembali;
    // Pilihan bulat bawaan browser: panah kiri dan kanan langsung berpindah kuda, dan pembaca layar mengenalinya.
    for (const satu of [...nomor].sort()) {
      const tombol = unsur("input", { type: "radio", name: "kuda", value: String(satu), "aria-label": `Nomor ${satu}, ${RUPA[satu]![0]}` });
      tombol.addEventListener("change", () => {
        this.#jelaskan(satu);
        saatPilih(satu);
      });
      this.#tombol.set(satu, tombol);
      this.#label.set(satu, unsur("label", { class: "pilihan-kuda" }, tombol, kotakNomor(satu, false)));
    }
    const kembali = unsur("button", { class: "tombol-biasa", type: "button" }, "Kembali");
    kembali.addEventListener("click", saatKembali);
    const balapan = unsur("button", { class: "tombol-utama tombol-kain", type: "button" }, "Balapan");
    balapan.addEventListener("click", saatBalapan);
    this.wujud = unsur(
      "main",
      { class: "layar-pilih", hidden: "" },
      unsur("h1", {}, "Pilih kudamu"),
      unsur("div", { class: "barisan", role: "radiogroup", "aria-label": "Kuda" }, ...this.#label.values()),
      unsur(
        "div",
        { class: "papan-pilih" },
        kembali,
        unsur("div", { class: "rupa", role: "status" }, this.#bulu, this.#ciri),
        unsur("div", { class: "terbaik" }, unsur("p", {}, "Waktu terbaikmu"), this.#terbaik),
        balapan,
      ),
    );
  }

  /** Panah kiri dan kanan sudah diurus browser selama salah satu kudanya terpilih. */
  tombol(event: KeyboardEvent): void {
    if (event.repeat && event.code !== "ArrowLeft" && event.code !== "ArrowRight") return;
    if (event.code === "Escape") return this.#saatKembali();
    if (event.target instanceof HTMLButtonElement) return;
    if (event.code === "Enter") this.#saatBalapan();
    // Setelah latar diklik tidak ada yang terpilih, jadi panah pertama mengembalikannya dulu.
    else if (event.code.startsWith("Arrow") && !(event.target instanceof HTMLInputElement)) {
      this.wujud.querySelector<HTMLInputElement>(":checked")?.focus();
    }
  }

  tampilkan(nomor: number, terbaik: number | null): void {
    this.wujud.hidden = false;
    this.#terbaik.textContent = terbaik === null ? "Belum ada" : `${tulisDetik(terbaik)} detik`;
    this.#jelaskan(nomor);
    const tombol = this.#tombol.get(nomor)!;
    tombol.checked = true;
    tombol.focus({ preventScroll: true });
  }

  sembunyikan(): void {
    this.wujud.hidden = true;
  }

  /** Menaruh tiap nomor di bawah kudanya. `letak` menghasilkan 0 di kiri layar sampai 1 di kanan. */
  tata(letak: (nomor: number) => number): void {
    for (const [nomor, label] of this.#label) label.style.left = `${(letak(nomor) * 100).toFixed(1)}%`;
  }

  #jelaskan(nomor: number): void {
    [this.#bulu.textContent, this.#ciri.textContent] = RUPA[nomor]!;
  }
}
