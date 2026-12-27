// Membuat joki berseragam dari aset/asli/man-slim.glb.
// Dijalankan lewat: npm run olah-joki
//
// Dari model asli hanya wajah, leher, dan tulangnya yang dipakai. Seragam, celana, sepatu,
// sarung tangan, helm, dan kacamata dibuat di sini mengikuti bentuk tubuhnya.
import { stat } from "node:fs/promises";
import path from "node:path";
import { type Document, NodeIO, type Primitive } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplifyPrimitive, textureCompress, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { Color, Vector3 } from "three";
import { angkat, DERAJAT, halus, type Kulit, Lembaran, Permukaan } from "./bentuk.ts";

const ASET = path.join(import.meta.dirname, "..", "aset");
const TUJUAN = path.join(ASET, "olahan", "joki.glb");
const JARI = /Hand(Thumb|Index|Middle|Ring|Pinky)/;

const PUTIH = new Color("#ffffff");
const CELANA = new Color("#efece4");
const SEPATU = new Color("#15130f");
const MANSET = new Color("#6b4226");
const SARUNG = new Color("#1d1d1f");
const LENSA = new Color("#0d1114");
const BESI = new Color("#b9bdbd");

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const dokumen = await io.read(path.join(ASET, "asli", "man-slim.glb"));
const akar = dokumen.getRoot();
for (const animasi of akar.listAnimations()) animasi.dispose();

const nodeTubuh = akar.listNodes().find((node) => node.getMesh())!;
const jaringTubuh = nodeTubuh.getMesh()!;
const skin = nodeTubuh.getSkin()!;
const bagian = (nama: string) => jaringTubuh.listPrimitives().find((p) => p.getMaterial()!.getName().startsWith(nama))!;
const kulitAsli = bagian("Skin");
const tubuh = new Permukaan([kulitAsli, bagian("Base")], false);
const urutan = skin.listJoints().map((tulang) => tulang.getName());

const wajah = ambilWajah(dokumen, kulitAsli);
const seragam = new Lembaran();
// Celana, sepatu, dan lainnya digabung ke benda yang sama supaya HP cukup menggambar sekali.
// Warnanya dari titik, jadi letak gambarnya menunjuk ke bagian yang putih polos.
const umum: Pick<Lembaran, "isi"> = {
  isi: (lebar, tinggi, buat) => seragam.isi(lebar, tinggi, (u, v) => ({ ...buat(u, v), uv: [0.5, 0.98] })),
};
buatBaju();
buatCelana();
for (const sisi of [1, -1]) {
  buatLengan(sisi);
  buatSepatu(sisi);
}
buatHelm();

// Warna kulit sawo matang, dan sedikit mengilap supaya tidak tampak seperti patung.
kulitAsli.getMaterial()!.setBaseColorFactor([0.44, 0.235, 0.15, 1]).setRoughnessFactor(0.6);

const bahan = (nama: string, kasar: number) =>
  dokumen.createMaterial(nama).setRoughnessFactor(kasar).setMetallicFactor(0).setDoubleSided(true);
const jaring = dokumen
  .createMesh("joki")
  .addPrimitive(wajah)
  .addPrimitive(seragam.primitif(dokumen).setMaterial(bahan("Seragam", 0.55)));
nodeTubuh.setName("dekat").setMesh(jaring);
buangTulangJari(jaring.listPrimitives());

// Versi ringan untuk joki yang jauh, memakai tulang yang sama.
const jaringJauh = dokumen.createMesh("joki_jauh");
for (const asal of jaring.listPrimitives()) {
  const ringan = dokumen.createPrimitive().setMaterial(asal.getMaterial()).setIndices(asal.getIndices()!.clone());
  for (const nama of asal.listSemantics()) ringan.setAttribute(nama, asal.getAttribute(nama)!.clone());
  weldPrimitive(ringan);
  simplifyPrimitive(ringan, { simplifier: MeshoptSimplifier, ratio: 0.3, error: 0.02 });
  jaringJauh.addPrimitive(ringan);
}
akar.listScenes()[0]!.addChild(dokumen.createNode("jauh").setMesh(jaringJauh).setSkin(skin));
console.log(`joki jauh: ${jaringJauh.listPrimitives().reduce((n, p) => n + segitiga(p), 0)} segitiga`);
console.log(`joki: wajah ${segitiga(wajah)}, seragam ${seragam.segitiga} segitiga`);

