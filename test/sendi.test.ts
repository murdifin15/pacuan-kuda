import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { putarTulang, sendiTengah } from "../src/dunia/sendi.ts";

describe("lutut dan siku joki", () => {
  const pangkal = new Vector3(0.1, 1.6, 0);
  const depan = new Vector3(0, 0, 1);

  it("menjaga panjang paha dan betis, dan lutut menekuk ke depan", () => {
    const ujung = new Vector3(0.3, 1.1, 0.1);
    const lutut = sendiTengah(new Vector3(), pangkal, ujung, 0.42, 0.41, depan);
    expect(lutut.distanceTo(pangkal)).toBeCloseTo(0.42, 5);
    expect(lutut.distanceTo(ujung)).toBeCloseTo(0.41, 5);
    expect(lutut.z).toBeGreaterThan(0.1);
  });

  it("meluruskan kaki bila pijakannya terlalu jauh, tanpa angka rusak", () => {
    const ujung = new Vector3(0.1, 0, 0);
    const lutut = sendiTengah(new Vector3(), pangkal, ujung, 0.42, 0.41, depan);
    expect(lutut.y).toBeCloseTo(1.18, 1);
    expect(Number.isFinite(lutut.x + lutut.z)).toBe(true);
  });

  it("memutar tulang tepat ke arah tujuan", () => {
    const tujuan = new Vector3(0.2, -0.6, 0.7).normalize();
    const bawah = new Vector3(0, -1, 0);
    const putar = putarTulang(new Quaternion(), bawah, depan, tujuan, new Vector3(0, 0.3, 1));
    expect(bawah.applyQuaternion(putar).distanceTo(tujuan)).toBeLessThan(1e-5);
  });
});
