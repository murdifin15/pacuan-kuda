import { type KeadaanKuda, kudaBaru, lambatkanKuda, majukanKuda, type Perintah } from "./kuda.ts";
import { kemajuanPerMeter, PANJANG } from "./lintasan.ts";
import { adaPelindung, pisahkan } from "./sentuhan.ts";
import { LANGKAH } from "./setelan.ts";

/** Satu balapan. Tidak mengenal layar maupun gambar, jadi bisa dijalankan di dalam uji. */
export class Balapan {
  /** Detik sejak gerbang terbuka. Bernilai negatif selama kuda masih menunggu. */
  waktu: number;
  readonly kuda: KeadaanKuda[];
  /** Waktu tempuh tiap kuda, atau null bila belum mencapai finis. */
  readonly finis: (number | null)[];
  readonly #sebelum: KeadaanKuda[];
  #sisa = 0;

  constructor(geserAwal: readonly number[], jedaGerbang: number) {
    this.waktu = -jedaGerbang;
    this.kuda = geserAwal.map(kudaBaru);
    this.finis = geserAwal.map(() => null);
    this.#sebelum = this.kuda.map((kuda) => ({ ...kuda }));
  }

  /**
   * Memajukan balapan. Waktu dari layar dipecah menjadi langkah yang selalu sama besar,
   * supaya hasil di HP lambat dan laptop cepat tidak berbeda.
   */
  maju(dt: number, perintah: (ke: number) => Perintah): void {
    this.#sisa += dt;
    while (this.#sisa >= LANGKAH - 1e-9) {
      this.#sisa = Math.max(0, this.#sisa - LANGKAH);
      this.#langkah(perintah);
    }
  }

  #langkah(perintah: (ke: number) => Perintah): void {
    this.kuda.forEach((kuda, i) => Object.assign(this.#sebelum[i]!, kuda));
    const dt = Math.min(LANGKAH, this.waktu + LANGKAH); // gerbang bisa terbuka di tengah langkah
    this.waktu += LANGKAH;
    if (dt <= 0) return;
    // Semua perintah dan perlindungan dibaca dulu, supaya urutan kuda di daftar tidak berpengaruh.
    const semuaPerintah = this.kuda.map((_, i) => perintah(i));
    const terlindung = this.kuda.map((kuda) => adaPelindung(kuda, this.kuda));
    this.kuda.forEach((kuda, i) => {
      if (this.finis[i] !== null) lambatkanKuda(kuda, dt);
      else majukanKuda(kuda, semuaPerintah[i]!, dt, terlindung[i]);
    });
    pisahkan(this.kuda, dt);
    this.kuda.forEach((kuda, i) => {
      if (this.finis[i] !== null || kuda.jarak < PANJANG) return;
      // Garis finis dilewati di tengah langkah, jadi kelebihannya dikurangkan.
      const lebih = (kuda.jarak - PANJANG) / (kuda.laju * kemajuanPerMeter(PANJANG, kuda.geser));
      this.finis[i] = this.waktu - lebih;
    });
  }

  /** Urutan seekor kuda saat ini, mulai dari 1. Yang sudah finis diurutkan menurut waktunya. */
  urutan(ke: number): number {
    const nilai = (i: number) => {
      const waktu = this.finis[i];
      return waktu == null ? this.kuda[i]!.jarak : 1e6 - waktu!;
    };
    return 1 + this.kuda.filter((_, i) => i !== ke && nilai(i) > nilai(ke)).length;
  }

  /** Keadaan untuk digambar, di antara dua langkah, supaya gerak tetap mulus di layar 144 Hz. */
  gambaran(ke: number): KeadaanKuda {
    const a = this.#sebelum[ke]!;
    const b = this.kuda[ke]!;
    const t = this.#sisa / LANGKAH;
    const antara = (x: number, y: number) => x + (y - x) * t;
    return {
      ...b,
      jarak: antara(a.jarak, b.jarak),
      geser: antara(a.geser, b.geser),
      laju: antara(a.laju, b.laju),
      lajuGeser: antara(a.lajuGeser, b.lajuGeser),
    };
  }
}
