// Penonton. Semua orang memakai satu bentuk yang sama. Pakaian, penutup kepala, dan geraknya berbeda-beda,
// dan gerak itu dihitung kartu grafis, jadi ratusan orang tidak membebani prosesor.
import {
  BufferAttribute,
  type BufferGeometry,
  BufferGeometry as Bentuk,
  CanvasTexture,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buatAcak } from "../acak.ts";
import { letakDi, PANJANG } from "../balapan/lintasan.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { type Orang, PENONTON } from "./keramaian.ts";

const KELOMPOK = 30; // meter lintasan
/** Bagian yang warnanya berbeda pada tiap orang. */
const WARNA = { kulit: 0, baju: 1, celana: 2, kepala: 3, sandal: 4 } as const;
/** Yang hanya dipakai sebagian orang. 0 dipakai semua. */
const GAYA = { semua: 0, rambut: 1, kerudung: 2, topi: 3, bukanKerudung: 4 } as const;
const BAHU = [0.19, 1.4] as const;
const SIKU = 1.13;

const KULIT = ["#b27a52", "#a06a45", "#8f5c3b", "#c08a62", "#7d4f33"];
const BAJU = ["#cfccc3", "#a34540", "#48699a", "#c79a4c", "#4d8062", "#454a53", "#75587f", "#b9724c", "#7da0a8", "#ae6a80", "#85875f", "#dcd5c5", "#5d6b7d", "#94826b"];
const CELANA = ["#2b3445", "#3d3a36", "#54606e", "#6c5a45", "#23262b", "#7a7468"];
const RAMBUT = ["#17130f", "#221a14", "#2c241d"];
const TOPI = ["#a8433c", "#dfdbd0", "#33486f", "#2f2e2d", "#c2a254", "#b99a68"];

export class Penonton {
  readonly wujud = new Group();
  readonly #kelompok: { tengah: Vector3; dekat: InstancedMesh; jauh: InstancedMesh; isi: number }[] = [];
  readonly #nilai = { waktu: { value: 0 }, pusat: { value: new Vector3() }, riuh: { value: 0.2 } };
  readonly #tenang = matchMedia("(prefers-reduced-motion: reduce)");

  constructor() {
    const bahan = this.#hidupkan(new MeshStandardMaterial({ map: gambarWajah(), roughness: 0.9 }));
    const [dekat, jauh] = [bentukOrang(true), bentukOrang(false)];
    const acak = buatAcak(90);
    const daftar = new Map<number, Orang[]>();
    for (const orang of PENONTON) {
      const ke = Math.floor((((orang.jarak % PANJANG) + PANJANG) % PANJANG) / KELOMPOK);
      const isi = daftar.get(ke) ?? [];
      // Diacak urutannya, supaya saat jumlahnya dikurangi yang hilang tersebar merata.
      isi.splice(Math.floor(acak() * (isi.length + 1)), 0, orang);
      daftar.set(ke, isi);
    }
    for (const isi of daftar.values()) {
      const ciri = ciriTiapOrang(isi, acak);
      const buat = (bentuk: BufferGeometry) => {
        const salinan = new Bentuk();
        for (const [nama, nilai] of Object.entries(bentuk.attributes)) salinan.setAttribute(nama, nilai);
        for (const [nama, nilai] of Object.entries(ciri)) salinan.setAttribute(nama, nilai);
        salinan.setIndex(bentuk.index);
        return new InstancedMesh(salinan, bahan, isi.length);
      };
      const [satu, dua] = [buat(dekat), buat(jauh)];
      isi.forEach((orang, i) => {
        const { x, z, arah } = letakDi(orang.jarak, orang.geser);
        penanda.position.set(x, orang.tinggi, z);
        penanda.rotation.y = arah + Math.PI / 2 + (acak() - 0.5) * 0.5; // menghadap lintasan
        penanda.scale.set(orang.besar * (0.94 + acak() * 0.16), orang.besar, orang.besar);
        penanda.updateMatrix();
        satu.setMatrixAt(i, penanda.matrix);
      });
      dua.instanceMatrix = satu.instanceMatrix;
      satu.computeBoundingSphere();
      satu.boundingSphere!.radius += 1;
      dua.boundingSphere = satu.boundingSphere;
      this.wujud.add(satu, dua);
      this.#kelompok.push({ tengah: satu.boundingSphere!.center, dekat: satu, jauh: dua, isi: isi.length });
    }
  }

