import { describe, expect, it } from "vitest";
import { tukarPetak } from "../src/balapan/lawan.ts";
import { geserParade } from "../src/dunia/parade.ts";
import { tercepat } from "../src/layar/rekor.ts";

const NOMOR = [4, 1, 2, 3, 5, 6];

describe("pilih kuda", () => {
  it("menaruh kuda pilihan di petak pemain, dan tidak ada kuda yang hilang", () => {
    for (const pilihan of NOMOR) {
      const nomor = tukarPetak(NOMOR, pilihan);
      expect(nomor[0]).toBe(pilihan);
      expect([...nomor].sort()).toEqual([1, 2, 3, 4, 5, 6]);
      expect(nomor.filter((satu, i) => satu !== NOMOR[i])).toHaveLength(pilihan === 4 ? 0 : 2);
    }
  });

  it("menjajarkan nomor 1 sampai 6 dari kiri ke kanan layar", () => {
    const geser = [1, 2, 3, 4, 5, 6].map(geserParade);
    expect(geser).toEqual([...geser].sort((a, b) => b - a));
  });
});

describe("rekor", () => {
  it("menampilkan lima balapan tercepat tanpa mengubah catatannya", () => {
    const kini = [75, 72, 80, 71, 74, 73].map((waktu) => ({ waktu, nomor: 4, urutan: 1 }));
    expect(tercepat(kini).map(({ waktu }) => waktu)).toEqual([71, 72, 73, 74, 75]);
    expect(kini[0]!.waktu).toBe(75);
  });
});
