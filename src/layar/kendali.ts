import type { Perintah } from "../balapan/kuda.ts";

const TOMBOL: Record<string, "dalam" | "luar" | "pacu"> = {
  ArrowLeft: "dalam",
  KeyA: "dalam",
  ArrowRight: "luar",
  KeyD: "luar",
  Space: "pacu",
  ArrowUp: "pacu",
  KeyW: "pacu",
};

/**
 * Menggabungkan keyboard dan sentuhan menjadi satu perintah untuk kuda.
 * Tiap jari dan tiap tombol dicatat sendiri, jadi menggeser sambil memacu selalu terbaca,
 * dan melepas satu jari tidak membatalkan jari yang lain.
 */
export class Kendali {
  /** Hanya mengambil alih keyboard selama balapan, supaya tombol di layar lain tetap berfungsi. */
  aktif = false;
  /** Tombol keyboard yang secara fisik masih ditahan, juga setelah balapan selesai. */
  readonly #ditahan = new Set<string>();
  readonly #ditekan = new Map<string | number, "dalam" | "luar" | "pacu">();

  constructor() {
    addEventListener("keydown", (event) => {
      const arti = TOMBOL[event.code];
      if (!arti) return;
      // Spasi yang masih ditahan saat melewati finis tidak boleh ikut menekan "Balapan lagi".
      if (!this.aktif && this.#ditahan.has(event.code)) event.preventDefault();
      if (!this.aktif || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      this.#ditahan.add(event.code);
      this.#ditekan.set(event.code, arti);
    });
    addEventListener("keyup", (event) => {
      this.#ditekan.delete(event.code);
      if (this.#ditahan.delete(event.code)) event.preventDefault();
    });
    // Saat pindah jendela, "keyup" tidak pernah datang. Tanpa ini kuda terus memacu sendiri.
    addEventListener("blur", () => {
      this.#ditahan.clear();
      this.lepaskan();
    });
    document.addEventListener("visibilitychange", () => this.lepaskan());
  }

  get perintah(): Perintah {
    const arti = new Set(this.#ditekan.values());
    const geser = (Number(arti.has("luar")) - Number(arti.has("dalam"))) as Perintah["geser"];
    return { geser, pacu: arti.has("pacu") };
  }

  lepaskan(): void {
    this.#ditekan.clear();
  }

  /** Menghubungkan sebuah bidang sentuh. `baca` menentukan arti dari letak jari. */
  hubungkan(bidang: HTMLElement, baca: (event: PointerEvent) => "dalam" | "luar" | "pacu"): void {
    const catat = (event: PointerEvent) => this.#ditekan.set(event.pointerId, baca(event));
    bidang.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      bidang.setPointerCapture(event.pointerId); // jari yang meleset keluar tombol tetap terbaca
      catat(event);
    });
    bidang.addEventListener("pointermove", (event) => {
      if (this.#ditekan.has(event.pointerId)) catat(event);
    });
    for (const jenis of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      bidang.addEventListener(jenis, (event) => this.#ditekan.delete(event.pointerId));
    }
    bidang.addEventListener("contextmenu", (event) => event.preventDefault());
  }
}
