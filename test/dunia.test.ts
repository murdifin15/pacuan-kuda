import { describe, expect, it, vi } from "vitest";

vi.mock("../aset/olahan/kuda.glb?url", () => ({ default: "kuda.glb" }));
const { campuranLangkah } = await import("../src/dunia/kuda.ts");
const { kualitasUntuk, PengawasKelancaran, tingkatUntuk } = await import("../src/dunia/kualitas.ts");

describe("campuranLangkah", () => {
  it("diam, trot, dan gallop memakai satu animasi penuh", () => {
    expect(campuranLangkah(0)).toEqual([1, 0, 0, 0]);
    expect(campuranLangkah(3.35)).toEqual([0, 0, 1, 0]);
    expect(campuranLangkah(16)).toEqual([0, 0, 0, 1]);
  });

  it("bobotnya selalu berjumlah satu", () => {
    for (let laju = 0; laju <= 20; laju += 0.1) {
      const bobot = campuranLangkah(laju);
      expect(bobot.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      expect(Math.min(...bobot)).toBeGreaterThanOrEqual(0);
    }
  });
});

it("kuda yang makin jauh makin sederhana", () => {
  expect(tingkatUntuk(4, "hemat")).toBe("dekat");
  expect(tingkatUntuk(10, "hemat")).toBe("sedang");
  expect(tingkatUntuk(30, "hemat")).toBe("jauh");
  expect(tingkatUntuk(10, "tinggi")).toBe("dekat");
});

describe("grafis otomatis", () => {
  it("memilih Hemat bila satu gambar terlalu lama", () => {
    expect(kualitasUntuk(7)).toBe("seimbang");
    expect(kualitasUntuk(27)).toBe("hemat");
  });

  it("hanya menurunkan grafis bila tersendat terus-menerus", () => {
    const jalan = (ms: number, detik: number, pengawas = new PengawasKelancaran()) => {
      for (let t = 0; t < detik; t += ms / 1000) if (pengawas.catat(ms)) return true;
      return false;
    };
    expect(jalan(16.7, 60)).toBe(false);
    expect(jalan(40, 1.5)).toBe(false);
    expect(jalan(40, 10)).toBe(true);
    expect(new PengawasKelancaran().catat(5000)).toBe(false);
  });
});