await dokumen.transform(
  prune({ keepAttributes: true, keepLeaves: true }),
  dedup(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 82 }),
  meshopt({ encoder: MeshoptEncoder, level: "medium", quantizationVolume: "scene" }),
);
await io.write(TUJUAN, dokumen);
console.log(`joki.glb ${((await stat(TUJUAN)).size / 1024).toFixed(0)} KB`);

// ---- Bagian joki. Model berdiri menghadap +Z dengan tangan terentang ke samping (+X kiri). ----

/** Letak gambar seragam: badan di separuh atas, lengan dan helm di bawahnya. Lihat src/dunia/kain.ts */
function buatBaju() {
  const BAWAH = 0.94;
  const ATAS = 1.482;
  const titik = (u: number, v: number) => {
    const y = ATAS - v * (ATAS - BAWAH);
    const sudut = u * 2 * Math.PI;
    const arah = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
    // Lengan yang terentang tidak ikut dihitung sebagai badan.
    const batas = y > 1.33 ? 0.17 : 0.25;
    const kulit = tubuh.tembak(new Vector3(0, y, -0.018), arah, batas);
    const longgar = 0.012 + 0.024 * Math.sin(Math.min(1, v * 0.86) * Math.PI) ** 0.8 + 0.004 * v;
    const lipatan = 0.005 * Math.sin(sudut * 5 + y * 26) * halus((v - 0.25) / 0.4);
    return { ...angkat(kulit, longgar + lipatan), uv: [u, v * 0.5] as [number, number], warna: PUTIH };
  };
  seragam.isi(28, 18, titik);
  // Kerah tegak, menyambung tepi atas baju ke leher
  seragam.isi(28, 3, (u, v) => {
    if (v === 1) return titik(u, 0);
    const sudut = u * 2 * Math.PI;
    const arah = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
    const y = 1.545 - v * 0.06 - 0.016 * Math.cos(sudut);
    return { ...angkat(tubuh.tembak(new Vector3(0, y, -0.026), arah, 0.085), 0.008 + v * 0.006), uv: [u, 0.01], warna: PUTIH };
  });
}

function buatLengan(sisi: number) {
  const BAHU = 0.115;
  const UJUNG = 0.735;
  seragam.isi(14, 16, (u, v) => {
    const x = BAHU + v * (UJUNG - BAHU);
    const sudut = u * 2 * Math.PI;
    const arah = new Vector3(0, Math.cos(sudut), Math.sin(sudut));
    const kulit = tubuh.tembak(new Vector3(sisi * x, 1.44, -0.032), arah, 0.085);
    const manset = halus((v - 0.86) / 0.1);
    const longgar = (0.012 + 0.014 * Math.sin(Math.min(1, v * 1.2) * Math.PI)) * (1 - manset) + 0.006 * manset;
    const lipatan = 0.004 * Math.sin(v * 44 + sudut * 2) * (1 - manset) * halus(v / 0.2);
    return { ...angkat(kulit, longgar + lipatan), uv: [u, 0.52 + v * 0.22], warna: PUTIH };
  });
  // Tangan mengepal memegang tali kendali
  const tangan = kaku(sisi > 0 ? "LeftHand" : "RightHand");
  bola(umum, tangan, new Vector3(sisi * 0.79, 1.433, -0.018), new Vector3(0.056, 0.04, 0.047), SARUNG);
  bola(umum, tangan, new Vector3(sisi * 0.785, 1.425, 0.024), new Vector3(0.034, 0.02, 0.018), SARUNG);
}

function buatCelana() {
  // Pinggul
  umum.isi(24, 8, (u, v) => {
    const sudut = u * 2 * Math.PI;
    const arah = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
    return { ...angkat(tubuh.tembak(new Vector3(0, 0.985 - v * 0.13, -0.01), arah, 0.3), 0.007), uv: [u, v], warna: CELANA };
  });
  for (const sisi of [1, -1]) {
    umum.isi(16, 14, (u, v) => {
      const y = 0.9 - v * 0.52;
      const sudut = u * 2 * Math.PI;
      const arah = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
      const kulit = tubuh.tembak(new Vector3(sisi * 0.1, y, 0.004), arah, 0.11);
      return { ...angkat(kulit, 0.008), uv: [u, v], warna: CELANA };
    });
  }
}

