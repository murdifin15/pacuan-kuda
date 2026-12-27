// Membuat kain bernomor, pelana, tali perut, dan kekang yang pas di tubuh kuda.
//
// Caranya: tembakkan garis dari luar ke arah tubuh, lalu letakkan titik perlengkapan
// sedikit di atas kulit yang terkena. Tiap titik ikut tulang yang sama dengan kulit di
// bawahnya, sehingga perlengkapan bergerak bersama kuda dan tidak menembus tubuhnya.
import type { Document, Node, Skin } from "@gltf-transform/core";
import { Color, Matrix4, Vector3 } from "three";
import { angkat, DERAJAT, halus, type Kulit, Lembaran, Permukaan, tanpaTulang } from "./bentuk.ts";

const WARNA = {
  kulitTua: new Color("#2a1a12"),
  kulitMuda: new Color("#4a2d1c"),
  taliPerut: new Color("#e9e4d6"),
  besi: new Color("#b9bdbd"),
};
const PUTIH = new Color("#ffffff");

export function buatPerlengkapan(dokumen: Document, bagian: Node[], skin: Skin): Node[] {
  const tubuh = new Permukaan(bagian.flatMap((node) => node.getMesh()!.listPrimitives()), true);

  // Kain dan pelana hanya ikut tulang punggung, supaya tidak tertarik saat kaki terayun.
  const nama = skin.listJoints().map((tulang) => tulang.getName());
  const kaki = new Set(nama.flatMap((n, i) => (/^(Left|Right)/.test(n) ? [i] : [])));
  const badan = (sisi: number) => {
    const sinar = sinarBadan(tubuh, sisi);
    return (z: number, sudut: number) => tanpaTulang(sinar(z, sudut), kaki, nama.indexOf("Spine2"));
  };

  const kain = new Lembaran();
  for (const sisi of [1, -1]) {
    const sinar = badan(sisi);
    kain.isi(14, 12, (u, v) => {
      const z = -0.33 + u * 0.62;
      return {
        ...angkat(sinar(z, v * 98), 0.012 + 0.004 * v),
        // Separuh kiri gambar untuk sisi kanan kuda, separuh kanan untuk sisi kirinya.
        uv: [sisi > 0 ? 1 - u / 2 : u / 2, v],
        warna: PUTIH,
      };
    });
  }

  const kulit = new Lembaran();
  for (const sisi of [1, -1]) {
    const sinar = badan(sisi);
    // Tali perut
    kulit.isi(2, 26, (u, v) => ({
      ...angkat(sinar(u * 0.08, 60 + v * 120), 0.007),
      uv: [u, v],
      warna: WARNA.taliPerut,
    }));
    // Dudukan pelana: naik di depan dan di belakang, tipis di tepi
    kulit.isi(16, 10, (u, v) => {
      const naik = 0.045 * halus(1 - u / 0.28) + 0.03 * halus((u - 0.72) / 0.28);
      const tepi = Math.sqrt(Math.max(0, 1 - v ** 3));
      return {
        ...angkat(sinar(-0.24 + u * 0.4, v * (34 - 12 * u)), 0.018 + (0.018 + naik) * tepi),
        uv: [u, v],
        warna: WARNA.kulitTua,
      };
    });
    // Sayap pelana, condong ke depan tempat lutut joki
    kulit.isi(6, 10, (u, v) => ({
      ...angkat(sinar(-0.04 + u * 0.19 + v * 0.05 * (1 - u * 0.4), 18 + v * 27), 0.02),
      uv: [u, v],
      warna: WARNA.kulitMuda,
    }));
  }

  const kepala = sinarKepala(tubuh);
  // Tali hidung melingkar penuh, tali dahi hanya di depan, tali tengkuk di belakang telinga.
  sabuk(kulit, kepala, { t: 0.6, lebar: 0.05, dari: 0, sampai: 360, ruas: 28 });
  sabuk(kulit, kepala, { t: 0.13, lebar: 0.036, dari: -72, sampai: 72, ruas: 14 });
  sabuk(kulit, kepala, { t: -0.13, lebar: 0.036, dari: -80, sampai: 80, ruas: 16 });
  for (const sisi of [1, -1]) {
    kulit.isi(1, 22, (u, v) => ({
      ...angkat(kepala(-0.13 + v * 0.93, sisi * (78 + v * 14 + (u - 0.5) * 11)), 0.006),
      uv: [u, v],
      warna: WARNA.kulitTua,
    }));
    const mulut = angkat(kepala(0.8, sisi * 92), 0.012);
    cincin(kulit, mulut, 0.032, 0.005);
    // Penanda tempat tali kendali diikat. Ikut bergerak dengan tulang kepala.
    const tulangKepala = skin.listJoints().find((tulang) => tulang.getName() === "Head")!;
    const letak = mulut.p.applyMatrix4(new Matrix4().fromArray(tulangKepala.getWorldMatrix()).invert());
    tulangKepala.addChild(
      dokumen.createNode(sisi > 0 ? "kekang_kiri" : "kekang_kanan").setTranslation(letak.toArray()),
    );
  }

  const bahanKain = dokumen
    .createMaterial("Kain")
    .setRoughnessFactor(0.9)
    .setMetallicFactor(0)
    .setDoubleSided(true);
  const bahanKulit = dokumen
    .createMaterial("Kulit")
    .setRoughnessFactor(0.55)
    .setMetallicFactor(0)
    .setDoubleSided(true);
  console.log(`perlengkapan: ${kain.segitiga + kulit.segitiga} segitiga`);
  return [
    dokumen.createNode("kain").setMesh(dokumen.createMesh("kain").addPrimitive(kain.primitif(dokumen).setMaterial(bahanKain))),
    dokumen.createNode("kulit").setMesh(dokumen.createMesh("kulit").addPrimitive(kulit.primitif(dokumen).setMaterial(bahanKulit))),
  ].map((node) => node.setSkin(skin));
}

