import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Sphere,
  type Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { letakDi, PAGAR_DALAM, PAGAR_LUAR, PANJANG } from "../balapan/lintasan.ts";
import { buatAcak } from "../acak.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { BAMBU, batang, gambarKayu, KAPUR, KAYU, papan } from "./kayu.ts";
import { tembusPandang } from "./tembus.ts";

const RUAS = 2.5; // jarak antartiang
const KELOMPOK = 40; // tiang per kelompok, supaya yang di luar pandangan tidak digambar

/**
 * Pagar kampung di kedua sisi, beserta bayangannya di rumput. Di dalam dua palang dengan papan bercat putih,
 * di luar empat batang bambu bersusun, supaya penonton tidak menerobos.
 */
export class Pagar {
  readonly wujud = new Group();
  readonly #bagian: { pusat: Vector3; pagar: InstancedMesh; bayangan: InstancedMesh }[] = [];

  constructor() {
    const kayu = tidakRata(new MeshStandardMaterial({ map: gambarKayu(), vertexColors: true, roughness: 0.92 }));
    const acak = buatAcak(37);
    const rona = new Color();
    const gelap = tidakRata(new MeshBasicMaterial({
      color: new Color("#201c12"),
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    // Bayangan dibuat dengan "memipihkan" pagar ke tanah searah sinar matahari.
    const [mx, my, mz] = ARAH_MATAHARI;
    const pipih = new Matrix4().set(1, -mx / my, 0, 0, 0, 0, 0, 0.012, 0, -mz / my, 1, 0, 0, 0, 0, 1);

    for (const [geser, bentuk, balik] of [[PAGAR_DALAM, ruasDalam(), false], [PAGAR_LUAR, ruasLuar(), true]] as const) {
      const jumlah = Math.round(PANJANG / RUAS);
      const penanda = new Object3D();
      for (let awal = 0; awal < jumlah; awal += KELOMPOK) {
        const isi = Math.min(KELOMPOK, jumlah - awal);
        const pagar = new InstancedMesh(bentuk, kayu, isi);
        for (let i = 0; i < isi; i++) {
          const a = letakDi((awal + i) * RUAS, geser);
          const b = letakDi((awal + i + 1) * RUAS, geser);
          penanda.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
          penanda.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + (balik ? Math.PI : 0);
          penanda.scale.set(1, 1, (Math.hypot(b.x - a.x, b.z - a.z) / RUAS) * 1.01);
          penanda.updateMatrix();
          pagar.setMatrixAt(i, penanda.matrix);
          const terang = 0.78 + acak() * 0.34;
          pagar.setColorAt(i, rona.setRGB(terang, terang * (0.97 + acak() * 0.05), terang * (0.92 + acak() * 0.1)));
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

/** Satu tiang dan palang sampai tiang berikutnya. +X ke luar jalur, jadi tiangnya tidak menonjol ke lintasan. */
function ruasDalam(): BufferGeometry {
  return gabung([
    tiang(0.09, 1.28),
    papan([0.035, 0.15, RUAS + 0.3], [0, 1.1, 0], KAPUR),
    palang(0.01, 0.62, 0.04, BAMBU),
  ]);
}

function ruasLuar(): BufferGeometry {
  return gabung([
    tiang(0.12, 1.5),
    palang(0, 0.34, 0.04, KAYU),
    palang(0.02, 0.66, 0.045, BAMBU),
    palang(0, 0.96, 0.04, "#a8946f"),
    palang(0.02, 1.25, 0.05, BAMBU),
  ]);
}

function tiang(x: number, tinggi: number): BufferGeometry {
  return batang([x, -0.1, -RUAS / 2], [x, tinggi, -RUAS / 2], [0.075, 0.06], KAYU, "kayu", 7, true);
}

/** Sedikit lebih panjang daripada jarak antartiang, jadi ujungnya saling menumpuk seperti pagar bambu asli. */
function palang(x: number, y: number, jari: number, warna: string): BufferGeometry {
  const ujung = RUAS / 2 + 0.22;
  return batang([x, y - 0.012, -ujung], [x, y + 0.012, ujung], [jari * 1.08, jari * 0.9], warna, warna === KAYU ? "kayu" : "bambu");
}

/** Tiap batang diberi nomor, supaya shader bisa menggesernya sendiri-sendiri. Tiangnya nomor 0. */
function gabung(isi: BufferGeometry[]): BufferGeometry {
  isi.forEach((satu, i) => {
    satu.setAttribute("batang", new BufferAttribute(new Float32Array(satu.getAttribute("position").count).fill(i), 1));
  });
  return mergeGeometries(isi);
}

/** Tiang yang miring dan palang yang naik turun. Semua ruas memakai satu bentuk, tetapi tidak ada yang kembar. */
function tidakRata<B extends Material>(bahan: B): B {
  bahan.onBeforeCompile = (shader) => {
    tembusPandang(shader);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float batang;
        vec3 undi(float benih) {
          vec2 asal = fract(instanceMatrix[3].xz * 0.1371) * 61.0 + benih * 7.31;
          return fract(sin(vec3(dot(asal, vec2(12.98, 78.23)), dot(asal, vec2(39.34, 11.13)), dot(asal, vec2(73.15, 52.23)))) * 437.58);
        }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec3 untung = undi(batang) - 0.5;
        if (batang < 0.5) {
          transformed.y *= 1.0 + untung.x * 0.16;
          transformed.xz += transformed.y * untung.yz * vec2(0.07, 0.12);
        } else {
          transformed.y += untung.x * 0.09 + transformed.z * untung.y * 0.045;
          transformed.x += untung.z * 0.03;
        }`);
  };
  return bahan;
}
