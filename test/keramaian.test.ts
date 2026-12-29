import { describe, expect, it } from "vitest";
import { geserDari, letakDi, PAGAR_LUAR } from "../src/balapan/lintasan.ts";
import { keramaian, kenaTenda, LETAK_TENDA, PENONTON, TENDA } from "../src/dunia/keramaian.ts";
import { letakPinus } from "../src/dunia/pinus.ts";

describe("penonton", () => {
  it("semuanya berada di luar pagar", () => {
    expect(PENONTON.length).toBeGreaterThan(600);
    for (const { jarak, geser } of PENONTON) {
      const { x, z } = letakDi(jarak, geser);
      expect(geserDari(x, z)).toBeGreaterThan(PAGAR_LUAR + 0.5);
    }
  });

  it("yang di tepi pagar tidak masuk ke dalam tenda", () => {
    for (const { geser, berteduh } of PENONTON) if (!berteduh) expect(geser).toBeLessThan(TENDA.geser - 1);
  });

  it("paling riuh di dekat finis dan sepi di tikungan", () => {
    expect(keramaian(1150)).toBeGreaterThan(0.8);
    expect(keramaian(250)).toBeLessThan(0.3);
    expect(keramaian(-10)).toBe(keramaian(1190));
  });
});

describe("tenda", () => {
  it("tidak saling menumpuk", () => {
    const urut = [...LETAK_TENDA].sort((a, b) => a - b);
    urut.slice(1).forEach((jarak, i) => expect(jarak - urut[i]!).toBeGreaterThan(TENDA.panjang + 1));
  });

  it("tidak ditembus pohon", () => {
    expect(letakPinus.length).toBeGreaterThan(300);
    expect(letakPinus.some(({ x, z }) => kenaTenda(x, z))).toBe(false);
  });
});
