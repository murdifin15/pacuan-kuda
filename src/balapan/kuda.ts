import { kemajuanPerMeter } from "./lintasan.ts";
import { GESER, LAJU, PERCEPATAN, STAMINA } from "./setelan.ts";

/** Yang bisa diperintahkan ke seekor kuda, oleh pemain maupun komputer. */
export type Perintah = {
  geser: -1 | 0 | 1; // -1 ke dalam (kiri), 1 ke luar (kanan)
  pacu: boolean;
};

export type KeadaanKuda = {
  jarak: number;
  geser: number;
  laju: number;
  lajuGeser: number;
  stamina: number;
  lelah: boolean;
  memacu: boolean;
  /** Berada di belakang kuda lain, sehingga tenaganya lebih hemat. */
  terlindung: boolean;
};

export function kudaBaru(geser: number): KeadaanKuda {
  return { jarak: 0, geser, laju: 0, lajuGeser: 0, stamina: STAMINA.penuh, lelah: false, memacu: false, terlindung: false };
}

/** Memajukan seekor kuda selama `dt` detik. Aturannya sama untuk pemain dan lawan. */
export function majukanKuda(kuda: KeadaanKuda, perintah: Perintah, dt: number, terlindung = false): void {
  kuda.terlindung = terlindung;
  const tadiMemacu = kuda.memacu;
  kuda.memacu = perintah.pacu && !kuda.lelah;
  const biaya = kuda.memacu && !tadiMemacu ? STAMINA.mulaiPacu : 0;
  const perubahan = kuda.memacu
    ? terlindung ? STAMINA.pacuTerlindung : STAMINA.pacu
    : terlindung ? STAMINA.pulihTerlindung : STAMINA.pulih;
  kuda.stamina = jepit(kuda.stamina + perubahan * dt + biaya, 0, STAMINA.penuh);
  if (kuda.stamina === 0) kuda.lelah = true;
  else if (kuda.lelah && kuda.stamina >= STAMINA.batasLelah) kuda.lelah = false;

  const sasaran = kuda.lelah ? LAJU.lelah : kuda.memacu ? LAJU.pacu : LAJU.biasa;
  const naik = kuda.laju < LAJU.lelah ? PERCEPATAN.dariGerbang : PERCEPATAN.naik;
  const turun = kuda.lelah ? PERCEPATAN.turunLelah : PERCEPATAN.turun;
  kuda.laju = dekati(kuda.laju, sasaran, naik * dt, turun * dt);
  geserkan(kuda, perintah.geser, dt);
  kuda.jarak += kuda.laju * dt * kemajuanPerMeter(kuda.jarak, kuda.geser);
}

/** Setelah finis kuda melambat sendiri. Stamina dan perintah tidak berpengaruh lagi. */
export function lambatkanKuda(kuda: KeadaanKuda, dt: number): void {
  kuda.memacu = kuda.terlindung = false;
  kuda.laju = dekati(kuda.laju, LAJU.setelahFinis, 0, PERCEPATAN.turun * dt);
  geserkan(kuda, 0, dt);
  kuda.jarak += kuda.laju * dt * kemajuanPerMeter(kuda.jarak, kuda.geser);
}

function geserkan(kuda: KeadaanKuda, arah: number, dt: number): void {
  const boleh = kuda.jarak >= GESER.setelahJarak ? arah : 0;
  const ubah = GESER.percepatan * dt;
  kuda.lajuGeser = dekati(kuda.lajuGeser, boleh * GESER.laju, ubah, ubah);
  const tujuan = kuda.geser + kuda.lajuGeser * dt;
  kuda.geser = jepit(tujuan, GESER.palingDalam, GESER.palingLuar);
  if (kuda.geser !== tujuan) kuda.lajuGeser = 0;
}

function dekati(nilai: number, sasaran: number, naik: number, turun: number): number {
  return nilai < sasaran ? Math.min(sasaran, nilai + naik) : Math.max(sasaran, nilai - turun);
}

function jepit(nilai: number, bawah: number, atas: number): number {
  return Math.min(atas, Math.max(bawah, nilai));
}
