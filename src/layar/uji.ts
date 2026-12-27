import { Vector3 } from "three";
import type { Panggung, SudutLain } from "../dunia/panggung.ts";
import { KUALITAS } from "../dunia/kualitas.ts";
import { unsur } from "./unsur.ts";

const SUDUT: Record<string, SudutLain | null> = {
  Balapan: null,
  Samping: [new Vector3(-4, 1.7, 0.4), new Vector3(0, 1.35, 0.1)],
  Serong: [new Vector3(-2.6, 1.7, 3.6), new Vector3(0, 1.3, 0.2)],
  Joki: [new Vector3(-1.7, 1.9, 1.3), new Vector3(0, 1.6, 0.1)],
  Atas: [new Vector3(0, 45, -60), new Vector3(0, 0, 25)],
};

/** Papan pengukur kelancaran dan pemilih sudut pandang. Hanya tampil bila alamatnya diberi ?uji */
export class PapanUji {
  readonly wujud: HTMLElement;
  readonly #info = unsur("p", { class: "uji-info" });
  readonly #panggung: Panggung;
  #jeda: number[] = [];
  #hitung = 0;

  constructor(panggung: Panggung, param: URLSearchParams) {
    this.#panggung = panggung;
    const pilih = (nama: string, isi: [string, string][], pakai: (nilai: string) => void) => {
      const kotak = unsur("select", { "aria-label": nama });
      const awal = param.get(nama) ?? isi[0]![0];
      for (const [nilai, label] of isi) kotak.add(new Option(label, nilai, false, nilai === awal));
      kotak.addEventListener("change", () => {
        pakai(kotak.value);
        this.#jeda = [];
        kotak.blur(); // supaya tombol panah kembali mengendalikan kuda
      });
      pakai(awal);
      return kotak;
    };
    this.wujud = unsur(
      "div",
      { class: "uji" },
      this.#info,
      pilih("sudut", Object.keys(SUDUT).map((k) => [k, k]), (k) => (panggung.sudutLain = SUDUT[k] ?? null)),
    );
  }

  catat(ms: number, jarak: number): void {
    if (ms <= 0 || ms > 1000) return;
    this.#jeda.push(ms);
    if (this.#jeda.length > 300) this.#jeda.shift();
    if (++this.#hitung % 60 !== 0) return; // jangan terlalu sering, supaya tidak ikut membebani
    const urut = [...this.#jeda].sort((a, b) => a - b);
    const rata = urut.reduce((a, b) => a + b, 0) / urut.length;
    const berat = urut[Math.floor(urut.length * 0.95)]!;
    const { triangles, calls } = this.#panggung.penggambar.info.render;
    this.#info.textContent = `${KUALITAS[this.#panggung.kualitas].nama}. ${Math.round(1000 / rata)} gambar per detik, terberat ${Math.round(1000 / berat)}. ${Math.round(triangles / 1000)} ribu segitiga, ${calls} perintah gambar. ${Math.round(jarak)} meter.`;
  }
}
