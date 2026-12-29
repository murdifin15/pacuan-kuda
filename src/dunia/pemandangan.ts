// Langit, kabut, dan tiga lapis bukit. Pohonnya di pinus.ts.
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Fog,
  Group,
  Mesh,
  type PerspectiveCamera,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { gelombang } from "../acak.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { buatPinus, type GambarPinus } from "./pinus.ts";
import { warnaFilm } from "./warna.ts";

const KABUT = new Color("#dce5e3");
const HANGAT = new Color("#f6e6cb"); // kabut yang tertembus matahari
const LANGIT = new Color("#8fb0c2");
const matahari = new Vector3(...ARAH_MATAHARI).normalize();
const arahDatar = new Vector3(matahari.x, 0, matahari.z).normalize();

// Langit dan bukit tidak terkena cahaya, jadi warnaFilm() dipanggil sendiri. Isinya dipasang warna.ts ke semua shader.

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

  constructor(pinus: GambarPinus) {
    this.wujud.add(this.#langit, buatBukit(), buatPinus(pinus));
  }

  perbarui(kamera: PerspectiveCamera): void {
    this.#langit.position.copy(kamera.position);
    this.#langit.updateMatrixWorld();
    kamera.getWorldDirection(this.#pandang).setY(0).normalize();
    warnaFilm(this.kabut.color.lerpColors(KABUT, HANGAT, hangat(this.#pandang.dot(arahDatar))));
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
          gl_FragColor = vec4(warnaFilm(warna), 1.0);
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
          gl_FragColor = vec4(warnaFilm(mix(hijau, warnaKabut(arah), mix(1.0, seberapa, naik))), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  bukit.frustumCulled = false;
  bukit.renderOrder = -5;
  return bukit;
}
