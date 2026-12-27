// Semua angka yang menentukan rasa balapan ada di sini. Ubah lalu jalankan `npm test`.

/** Kecepatan dalam meter per detik. */
export const LAJU = {
  biasa: 16,
  pacu: 19,
  lelah: 13.5,
  setelahFinis: 5,
};

/** Perubahan kecepatan dalam meter per detik, tiap detik. */
export const PERCEPATAN = {
  dariGerbang: 7,
  naik: 2.5,
  turun: 2.5,
  /** Kuda yang kehabisan tenaga langsung kehilangan kecepatan. */
  turunLelah: 5,
};

/** Stamina dari 0 sampai 100, berubah sebanyak ini tiap detik. */
export const STAMINA = {
  penuh: 100,
  pulih: 1,
  pacu: -4,
  /**
   * Sekali bayar setiap mulai memacu. Tanpa ini, menekan Pacu putus-putus sepanjang balapan
   * mengalahkan strategi apa pun.
   */
  mulaiPacu: -5,
  /** Di belakang kuda lain, angin tertahan sehingga tenaga lebih hemat. */
  pulihTerlindung: 1.8,
  pacuTerlindung: -2.6,
  /** Kuda yang kehabisan tenaga baru bisa dipacu lagi setelah pulih sampai angka ini. */
  batasLelah: 15,
};

export const GESER = {
  laju: 2.6,
  percepatan: 9,
  /** Batas letak kuda, supaya kaki joki tidak menyentuh pagar. */
  palingDalam: -0.6,
  palingLuar: 12.6,
  /** Kuda baru bisa bergeser setelah keluar dari petak gerbang. */
  setelahJarak: 5,
};

/** Ukuran seekor kuda beserta jokinya, dalam meter. Dua kuda tidak pernah saling menembus ukuran ini. */
export const BADAN = {
  panjang: 2.5,
  lebar: 1,
  /** Kecepatan yang hilang tiap detik selama bersenggolan. */
  rugiSenggolan: 1.5,
};

/** Angin tertahan bila ada kuda lain di depan, paling jauh sekian meter dan hampir satu garis. */
export const LINDUNGAN = {
  paling: 5,
  samping: 0.9,
};

/** Aturan dihitung 60 kali per detik di semua perangkat. */
export const LANGKAH = 1 / 60;
