import {
  Color,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  MathUtils,
  Mesh,
  OctahedronGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import type { KeadaanKuda } from "../balapan/kuda.ts";
import { buatAcak } from "../acak.ts";
import { kukuMendarat } from "../suara/langkah.ts";
import type { Kuda } from "./kuda.ts";

const PER_KUDA = 64;
const KUKU = ["LeftFoot_End", "RightFoot_End", "LeftHand_End", "RightHand_End"];
const RUMPUT = [new Color("#6d8c34"), new Color("#a3b85a")] as const;
const TANAH = [new Color("#48341f"), new Color("#6f5434")] as const;
/** Angka tiap keping: letak awal dan saat terlempar, arah dan putaran, ukuran, lalu warna. */
const ANGKA = 14;

/** Banyaknya keping dari satu kuku. Berjalan pelan tidak mencungkil rumput. */
export function banyakSerpihan(laju: number, memacu: boolean): number {
  return laju < 5 ? 0 : Math.round(MathUtils.mapLinear(Math.min(laju, 18), 5, 18, 2, 8)) + (memacu ? 4 : 0);
}

/**
 * Rumput dan tanah yang tercungkil kuku kuda, lalu terlempar ke belakang.
 * Tiap keping dikirim ke kartu grafis sekali saja, saat kukunya mendarat. Lintasan jatuhnya dihitung
 * di shader. Mengirim letak semua keping di setiap gambar membuat gerakannya tersendat.
 */
export class Serpihan {
  readonly wujud: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  readonly #isi: InstancedInterleavedBuffer;
  readonly #jumlah: number;
  readonly #fase: number[];
  readonly #acak = buatAcak(91);
  readonly #waktu = { value: 0 };
  #berikut = 0;

  constructor(jumlahKuda: number) {
    this.#jumlah = jumlahKuda * PER_KUDA;
    this.#fase = Array.from({ length: jumlahKuda }, () => 0);
    this.#isi = new InstancedInterleavedBuffer(new Float32Array(this.#jumlah * ANGKA), ANGKA);
    this.#isi.setUsage(DynamicDrawUsage);

    const bentuk = new InstancedBufferGeometry();
    bentuk.setAttribute("position", new OctahedronGeometry(1).getAttribute("position"));
    bentuk.instanceCount = this.#jumlah;
    bentuk.setAttribute("awal", new InterleavedBufferAttribute(this.#isi, 4, 0));
    bentuk.setAttribute("lempar", new InterleavedBufferAttribute(this.#isi, 4, 4));
    bentuk.setAttribute("ukuran", new InterleavedBufferAttribute(this.#isi, 3, 8));
    bentuk.setAttribute("rona", new InterleavedBufferAttribute(this.#isi, 3, 11));
    const bahan = new ShaderMaterial({
      uniforms: { waktu: this.#waktu },
      vertexShader: `
        attribute vec4 awal, lempar;
        attribute vec3 ukuran, rona;
        uniform float waktu;
        varying vec3 warna;
        void main() {
          float usia = waktu - awal.w;
          float jatuh = (lempar.y + sqrt(lempar.y * lempar.y + 0.49)) / 9.8;
          float t = min(usia, jatuh);
          // Setelah jatuh, menghilang di antara rumput.
          float sisa = usia < 0.0 ? 0.0 : clamp(1.0 - (usia - jatuh) * 3.0, 0.0, 1.0);
          float a = lempar.w * t, b = lempar.w * 0.7 * t + awal.x;
          vec3 titik = position * ukuran * sisa;
          titik.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * titik.yz;
          titik.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * titik.xz;
          // Sisi atasnya terang dan bawahnya gelap. Cukup untuk benda sekecil ini, tanpa menghitung cahaya.
          warna = rona * (0.95 + 0.4 * position.y);
          titik += awal.xyz + lempar.xyz * t - vec3(0.0, 4.9 * t * t, 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(titik, 1.0);
        }`,
      fragmentShader: `
        varying vec3 warna;
        void main() {
          gl_FragColor = vec4(warna, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.wujud = new Mesh(bentuk, bahan);
    this.wujud.frustumCulled = false;
    this.bersihkan();
  }

  /** Dipanggil untuk tiap kuda yang terlihat, setelah tubuhnya digerakkan. */
  lemparkan(ke: number, kuda: Kuda, keadaan: KeadaanKuda, arahHadap: number): void {
    const { langkah } = kuda;
    const mendarat = kukuMendarat(this.#fase[ke]!, langkah).length;
    this.#fase[ke] = langkah.fase;
    const banyak = banyakSerpihan(keadaan.laju, keadaan.memacu);
    if (mendarat === 0 || banyak === 0) return;

    // Kuku yang sedang menapak adalah yang paling rendah.
    kuku.set(0, Infinity, 0);
    for (const nama of KUKU) {
      titik.setFromMatrixPosition(kuda.tulang(nama).matrixWorld);
      if (titik.y < kuku.y) kuku.copy(titik);
    }
    const acak = this.#acak;
    const [s, k] = [Math.sin(arahHadap), Math.cos(arahHadap)];
    // Jalur dalam sering terinjak, jadi yang terlempar lebih banyak tanahnya.
    const bertanah = 0.22 + 0.5 * Math.exp(-(((keadaan.geser - 0.9) / 1.5) ** 2));
    for (let i = 0; i < banyak * mendarat; i++) {
      const tanah = acak() < bertanah;
      const belakang = 0.6 + acak() * 0.17 * keadaan.laju;
      const samping = (acak() - 0.5) * 2.4;
      const besar = 0.7 + acak() * 0.9;
      const [gelap, terang] = tanah ? TANAH : RUMPUT;
      warna.lerpColors(gelap, terang, acak());
      this.#isi.set([
        kuku.x + (acak() - 0.5) * 0.12, 0.04, kuku.z + (acak() - 0.5) * 0.12, this.#waktu.value,
        k * samping - s * belakang, 1.4 + acak() ** 1.5 * 0.22 * keadaan.laju, -s * samping - k * belakang, acak() * 24 - 12,
        ...(tanah ? [0.024 * besar, 0.015 * besar, 0.021 * besar] : [0.009, 0.009, 0.075 * besar]),
        warna.r, warna.g, warna.b,
      ], this.#berikut * ANGKA);
      this.#isi.addUpdateRange(this.#berikut * ANGKA, ANGKA);
      this.#berikut = (this.#berikut + 1) % this.#jumlah;
    }
    this.#isi.needsUpdate = true;
  }

  perbarui(dt: number): void {
    this.#waktu.value += dt;
  }

  bersihkan(): void {
    for (let i = 0; i < this.#jumlah; i++) this.#isi.array[i * ANGKA + 3] = -1000;
    this.#isi.addUpdateRange(0, this.#isi.array.length);
    this.#isi.needsUpdate = true;
  }
}

const kuku = new Vector3();
const titik = new Vector3();
const warna = new Color();
