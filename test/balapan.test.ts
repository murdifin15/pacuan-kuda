import { describe, expect, it } from "vitest";
import { Balapan } from "../src/balapan/balapan.ts";
import { type KeadaanKuda, kudaBaru, majukanKuda, type Perintah } from "../src/balapan/kuda.ts";
import { GESER, LAJU, LANGKAH, STAMINA } from "../src/balapan/setelan.ts";

type Cara = (kuda: KeadaanKuda) => boolean;

/** Satu putaran sendirian di jalur dalam. `dt` menirukan kelancaran layar. */
function putaran(pacu: Cara, dt: () => number = () => LANGKAH): number {
  const balapan = new Balapan([0], 1.234);
  for (let i = 0; i < 100_000 && balapan.finis[0] === null; i++) {
    balapan.maju(dt(), (): Perintah => ({ geser: 0, pacu: pacu(balapan.kuda[0]!) }));
  }
  return balapan.finis[0]!;
}

const terus: Cara = () => true;
const tidakPernah: Cara = () => false;
const diAkhir: Cara = ({ jarak }) => jarak > 700;
/** Menekan tombol berkali-kali tanpa strategi. */
const putusPutus: Cara = ({ jarak }) => Math.floor(jarak / 20) % 2 === 0;
const selangSeling: Cara = ({ jarak }) => jarak > 1000 || Math.floor(jarak / 60) % 2 === 0;

describe("mengatur tenaga", () => {
  it("memacu terus dan memacu putus-putus kalah dari mengatur tenaga", () => {
    const waktu = { terus: putaran(terus), tidakPernah: putaran(tidakPernah), diAkhir: putaran(diAkhir), putusPutus: putaran(putusPutus) };
    expect(waktu.terus - waktu.tidakPernah).toBeGreaterThan(1);
    expect(waktu.terus - waktu.diAkhir).toBeGreaterThan(5);
    expect(waktu.putusPutus - waktu.diAkhir).toBeGreaterThan(5);
  });

  it("kuda lelah melambat, dan baru bisa dipacu lagi setelah stamina 15", () => {
    const kuda = { ...kudaBaru(0), laju: LAJU.pacu, stamina: 1 };
    const pacu: Perintah = { geser: 0, pacu: true };
    for (let i = 0; i < 60; i++) majukanKuda(kuda, pacu, LANGKAH);
    expect(kuda.lelah).toBe(true);
    let detik = 0;
    while (kuda.lelah && detik < 60) {
      if (detik > 2) expect(kuda.laju).toBe(LAJU.lelah);
      majukanKuda(kuda, pacu, LANGKAH);
      detik += LANGKAH;
    }
    expect(kuda.stamina).toBeCloseTo(STAMINA.batasLelah, 1);
    majukanKuda(kuda, pacu, LANGKAH);
    expect(kuda.memacu).toBe(true);
  });

  it("biaya mulai memacu hanya dibayar sekali selama tombol ditahan", () => {
    const kuda = { ...kudaBaru(0), laju: LAJU.biasa };
    const sedetik = (pacu: boolean) => {
      for (let i = 0; i < 60; i++) majukanKuda(kuda, { geser: 0, pacu }, LANGKAH);
      return kuda.stamina;
    };
    expect(sedetik(true)).toBeCloseTo(91);
    expect(sedetik(true)).toBeCloseTo(87);
    expect(sedetik(false)).toBeCloseTo(88);
    expect(sedetik(true)).toBeCloseTo(79);
  });

  it("berlindung di belakang kuda lain menghemat tenaga", () => {
    const sendiri = { ...kudaBaru(0), laju: LAJU.pacu };
    const terlindung = { ...sendiri };
    for (let i = 0; i < 300; i++) {
      majukanKuda(sendiri, { geser: 0, pacu: true }, LANGKAH);
      majukanKuda(terlindung, { geser: 0, pacu: true }, LANGKAH, true);
    }
    expect(sendiri.stamina).toBeCloseTo(75);
    expect(terlindung.stamina).toBeCloseTo(82);
  });
});

describe("keadilan antarperangkat", () => {
  it("hasil sama di layar 24, 60, dan 144 gambar per detik, juga saat tersendat", () => {
    const acuan = putaran(selangSeling);
    let i = 0;
    for (const dt of [() => 1 / 24, () => 1 / 144, () => [0.004, 0.09, 0.017, 0.033][i++ % 4]!]) {
      expect(putaran(selangSeling, dt)).toBeCloseTo(acuan, 6);
    }
  });

  it("waktu dihitung sejak gerbang terbuka, berapa pun lama menunggunya", () => {
    const hasil = [0, 2, 2.717].map((jeda) => {
      const balapan = new Balapan([0], jeda);
      while (balapan.finis[0] === null) balapan.maju(LANGKAH, () => ({ geser: 0, pacu: false }));
      return balapan.finis[0]!;
    });
    expect(hasil[1]).toBeCloseTo(hasil[0]!, 2);
    expect(hasil[2]).toBeCloseTo(hasil[0]!, 2);
  });
});

describe("bergeser", () => {
  const jalankan = (geser: Perintah["geser"], detik: number, awal: KeadaanKuda) => {
    for (let t = 0; t < detik; t += LANGKAH) majukanKuda(awal, { geser, pacu: false }, LANGKAH);
    return awal;
  };

  it("tidak bisa menembus pagar", () => {
    expect(jalankan(-1, 10, { ...kudaBaru(5), jarak: 50 }).geser).toBe(GESER.palingDalam);
    expect(jalankan(1, 10, { ...kudaBaru(5), jarak: 50 }).geser).toBe(GESER.palingLuar);
  });

  it("tidak bisa bergeser selama masih di petak gerbang", () => {
    expect(jalankan(1, 0.5, kudaBaru(3)).geser).toBe(3);
  });
});
