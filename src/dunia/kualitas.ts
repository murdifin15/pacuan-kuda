import type { Tingkat } from "./kuda.ts";

export type Kualitas = "hemat" | "seimbang" | "tinggi";

type Setelan = {
  nama: string;
  /** Batas ketajaman. Layar HP sering 3 kali lebih rapat daripada yang diperlukan. */
  ketajaman: number;
  /** Titik gambar terbanyak. Tanpa batas, monitor 4K harus menggambar 8 juta titik dan tersendat. */
  titik: number;
  bayangan: number; // 0 berarti tanpa bayangan
  /** Jarak dari kamera, dalam meter, untuk memakai bentuk "dekat" dan "sedang". */
  jarak: [number, number];
  rumput: number; // rumpun rumput di sekitar kamera
  sorot: number; // berkas sinar pagi di sela pohon
  debu: number; // kepulan debu tiap kali kuku mendarat
  /** Bagian penonton yang digambar, lalu batas jarak untuk bentuk yang rinci dan yang sederhana. */
  penonton: { bagian: number; dekat: number; jauh: number };
};

export const KUALITAS: Record<Kualitas, Setelan> = {
  hemat: { nama: "Hemat", ketajaman: 1, titik: 1_000_000, bayangan: 0, jarak: [5, 12], rumput: 900, sorot: 16, debu: 1, penonton: { bagian: 0.6, dekat: 18, jauh: 190 } },
  seimbang: { nama: "Seimbang", ketajaman: 1.5, titik: 1_350_000, bayangan: 1024, jarak: [9, 25], rumput: 2800, sorot: 36, debu: 3, penonton: { bagian: 1, dekat: 32, jauh: 300 } },
  tinggi: { nama: "Tinggi", ketajaman: 2, titik: 4_500_000, bayangan: 2048, jarak: [18, 45], rumput: 6000, sorot: 60, debu: 4, penonton: { bagian: 1, dekat: 60, jauh: 340 } },
};

/** Jumlah titik gambar per piksel layar. Di bawah 1, gambarnya diperbesar oleh browser. */
export function ketajamanUntuk(lebar: number, tinggi: number, layar: number, kualitas: Kualitas): number {
  const { ketajaman, titik } = KUALITAS[kualitas];
  return Math.min(layar, ketajaman, Math.sqrt(titik / Math.max(1, lebar * tinggi)));
}

/** Di atas ini satu gambar terlalu lama untuk 60 gambar per detik. */
const TERLALU_BERAT = 15; // milidetik

/** Pilihan awal menurut lamanya menggambar enam kuda di Seimbang. "Tinggi" hanya dipilih oleh pemain. */
export function kualitasUntuk(milidetik: number): Kualitas {
  return milidetik > TERLALU_BERAT ? "hemat" : "seimbang";
}

const TERSENDAT = 1000 / 34; // milidetik per gambar
const SABAR = 3; // detik

/** Mengawasi balapan. Bernilai true bila gambarnya terus tersendat, sehingga grafis perlu diturunkan. */
export class PengawasKelancaran {
  #rata = 1000 / 60;
  #lama = 0;

  catat(ms: number): boolean {
    if (ms > 250) return false; // jeda sesaat, misalnya kembali dari tab lain
    this.#rata += (ms - this.#rata) * 0.05;
    this.#lama = this.#rata > TERSENDAT ? this.#lama + ms / 1000 : 0;
    return this.#lama > SABAR;
  }
}

export function tingkatUntuk(jarak: number, kualitas: Kualitas): Tingkat {
  const [dekat, sedang] = KUALITAS[kualitas].jarak;
  return jarak < dekat ? "dekat" : jarak < sedang ? "sedang" : "jauh";
}
