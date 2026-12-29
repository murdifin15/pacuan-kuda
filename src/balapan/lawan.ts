import { buatAcak } from "../acak.ts";
import type { KeadaanKuda, Perintah } from "./kuda.ts";
import { PANJANG } from "./lintasan.ts";
import { BADAN, GESER, LAJU, LINDUNGAN, STAMINA } from "./setelan.ts";

/** Kebiasaan seekor lawan. Yang berbeda hanya keputusannya, bukan kemampuan kudanya. */
export type Watak = {
  /** Memacu sejak keluar gerbang sampai jarak ini. */
  awalCepat: number;
  /** Di tengah balapan, memacu sebentar selama stamina di atas angka ini. */
  simpan: number;
  /** Stamina yang salah hitung di akhir. Makin besar, makin terlambat adu cepatnya. */
  sisa: number;
  /** Seberapa suka berlindung di belakang kuda lain. */
  menempel: number;
  /** Seberapa enggan meninggalkan jalur dalam. */
  jalurDalam: number;
};

const PEMIMPIN: Watak = { awalCepat: 230, simpan: 68, sisa: 31, menempel: 0.2, jalurDalam: 0.45 };
const PENUTUP: Watak = { awalCepat: 0, simpan: 80, sisa: 24, menempel: 1.5, jalurDalam: 0.35 };
const PENEMPEL_PAGAR: Watak = { awalCepat: 70, simpan: 80, sisa: 33, menempel: 0.8, jalurDalam: 1.1 };

/**
 * Urutan kuda setelah pemain memilih. Kuda pilihan bertukar petak gerbang dengan kuda pertama. Petak dalam
 * lebih menguntungkan, jadi dengan selalu keluar dari petak yang sama, waktunya adil untuk kuda mana pun.
 */
export function tukarPetak(nomor: readonly number[], pilihan: number): number[] {
  return nomor.map((satu) => (satu === nomor[0] ? pilihan : satu === pilihan ? nomor[0]! : satu));
}

/** Kebiasaan penghuni tiap petak gerbang. Petak 4 adalah milik pemain. */
export const WATAK: Record<number, Watak> = {
  1: PENEMPEL_PAGAR,
  2: PEMIMPIN,
  3: PENUTUP,
  5: PEMIMPIN,
  6: PENUTUP,
};

const JALUR = Array.from({ length: 10 }, (_, i) => GESER.palingDalam + 0.2 + i * 1.05);
/** Sekali memacu, teruskan sampai staminanya turun sebanyak ini, karena mulai memacu ada biayanya. */
const RENTANG = 18;
const BERPIKIR = 0.2; // detik di antara dua keputusan, kira-kira secepat manusia

export class Lawan {
  readonly #ke: number;
  readonly #watak: Watak;
  readonly #acak: () => number;
  #tujuan: number;
  #pacu = false;
  #aduCepat = false;
  #tunggu: number;

  constructor(ke: number, watak: Watak, geserAwal: number, benih: number) {
    this.#ke = ke;
    this.#acak = buatAcak(benih * 31 + ke * 977);
    // Tiap balapan sedikit berbeda, supaya pemain tidak bisa menghafal.
    const ragam = (nilai: number, seberapa: number) => nilai + (this.#acak() * 2 - 1) * seberapa;
    this.#watak = {
      awalCepat: watak.awalCepat && ragam(watak.awalCepat, 50),
      simpan: ragam(watak.simpan, 6),
      sisa: Math.max(0, ragam(watak.sisa, 14)),
      menempel: watak.menempel,
      jalurDalam: watak.jalurDalam,
    };
    this.#tujuan = geserAwal;
    this.#tunggu = this.#acak() * BERPIKIR;
  }

  /** Dipanggil sekali tiap langkah, dengan keadaan yang juga bisa dilihat pemain. */
  perintah(semua: readonly KeadaanKuda[], dt: number): Perintah {
    const aku = semua[this.#ke]!;
    this.#tunggu -= dt;
    if (this.#tunggu <= 0) {
      this.#tunggu = BERPIKIR * (0.8 + 0.4 * this.#acak());
      this.#pacu = this.#maukahMemacu(aku);
      this.#tujuan = this.#pilihJalur(aku, semua);
    }
    // Berhenti menggeser sedikit lebih awal, karena kuda masih meluncur ke samping.
    const selisih = this.#tujuan - aku.geser - aku.lajuGeser * 0.14;
    const geser = Math.abs(selisih) < 0.15 ? 0 : selisih > 0 ? 1 : -1;
    return { geser, pacu: this.#pacu };
  }

  #maukahMemacu({ jarak, stamina }: KeadaanKuda): boolean {
    const { awalCepat, simpan, sisa } = this.#watak;
    // Tenaga yang diperlukan untuk memacu dari sini sampai finis.
    const perlu = ((PANJANG - jarak) / LAJU.pacu) * -STAMINA.pacu;
    // Sekali memutuskan adu cepat, diteruskan sampai finis.
    if (stamina + STAMINA.mulaiPacu - sisa >= perlu) this.#aduCepat = true;
    if (this.#aduCepat) return true;
    if (jarak < awalCepat) return stamina > simpan;
    // Setelah mulai memacu, teruskan sebentar supaya tidak menyala dan mati terus-menerus.
    return stamina > simpan + (this.#pacu ? 0 : RENTANG);
  }

  #pilihJalur(aku: KeadaanKuda, semua: readonly KeadaanKuda[]): number {
    const { menempel, jalurDalam } = this.#watak;
    const lajuku = aku.lelah ? LAJU.lelah : this.#pacu ? LAJU.pacu : LAJU.biasa;
    let terbaik = this.#tujuan;
    let biayaTerbaik = Number.POSITIVE_INFINITY;
    for (const jalur of [...JALUR, aku.geser]) {
      let biaya = (jalur - GESER.palingDalam) * jalurDalam + Math.abs(jalur - aku.geser) * 0.3;
      if (Math.abs(jalur - this.#tujuan) < 0.3) biaya -= 0.35; // jangan mudah berubah pikiran
      for (const [i, lain] of semua.entries()) {
        if (lain === aku) continue;
        const depan = lain.jarak - aku.jarak;
        const samping = Math.abs(lain.geser - jalur);
        // Ada kuda di sebelah yang menghalangi jalan ke jalur itu.
        if (Math.abs(depan) < BADAN.panjang + 0.9) {
          const terhalang = (lain.geser - aku.geser) * (jalur - aku.geser) > 0 && Math.abs(lain.geser - aku.geser) < Math.abs(jalur - aku.geser) + BADAN.lebar;
          if (samping < BADAN.lebar + 0.12 || terhalang) biaya += 12;
          continue;
        }
        if (samping > BADAN.lebar + 0.05) continue;
        if (depan > 0 && depan < 28) {
          const mengejar = lajuku - lain.laju;
          if (mengejar > 0.4) biaya += 5 * (1 - depan / 28) + 1;
          else if (depan < BADAN.panjang + LINDUNGAN.paling) biaya -= menempel;
        }
        // Tidak menempel persis di belakang pemain, karena akan menutupi kameranya.
        if (i === 0 && depan > 0 && depan < 10) biaya += menempel + 2.5;
      }
      if (biaya < biayaTerbaik) {
        biayaTerbaik = biaya;
        terbaik = jalur;
      }
    }
    return terbaik;
  }
}
