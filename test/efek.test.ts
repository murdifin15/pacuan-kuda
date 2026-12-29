import { Color, ShaderChunk } from "three";
import { describe, expect, it } from "vitest";
import { lajuWaktu, MULAI_LAMBAT } from "../src/balapan/gerakLambat.ts";
import { tebalDebu } from "../src/dunia/debu.ts";
import { banyakSerpihan } from "../src/dunia/serpihan.ts";
import { warnaFilm } from "../src/dunia/warna.ts";

describe("gerak lambat di garis finis", () => {
  it("berjalan biasa sampai mendekati finis", () => {
    expect(lajuWaktu(1200, null)).toBe(1);
    expect(lajuWaktu(MULAI_LAMBAT, null)).toBe(1);
  });
  it("paling lambat saat melewati garis, tanpa pernah berhenti", () => {
    expect(lajuWaktu(0, null)).toBeCloseTo(0.28);
    expect(lajuWaktu(-1, 0)).toBeCloseTo(0.28);
    for (let sisa = 12; sisa > 0; sisa -= 0.1) expect(lajuWaktu(sisa, null)).toBeGreaterThan(0.27);
  });
  it("kembali biasa sebelum papan hasil muncul", () => {
    expect(lajuWaktu(-20, 0.8)).toBe(1);
  });
});

describe("serpihan tanah", () => {
  it("makin kencang makin banyak, dan tidak ada saat pelan", () => {
    expect(banyakSerpihan(3, false)).toBe(0);
    expect(banyakSerpihan(16, false)).toBeGreaterThan(banyakSerpihan(8, false));
    expect(banyakSerpihan(16, true)).toBeGreaterThan(banyakSerpihan(16, false));
  });
});

describe("debu", () => {
  it("makin kencang makin tebal, dan paling tebal saat memacu", () => {
    expect(tebalDebu(2, false)).toBe(0);
    expect(tebalDebu(14, false)).toBeGreaterThan(tebalDebu(8, false));
    expect(tebalDebu(18, true)).toBe(1);
  });
});

describe("warna film", () => {
  it("terpasang di Three.js", () => {
    // Pemasangannya mengganti satu baris teks di Three.js. Bila versi barunya mengubah baris itu, tes ini gagal.
    expect(ShaderChunk.tonemapping_pars_fragment).toContain("warnaFilm( ACESFilmicToneMapping( color ) )");
  });
  it("hitam dan putih tetap, bayangan sejuk, cahaya hangat", () => {
    const olah = (nilai: number) => warnaFilm(new Color().setRGB(nilai, nilai, nilai));
    expect(olah(0).r).toBeCloseTo(0);
    expect(olah(1).r).toBeCloseTo(1);
    expect(olah(0.01).b).toBeGreaterThan(olah(0.01).r);
    expect(olah(0.6).r).toBeGreaterThan(olah(0.6).b);
  });
});
