// Langit, kabut, tiga lapis bukit, dan pohon pinus.
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  Fog,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OneFactor,
  type PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  ZeroFactor,
} from "three";
import { geserDari, letakDi, PAGAR_LUAR, PANJANG } from "../balapan/lintasan.ts";
import { buatAcak, gelombang, halus } from "../acak.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { tinggiTanah } from "./tanah.ts";

const KABUT = new Color("#dce5e3");
const HANGAT = new Color("#f6e6cb"); // kabut yang tertembus matahari
const LANGIT = new Color("#8fb0c2");
const matahari = new Vector3(...ARAH_MATAHARI).normalize();
const arahDatar = new Vector3(matahari.x, 0, matahari.z).normalize();

/** Seberapa hangat kabut ke arah tertentu. Dipakai juga di shader di bawah. */
const hangat = (kosinus: number) => 0.75 * Math.max(0, kosinus) ** 3;
const SHADER_KABUT = `
  uniform vec3 kabut, hangat, arahDatar;
  vec3 warnaKabut(vec3 arah) {
    float c = max(0.0, dot(normalize(vec3(arah.x, 0.0, arah.z)), arahDatar));
    return mix(kabut, hangat, 0.75 * c * c * c);
  }`;
const nilaiKabut = () => ({ kabut: { value: KABUT }, hangat: { value: HANGAT }, arahDatar: { value: arahDatar } });

export class Pemandangan {
  readonly wujud = new Group();
  readonly kabut = new Fog(KABUT.getHex(), 70, 350);
  readonly #langit = buatLangit();
  readonly #pandang = new Vector3();