function buatSepatu(sisi: number) {
  // Batang sepatu sampai di bawah lutut
  umum.isi(16, 12, (u, v) => {
    const y = 0.44 - v * 0.37;
    const sudut = u * 2 * Math.PI;
    const arah = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
    const kulit = tubuh.tembak(new Vector3(sisi * 0.105, y, -0.018), arah, 0.1);
    return { ...angkat(kulit, 0.014), uv: [u, v], warna: v < 0.14 ? MANSET : SEPATU };
  });
  // Telapak dibentuk sendiri, supaya jari kaki tidak tercetak di kulit sepatu.
  const kaki = kaku(sisi > 0 ? "LeftFoot" : "RightFoot");
  umum.isi(12, 12, (u, v) => {
    const z = -0.092 + v * 0.29;
    const ujung = Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.72) / 0.28) ** 2.4)) * Math.sqrt(Math.min(1, v / 0.12 + 0.05));
    const tinggi = (0.05 + 0.035 * (1 - halus((v - 0.25) / 0.4))) * ujung;
    const lebar = (0.036 + 0.01 * halus((v - 0.35) / 0.3)) * ujung;
    const sudut = u * 2 * Math.PI;
    const n = new Vector3(Math.sin(sudut), Math.cos(sudut), 0);
    const p = new Vector3(sisi * 0.11 + n.x * lebar, Math.max(0.004, 0.048 + n.y * tinggi), z);
    return { ...kaki, p, n, uv: [u, v], warna: SEPATU };
  });
  // Sanggurdi: besi pijakan yang melingkari telapak
  umum.isi(18, 5, (u, v) => {
    const a = u * 2 * Math.PI;
    const b = v * 2 * Math.PI;
    const keluar = new Vector3(Math.sin(a), Math.cos(a), 0);
    const n = keluar.clone().multiplyScalar(Math.cos(b)).setZ(Math.sin(b));
    const p = new Vector3(sisi * 0.11, 0.062, 0.085);
    p.x += keluar.x * 0.062;
    p.y += keluar.y * (keluar.y > 0 ? 0.085 : 0.066);
    return { ...kaki, p: p.addScaledVector(n, 0.006), n, uv: [u, v], warna: BESI };
  });
}

function buatHelm() {
  const kepala = kaku("Head");
  const PUSAT = new Vector3(0, 1.7, 0.002);
  const titik = (sudutDatar: number, dariPuncak: number, tebal = 0) => {
    const n = new Vector3(
      Math.sin(dariPuncak) * Math.sin(sudutDatar),
      Math.cos(dariPuncak),
      Math.sin(dariPuncak) * Math.cos(sudutDatar),
    );
    const p = n.clone().multiply(new Vector3(0.1 + tebal, 0.122 + tebal, 0.127 + tebal)).add(PUSAT);
    return { ...kepala, p, n };
  };
  // Tepi helm lebih rendah di belakang daripada di dahi.
  const tepi = (sudut: number) => (96 - 14 * Math.cos(sudut)) * DERAJAT;
  seragam.isi(28, 10, (u, v) => {
    const sudut = u * 2 * Math.PI;
    return { ...titik(sudut, v * tepi(sudut)), uv: [u, 0.76 + v * 0.17], warna: PUTIH };
  });
  // Lidah topi
  seragam.isi(14, 3, (u, v) => {
    const sudut = (u - 0.5) * 118 * DERAJAT;
    const dasar = titik(sudut, tepi(sudut) - 3 * DERAJAT, 0.001);
    dasar.p.z += v * 0.052 * Math.cos(sudut * 1.35) ** 0.7;
    dasar.p.y -= v * 0.016;
    return { ...dasar, n: new Vector3(0, 1, 0), uv: [0.02, 0.92], warna: PUTIH };
  });

  // Kacamata: lensa melengkung di depan mata, talinya melingkari helm
  umum.isi(16, 4, (u, v) => {
    const sudut = (u - 0.5) * 140 * DERAJAT;
    const n = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
    const cembung = 0.006 * Math.sin(v * Math.PI);
    const y = 1.707 - v * (0.046 - 0.012 * Math.cos(sudut) ** 8);
    return { ...kepala, p: new Vector3(n.x * (0.083 + cembung), y, n.z * (0.11 + cembung) + 0.012), n, uv: [u, v], warna: LENSA };
  });
  umum.isi(24, 1, (u, v) => {
    const sudut = (66 + u * 228) * DERAJAT;
    const n = new Vector3(Math.sin(sudut), 0, Math.cos(sudut));
    return { ...kepala, p: new Vector3(n.x * 0.105, 1.712 - v * 0.018, n.z * 0.132 + 0.002), n, uv: [u, v], warna: LENSA };
  });
  // Tali dagu
  umum.isi(20, 1, (u, v) => {
    const sudut = (u - 0.5) * 2 * 100 * DERAJAT;
    const n = new Vector3(Math.sin(sudut), -Math.cos(sudut), 0);
    return { ...kepala, p: new Vector3(n.x * 0.079, 1.665 + n.y * 0.088, 0.02 + v * 0.013 + 0.03 * Math.cos(sudut)), n, uv: [u, v], warna: SARUNG };
  });
}

