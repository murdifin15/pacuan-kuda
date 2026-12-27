import { describe, expect, it } from "vitest";
import {
  diTikungan,
  geserDari,
  kemajuanPerMeter,
  letakDi,
  PAGAR_DALAM,
  PAGAR_LUAR,
  PANJANG,
} from "../src/balapan/lintasan.ts";

/** Panjang satu putaran, diukur dengan menjumlahkan potongan-potongan kecil. */
function keliling(geser: number): number {
  const POTONG = 24_000;
  let jumlah = 0;
  let sebelum = letakDi(0, geser);
  for (let i = 1; i <= POTONG; i++) {
    const kini = letakDi((i / POTONG) * PANJANG, geser);
    jumlah += Math.hypot(kini.x - sebelum.x, kini.z - sebelum.z);
    sebelum = kini;
  }
  return jumlah;
}

function waktuPutaran(geser: number, laju: number): number {
  const dt = 1 / 60;
  let jarak = 0;
  let waktu = 0;
  while (jarak < PANJANG) {
    jarak += laju * dt * kemajuanPerMeter(jarak, geser);
    waktu += dt;
  }
  return waktu;
}

describe("lintasan", () => {
  it("panjangnya 1.200 meter di garis ukur", () => {
    expect(keliling(0)).toBeCloseTo(1200, 1);
  });

  it("tiap 1,2 meter ke luar menambah sekitar 7,5 meter", () => {
    expect(keliling(1.2) - keliling(0)).toBeCloseTo(7.54, 1);
    expect(keliling(13.2) - keliling(12)).toBeCloseTo(7.54, 1);
  });

  it("lebarnya 15 meter", () => {
    expect(PAGAR_LUAR - PAGAR_DALAM).toBe(15);
  });

  it("menyambung tanpa patah, dan arah hadap mengikuti gerak kuda", () => {
    for (let jarak = 0; jarak < PANJANG; jarak += 0.5) {
      const a = letakDi(jarak, 3);
      const b = letakDi(jarak + 0.01, 3);
      const langkah = Math.hypot(b.x - a.x, b.z - a.z);
      expect(langkah).toBeGreaterThan(0.009);
      expect(langkah).toBeLessThan(0.011);
      expect((b.x - a.x) / langkah).toBeCloseTo(Math.sin(a.arah), 2);
      expect((b.z - a.z) / langkah).toBeCloseTo(Math.cos(a.arah), 2);
    }
  });

  it("geser bisa dibaca kembali dari letaknya", () => {
    for (let jarak = 0; jarak < PANJANG; jarak += 37) {
      const { x, z } = letakDi(jarak, 6.5);
      expect(geserDari(x, z)).toBeCloseTo(6.5);
    }
  });

  it("jalur luar lebih lama sekitar 0,45 detik tiap 1,2 meter", () => {
    expect(waktuPutaran(0, 16)).toBeCloseTo(75, 1);
    const beda = waktuPutaran(1.2, 16) - waktuPutaran(0, 16);
    expect(beda).toBeGreaterThan(0.4);
    expect(beda).toBeLessThan(0.55);
  });

  it("garis mulai dan finis ada di sisi lurus, dengan 200 meter lurus sebelumnya", () => {
    expect(diTikungan(0)).toBe(false);
    expect(diTikungan(PANJANG - 200)).toBe(false);
    expect(diTikungan(PANJANG - 210)).toBe(true);
  });
});