  constructor() {
    this.wujud.add(this.#langit, buatBukit(), buatPinus());
  }

  perbarui(kamera: PerspectiveCamera): void {
    this.#langit.position.copy(kamera.position);
    this.#langit.updateMatrixWorld();
    kamera.getWorldDirection(this.#pandang).setY(0).normalize();
    this.kabut.color.lerpColors(KABUT, HANGAT, hangat(this.#pandang.dot(arahDatar)));
  }
}

function buatLangit(): Mesh {
  const langit = new Mesh(
    new SphereGeometry(100, 32, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: { ...nilaiKabut(), langit: { value: LANGIT }, matahari: { value: matahari } },
      vertexShader: `
        varying vec3 arah;
        void main() {
          arah = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        ${SHADER_KABUT}
        uniform vec3 langit, matahari;
        varying vec3 arah;
        void main() {
          vec3 a = normalize(arah);
          vec3 warna = mix(warnaKabut(a), langit, smoothstep(0.03, 0.75, a.y));
          float dekat = max(0.0, dot(a, matahari));
          warna += vec3(1.0, 0.86, 0.62) * (0.22 * pow(dekat, 12.0) + 0.9 * pow(dekat, 420.0));
          gl_FragColor = vec4(warna, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  langit.renderOrder = -10;
  langit.frustumCulled = false;
  return langit;
}

/** Tiga lapis bukit, makin jauh makin pucat. Tidak terkena cahaya, warnanya sudah berkabut. */
function buatBukit(): Mesh {
  const RUAS = 420;
  const LAPIS = [
    { radius: 1500, tinggi: 330, kasar: 5, pudar: 0.84, benih: 40, pinus: 0 },
    { radius: 1050, tinggi: 215, kasar: 8, pudar: 0.64, benih: 20, pinus: 3 },
    { radius: 680, tinggi: 118, kasar: 12, pudar: 0.4, benih: 5, pinus: 7 },
  ];
  const posisi: number[] = [];
  const pudar: number[] = [];
  const indeks: number[] = [];
  for (const { radius, tinggi, kasar, pudar: p, benih, pinus } of LAPIS) {
    const awal = posisi.length / 3;
    for (let i = 0; i <= RUAS; i++) {
      const sudut = ((i % RUAS) / RUAS) * Math.PI * 2;
      const [s, k] = [Math.sin(sudut), Math.cos(sudut)];
      const lekuk = gelombang(s * kasar * 0.5 + benih, k * kasar * 0.5 + benih);
      const rinci = gelombang(s * kasar * 2.2 + benih, k * kasar * 2.2);
      // Gerigi halus di punggung bukit terbaca sebagai pucuk pohon.
      const pucuk = pinus * gelombang(i * 0.9 + benih, benih) * (0.4 + rinci);
      const y = tinggi * (0.25 + 0.6 * lekuk + 0.15 * rinci) + pucuk;
      posisi.push(s * radius, y, k * radius, s * radius, -30, k * radius);
      pudar.push(p, p);
      if (i < RUAS) {
        const a = awal + i * 2;
        indeks.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  const bentuk = new BufferGeometry();
  bentuk.setAttribute("position", new BufferAttribute(new Float32Array(posisi), 3));
  bentuk.setAttribute("pudar", new BufferAttribute(new Float32Array(pudar), 1));
  bentuk.setIndex(indeks);
  const bukit = new Mesh(
    bentuk,
    new ShaderMaterial({
      side: 2,
      uniforms: { ...nilaiKabut(), hijau: { value: new Color("#40605a") } },
      vertexShader: `
        attribute float pudar;
        varying float seberapa;
        varying vec3 arah;
        void main() {
          seberapa = pudar;
          arah = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        ${SHADER_KABUT}
        uniform vec3 hijau;
        varying float seberapa;
        varying vec3 arah;
        void main() {
          // Kabut mengendap di kaki bukit, sampai setinggi pohon-pohon yang jauh.
          float naik = smoothstep(0.035, 0.15, arah.y / length(arah.xz));
          gl_FragColor = vec4(mix(hijau, warnaKabut(arah), mix(1.0, seberapa, naik)), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  bukit.frustumCulled = false;
  bukit.renderOrder = -5;
  return bukit;
}

const MACAM = 4;

/** Pinus bergerombol di luar lintasan. Tiap pohon satu gambar yang selalu menghadap kamera. */
function buatPinus(): InstancedMesh {
  const acak = buatAcak(23);
  const letak: { x: number; z: number; tinggi: number }[] = [];
  for (let rumpun = 0; rumpun < 120; rumpun++) {
    const jarak = acak() * PANJANG;
    const pusat = PAGAR_LUAR + 16 + 150 * acak() ** 1.7;
    const isi = 3 + Math.floor(acak() * 9);
    for (let i = 0; i < isi; i++) {
      const { x, z } = letakDi(jarak, pusat);
      const [px, pz] = [x + (acak() + acak() - 1) * 17, z + (acak() + acak() - 1) * 17];
      const geser = geserDari(px, pz);
      // Sekitar garis finis dibiarkan lapang.
      const dekatFinis = halus((60 - Math.min(jarak, PANJANG - jarak)) / 30);
      if (geser < PAGAR_LUAR + 11 + dekatFinis * 25) continue;
      letak.push({ x: px, z: pz, tinggi: 10 + acak() * 9 });
    }
  }

  const bentuk = new PlaneGeometry(0.62, 1).translate(0, 0.49, 0);
  const macam = new Float32Array(letak.length);
  const bahan = new MeshBasicMaterial({
    map: gambarPinus(),
    alphaTest: 0.42,
    alphaToCoverage: true,
    // Tepi daun yang dihaluskan tidak boleh melubangi kanvas, karena halaman di baliknya ikut terlihat.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: ZeroFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
  bahan.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float macam;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + macam) / ${MACAM.toFixed(1)};`)
      .replace("#include <project_vertex>", `
        vec3 kanan = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
        vec3 titik = instanceMatrix[3].xyz + kanan * position.x * instanceMatrix[0].x + vec3(0.0, position.y * instanceMatrix[1].y, 0.0);
        vec4 mvPosition = viewMatrix * vec4(titik, 1.0);
        gl_Position = projectionMatrix * mvPosition;`);
  };
  const pinus = new InstancedMesh(bentuk, bahan, letak.length);
  const penanda = new Object3D();
  const warna = new Color();
  letak.forEach(({ x, z, tinggi }, i) => {
    penanda.position.set(x, tinggiTanah(x, z) - 0.2, z);
    penanda.scale.set(tinggi * (0.85 + acak() * 0.4), tinggi, 1);
    penanda.updateMatrix();
    pinus.setMatrixAt(i, penanda.matrix);
    pinus.setColorAt(i, warna.setHSL(0.2 + acak() * 0.06, 0.14, 0.8 + acak() * 0.2));
    macam[i] = Math.floor(acak() * MACAM);
  });
  bentuk.setAttribute("macam", new InstancedBufferAttribute(macam, 1));
  pinus.frustumCulled = false;
  return pinus;
}

/** Empat pinus: batang tinggi dan tajuk bergumpal di bagian atas, seperti pinus dataran tinggi. */
function gambarPinus(): CanvasTexture {
  const [W, H] = [320, 512];
  const acak = buatAcak(8);
  const kertas = document.createElement("canvas");
  kertas.width = W * MACAM;
  kertas.height = H;
  const kuas = kertas.getContext("2d")!;
  kuas.lineCap = "round";

  for (let m = 0; m < MACAM; m++) {
    const tengah = m * W + W / 2;
    const bungkuk = (acak() - 0.5) * 34;
    const batangX = (y: number) => tengah + bungkuk * Math.sin(((H - y) / H) * 2.4);
    for (let y = H; y > 34; y -= 3) {
      const tebal = 2.4 + 8.5 * ((y - 30) / H);
      const kulit = kuas.createLinearGradient(batangX(y) - tebal, 0, batangX(y) + tebal, 0);
      kulit.addColorStop(0, "#6b5140");
      kulit.addColorStop(1, "#33281f");
      kuas.fillStyle = kulit;
      kuas.fillRect(batangX(y) - tebal, y - 4, tebal * 2, 5);
    }

    const bawah = 300 + acak() * 60;
    const gumpal: { x: number; y: number; r: number }[] = [];
    for (let y = bawah; y > 34; y -= 15 + acak() * 9) {
      const naik = (bawah - y) / (bawah - 34);
      const lebar = (30 + 88 * Math.sin(Math.min(1, naik * 0.86 + 0.16) * Math.PI) ** 0.8) * (0.7 + acak() * 0.4);
      for (const sisi of [-1, 1]) {
        if (acak() < 0.13) continue;
        const ujung = lebar * (0.6 + acak() * 0.4);
        const naikDahan = 6 + acak() * 16;
        kuas.strokeStyle = "#3a2e24";
        kuas.lineWidth = 2.6;
        kuas.beginPath();
        kuas.moveTo(batangX(y), y + 8);
        kuas.lineTo(batangX(y) + sisi * ujung, y - naikDahan);
        kuas.stroke();
        for (let k = 0.3; k <= 1.01; k += 0.23) {
          gumpal.push({ x: batangX(y) + sisi * ujung * k, y: y + 6 - naikDahan * k, r: 13 + 11 * (1 - k * 0.5) + acak() * 6 });
        }
      }
    }
    gumpal.push({ x: batangX(34), y: 34, r: 17 }, { x: batangX(50), y: 50, r: 20 });

    // Jarum daun: yang bawah gelap digambar dulu, yang atas terkena cahaya digambar belakangan.
    for (const lapis of [0, 1, 2]) {
      for (const { x, y, r } of gumpal) {
        const banyak = [60, 64, 40][lapis]!;
        for (let i = 0; i < banyak; i++) {
          const sudut = acak() * Math.PI * 2;
          const jauh = Math.sqrt(acak()) * r * [1, 0.95, 0.75][lapis]!;
          const px = x + Math.cos(sudut) * jauh;
          const py = y + Math.sin(sudut) * jauh * 0.62 - lapis * 3.5;
          const terang = [10, 15, 22][lapis]! + acak() * 7;
          kuas.strokeStyle = `hsl(${86 + acak() * 34} ${17 + acak() * 9}% ${terang}%)`;
          kuas.lineWidth = 1.2;
          const arah = -Math.PI / 2 + (acak() - 0.5) * 2.5;
          const panjang = 6 + acak() * 7;
          kuas.beginPath();
          kuas.moveTo(px, py);
          kuas.lineTo(px + Math.cos(arah) * panjang, py + Math.sin(arah) * panjang);
          kuas.stroke();
        }
      }
    }
  }
  const gambar = new CanvasTexture(kertas);
  gambar.colorSpace = SRGBColorSpace;
  gambar.anisotropy = 4;
  return gambar;
}
