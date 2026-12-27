import { describe, expect, it } from "vitest";
import { bacaMulai, bulatkanWaktu } from "../src/platform.ts";

const pesan = (data: unknown, lain = {}) => ({
  sumber: "lapakgame",
  versi: 1,
  jenis: "mulai",
  data,
  ...lain,
});

describe("bacaMulai", () => {
  it("membaca waktu terbaik", () => {
    expect(bacaMulai(pesan({ skorTerbaik: 71.84 }))).toEqual({ skorTerbaik: 71.84 });
  });

  it("menerima pemain yang belum punya skor", () => {
    expect(bacaMulai(pesan({ skorTerbaik: null }))).toEqual({ skorTerbaik: null });
  });

  it.each([
    ["bukan objek", "halo"],
    ["dari sumber lain", pesan({ skorTerbaik: 1 }, { sumber: "lain" })],
    ["versi lain", pesan({ skorTerbaik: 1 }, { versi: 2 })],
    ["jenis lain", pesan({ skorTerbaik: 1 }, { jenis: "selesai" })],
    ["tanpa data", pesan(undefined)],
  ])("menolak pesan %s", (_, mentah) => {
    expect(bacaMulai(mentah)).toBeNull();
  });
});

it("membulatkan waktu ke dua angka desimal", () => {
  expect(bulatkanWaktu(71.8449)).toBe(71.84);
  expect(bulatkanWaktu(72.156)).toBe(72.16);
});
