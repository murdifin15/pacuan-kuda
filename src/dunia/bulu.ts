import { Color, type MeshStandardMaterial, type Object3D, SkinnedMesh } from "three";

type Bulu = {
  badan: Color;
  /** Tambahan cahaya untuk bagian yang asalnya hitam: surai, ekor, dan kaki. */
  gelap?: Color;
  /** Pengali irama dan ukuran tubuh, supaya keenam kuda tidak tampak kembar. */
  irama: number;
  ukuran: number;
};

/** Bulu tiap nomor. Nomor 4, kuda pemain, memakai warna asli modelnya. */
export const BULU: Record<number, Bulu | undefined> = {
  1: { badan: new Color("#241f1d"), irama: 0.97, ukuran: 1.02 }, // hitam
  2: { badan: new Color("#a9a8a4"), gelap: new Color("#2e2f31"), irama: 1.03, ukuran: 0.99 }, // abu-abu
  3: { badan: new Color("#4a2c1c"), irama: 0.98, ukuran: 1.025 }, // cokelat tua
  5: { badan: new Color("#a4592c"), gelap: new Color("#5d2f18"), irama: 1.04, ukuran: 0.98 }, // cokelat terang
  6: { badan: new Color("#c9a674"), irama: 1.01, ukuran: 1.0 }, // krem dengan kaki hitam
};

/**
 * Mengganti warna bulu tanpa gambar baru. Hanya bagian yang cokelat merah yang diganti,
 * jadi bercak putih di dahi dan kaki, serta lekuk ototnya, tetap seperti aslinya.
 */
export function warnaiBulu(tubuh: Object3D, { badan, gelap }: Bulu): void {
  const pengganti = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  tubuh.traverse((bagian) => {
    if (!(bagian instanceof SkinnedMesh)) return;
    const asal = bagian.material as MeshStandardMaterial;
    if (asal.name !== "Body" && asal.name !== "Head") return;
    let bahan = pengganti.get(asal);
    if (!bahan) {
      bahan = asal.clone();
      bahan.onBeforeCompile = (shader) => {
        shader.uniforms.badan = { value: badan };
        shader.uniforms.gelap = { value: gelap ?? new Color(0, 0, 0) };
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform vec3 badan, gelap;")
          .replace("#include <map_fragment>", `#include <map_fragment>
            float merah = diffuseColor.r;
            float jenuh = (merah - diffuseColor.b) / max(merah, 0.004);
            float putih = 1.0 - smoothstep(0.3, 0.6, jenuh);
            float bulu = smoothstep(0.012, 0.075, merah) * (1.0 - putih);
            float gelapnya = (1.0 - smoothstep(0.012, 0.075, merah));
            vec3 lapis = badan * pow(merah / 0.16, 0.75);
            diffuseColor.rgb = mix(diffuseColor.rgb, lapis, bulu) + gelap * gelapnya * 0.8;`);
      };
      pengganti.set(asal, bahan);
    }
    bagian.material = bahan;
  });
}
