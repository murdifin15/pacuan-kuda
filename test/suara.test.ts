import { describe, expect, it } from "vitest";
import { bunyiAngin, bunyiGerbang, bunyiKuku, bunyiNapas } from "../src/suara/bunyi.ts";
import { kukuMendarat } from "../src/suara/langkah.ts";

describe("kukuMendarat", () => {
  it("empat kuku tiap putaran gallop, berapa pun gambar per detiknya", () => {
    for (const perDetik of [24, 30, 60, 144]) {
      const irama = 2.7;
      let fase = 0;
      let jumlah = 0;
      for (let i = 0; i < perDetik * 10; i++) {
        const lama = fase;
        fase = (fase + irama / perDetik) % 1;
        jumlah += kukuMendarat(lama, { nama: "Gallop", fase, irama }).length;
      }
      expect(Math.abs(jumlah - 4 * irama * 10)).toBeLessThanOrEqual(2);
    }
  });

  it("menghitung sudah berapa lama kukunya mendarat", () => {
    expect(kukuMendarat(0.3, { nama: "Gallop", fase: 0.44, irama: 2 })[0]).toBeCloseTo(0.015);
    expect(kukuMendarat(0.95, { nama: "Gallop", fase: 0.05, irama: 2 })[0]).toBeCloseTo(0.025);
  });

  it("kuda yang diam tidak berderap", () => {
    expect(kukuMendarat(0.9, { nama: "Idle", fase: 0.1, irama: 0.2 })).toEqual([]);
  });
});

it.each([
  ["kuku", bunyiKuku(44100, 1)],
  ["napas", bunyiNapas(44100, 1)],
  ["angin", bunyiAngin(48000)],
  ["gerbang", bunyiGerbang(44100)],
])("bunyi %s tidak rusak dan tidak pecah", (_, bunyi) => {
  let puncak = 0;
  for (const nilai of bunyi) puncak = Math.max(puncak, Number.isFinite(nilai) ? Math.abs(nilai) : Infinity);
  expect(puncak).toBeGreaterThan(0.3);
  expect(puncak).toBeLessThanOrEqual(1.3);
  expect(Math.abs(bunyi.at(-1)!)).toBeLessThan(0.35);
});
