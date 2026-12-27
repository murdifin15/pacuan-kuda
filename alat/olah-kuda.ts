// Membuat versi ringan kuda dari aset/asli/bay-horse.glb.
// Dijalankan lewat: npm run olah-kuda
import { stat } from "node:fs/promises";
import path from "node:path";
import { NodeIO, type Document, type Primitive } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  meshopt,
  prune,
  resample,
  simplifyPrimitive,
  textureCompress,
  weldPrimitive,
} from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { buatPerlengkapan } from "./perlengkapan.ts";

const ASET = path.join(import.meta.dirname, "..", "aset");
const ASAL = path.join(ASET, "asli", "bay-horse.glb");
const TUJUAN = path.join(ASET, "olahan", "kuda.glb");

const ANIMASI = new Set(["Idle", "Look Around", "Walk", "Trot", "Gallop"]);

// Kuda yang jauh memakai bentuk lebih sederhana. Ketiganya memakai tulang dan gambar yang sama.
const TINGKAT = [
  { nama: "dekat", segitiga: 15_000, galat: 0.002 },
  { nama: "sedang", segitiga: 6_000, galat: 0.01 },
  // Di bawah 3 ribu, kaki dan punggungnya mulai patah.
  { nama: "jauh", segitiga: 3_300, galat: 0.03 },
];

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const dokumen = await io.read(ASAL);
const akar = dokumen.getRoot();

for (const animasi of akar.listAnimations()) {
  if (!ANIMASI.has(animasi.getName())) animasi.dispose();
}
buatTingkat(dokumen);

await dokumen.transform(
  resample(),
  // Letak gambar di kain dan penanda tali kendali baru dipakai saat game berjalan.
  prune({ keepAttributes: true, keepLeaves: true }),
  dedup(),
  // Warna perlu tajam. Kekasaran permukaan boleh lebih kecil karena perubahannya halus.
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 82, slots: /^(baseColor|normal)/ }),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 80, slots: /^(metallicRoughness|occlusion)/ }),
  // Volume "scene" membuat semua bagian tetap memakai satu kerangka tulang.
  meshopt({ encoder: MeshoptEncoder, level: "medium", quantizationVolume: "scene" }),
);
await io.write(TUJUAN, dokumen);
console.log(`kuda.glb ${((await stat(TUJUAN)).size / 1024 / 1024).toFixed(2)} MB`);

function buatTingkat(dokumen: Document) {
  const bagian = akar.listNodes().filter((node) => node.getMesh());
  const total = bagian.reduce(
    (jumlah, node) => jumlah + node.getMesh()!.listPrimitives().reduce((n, p) => n + segitiga(p), 0),
    0,
  );
  const adegan = akar.listScenes()[0]!;

  for (const { nama, segitiga: sasaran, galat } of TINGKAT) {
    const wadah = dokumen.createNode(nama);
    adegan.addChild(wadah);
    let hasil = 0;
    for (const node of bagian) {
      const jaring = dokumen.createMesh(`${node.getName()}_${nama}`);
      for (const asal of node.getMesh()!.listPrimitives()) {
        const salinan = salin(dokumen, asal);
        weldPrimitive(salinan);
        // Tepi dikunci supaya sambungan kepala dan badan tidak renggang.
        simplifyPrimitive(salinan, {
          simplifier: MeshoptSimplifier,
          ratio: sasaran / total,
          error: galat,
          lockBorder: true,
        });
        hasil += segitiga(salinan);
        jaring.addPrimitive(salinan);
      }
      wadah.addChild(dokumen.createNode(jaring.getName()).setMesh(jaring).setSkin(node.getSkin()));
    }
    console.log(`${nama}: ${hasil} segitiga`);
  }
  for (const node of buatPerlengkapan(dokumen, bagian, bagian[0]!.getSkin()!)) adegan.addChild(node);
  for (const node of bagian) node.dispose();
}

function salin(dokumen: Document, asal: Primitive): Primitive {
  const salinan = dokumen.createPrimitive().setMaterial(asal.getMaterial()).setMode(asal.getMode());
  salinan.setIndices(asal.getIndices()!.clone());
  for (const nama of asal.listSemantics()) salinan.setAttribute(nama, asal.getAttribute(nama)!.clone());
  return salinan;
}

function segitiga(primitif: Primitive): number {
  return primitif.getIndices()!.getCount() / 3;
}
