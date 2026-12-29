// Gerbang mulai, garis finis, tiang jarak, dan bendera.
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { letakDi, PAGAR_DALAM, PAGAR_LUAR, PANJANG } from "../balapan/lintasan.ts";
import { WARNA_NOMOR } from "./kain.ts";
import { tembusPandang } from "./tembus.ts";

const L = 1024;
const TANAH = "#8b5e3f";
const PINUS = "#1b322e";
const KABUT = "#dce5e3";
type Kotak = [x: number, y: number, lebar: number, tinggi: number];
const POLOS: Kotak = [500, 980, 8, 8];
const TULISAN_FINIS: Kotak = [0, 0, 1024, 170];

/** Letak kuda di gerbang, dari jalur dalam ke luar. */
export const GESER_GERBANG = [0.5, 2.15, 3.8, 5.45, 7.1, 8.75] as const;
const LEBAR_PETAK = 1.65;

/** Kumpulan bentuk berwarna yang digabung menjadi satu benda. */
class Rakitan {
  readonly #isi: BufferGeometry[] = [];

  tambah(bentuk: BufferGeometry, warna: string, [x, y, w, h]: Kotak = POLOS): this {
    const { r, g, b } = new Color(warna);
    const jumlah = bentuk.getAttribute("position").count;
    const isi = new Float32Array(jumlah * 3);
    for (let i = 0; i < jumlah; i++) isi.set([r, g, b], i * 3);
    bentuk.setAttribute("color", new BufferAttribute(isi, 3));
    const uv = bentuk.getAttribute("uv");
    for (let i = 0; i < jumlah; i++) {
      uv.setXY(i, (x + uv.getX(i) * w) / L, 1 - (y + (1 - uv.getY(i)) * h) / L);
    }
    this.#isi.push(bentuk);
    return this;
  }

  kotak(warna: string, w: number, h: number, d: number, x: number, y: number, z: number): this {
    return this.tambah(new BoxGeometry(w, h, d).translate(x, y, z), warna);
  }

  gabung(): BufferGeometry {
    return mergeGeometries(this.#isi);
  }
}

export class Bangunan {
  readonly wujud = new Group();
  readonly #gerbang = new Group();
  readonly #finis = new Group();
  readonly #pintu: InstancedMesh;
  readonly #waktu = { value: 0 };
  readonly #engsel = new Object3D();
  readonly #tulisan = gambarTulisan();
  #bukaan = -1;

