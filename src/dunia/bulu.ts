import { Color, type MeshStandardMaterial, type Object3D, SkinnedMesh } from "three";

type Bulu = {
  /** Warna bulu di tempat gelap, di badan, dan di otot yang mengilap. */
  badan: [tua: Color, tengah: Color, kilau: Color];
  /** Surai dan ekor: pangkal lalu ujungnya. */
  rambut: [Color, Color];
  /** Warna kaki bila tidak berkaus putih. */
  kaki?: Color;
  /** Pengali irama dan ukuran tubuh, supaya keenam kuda tidak tampak kembar. */
  irama: number;
  ukuran: number;
};

const warna = <T extends string[]>(...isi: T) => isi.map((satu) => new Color(satu)) as { [K in keyof T]: Color };

/** Bulu tiap nomor. Nomor 4, kuda pemain, memakai warna asli modelnya: cokelat keemasan berkaus putih. */
export const BULU: Record<number, Bulu | undefined> = {
  // hitam
  1: { badan: warna("#0d0b0b", "#211c1b", "#463c38"), rambut: warna("#0a0808", "#241e1c"), irama: 0.97, ukuran: 1.02 },
  // abu-abu
  2: { badan: warna("#6c6e72", "#a5a6a6", "#d3d2cd"), rambut: warna("#3a3b3f", "#7d7e80"), kaki: new Color("#3b3c40"), irama: 1.03, ukuran: 0.99 },
  // cokelat tua dengan kaki dan surai hitam
  3: { badan: warna("#24120a", "#4d2915", "#7d4a2a"), rambut: warna("#0f0a08", "#2a1b14"), kaki: new Color("#17100d"), irama: 0.98, ukuran: 1.025 },
  // keemasan dengan surai putih gading
  5: { badan: warna("#8a5a24", "#c08a42", "#e3b871"), rambut: warna("#b9a27c", "#efe3c8"), irama: 1.04, ukuran: 0.98 },
  // krem dengan kaki dan surai hitam
  6: { badan: warna("#8f7750", "#c6ab7c", "#e6d3aa"), rambut: warna("#15110f", "#3a2f29"), kaki: new Color("#1f1916"), irama: 1.01, ukuran: 1.0 },
};

const AWAL = "uniform vec3 tua, tengah, kilau, kaki; uniform float kakiPolos;";
const BADAN = `
  // Tiap titik dianggap campuran bulu jenuh dan putih. Putihnya dipisahkan dulu, supaya tepi
  // belang di dahi dan kaki berbaur ke warna baru, bukan menyisakan garis kemerahan.
  vec3 putih = vec3(1.0, 0.95, 0.88) * clamp((diffuseColor.b - 0.12 * diffuseColor.r) / 0.76, 0.0, 1.0);
  float merah = max(diffuseColor.r - putih.r, 0.0);
  vec3 lapis = mix(mix(tua, tengah, clamp((merah - 0.17) / 0.2, 0.0, 1.0)), kilau, clamp((merah - 0.37) / 0.28, 0.0, 1.0));
  diffuseColor.rgb = putih + lapis * min(1.0, merah / 0.17);
  // Letak kaki disimpan di alfa, lihat alat/olah-model.ts
  diffuseColor.rgb = mix(diffuseColor.rgb, kaki, kakiPolos * clamp((1.0 - diffuseColor.a) * 2.0, 0.0, 1.0));`;
/**
 * Keringat. Muncul lebih dulu di leher, bahu, dan pinggang, lalu melebar. Bulu basah lebih gelap dan mengilap.
 * Letaknya memakai koordinat model: y dari kuku ke telinga dan z dari ekor ke moncong, sekitar -1 sampai 1.
 */
const LUAS_BASAH = `
  float bercak = 0.5 + 0.25 * sin(tempat.y * 19.0 + tempat.z * 7.0) + 0.25 * sin(tempat.z * 23.0 - tempat.y * 11.0 + tempat.x * 9.0);
  float mudah = exp(-pow((tempat.z - 0.42) * 2.6, 2.0)) + 0.7 * exp(-pow((tempat.z + 0.38) * 3.4, 2.0));
  float kena = basah * smoothstep(-0.45, 0.0, tempat.y) * smoothstep(0.0, 0.35, basah * 1.5 - 1.0 + 0.55 * mudah + 0.45 * bercak);
  diffuseColor.rgb *= 1.0 - 0.34 * kena;`;
const RAMBUT = `
  diffuseColor.rgb = mix(tua, tengah, clamp((diffuseColor.r - 0.12) / 0.3, 0.0, 1.0)) * min(1.0, 0.35 + diffuseColor.r / 0.2);`;

/**
 * Mengganti warna bulu tanpa gambar baru, jadi lekuk otot dan bercaknya tetap seperti modelnya.
 * Tanpa `bulu`, warna aslinya dipakai. Hasilnya pengatur keringat kuda itu: 0 kering, 1 basah.
 */
export function warnaiBulu(tubuh: Object3D, bulu: Bulu | undefined): { value: number } {
  const basah = { value: 0 };
  const pengganti = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  tubuh.traverse((bagian) => {
    if (!(bagian instanceof SkinnedMesh)) return;
    const asal = bagian.material as MeshStandardMaterial;
    const berambut = asal.name === "Rambut";
    if (!berambut && !asal.name.startsWith("Bulu")) return;
    if (berambut && !bulu) return;
    let bahan = pengganti.get(asal);
    if (!bahan) {
      bahan = asal.clone();
      bahan.onBeforeCompile = (shader) => {
        let warnanya = "";
        if (bulu) {
          const { badan, rambut, kaki } = bulu;
          const [tua, tengah] = berambut ? rambut : badan;
          Object.assign(shader.uniforms, {
            tua: { value: tua }, tengah: { value: tengah }, kilau: { value: badan[2] },
            kaki: { value: kaki ?? badan[0] }, kakiPolos: { value: kaki ? 1 : 0 },
          });
          shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${AWAL}`);
          warnanya = berambut ? RAMBUT : BADAN;
        }
        if (!berambut) {
          shader.uniforms.basah = basah;
          warnanya += LUAS_BASAH;
          shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nvarying vec3 tempat;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\ntempat = position;");
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec3 tempat;\nuniform float basah;")
            .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.25, kena);");
        }
        shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${warnanya}`);
      };
      bahan.customProgramCacheKey = () => (berambut ? "rambut" : bulu ? "bulu" : "bulu-asli");
      pengganti.set(asal, bahan);
    }
    bagian.material = bahan;
  });
  return basah;
}
