import { type Object3D, type Skeleton, SkinnedMesh } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** Pembaca file GLB yang sudah dimampatkan. */
export function buatPemuat(): GLTFLoader {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
}

/** Hasil salinan memberi tiap bagian kerangka sendiri. Satu kerangka cukup dan jauh lebih ringan. */
export function satukanTulang(tubuh: Object3D): void {
  let kerangka: Skeleton | undefined;
  tubuh.traverse((bagian) => {
    if (!(bagian instanceof SkinnedMesh)) return;
    kerangka ??= bagian.skeleton;
    bagian.bind(kerangka, bagian.bindMatrix);
    bagian.castShadow = true;
    bagian.receiveShadow = true;
    bagian.frustumCulled = false; // batasnya dihitung dari pose diam, bukan dari pose berlari
  });
}
