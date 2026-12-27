import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Sphere,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { letakDi, PAGAR_DALAM, PAGAR_LUAR, PANJANG } from "../balapan/lintasan.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";

const TINGGI = 1.15;
const RUAS = 2.5; // jarak antartiang
const KELOMPOK = 40; // tiang per kelompok, supaya yang di luar pandangan tidak digambar

/** Pagar putih di kedua sisi, beserta bayangannya di rumput. */
export class Pagar {
  readonly wujud = new Group();
  readonly #bagian: { pusat: Vector3; pagar: InstancedMesh; bayangan: InstancedMesh }[] = [];

  constructor() {
    const bentuk = bentukRuas();
    const cat = new MeshStandardMaterial({ color: "#f4f5f1", roughness: 0.45 });
    const gelap = new MeshBasicMaterial({
      color: new Color("#1c2a12"),
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    // Bayangan dibuat dengan "memipihkan" pagar ke tanah searah sinar matahari.
    const [mx, my, mz] = ARAH_MATAHARI;
    const pipih = new Matrix4().set(1, -mx / my, 0, 0, 0, 0, 0, 0.012, 0, -mz / my, 1, 0, 0, 0, 0, 1);

    for (const [geser, balik] of [[PAGAR_DALAM, false], [PAGAR_LUAR, true]] as const) {
      const jumlah = Math.round(PANJANG / RUAS);
      const penanda = new Object3D();
      for (let awal = 0; awal < jumlah; awal += KELOMPOK) {
        const isi = Math.min(KELOMPOK, jumlah - awal);
        const pagar = new InstancedMesh(bentuk, cat, isi);
        for (let i = 0; i < isi; i++) {
          const a = letakDi((awal + i) * RUAS, geser);
          const b = letakDi((awal + i + 1) * RUAS, geser);
          penanda.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
          penanda.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + (balik ? Math.PI : 0);
          penanda.scale.set(1, 1, (Math.hypot(b.x - a.x, b.z - a.z) / RUAS) * 1.01);
          penanda.updateMatrix();
          pagar.setMatrixAt(i, penanda.matrix);
        }
        pagar.computeBoundingSphere();
        const bayangan = new InstancedMesh(bentuk, gelap, isi);
        bayangan.instanceMatrix = pagar.instanceMatrix;
        bayangan.boundingSphere = new Sphere(pagar.boundingSphere!.center.clone(), pagar.boundingSphere!.radius + 3);
        bayangan.matrixAutoUpdate = false;
        bayangan.matrix.copy(pipih);
        this.wujud.add(pagar, bayangan);
        this.#bagian.push({ pusat: pagar.boundingSphere!.center, pagar, bayangan });
      }
    }
  }

  /** Yang sudah tertutup kabut tidak perlu digambar. */
  perbarui(mata: Vector3, denganBayangan: boolean): void {
    for (const { pusat, pagar, bayangan } of this.#bagian) {
      const jauh = pusat.distanceTo(mata);
      pagar.visible = jauh < 400;
      bayangan.visible = denganBayangan && jauh < 140;
    }
  }
}

/** Satu ruas pagar: pipa atas dan tiang miring yang menjauh dari lintasan. +X ke luar jalur. */
function bentukRuas(): BufferGeometry {
  const pipa = new CylinderGeometry(0.055, 0.055, RUAS, 7, 1, true).rotateX(Math.PI / 2).translate(0, TINGGI, 0);
  const batang = (dari: Vector3, ke: Vector3, jari: number) => {
    const arah = ke.clone().sub(dari);
    const putar = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah.clone().normalize());
    return new CylinderGeometry(jari, jari, arah.length(), 5, 1, true)
      .applyQuaternion(putar)
      .translate(...dari.clone().add(ke).multiplyScalar(0.5).toArray());
  };
  const siku = new Vector3(0.42, 0.62, 0);
  return mergeGeometries([
    pipa,
    batang(new Vector3(0, TINGGI, 0), siku, 0.035),
    batang(siku, new Vector3(0.46, 0, 0), 0.04),
    new BoxGeometry(0.16, 0.05, 0.16).translate(0.46, 0.02, 0),
  ]);
}