function bola(lembaran: Pick<Lembaran, "isi">, dasar: Kulit, pusat: Vector3, jari: Vector3, warna: Color) {
  lembaran.isi(10, 7, (u, v) => {
    const a = u * 2 * Math.PI;
    const b = v * Math.PI;
    const n = new Vector3(Math.cos(b), Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a));
    return { ...dasar, p: n.clone().multiply(jari).add(pusat), n, uv: [u, v], warna };
  });
}

/** Titik yang sepenuhnya mengikuti satu tulang. */
function kaku(nama: string): Kulit {
  return { p: new Vector3(), n: new Vector3(), tulang: [urutan.indexOf(nama), 0, 0, 0], bobot: [1, 0, 0, 0] };
}

/** Hanya kulit yang terlihat: leher dan wajah di bawah helm. */
function ambilWajah(dokumen: Document, asal: Primitive): Primitive {
  const posisi = asal.getAttribute("POSITION")!;
  const indeks = asal.getIndices()!;
  const terlihat: number[] = [];
  const p = [0, 0, 0];
  for (let i = 0; i < indeks.getCount(); i += 3) {
    const sudut = [0, 1, 2].map((k) => indeks.getScalar(i + k));
    const masuk = sudut.every((s) => {
      posisi.getElement(s, p);
      return p[1]! > 1.45 && p[1]! < 1.76 && Math.abs(p[0]!) < 0.13;
    });
    if (masuk) terlihat.push(...sudut);
  }
  const hasil = dokumen.createPrimitive().setMaterial(asal.getMaterial());
  hasil.setIndices(indeks.clone().setArray(new Uint32Array(terlihat)));
  for (const nama of asal.listSemantics()) hasil.setAttribute(nama, asal.getAttribute(nama)!.clone());
  weldPrimitive(hasil);
  simplifyPrimitive(hasil, { simplifier: MeshoptSimplifier, ratio: 1800 / segitiga(hasil), error: 0.01 });
  return hasil;
}

/** Tangannya selalu mengepal, jadi 40 tulang jari dibuang supaya lebih ringan di HP. */
function buangTulangJari(primitif: Primitive[]) {
  const semua = skin.listJoints();
  const dipakai = semua.filter((tulang) => !JARI.test(tulang.getName()));
  const tujuan = semua.map((tulang) => {
    const nama = JARI.test(tulang.getName()) ? tulang.getName().replace(/Hand.*/, "Hand") : tulang.getName();
    return dipakai.findIndex((t) => t.getName() === nama);
  });
  for (const satu of primitif) {
    const tulang = satu.getAttribute("JOINTS_0")!;
    tulang.setArray(tulang.getArray()!.map((i) => tujuan[i]!));
  }
  const kebalikan = skin.getInverseBindMatrices()!;
  const isi = new Float32Array(dipakai.length * 16);
  dipakai.forEach((tulang, i) => isi.set(kebalikan.getElement(semua.indexOf(tulang), []), i * 16));
  kebalikan.setArray(isi);
  for (const tulang of semua) if (!dipakai.includes(tulang)) skin.removeJoint(tulang);
  for (const tulang of semua) if (!dipakai.includes(tulang)) tulang.dispose();
}

function segitiga(primitif: Primitive): number {
  return primitif.getIndices()!.getCount() / 3;
}
