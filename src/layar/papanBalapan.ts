import type { KeadaanKuda, Perintah } from "../balapan/kuda.ts";
import { STAMINA } from "../balapan/setelan.ts";
import type { Kendali } from "./kendali.ts";
import { KENDALI_KEYBOARD, KENDALI_SENTUH, pakaiSentuh } from "./kertas.ts";
import { PagarJarak } from "./pagarJarak.ts";
import { tulisWaktu, unsur } from "./unsur.ts";

/** Yang terlihat selama balapan: pagar jarak, waktu, jeda, urutan, tombol geser, dan tombol Pacu yang sekaligus pengukur stamina. */
export class PapanBalapan {
  readonly wujud: HTMLElement;
  readonly #waktu = unsur("p", { class: "waktu", role: "timer", "aria-label": "Waktu balapan" });
  readonly #urutan = unsur("p", { class: "urutan" });
  readonly #petunjuk = unsur("p", { class: "petunjuk" });
  #pagar: PagarJarak;
  readonly #lindung = unsur("p", { class: "lindung", role: "status" });
  readonly #geser: HTMLElement;
  readonly #kiri = unsur("span", { class: "geser-tombol" });
  readonly #kanan = unsur("span", { class: "geser-tombol geser-kanan" });
  readonly #pacu: HTMLElement;
  readonly #tulisan: HTMLElement[];
  #isi = -1;
  #detak = Number.NaN;
  #teks = "";
  #posisi = "";
  #terlindungSampai = 0;

  /** Dipanggil di awal balapan. */
  mulaiUlang(pertama: boolean): void {
    this.#petunjuk.textContent = pertama ? (pakaiSentuh() ? KENDALI_SENTUH : KENDALI_KEYBOARD) : "";
    this.#terlindungSampai = 0;
  }

  constructor(kendali: Kendali, nomor: readonly number[], saatJeda: () => void) {
    this.#pagar = new PagarJarak(nomor);
    const jeda = unsur("button", { class: "tombol-jeda", type: "button", "aria-label": "Jeda" });
    jeda.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>';
    jeda.addEventListener("click", saatJeda);
    for (const tombol of [this.#kiri, this.#kanan]) {
      tombol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg>';
    }
    this.#geser = unsur("div", { class: "geser", role: "img", "aria-label": "Geser kuda ke kiri atau ke kanan" }, this.#kiri, this.#kanan);

    // Tulisannya ada dua, satu di atas warna gelap dan satu di atas isi kuning. Yang kuning
    // dipotong setinggi stamina, jadi hurufnya selalu kontras dengan warna di belakangnya.
    const gelap = unsur("span", { class: "pacu-lapis" });
    const kuning = unsur("span", { class: "pacu-lapis pacu-isi", "aria-hidden": "true" });
    this.#tulisan = [gelap, kuning];
    this.#pacu = unsur("div", { class: "pacu", role: "meter", "aria-label": "Stamina", "aria-valuemin": "0", "aria-valuemax": "100" }, gelap, kuning);

    // Bidang sentuhnya lebih besar daripada gambarnya, supaya jempol tidak perlu tepat.
    const bidangGeser = unsur("div", { class: "bidang bidang-geser" }, this.#geser);
    const bidangPacu = unsur("div", { class: "bidang bidang-pacu" }, this.#pacu);
    kendali.hubungkan(bidangGeser, ({ clientX }) => {
      const { left, width } = this.#geser.getBoundingClientRect();
      return clientX < left + width / 2 ? "dalam" : "luar";
    });
    kendali.hubungkan(bidangPacu, () => "pacu");
    this.wujud = unsur("div", { class: "papan-balapan" }, this.#pagar.wujud, this.#waktu, jeda, this.#petunjuk, this.#urutan, this.#lindung, bidangGeser, bidangPacu);
  }

  /** Mengganti nomor di pagar jarak. Yang pertama adalah kuda pemain. */
  set nomor(nilai: readonly number[]) {
    const pagar = new PagarJarak(nilai);
    this.#pagar.wujud.replaceWith(pagar.wujud);
    this.#pagar = pagar;
  }

  /** `urutan` bernilai null saat berlari sendirian. */
  perbarui(waktu: number, semua: readonly KeadaanKuda[], perintah: Perintah, urutan: number | null): void {
    const kuda = semua[0]!;
    this.#pagar.perbarui(semua.map(({ jarak }) => jarak));
    // Sebelum semua kuda keluar dari gerbang, urutannya belum berarti apa-apa.
    const posisi = waktu < 0 ? "Bersiap" : urutan === null || waktu < 1 ? "" : `Ke-${urutan}`;
    if (posisi !== this.#posisi) {
      this.#posisi = posisi;
      this.#urutan.textContent = posisi;
    }
    if (waktu > 1.5 && this.#petunjuk.textContent) this.#petunjuk.textContent = "";
    // Muncul dan hilangnya sedikit ditunda, supaya tidak berkedip saat kuda sejajar.
    if (kuda.terlindung) this.#terlindungSampai = waktu + 0.6;
    const lindung = waktu > 0 && waktu < this.#terlindungSampai ? "Terlindung angin" : "";
    if (this.#lindung.textContent !== lindung) this.#lindung.textContent = lindung;

    // Angka cukup berganti 20 kali per detik. Lebih dari itu tidak terbaca dan membebani HP.
    const detak = Math.floor(waktu * 20);
    if (detak !== this.#detak) {
      this.#detak = detak;
      this.#waktu.textContent = tulisWaktu(waktu);
    }
    this.#kiri.classList.toggle("ditekan", perintah.geser < 0);
    this.#kanan.classList.toggle("ditekan", perintah.geser > 0);
    this.#pacu.classList.toggle("ditekan", perintah.pacu);
    this.#pacu.classList.toggle("lelah", kuda.lelah);

    const isi = Math.round((kuda.stamina / STAMINA.penuh) * 200) / 2;
    if (isi !== this.#isi) {
      this.#isi = isi;
      this.#pacu.style.setProperty("--isi", `${isi}%`);
      this.#pacu.setAttribute("aria-valuenow", String(Math.round(isi)));
    }
    const teks = kuda.lelah ? "Lelah" : "Pacu";
    if (teks !== this.#teks) {
      this.#teks = teks;
      for (const satu of this.#tulisan) satu.textContent = teks;
    }
  }
}
