import {
  BufferAttribute,
  CustomBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcColorFactor,
  ShaderMaterial,
  Vector3,
} from "three";
import { buatAcak } from "../acak.ts";
import { geserDari, LURUS, PAGAR_LUAR } from "../balapan/lintasan.ts";
import { waktuAngin } from "./angin.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { letakPinus } from "./pinus.ts";

const TERBANYAK = 60;

/**
 * Sinar pagi yang menembus kabut di sela pinus. Tiap berkas hanyalah selembar cahaya yang sejajar
 * dengan matahari dan selalu menghadap kamera. Menghitung kabut sungguhan terlalu berat untuk HP.
 */
export class Sorot {
  readonly wujud: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor() {
    const acak = buatAcak(37);
    // Yang di tepi lintasan lebih dulu, supaya pilihan grafis yang sedikit berkasnya tetap mendapat yang terlihat.
    const pohon = letakPinus
      .filter(({ x, z, tinggi }) => tinggi > 11 && geserDari(x, z) < PAGAR_LUAR + 45)
      .filter((_, i) => i % 3 === 0)
      .map((satu) => ({ satu, urut: acak() }))
      .sort((a, b) => a.urut - b.urut)
      .slice(0, TERBANYAK);
    const puncak = new Float32Array(pohon.length * 4); // letak ujung atasnya, lalu panjangnya
    const rupa = new Float32Array(pohon.length * 2); // lebar dan pola garisnya
    const matahari = new Vector3(...ARAH_MATAHARI).normalize();
    pohon.forEach(({ satu: { x, z, tinggi } }, i) => {
      // Jatuhnya di sisi pohon yang menghadap lintasan. Di baliknya, sinarnya tertutup pohon itu sendiri.
      const tengah = Math.min(LURUS / 2, Math.max(-LURUS / 2, z));
      const maju = (2 + acak() * 7) / Math.hypot(x, z - tengah);
      const panjang = (tinggi * (0.85 + acak() * 0.35)) / matahari.y;
      const kaki = new Vector3(x * (1 - maju), 0, z - (z - tengah) * maju).addScaledVector(matahari, panjang);
      puncak.set([kaki.x, kaki.y, kaki.z, panjang], i * 4);
      rupa.set([5 + acak() * 6, acak() * 40], i * 2);
    });

    const bentuk = new InstancedBufferGeometry();
    bentuk.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3));
    bentuk.setIndex([0, 2, 1, 1, 2, 3]);
    bentuk.setAttribute("puncak", new InstancedBufferAttribute(puncak, 4));
    bentuk.setAttribute("rupa", new InstancedBufferAttribute(rupa, 2));
    const bahan = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: 2,
      // Menambah terang tanpa pernah menjadi putih polos, walau beberapa berkas bertumpuk.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcColorFactor,
      uniforms: { matahari: { value: matahari }, waktuAngin },
      vertexShader: `
        attribute vec4 puncak;
        attribute vec2 rupa;
        uniform vec3 matahari;
        varying vec2 di;
        varying float pola, kuat;
        void main() {
          di = position.xy;
          pola = rupa.y;
          vec3 tengah = puncak.xyz - matahari * puncak.w * 0.5;
          vec3 kamera = cameraPosition - tengah;
          vec3 samping = normalize(cross(matahari, kamera));
          vec3 titik = puncak.xyz - matahari * puncak.w * position.y + samping * position.x * rupa.x * 0.5 * (1.0 + 0.35 * position.y);
          // Kabut paling terang saat dilihat ke arah matahari. Berkas yang terlalu dekat memudar, supaya kamera tidak menembus lembarannya.
          float melawan = max(0.0, dot(normalize(-kamera.xz), normalize(matahari.xz)));
          float jauh = length(kamera);
          kuat = (0.3 + 0.7 * melawan * melawan) * smoothstep(10.0, 26.0, jauh) * exp(-jauh / 120.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(titik, 1.0);
        }`,
      fragmentShader: `
        uniform float waktuAngin;
        varying vec2 di;
        varying float pola, kuat;
        void main() {
          float tepi = 1.0 - di.x * di.x;
          // Celah daun membagi sinarnya menjadi beberapa garis, yang pelan-pelan berubah saat pohonnya tertiup.
          float garis = 0.5 + 0.28 * sin(di.x * 7.0 + pola + waktuAngin * 0.21) + 0.22 * sin(di.x * 15.0 + pola * 2.3 - waktuAngin * 0.33);
          float panjang = smoothstep(0.0, 0.16, di.y) * (1.0 - smoothstep(0.55, 1.0, di.y));
          gl_FragColor = vec4(vec3(1.0, 0.87, 0.64) * (tepi * tepi * garis * panjang * kuat * 1.8), 1.0);
        }`,
    });
    this.wujud = new Mesh(bentuk, bahan);
    this.wujud.frustumCulled = false;
    this.wujud.renderOrder = 3; // setelah pohon
  }

  set jumlah(nilai: number) {
    this.wujud.geometry.instanceCount = Math.min(nilai, TERBANYAK);
    this.wujud.visible = nilai > 0;
  }
}
