import { unsur } from "./unsur.ts";

/** Lembar bacaan di atas layar mulai. Unsur dialog sudah mengurus fokus, tombol Esc, dan pembaca layar. */
export function bukaKertas(judul: string, isi: Node[]): void {
  const tutup = unsur("button", { class: "tombol-biasa", type: "button" }, "Tutup");
  const kepala = unsur("h2", { id: "judul-kertas" }, judul);
  const kertas = unsur(
    "dialog",
    { class: "kertas", "aria-labelledby": "judul-kertas" },
    unsur("div", { class: "kertas-isi", tabindex: "0" }, kepala, ...isi),
    tutup,
  );
  tutup.addEventListener("click", () => kertas.close());
  kertas.addEventListener("close", () => kertas.remove());
  // Menekan di luar lembar juga menutupnya.
  kertas.addEventListener("click", (event) => event.target === kertas && kertas.close());
  document.body.append(kertas);
  kertas.showModal();
  tutup.focus();
}

const teks = (isi: string) => unsur("p", {}, isi);

export const KENDALI_KEYBOARD = "Panah kiri dan kanan untuk bergeser. Tahan Spasi untuk memacu.";
export const KENDALI_SENTUH = "Tombol kiri dan kanan untuk bergeser. Tahan Pacu untuk memacu.";
export const pakaiSentuh = () => matchMedia("(any-pointer: coarse)").matches;

export const CARA_MAIN = () => [
  ...(pakaiSentuh() ? [teks(KENDALI_SENTUH)] : [teks(KENDALI_KEYBOARD), teks("Tekan P untuk jeda.")]),
  teks("Memacu menguras tenaga, dan setiap mulai memacu ada biayanya. Pacu agak lama, lalu biarkan kudamu pulih."),
  teks("Kuda yang kehabisan tenaga melambat sampai pulih. Uap napasnya yang tebal adalah tandanya."),
  teks("Berlari tepat di belakang kuda lain menghemat tenaga. Jalur di dekat pagar dalam lebih pendek."),
];

// Alamat ditulis sebagai teks, karena Lapakgame tidak mengizinkan game membuka tab baru.
export const KREDIT = () => [
  teks("Kuda: “Bay Horse” oleh vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, diubah."),
  teks("Joki: “Slim Man” oleh vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, diubah."),
  teks("Lisensi CC BY 4.0: https://creativecommons.org/licenses/by/4.0/"),
  teks("Huruf: Archivo, SIL Open Font License 1.1. Grafis 3D: Three.js, MIT."),
];