/** Sinar ke badan. Sudut 0 di punggung, 90 di samping, 180 di perut. */
function sinarBadan(tubuh: Permukaan, sisi: number) {
  return (z: number, sudut: number) => {
    const arah = new Vector3(sisi * Math.sin(sudut * DERAJAT), Math.cos(sudut * DERAJAT), 0);
    return tubuh.tembak(new Vector3(0, 1.12, z), arah, 0.8);
  };
}

/** Sinar ke kepala. t 0 di tengkuk, 1 di moncong. Sudut 0 di dahi, 180 di rahang bawah. */
function sinarKepala(tubuh: Permukaan) {
  const awal = new Vector3(0, 1.86, 0.91);
  const poros = new Vector3(0, -0.39, 0.36);
  const depan = new Vector3(0, 0.36, 0.39).normalize();
  return (t: number, sudut: number) => {
    const pusat = awal.clone().addScaledVector(poros, t);
    const arah = depan.clone().multiplyScalar(Math.cos(sudut * DERAJAT));
    arah.x = Math.sin(sudut * DERAJAT);
    return tubuh.tembak(pusat, arah, 0.28); // lebih jauh dari ini sinar mengenai dada
  };
}

type Sabuk = { t: number; lebar: number; dari: number; sampai: number; ruas: number };

function sabuk(lembaran: Lembaran, kepala: ReturnType<typeof sinarKepala>, { t, lebar, dari, sampai, ruas }: Sabuk) {
  lembaran.isi(1, ruas, (u, v) => ({
    ...angkat(kepala(t + (u - 0.5) * lebar, dari + v * (sampai - dari)), 0.006),
    uv: [u, v],
    warna: WARNA.kulitTua,
  }));
}

function cincin(lembaran: Lembaran, pusat: Kulit, jari: number, tebal: number) {
  lembaran.isi(16, 6, (u, v) => {
    const a = u * 2 * Math.PI;
    const b = v * 2 * Math.PI;
    const keluar = new Vector3(0, Math.cos(a), Math.sin(a));
    const n = keluar.clone().multiplyScalar(Math.cos(b)).setX(Math.sin(b));
    return {
      ...pusat,
      p: pusat.p.clone().addScaledVector(keluar, jari).addScaledVector(n, tebal),
      n,
      uv: [u, v],
      warna: WARNA.besi,
    };
  });
}
