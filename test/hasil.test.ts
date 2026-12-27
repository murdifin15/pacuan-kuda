import { describe, expect, it } from "vitest";
import { bandingkan, susunHasil } from "../src/balapan/hasil.ts";

const tulis = (detik: number) => detik.toFixed(2).replace(".", ",");

describe("susunHasil", () => {
  it("yang sudah finis diurutkan menurut waktu, sisanya menurut jarak", () => {
    const hasil = susunHasil([72.1, null, 71.4, null], [1210, 1150, 1220, 1180]);
    expect(hasil.map(({ ke }) => ke)).toEqual([2, 0, 3, 1]);
    expect(hasil[3]!.waktu).toBeNull();
  });
});

describe("bandingkan", () => {
  it("menyebut selisihnya bila lebih cepat", () => {
    expect(bandingkan(71.22, 71.84, tulis)).toBe("Lebih cepat 0,62 detik dari waktu terbaikmu");
  });

  it("menyebut waktu terbaik bila sama atau lebih lambat", () => {
    expect(bandingkan(71.84, 71.84, tulis)).toBe("Waktu terbaikmu 71,84 detik");
    expect(bandingkan(75, 71.84, tulis)).toBe("Waktu terbaikmu 71,84 detik");
  });

  it("mengenali balapan pertama", () => {
    expect(bandingkan(75, null, tulis)).toBe("Ini waktu terbaik pertamamu");
  });
});
