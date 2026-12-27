// Menyiapkan kuda dan joki untuk game dari hasil alat/blender/ekspor.py: memasang gambar
// warnanya, menambah penanda tali kendali, lalu memampatkan semuanya.
// Dijalankan lewat: npm run olah-model
import { stat } from "node:fs/promises";
import path from "node:path";
import { type Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, resample, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { Matrix4, Vector3 } from "three";

const ASET = path.join(import.meta.dirname, "..", "aset");
const MENTAH = path.join(ASET, "asli", "mentah");

/** Kasar atau mengilapnya tiap bahan. Namanya berasal dari ekspor.py. */
const KASAR: Record<string, number> = { Bulu: 0.46, Rambut: 0.5, Mata: 0.12, Kulit: 0.5, Kain: 0.8, Seragam: 0.36, Tubuh: 0.7 };

/** Letak besi kekang di kedua sisi mulut saat kuda berdiri tegak. Tali kendali dan uap napas memakainya. */
const KEKANG = new Vector3(0.088, 1.4425, 1.2388);

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

for (const nama of ["kuda", "joki"]) {
  const dokumen = await io.read(path.join(MENTAH, `${nama}-mentah.glb`));
  await pasangBahan(dokumen);
  susunTingkat(dokumen);
  if (nama === "kuda") tambahPenanda(dokumen);
  await dokumen.transform(
    resample(),
    weld(),
    // Penanda tali kendali baru dipakai saat game berjalan.
    prune({ keepAttributes: true, keepLeaves: true }),
    dedup(),
    // Volume "scene" membuat semua bagian tetap memakai satu kerangka tulang.
    meshopt({ encoder: MeshoptEncoder, level: "medium", quantizationVolume: "scene" }),
  );
  const tujuan = path.join(ASET, "olahan", `${nama}.glb`);
  await io.write(tujuan, dokumen);
  for (const jaring of dokumen.getRoot().listMeshes()) {
    console.log(`  ${jaring.getName()}: ${jaring.listPrimitives().reduce((n, p) => n + p.getIndices()!.getCount() / 3, 0)} segitiga`);
  }
  console.log(`${nama}.glb ${((await stat(tujuan)).size / 1024).toFixed(0)} KB`);
}

async function pasangBahan(dokumen: Document) {
  for (const bahan of dokumen.getRoot().listMaterials()) {
    const nama = bahan.getName().replace(/_g$/, "");
    bahan.setName(nama).setAlphaMode("OPAQUE").setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0);
    bahan.setRoughnessFactor(KASAR[nama.split("-")[0]!]!).setDoubleSided(false);
    const gambar = nama.toLowerCase();
    if (!["bulu-dekat", "bulu-sedang", "tubuh-dekat"].includes(gambar)) continue;
    const { data, info } = await sharp(path.join(MENTAH, `${gambar}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let isi = sharp(data, { raw: info });
    if (gambar.startsWith("bulu")) {
      // Letak kaki disimpan di bagian tembus pandang gambar, untuk kuda yang kakinya hitam. Lihat src/dunia/bulu.ts
      const { width, height } = info;
      const kaki = await sharp(path.join(MENTAH, `${gambar.replace("bulu", "kaki")}.png`))
        .resize(width, height).extractChannel(0).linear(-0.5, 255).raw().toBuffer();
      isi = isi.joinChannel(kaki, { raw: { width, height, channels: 1 } });
    }
    const jadi = await isi.webp({ quality: 88, alphaQuality: 90, smartSubsample: true }).toBuffer();
    console.log(`  ${gambar}: ${(jadi.length / 1024).toFixed(0)} KB`);
    bahan.setBaseColorTexture(dokumen.createTexture(gambar).setImage(new Uint8Array(jadi)).setMimeType("image/webp"));
  }
  dokumen.createExtension(EXTTextureWebP).setRequired(true);
}

/** Blender menulis tiap benda sebagai "tingkat.bagian". Di sini benda setingkat dikumpulkan dalam satu wadah. */
function susunTingkat(dokumen: Document) {
  const akar = dokumen.getRoot();
  const adegan = akar.listScenes()[0]!;
  for (const node of akar.listNodes().filter((n) => n.getMesh())) {
    const [tingkat, bagian] = node.getName().split(".") as [string, string];
    const nama = tingkat.replace("-joki", "");
    let wadah = akar.listNodes().find((n) => n.getName() === nama && !n.getMesh());
    if (!wadah) adegan.addChild((wadah = dokumen.createNode(nama)));
    node.setName(`${nama}_${bagian}`);
    node.getParentNode()?.removeChild(node);
    wadah.addChild(node);
  }
}

function tambahPenanda(dokumen: Document) {
  const kepala = dokumen.getRoot().listNodes().find((n) => n.getName() === "Head")!;
  const kebalikan = new Matrix4().fromArray(kepala.getWorldMatrix()).invert();
  for (const [nama, tanda] of [["kekang_kiri", 1], ["kekang_kanan", -1]] as const) {
    const letak = new Vector3(KEKANG.x * tanda, KEKANG.y, KEKANG.z).applyMatrix4(kebalikan);
    kepala.addChild(dokumen.createNode(nama).setTranslation([letak.x, letak.y, letak.z]));
  }
}
