import { beforeAll, describe, expect, it } from "vitest";
import { Balapan } from "../src/balapan/balapan.ts";
import { kudaBaru, type KeadaanKuda, type Perintah } from "../src/balapan/kuda.ts";
import { Lawan, WATAK } from "../src/balapan/lawan.ts";
import { PAGAR_DALAM, PAGAR_LUAR } from "../src/balapan/lintasan.ts";
import { adaPelindung, pisahkan } from "../src/balapan/sentuhan.ts";
import { BADAN, LAJU, LANGKAH, STAMINA } from "../src/balapan/setelan.ts";

const NOMOR = [4, 1, 2, 3, 5, 6];
const PETAK = NOMOR.map((nomor) => 0.5 + (nomor - 1) * 1.65);

type Pemain = (aku: KeadaanKuda, waktu: number) => Perintah;
const lurus: Pemain = ({ jarak }) => ({ geser: 0, pacu: jarak > 800 });
/** Pemain usil yang terus zig-zag dan menyenggol siapa saja. */
const usil: Pemain = ({ jarak }, waktu) => ({ geser: Math.floor(waktu / 1.3) % 2 ? -1 : 1, pacu: jarak % 200 < 100 });

function jalankan(benih: number, pemain: Pemain, tiapLangkah: (balapan: Balapan) => void = () => {}): Balapan {
  const balapan = new Balapan(PETAK, 0);
  const lawan = NOMOR.map((nomor, i) => (i === 0 ? null : new Lawan(i, WATAK[nomor]!, PETAK[i]!, benih)));
  while (balapan.finis.includes(null) && balapan.waktu < 150) {
    balapan.maju(LANGKAH, (i) => lawan[i]?.perintah(balapan.kuda, LANGKAH) ?? pemain(balapan.kuda[0]!, balapan.waktu));
    tiapLangkah(balapan);
  }
  return balapan;
}

describe("sepuluh balapan dengan enam kuda", () => {
  const cacat = { tembus: 0, pagar: 0, laju: 0, stamina: 0 };
  const hasil: Balapan[] = [];

  beforeAll(() => {
    for (let benih = 1; benih <= 10; benih++) {
      const sebelum = PETAK.map(() => STAMINA.penuh);
      const tadiMemacu = PETAK.map(() => false);
      hasil.push(jalankan(benih, benih % 2 ? lurus : usil, ({ kuda, finis }) => {
        kuda.forEach((a, i) => {
          if (a.geser < PAGAR_DALAM + 0.8 || a.geser > PAGAR_LUAR - 0.8) cacat.pagar++;
          if (a.laju > LAJU.pacu + 1e-9) cacat.laju++;
          // Stamina tiap kuda hanya boleh berubah sebesar yang ditulis di setelan.
          if (finis[i] === null) {
            const biaya = a.memacu && !tadiMemacu[i] ? STAMINA.mulaiPacu : 0;
            const per = (a.stamina - sebelum[i]! - biaya) / LANGKAH;
            const boleh = a.memacu ? [STAMINA.pacu, STAMINA.pacuTerlindung] : [STAMINA.pulih, STAMINA.pulihTerlindung];
            const terjepit = a.stamina === 0 || a.stamina === STAMINA.penuh;
            if (!terjepit && !boleh.some((nilai) => Math.abs(per - nilai) < 1e-6)) cacat.stamina++;
          }
          sebelum[i] = a.stamina;
          tadiMemacu[i] = a.memacu;
          for (const b of kuda.slice(i + 1)) {
            if (Math.abs(a.jarak - b.jarak) < BADAN.panjang - 0.15 && Math.abs(a.geser - b.geser) < BADAN.lebar - 0.15) cacat.tembus++;
          }
        });
      }));
    }
  });

  it("tidak ada kuda yang saling menembus atau menembus pagar", () => {
    expect(cacat.tembus).toBe(0);
    expect(cacat.pagar).toBe(0);
  });

  it("aturan kecepatan dan stamina sama untuk semua kuda", () => {
    expect(cacat.laju).toBe(0);
    expect(cacat.stamina).toBe(0);
  });

  it("semua kuda sampai finis dalam waktu yang wajar", () => {
    for (const { finis } of hasil) {
      for (const waktu of finis.slice(1)) {
        expect(waktu).toBeGreaterThan(69);
        expect(waktu).toBeLessThan(77);
      }
    }
  });

  it("juaranya tidak selalu kuda yang sama", () => {
    const juara = hasil.map(({ finis }) => finis.indexOf(Math.min(...(finis as number[]))));
    expect(new Set(juara).size).toBeGreaterThan(1);
  });

  it("benih yang sama menghasilkan balapan yang sama", () => {
    expect(jalankan(1, lurus).finis).toEqual(hasil[0]!.finis);
  });
});

describe("senggolan dan perlindungan", () => {
  const di = (jarak: number, geser: number, laju = 16): KeadaanKuda => ({ ...kudaBaru(geser), jarak, laju });

  it("yang menabrak dari belakang tertahan", () => {
    const [depan, belakang] = [di(100, 2, 14), di(97.8, 2, 19)];
    pisahkan([belakang, depan], LANGKAH);
    expect(depan.jarak - belakang.jarak).toBeCloseTo(BADAN.panjang);
    expect(belakang.laju).toBe(14);
    expect(depan.laju).toBe(14);
  });

  it("yang bersenggolan dari samping terdorong menjauh dan melambat", () => {
    const [a, b] = [di(100, 2), di(100.5, 2.6)];
    pisahkan([a, b], LANGKAH);
    expect(b.geser - a.geser).toBeCloseTo(BADAN.lebar);
    expect(a.laju).toBeLessThan(16);
    expect(b.laju).toBeLessThan(16);
  });

  it("hanya terlindung bila cukup dekat, di belakang, dan segaris", () => {
    const depan = di(100, 2);
    expect(adaPelindung(di(95, 2.3), [depan])).toBe(true);
    expect(adaPelindung(di(90, 2), [depan])).toBe(false);
    expect(adaPelindung(di(95, 3.5), [depan])).toBe(false);
    expect(adaPelindung(di(105, 2), [depan])).toBe(false);
  });
});
