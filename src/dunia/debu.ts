import {
  Color,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type Texture,
  Vector3,
} from "three";
import { buatAcak } from "../acak.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";

const PER_KUDA = 72;
/** Angka tiap kepulan: letak dan saat lahir, arah dan usia, lalu besar, pekat, dan putaran. */
const ANGKA = 11;

/** Seberapa tebal debu dari satu kuku, 0 sampai 1. Berjalan pelan hampir tidak menerbangkan apa-apa. */
export function tebalDebu(laju: number, memacu: boolean): number {
  return Math.min(1, Math.max(0, (laju - 3) / 13)) * (memacu ? 1 : 0.78);
}

/**
 * Debu yang mengepul di belakang kaki kuda, lalu melayang pelan tertiup angin.
 * Sama seperti serpihan, tiap kepulan dikirim ke kartu grafis sekali saja dan geraknya dihitung di sana.
 */
export class Debu {
  readonly wujud: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  readonly #isi: InstancedInterleavedBuffer;
  readonly #jumlah: number;
  readonly #acak = buatAcak(53);
  readonly #waktu = { value: 0 };
  #berikut = 0;

  constructor(jumlahKuda: number, gambar: Texture) {
    this.#jumlah = jumlahKuda * PER_KUDA;
    this.#isi = new InstancedInterleavedBuffer(new Float32Array(this.#jumlah * ANGKA), ANGKA);
    this.#isi.setUsage(DynamicDrawUsage);
    const bidang = new PlaneGeometry(1, 1);
    const bentuk = new InstancedBufferGeometry();
    bentuk.setAttribute("position", bidang.getAttribute("position"));
    bentuk.setAttribute("uv", bidang.getAttribute("uv"));
    bentuk.setIndex(bidang.index);
    bentuk.instanceCount = this.#jumlah;
    bentuk.setAttribute("awal", new InterleavedBufferAttribute(this.#isi, 4, 0));
    bentuk.setAttribute("gerak", new InterleavedBufferAttribute(this.#isi, 4, 4));
    bentuk.setAttribute("rupa", new InterleavedBufferAttribute(this.#isi, 3, 8));
    const bahan = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        waktu: this.#waktu,
        gambar: { value: gambar },
        teduh: { value: new Color("#c4ad88") },
        terang: { value: new Color("#f8e2ba") }, // debu menyala saat dilihat melawan matahari
        matahari: { value: new Vector3(...ARAH_MATAHARI).setY(0).normalize() },
      },
      vertexShader: `
        attribute vec4 awal, gerak;
        attribute vec3 rupa;
        uniform float waktu;
        uniform vec3 matahari, teduh, terang;
        varying vec2 titikGambar;
        varying vec4 warna;
        void main() {
          float usia = waktu - awal.w;
          float t = clamp(usia / gerak.w, 0.0, 1.0);
          float besar = rupa.x * (0.22 + sqrt(t));
          // Terdorong kuat di awal, lalu tertahan udara dan ikut angin.
          vec3 letak = awal.xyz + gerak.xyz * (1.0 - exp(-2.6 * usia)) / 2.6 + vec3(0.55, 0.0, 0.36) * usia * t;
          letak.y = max(letak.y, besar * 0.4); // tidak terpotong tanah
          vec4 mata = viewMatrix * vec4(letak, 1.0);
          float jauh = -mata.z;
          float s = sin(rupa.z + t * 0.6), k = cos(rupa.z + t * 0.6);
          mata.xy += mat2(k, s, -s, k) * position.xy * besar;
          gl_Position = projectionMatrix * mata;
          titikGambar = uv;
          float melawan = max(0.0, dot(normalize(letak.xz - cameraPosition.xz), matahari.xz));
          warna.rgb = mix(teduh, terang, 0.25 + 0.6 * melawan * melawan);
          // Memudar di dekat kamera supaya tidak menutupi layar, dan di kejauhan supaya menyatu dengan kabut.
          warna.a = rupa.y * min(1.0, t * 12.0) * pow(1.0 - t, 1.15) * smoothstep(1.3, 3.4, jauh) * (1.0 - smoothstep(60.0, 220.0, jauh));
          if (usia < 0.0 || t >= 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // sudah hilang, tidak perlu digambar
        }`,
      fragmentShader: `
        uniform sampler2D gambar;
        varying vec2 titikGambar;
        varying vec4 warna;
        void main() {
          gl_FragColor = vec4(warna.rgb, warna.a * texture2D(gambar, titikGambar).a);
          #include <colorspace_fragment>
        }`,
    });
    this.wujud = new Mesh(bentuk, bahan);
    this.wujud.frustumCulled = false;
    this.wujud.renderOrder = 4; // setelah pohon, sebelum uap napas
    this.bersihkan();
  }

  /** Dipanggil saat sebuah kuku mendarat di `titik`. `banyak` adalah jumlah kepulannya. */
  kepulkan(titik: Vector3, arahHadap: number, laju: number, memacu: boolean, banyak: number): void {
    const tebal = tebalDebu(laju, memacu);
    if (tebal === 0) return;
    const acak = this.#acak;
    const [s, k] = [Math.sin(arahHadap), Math.cos(arahHadap)];
    for (let i = 0; i < banyak; i++) {
      // Masih terbawa sedikit ke depan oleh kuda, lalu tertinggal di belakangnya.
      const maju = laju * (0.05 + acak() * 0.16);
      const samping = (acak() - 0.5) * 2.2;
      this.#isi.set([
        titik.x + (acak() - 0.5) * 0.3, 0.05, titik.z + (acak() - 0.5) * 0.3, this.#waktu.value,
        s * maju + k * samping, 0.5 + acak() * 1.1 * tebal, k * maju - s * samping, 0.9 + acak() * 1.5,
        (1.1 + acak() * 1.4) * (0.6 + 0.4 * tebal), (0.55 + acak() * 0.4) * tebal, acak() * 6.28,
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
    for (let i = 0; i < this.#jumlah; i++) {
      this.#isi.array[i * ANGKA + 3] = -1000;
      this.#isi.array[i * ANGKA + 7] = 1;
    }
    this.#isi.addUpdateRange(0, this.#isi.array.length);
    this.#isi.needsUpdate = true;
  }
}