  constructor() {
    const bahan = new MeshStandardMaterial({ map: this.#tulisan, vertexColors: true, roughness: 0.7 });
    bahan.onBeforeCompile = tembusPandang;
    const garis = new Mesh(new PlaneGeometry(PAGAR_LUAR - PAGAR_DALAM, 0.32).rotateX(-Math.PI / 2), new MeshStandardMaterial({
      color: "#eef0e8",
      roughness: 1,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    garis.receiveShadow = true;
    tempatkan(garis, 0, (PAGAR_DALAM + PAGAR_LUAR) / 2);

    const finis = new Mesh(bentukFinis(), bahan);
    tempatkan(finis, 0, (PAGAR_DALAM + PAGAR_LUAR) / 2);

    const tiang = new Group();
    for (let i = 1; i < PANJANG / 200; i++) {
      const satu = new Mesh(bentukTiangJarak(i - 1), bahan);
      tempatkan(satu, i * 200, PAGAR_DALAM - 1.7);
      tiang.add(satu);
    }

    this.#gerbang.add(new Mesh(bentukGerbang(), bahan));
    this.#pintu = new InstancedMesh(
      new Rakitan().kotak(TANAH, LEBAR_PETAK / 2 - 0.05, 1.35, 0.07, LEBAR_PETAK / 4, 1.35, 0).kotak(KABUT, LEBAR_PETAK / 2 - 0.2, 0.18, 0.09, LEBAR_PETAK / 4, 1.7, 0).gabung(),
      bahan,
      GESER_GERBANG.length * 2,
    );
    this.#pintu.instanceMatrix.setUsage(DynamicDrawUsage);
    this.#pintu.frustumCulled = false;
    this.#gerbang.add(this.#pintu);
    for (const satu of this.#gerbang.children) satu.castShadow = satu.receiveShadow = true;
    tempatkan(this.#gerbang, 0, 0);

    this.#finis.add(finis, this.#buatBendera());
    this.wujud.add(garis, this.#finis, tiang, this.#gerbang);
    this.bukaGerbang(0);
  }

  /** Menulis ulang nomor di atas tiap petak gerbang, dari jalur dalam ke luar. */
  nomoriGerbang(nomor: readonly number[]): void {
    tulisNomorGerbang(this.#tulisan.image.getContext("2d")!, nomor);
    this.#tulisan.needsUpdate = true;
  }

  /** 0 tertutup, 1 terbuka penuh. */
  bukaGerbang(bagian: number): void {
    if (bagian === this.#bukaan) return;
    this.#bukaan = bagian;
    GESER_GERBANG.forEach((geser, i) => {
      for (const sisi of [1, -1]) {
        // Tiap pintu berengsel di sekat, lalu terayun ke depan.
        this.#engsel.position.set(-geser - (sisi * LEBAR_PETAK) / 2, 0, 1.75);
        this.#engsel.rotation.y = (sisi > 0 ? 0 : Math.PI) - sisi * bagian * MathUtils.degToRad(100);
        this.#engsel.updateMatrix();
        this.#pintu.setMatrixAt(i * 2 + (sisi > 0 ? 0 : 1), this.#engsel.matrix);
      }
    });
    this.#pintu.instanceMatrix.needsUpdate = true;
  }

  /** Garis mulai dan finis sama, jadi gerbang dan papan finis tampil bergantian. */
  tampilkanGerbang(tampil: boolean): void {
    this.#gerbang.visible = tampil;
    this.#finis.visible = !tampil;
  }

  perbarui(dt: number): void {
    this.#waktu.value += dt;
  }

  #buatBendera(): InstancedMesh {
    const kain = new PlaneGeometry(1.5, 0.95, 8, 1).translate(0.75, 5.0, 0);
    const bahan = new MeshStandardMaterial({ roughness: 0.8, side: 2 });
    bahan.onBeforeCompile = (shader) => {
      shader.uniforms.waktu = this.#waktu;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float waktu;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float fase = waktu * 5.0 + instanceMatrix[3].z * 1.7;
          transformed.z += sin(position.x * 4.5 - fase) * 0.13 * position.x;
          transformed.y -= position.x * position.x * 0.12;`);
    };
    const bendera = new InstancedMesh(kain, bahan, 10);
    const letak = new Object3D();
    for (let i = 0; i < 10; i++) {
      tempatkan(letak, PANJANG - 32 + Math.floor(i / 2) * 8, i % 2 === 0 ? PAGAR_LUAR + 2.2 : PAGAR_DALAM - 2.2);
      letak.rotation.y += 0.5;
      letak.updateMatrix();
      bendera.setMatrixAt(i, letak.matrix);
      bendera.setColorAt(i, new Color(WARNA_NOMOR[(Math.floor(i / 2) % 6) + 1]!.kain));
    }
    bendera.frustumCulled = false;
    return bendera;
  }
}

function tempatkan(benda: Object3D, jarak: number, geser: number): void {
  const { x, z, arah } = letakDi(jarak, geser);
  benda.position.set(x, 0, z);
  benda.rotation.y = arah;
}

function bentukFinis(): BufferGeometry {
  const setengah = (PAGAR_LUAR - PAGAR_DALAM) / 2 + 0.9;
  const rakitan = new Rakitan();
  for (const sisi of [1, -1]) {
    rakitan.kotak("#f4f5f1", 0.24, 6.6, 0.24, sisi * setengah, 3.3, 0);
    rakitan.kotak(PINUS, 0.5, 0.5, 0.5, sisi * setengah, 0.25, 0);
    // Tiang bendera dekat finis
    for (let i = 0; i < 5; i++) {
      rakitan.tambah(new CylinderGeometry(0.035, 0.045, 5.6, 6).translate(sisi * (setengah + 1.3), 2.8, -32 + i * 8), "#e8eae4");
    }
  }
  rakitan.kotak(PINUS, setengah * 2, 1.8, 0.14, 0, 5.7, 0);
  // Tulisan di sisi yang menghadap kuda datang, dan di baliknya
  rakitan.tambah(new PlaneGeometry(10.6, 1.76).rotateY(Math.PI).translate(0, 5.7, -0.09), "#ffffff", TULISAN_FINIS);
  rakitan.tambah(new PlaneGeometry(10.6, 1.76).translate(0, 5.7, 0.09), "#ffffff", TULISAN_FINIS);
  return rakitan.gabung();
}

function bentukTiangJarak(ke: number): BufferGeometry {
  return new Rakitan()
    .kotak("#f4f5f1", 0.13, 2.9, 0.13, 0, 1.45, 0)
    .kotak(PINUS, 0.14, 0.4, 0.14, 0, 0.9, 0)
    .kotak(PINUS, 1.7, 0.96, 0.07, 0, 2.95, -0.11)
    .tambah(new PlaneGeometry(1.6, 0.86).rotateY(Math.PI).translate(0, 2.95, -0.15), "#ffffff", [ke * 204, 180, 200, 108])
    .gabung();
}

/** Titik nol di garis ukur, jadi letak tiap petak langsung mengikuti gesernya. */
function bentukGerbang(): BufferGeometry {
  const rakitan = new Rakitan();
  const kiri = GESER_GERBANG[0] - LEBAR_PETAK / 2;
  const kanan = GESER_GERBANG[5] + LEBAR_PETAK / 2;
  const tengah = -(kiri + kanan) / 2;
  const lebar = kanan - kiri;
  for (let i = 0; i <= GESER_GERBANG.length; i++) {
    const x = -(kiri + i * LEBAR_PETAK);
    rakitan.kotak(TANAH, 0.1, 1.15, 3.1, x, 1.3, 0.1); // sekat berbantal
    rakitan.kotak("#6d4830", 0.13, 0.1, 3.2, x, 1.92, 0.1);
    for (const z of [1.7, -1.5]) rakitan.kotak(PINUS, 0.09, 2.95, 0.09, x, 1.475, z);
  }
  rakitan.kotak(PINUS, lebar + 0.2, 0.42, 0.12, tengah, 3.1, 1.7);
  rakitan.kotak(PINUS, lebar + 0.2, 0.46, 0.12, tengah, 3.1, -1.5);
  rakitan.kotak(PINUS, 0.1, 0.1, 3.2, -kiri, 2.95, 0.1).kotak(PINUS, 0.1, 0.1, 3.2, -kanan, 2.95, 0.1);
  GESER_GERBANG.forEach((geser, i) => {
    const uv: Kotak = [i * 164, 300, 160, 160];
    rakitan.tambah(new PlaneGeometry(0.42, 0.42).rotateY(Math.PI).translate(-geser, 3.1, -1.57), "#ffffff", uv);
    rakitan.tambah(new PlaneGeometry(0.42, 0.42).translate(-geser, 3.1, 1.77), "#ffffff", uv);
  });
  return rakitan.gabung();
}

function tulisNomorGerbang(kuas: CanvasRenderingContext2D, nomor: readonly number[]): void {
  kuas.font = "800 124px 'Archivo Variable', sans-serif";
  nomor.forEach((satu, i) => {
    const { kain, angka } = WARNA_NOMOR[satu]!;
    kuas.fillStyle = kain;
    kuas.fillRect(i * 164, 300, 160, 160);
    kuas.fillStyle = angka;
    kuas.fillText(String(satu), i * 164 + 80, 388);
  });
}

function gambarTulisan(): CanvasTexture<HTMLCanvasElement> {
  const kertas = document.createElement("canvas");
  kertas.width = kertas.height = L;
  const kuas = kertas.getContext("2d")!;
  kuas.fillStyle = "#ffffff";
  kuas.fillRect(0, 0, L, L);
  kuas.textAlign = "center";
  kuas.textBaseline = "middle";

  const [, , w, h] = TULISAN_FINIS;
  kuas.fillStyle = PINUS;
  kuas.fillRect(0, 0, w, h);
  kuas.fillStyle = KABUT;
  kuas.font = "800 158px 'Archivo Variable', sans-serif";
  kuas.letterSpacing = "60px";
  kuas.fillText("FINIS", w / 2 + 30, h / 2 + 9);
  kuas.letterSpacing = "0px";

  for (let i = 0; i < 5; i++) {
    kuas.fillStyle = "#f4f5f1";
    kuas.fillRect(i * 204, 180, 200, 108);
    kuas.fillStyle = PINUS;
    kuas.font = "800 78px 'Archivo Variable', sans-serif";
    kuas.fillText(String((i + 1) * 200), i * 204 + 100, 238);
  }
  tulisNomorGerbang(kuas, [1, 2, 3, 4, 5, 6]);
  const gambar = new CanvasTexture(kertas);
  gambar.colorSpace = SRGBColorSpace;
  gambar.anisotropy = 8;
  return gambar;
}