  /** `riuh` 0 sampai 1. Penonton di dekat `pusat` bersorak paling kencang. */
  perbarui(dt: number, mata: Vector3, pusat: Vector3, riuh: number, { bagian, dekat, jauh }: { bagian: number; dekat: number; jauh: number }): void {
    const { waktu, pusat: titik, riuh: kini } = this.#nilai;
    const tenang = this.#tenang.matches;
    waktu.value += dt * (tenang ? 0.45 : 1);
    titik.value.copy(pusat);
    kini.value = MathUtils.damp(kini.value, tenang ? riuh * 0.6 : riuh, 1.5, dt);
    for (const { tengah, dekat: rinci, jauh: sederhana, isi } of this.#kelompok) {
      const jarak = Math.hypot(tengah.x - mata.x, tengah.z - mata.z);
      rinci.visible = jarak < dekat;
      sederhana.visible = !rinci.visible && jarak < jauh;
      rinci.count = sederhana.count = Math.ceil(isi * bagian);
    }
  }

  #hidupkan<B extends Material>(bahan: B): B {
    bahan.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.#nilai);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          uniform float waktu, riuh;
          uniform vec3 pusat;
          attribute vec3 ciri; // bagian, gaya, sendi
          attribute vec3 kulit, baju, celana, kepala;
          attribute vec4 watak; // saat mulai, cara bersorak, penutup kepala, teduh
          varying vec3 warnaOrang;
          mat2 putar(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }`)
        .replace("#include <beginnormal_vertex>", `
          vec3 objectNormal = normal;
          vec3 letak = position;
          float pakai = ciri.y < 0.5 || abs(ciri.y - watak.z) < 0.5 || (ciri.y > 3.5 && abs(watak.z - ${GAYA.kerudung.toFixed(1)}) > 0.5) ? 1.0 : 0.0;
          vec3 menuju = pusat - instanceMatrix[3].xyz;
          float jauhnya = length(menuju.xz);
          // Tidak semua orang ikut bersorak bersamaan. Makin riuh, makin banyak yang ikut.
          float semangat = riuh * (0.35 + 0.65 * smoothstep(95.0, 25.0, jauhnya));
          float sorak = smoothstep(watak.x * 0.75, watak.x * 0.75 + 0.22, semangat);
          float ayun = waktu * (5.5 + watak.x * 3.5) + watak.x * 40.0;
          float bahu = 0.08, siku = 0.18, buka = 0.1; // berdiri santai
          if (ciri.z != 0.0) {
            float sisi = sign(ciri.z);
            if (watak.y < 0.3) { bahu = 0.75; siku = 1.35; buka = -0.25; } // bersedekap
            float b, s, u;
            if (watak.y < 0.45) { b = 2.75 + 0.28 * sin(ayun); s = 0.35 + 0.3 * sin(ayun); u = 0.3; } // kedua tangan di atas
            else if (watak.y < 0.75) { // melambai dengan satu tangan
              bool melambai = sisi * (watak.x - 0.5) > 0.0;
              b = melambai ? 2.9 : 0.2; s = 0.25; u = melambai ? 0.12 + 0.38 * sin(ayun) : 0.12;
            } else { b = 1.25 + 0.06 * sin(ayun); s = 1.0; u = -0.32 + 0.2 * sin(ayun * 1.6); } // bertepuk tangan
            bahu = mix(bahu, b, sorak); siku = mix(siku, s, sorak); buka = mix(buka, u, sorak);
            vec3 pangkal = vec3(sisi * ${BAHU[0]}, ${BAHU[1]}, 0.0);
            if (abs(ciri.z) > 1.5) {
              letak.yz = putar(-siku) * (letak.yz - vec2(${SIKU}, 0.0)) + vec2(${SIKU}, 0.0);
              objectNormal.yz = putar(-siku) * objectNormal.yz;
            }
            letak -= pangkal;
            letak.yz = putar(-bahu) * letak.yz;
            objectNormal.yz = putar(-bahu) * objectNormal.yz;
            // Setelah terangkat, "membuka" tetap berarti menjauh dari badan.
            float arah = -sisi * buka * (cos(bahu) < 0.0 ? -1.0 : 1.0);
            letak.xy = putar(-arah) * letak.xy;
            objectNormal.xy = putar(-arah) * objectNormal.xy;
            letak += pangkal;
          }
          // Badannya ikut menoleh ke arah kuda.
          vec3 setempat = vec3(dot(instanceMatrix[0].xyz, menuju), 0.0, dot(instanceMatrix[2].xyz, menuju));
          float toleh = clamp(atan(setempat.x, max(0.01, setempat.z)), -0.95, 0.95) * smoothstep(110.0, 60.0, jauhnya);
          toleh *= mix(0.25, 1.0, smoothstep(0.7, 1.3, letak.y));
          letak.xz = putar(-toleh) * letak.xz;
          objectNormal.xz = putar(-toleh) * objectNormal.xz;
          letak.x += 0.025 * sin(waktu * 1.3 + watak.x * 50.0) * letak.y;
          if (watak.y < 0.75) letak.y += sorak * 0.09 * max(0.0, sin(ayun * 0.9)) * smoothstep(0.35, 0.8, semangat);
          letak = mix(vec3(0.0, 1.2, 0.0), letak, pakai);
          vec3 warna = ciri.x < 0.5 ? kulit : ciri.x < 1.5 ? baju : ciri.x < 2.5 ? celana : ciri.x < 3.5 ? kepala : vec3(0.2, 0.17, 0.15);
          warnaOrang = warna * warna * watak.w;`)
        .replace("#include <begin_vertex>", "vec3 transformed = letak;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 warnaOrang;")
        .replace("#include <color_fragment>", "diffuseColor.rgb *= warnaOrang;")
        // Mereka sering membelakangi matahari. Pantulan dari lintasan membuat wajahnya tetap terbaca.
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * 0.22;");
    };
    return bahan;
  }
}

const penanda = new Object3D();

function ciriTiapOrang(isi: readonly Orang[], acak: () => number): Record<string, InstancedBufferAttribute> {
  const pilih = (daftar: readonly string[]) => daftar[Math.floor(acak() * daftar.length)]!;
  const warna = { kulit: [] as number[], baju: [] as number[], celana: [] as number[], kepala: [] as number[] };
  const watak = new Float32Array(isi.length * 4);
  const tulis = (tujuan: number[], heks: string) => {
    const angka = new Color(heks).getHex(SRGBColorSpace);
    tujuan.push(angka >> 16, (angka >> 8) & 255, angka & 255);
  };
  isi.forEach(({ berteduh }, i) => {
    const undian = acak();
    const gaya = undian < 0.42 ? GAYA.rambut : undian < 0.7 ? GAYA.kerudung : GAYA.topi;
    tulis(warna.kulit, pilih(KULIT));
    tulis(warna.baju, pilih(BAJU));
    tulis(warna.celana, pilih(gaya === GAYA.kerudung ? BAJU : CELANA));
    tulis(warna.kepala, pilih(gaya === GAYA.rambut ? RAMBUT : gaya === GAYA.kerudung ? BAJU : TOPI));
    watak.set([acak(), acak(), gaya, berteduh ? 0.62 : 1], i * 4);
  });
  return {
    ...Object.fromEntries(Object.entries(warna).map(([nama, nilai]) => [nama, new InstancedBufferAttribute(new Uint8Array(nilai), 3, true)])),
    watak: new InstancedBufferAttribute(watak, 4),
  };
}

type Irisan = readonly [y: number, lebar: number, tebal: number, x?: number, z?: number];

/** Badan dari beberapa irisan lonjong yang disambung, dari bawah ke atas. Ujungnya ditutup bila `rapat`. */
function lonjong(irisan: readonly Irisan[], sisi: number, rapat = true): BufferGeometry {
  const posisi: number[] = [];
  const indeks: number[] = [];
  irisan.forEach(([y, lebar, tebal, x = 0, z = 0], ke) => {
    for (let i = 0; i < sisi; i++) {
      const sudut = (i / sisi) * Math.PI * 2;
      posisi.push(x + Math.sin(sudut) * lebar, y, z + Math.cos(sudut) * tebal);
      if (ke === 0) continue;
      const [a, b] = [ke * sisi + i, ke * sisi + ((i + 1) % sisi)];
      indeks.push(a - sisi, b - sisi, a, b - sisi, b, a);
    }
  });
  const [bawah, atas] = [posisi.length / 3, posisi.length / 3 + 1];
  const [awal, akhir] = [irisan[0]!, irisan.at(-1)!];
  if (rapat) posisi.push(awal[3] ?? 0, awal[0], awal[4] ?? 0, akhir[3] ?? 0, akhir[0], akhir[4] ?? 0);
  for (let i = 0; rapat && i < sisi; i++) {
    const lanjut = (i + 1) % sisi;
    const tutup = (irisan.length - 1) * sisi;
    indeks.push(bawah, lanjut, i, atas, tutup + i, tutup + lanjut);
  }
  const bentuk = new Bentuk();
  bentuk.setAttribute("position", new BufferAttribute(new Float32Array(posisi), 3));
  bentuk.setAttribute("uv", new BufferAttribute(new Float32Array((posisi.length / 3) * 2).fill(0.75), 2)); // bagian gambar yang polos
  bentuk.setIndex(indeks);
  bentuk.computeVertexNormals();
  return bentuk;
}

/** Orang setinggi 1,68 meter yang menghadap +Z, dengan tangan tergantung. Tangannya digerakkan oleh shader. */
function bentukOrang(rinci: boolean): BufferGeometry {
  const isi: BufferGeometry[] = [];
  const pasang = (bentuk: BufferGeometry, bagian: number, gaya: number = GAYA.semua, sendi = 0) => {
    const jumlah = bentuk.getAttribute("position").count;
    const ciri = new Float32Array(jumlah * 3);
    for (let i = 0; i < jumlah; i++) ciri.set([bagian, gaya, sendi], i * 3);
    bentuk.setAttribute("ciri", new BufferAttribute(ciri, 3));
    isi.push(bentuk);
  };
  const n = (banyak: number, sedikit: number) => (rinci ? banyak : sedikit);
  // Dari jauh cukup beberapa irisan saja, dan ujung yang tertutup bagian lain tidak perlu ada.
  const badan = (irisan: Irisan[], sisi: number, sisiJauh: number, penting: number[]) =>
    rinci ? lonjong(irisan, sisi) : lonjong(penting.map((i) => irisan[i]!), sisiJauh, false);

  // Kaos, sedikit menjuntai menutupi celana
  pasang(badan([[0.86, 0.175, 0.125], [1.02, 0.158, 0.112], [1.2, 0.178, 0.122], [1.34, 0.195, 0.118], [1.43, 0.165, 0.098], [1.475, 0.07, 0.062]], 10, 5, [0, 2, 5]), WARNA.baju);
  for (const sisi of [-1, 1]) {
    const x = sisi * 0.088;
    pasang(badan([[0.09, 0.052, 0.056, x * 1.2, -0.01], [0.48, 0.062, 0.068, x * 1.1, 0.01], [0.92, 0.09, 0.1, x]], 7, 3, [0, 2]), WARNA.celana, GAYA.bukanKerudung);
    if (rinci) pasang(lonjong([[0, 0.05, 0.115, x * 1.25, 0.045], [0.05, 0.048, 0.11, x * 1.25, 0.04], [0.1, 0.035, 0.04, x * 1.2, -0.01]], 7), WARNA.sandal);
    // Lengan baju sampai siku, lalu lengan bawah dan tangan
    pasang(badan([[SIKU - 0.03, 0.043, 0.045, sisi * 0.232], [1.28, 0.054, 0.056, sisi * 0.222], [1.41, 0.058, 0.06, sisi * 0.185]], 7, 3, [0, 2]), WARNA.baju, GAYA.semua, sisi);
    pasang(badan([[0.8, 0.02, 0.026, sisi * 0.246], [0.86, 0.036, 0.048, sisi * 0.246], [0.93, 0.027, 0.03, sisi * 0.244], [SIKU + 0.01, 0.039, 0.041, sisi * 0.233]], 7, 3, [0, 3]), WARNA.kulit, GAYA.semua, sisi * 2);
  }
  // Rok panjang, dan kerudung yang menutup bahu
  pasang(badan([[0.06, 0.2, 0.18], [0.5, 0.17, 0.145], [0.92, 0.12, 0.085]], 10, 5, [0, 2]), WARNA.celana, GAYA.kerudung);
  pasang(badan([[1.22, 0.2, 0.15, 0, 0.01], [1.36, 0.212, 0.142], [1.46, 0.12, 0.108, 0, -0.008], [1.56, 0.103, 0.112, 0, -0.026], [1.66, 0.098, 0.108, 0, -0.028], [1.72, 0.055, 0.06, 0, -0.03]], 10, 5, [0, 2, 5]), WARNA.kepala, GAYA.kerudung);

  if (rinci) pasang(lonjong([[1.42, 0.05, 0.052], [1.53, 0.046, 0.05, 0, 0.004]], 7), WARNA.kulit);
  const kepala = new SphereGeometry(1, n(11, 5), n(8, 3)).scale(0.083, 0.112, 0.098).translate(0, 1.585, 0.004);
  pasang(kepala, WARNA.kulit);
  const rambut = new SphereGeometry(1, n(10, 5), n(4, 2), 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.42).scale(0.092, 0.118, 0.108).translate(0, 1.594, -0.006);
  rataUv(rambut);
  pasang(rambut, WARNA.kepala, GAYA.rambut);
  const topi = new SphereGeometry(1, n(10, 5), n(3, 2), 0, Math.PI * 2, 0, Math.PI / 2).scale(0.095, 0.1, 0.11).translate(0, 1.62, -0.002);
  rataUv(topi);
  pasang(topi, WARNA.kepala, GAYA.topi);
  if (rinci) pasang(lonjong([[1.612, 0.074, 0.066, 0, 0.125], [1.628, 0.074, 0.062, 0, 0.12]], 8), WARNA.kepala, GAYA.topi);
  return mergeGeometries(isi);
}

function rataUv(bentuk: BufferGeometry): void {
  const uv = bentuk.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.75, 0.75);
}

/** Wajah sederhana yang sedang bersorak, di sisi depan kepala. Sisanya polos supaya warna kulitnya tetap. */
function gambarWajah(): CanvasTexture {
  const kertas = document.createElement("canvas");
  kertas.width = 256;
  kertas.height = 128;
  const kuas = kertas.getContext("2d")!;
  kuas.fillStyle = "#ffffff";
  kuas.fillRect(0, 0, 256, 128);
  const lonjongan = (x: number, y: number, a: number, b: number, warna: string) => {
    kuas.fillStyle = warna;
    kuas.beginPath();
    kuas.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    kuas.fill();
  };
  const tengah = 64; // +Z pada bola Three.js
  for (const sisi of [-1, 1]) {
    lonjongan(tengah + sisi * 13, 58, 5.5, 3.6, "#f4efe8");
    lonjongan(tengah + sisi * 12.6, 58, 2.9, 3.4, "#1c120c");
    kuas.fillStyle = "#3a2618";
    kuas.fillRect(tengah + sisi * 13 - 6.5, 49, 13, 2.6);
  }
  lonjongan(tengah, 68, 4.5, 3, "#d9bba6");
  lonjongan(tengah, 81, 8, 5, "#5a1f1c");
  kuas.fillStyle = "#f6f1ea";
  kuas.fillRect(tengah - 6, 77, 12, 2.6);
  const gambar = new CanvasTexture(kertas);
  gambar.colorSpace = SRGBColorSpace;
  gambar.anisotropy = 2;
  return gambar;
}

/** Bayangan penonton di tanah, ke peta teduh yang sama dengan bayangan pohon. */
export function gambarTeduhPenonton(kuas: CanvasRenderingContext2D): void {
  const [mx, my, mz] = ARAH_MATAHARI;
  kuas.globalAlpha = 0.6;
  kuas.strokeStyle = "#000";
  kuas.lineCap = "round";
  kuas.lineWidth = 0.42;
  kuas.beginPath();
  for (const { jarak, geser, besar, berteduh } of PENONTON) {
    if (berteduh) continue;
    const { x, z } = letakDi(jarak, geser);
    const tinggi = 1.5 * besar;
    kuas.moveTo(x, z);
    kuas.lineTo(x - (mx / my) * tinggi, z - (mz / my) * tinggi);
  }
  kuas.stroke();
}
