// Tenda penonton: rangka kayu, panggung bertingkat, pagar bambu, dan atap terpal yang bergerak tertiup angin.
import { BufferAttribute, type BufferGeometry, Color, Group, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, type Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buatAcak, gelombang } from "../acak.ts";
import { letakDi } from "../balapan/lintasan.ts";
import { SHADER_ANGIN, waktuAngin } from "./angin.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { BAMBU, batang, gambarKayu, KAYU, papan } from "./kayu.ts";
import { LETAK_TENDA, TENDA, TINGKAT } from "./keramaian.ts";

const { panjang: P, dalam: D } = TENDA;
/** Garis atap dari depan ke belakang: menjorok sedikit, naik ke bubungan, lalu turun lagi. */
const ATAP = [[-0.9, 2.75], [2.5, 4.35], [D + 0.5, 3.05]] as const;
const HIJAU = ["#2b8a60", "#3a9468", "#2f8068", "#458f5c"];
const LAIN = ["#c06a42", "#4a78a4"]; // sesekali jingga atau biru, seperti terpal yang ada saja

export class Tenda {
  readonly wujud = new Group();
  readonly #kelompok: { benda: InstancedMesh; tengah: { x: number; z: number } }[] = [];

  constructor() {
    const kayu = new MeshStandardMaterial({ map: gambarKayu(), vertexColors: true, roughness: 0.92 });
    const terpal = bahanTerpal();
    const [rangka, atap] = [bentukRangka(), bentukAtap()];
    const acak = buatAcak(12);
    const letak = new Object3D();
    const warna = new Color();
    // Tenda yang bersebelahan satu kelompok, jadi yang tidak terlihat tidak ikut digambar.
    for (let awal = 0; awal < LETAK_TENDA.length; awal += 3) {
      const isi = LETAK_TENDA.slice(awal, awal + 3);
      for (const [bentuk, bahan] of [[rangka, kayu], [atap, terpal]] as const) {
        const benda = new InstancedMesh(bentuk, bahan, isi.length);
        isi.forEach((jarak, i) => {
          const { x, z, arah } = letakDi(jarak, TENDA.geser);
          letak.position.set(x, 0, z);
          letak.rotation.y = arah;
          letak.updateMatrix();
          benda.setMatrixAt(i, letak.matrix);
          const daftar = acak() < 0.2 ? LAIN : HIJAU;
          warna.set(bahan === terpal ? daftar[Math.floor(acak() * daftar.length)]! : "#ffffff");
          benda.setColorAt(i, warna);
        });
        benda.computeBoundingSphere();
        this.wujud.add(benda);
        this.#kelompok.push({ benda, tengah: benda.boundingSphere!.center });
      }
    }
  }

  perbarui(mata: Vector3): void {
    for (const { benda, tengah } of this.#kelompok) benda.visible = Math.hypot(tengah.x - mata.x, tengah.z - mata.z) < 340;
  }
}

/** Titik nol di tengah sisi depan. +X ke lintasan, +Z searah lari, jadi kedalaman tenda ada di sisi negatif X. */
function bentukRangka(): BufferGeometry {
  const isi: BufferGeometry[] = [];
  const acak = buatAcak(5);
  const goyang = (besar: number) => (acak() - 0.5) * besar;
  for (let i = 0; i <= 4; i++) {
    const z = -P / 2 + (i * P) / 4;
    for (const [mundur, tinggi] of [[0, 3.0], [2.5, 4.16], [D, 2.95]] as const) {
      isi.push(batang([-mundur + goyang(0.1), -0.1, z + goyang(0.2)], [-mundur, tinggi, z], [0.075, 0.055], KAYU, "kayu", 6));
    }
    // Kasau yang memikul terpal
    isi.push(batang([0.85, 2.56, z], [-2.5, 4.13, z], [0.045, 0.045], BAMBU, "bambu", 5));
    isi.push(batang([-2.5, 4.13, z], [-D - 0.4, 2.88, z], [0.045, 0.045], BAMBU, "bambu", 5));
  }
  for (const [mundur, tinggi] of [[0, 2.9], [2.5, 4.08], [D, 2.88]] as const) {
    isi.push(batang([-mundur, tinggi, -P / 2 - 0.3], [-mundur, tinggi, P / 2 + 0.3], [0.05, 0.05], BAMBU, "bambu", 5));
  }
  // Lantai papan bertingkat, dengan kolong yang ditutup papan
  let bawah = 0;
  TINGKAT.forEach(({ mundur, tinggi }, i) => {
    const tepi = i === 0 ? 0.35 : mundur - 0.55;
    const akhir = i === TINGKAT.length - 1 ? D : TINGKAT[i + 1]!.mundur - 0.55;
    isi.push(papan([akhir - tepi, 0.06, P - 0.2], [-(tepi + akhir) / 2, tinggi - 0.03, 0], "#9a8468"));
    isi.push(papan([0.05, tinggi - bawah, P - 0.2], [-tepi, (tinggi + bawah) / 2 - 0.02, 0], "#6f5f4c"));
    bawah = tinggi;
  });
  // Pagar depan, dan anyaman bambu yang menutup bagian belakang dan samping
  for (const y of [0.72, 1.02, 1.3]) {
    isi.push(batang([0.04 + goyang(0.05), y + goyang(0.08), -P / 2 - 0.2], [0.04, y + goyang(0.08), P / 2 + 0.2], [0.035, 0.03], BAMBU, "bambu", 5));
  }
  isi.push(papan([0.04, 1.75, P], [-D + 0.05, 1.45, 0], "#8c7350"));
  for (const sisi of [-1, 1]) {
    for (const y of [1.1, 1.5, 2.1]) {
      isi.push(batang([0, y + goyang(0.1), (sisi * P) / 2], [-D, y + 0.25 + goyang(0.1), (sisi * P) / 2], [0.032, 0.028], BAMBU, "bambu", 5));
    }
  }
  return mergeGeometries(isi);
}

/** Terpalnya melendut di antara kasau dan berkerut. Satu lembar di antaranya tambalan berwarna lain. */
function bentukAtap(): BufferGeometry {
  const [RZ, RX] = [32, 10];
  const lembar = new PlaneGeometry(1, 1, RZ, RX);
  const posisi = lembar.getAttribute("position");
  const warna = new Float32Array(posisi.count * 3);
  const lentur = new Float32Array(posisi.count);
  const tambalan = new Color("#c67a52");
  for (let i = 0; i < posisi.count; i++) {
    const memanjang = posisi.getX(i) + 0.5;
    const melintang = 0.5 - posisi.getY(i); // 0 di depan, 1 di belakang
    const depan = melintang <= 0.5;
    const [a, b] = depan ? [ATAP[0], ATAP[1]] : [ATAP[1], ATAP[2]];
    const t = depan ? melintang * 2 : melintang * 2 - 1;
    const antarKasau = Math.sin(((memanjang * 4) % 1) * Math.PI);
    const lendut = 0.12 * antarKasau * Math.sin(t * Math.PI) + 0.04 * antarKasau;
    const kerut = 0.09 * (gelombang(memanjang * 23, melintang * 9) - 0.5);
    const tepi = 0.16 * gelombang(memanjang * 14 + 3, depan ? 1 : 8) * (melintang === 0 || melintang === 1 ? 1 : 0);
    posisi.setXYZ(i, -(a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t - lendut + kerut - tepi + 0.07, (memanjang - 0.5) * (P + 0.9));
    lentur[i] = melintang === 0 || melintang === 1 ? 1 : 0.25 * antarKasau;
    const pudar = 0.8 + 0.35 * gelombang(memanjang * 9, melintang * 6 + 4);
    // Warna tiap tenda dikalikan di shader. Tambalannya tetap jingga, ditandai dengan nilai negatif.
    const jingga = memanjang > 0.56 && memanjang < 0.74 && melintang < 0.36;
    warna.set(jingga ? [-tambalan.r * pudar, -tambalan.g * pudar, -tambalan.b * pudar] : [pudar, pudar, pudar], i * 3);
  }
  lembar.setAttribute("rona", new BufferAttribute(warna, 3));
  lembar.setAttribute("lentur", new BufferAttribute(lentur, 1));
  lembar.computeVertexNormals();
  return lembar;
}

function bahanTerpal(): MeshStandardMaterial {
  const bahan = new MeshStandardMaterial({ side: 2, roughness: 0.85 });
  bahan.onBeforeCompile = (shader) => {
    shader.uniforms.waktuAngin = waktuAngin;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec3 rona;
        attribute float lentur;
        varying vec3 warnaTerpal;
        ${SHADER_ANGIN}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        warnaTerpal = rona.x < 0.0 ? -rona : rona * instanceColor;
        vec2 tempat = (instanceMatrix * vec4(position, 1.0)).xz;
        transformed.y += lentur * 0.11 * tiupan(tempat * 1.7);`)
      .replace("#include <color_vertex>", "");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 warnaTerpal;")
      .replace("#include <color_fragment>", "diffuseColor.rgb *= warnaTerpal;")
      // Terpal tipis tembus cahaya, jadi dari bawah pun warnanya menyala.
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * (gl_FrontFacing ? 0.1 : 0.42);");
  };
  return bahan;
}

/** Bayangan tenda di tanah, digambar ke peta teduh yang sama dengan bayangan pohon. */
export function gambarTeduhTenda(kuas: CanvasRenderingContext2D): void {
  const [mx, my, mz] = ARAH_MATAHARI;
  kuas.fillStyle = "#000";
  for (const jarak of LETAK_TENDA) {
    const { x, z, arah } = letakDi(jarak, TENDA.geser);
    const [s, k] = [Math.sin(arah), Math.cos(arah)];
    const titik = (lokalX: number, lokalZ: number, y: number): [number, number] => [
      x + lokalX * k + lokalZ * s - (mx / my) * y,
      z - lokalX * s + lokalZ * k - (mz / my) * y,
    ];
    for (const [alfa, bagian] of [[0.85, ATAP.slice(0, 2)], [0.85, ATAP.slice(1)], [0.6, [[0.2, 0], [D, 0]]]] as const) {
      kuas.globalAlpha = alfa;
      const [[a, ya], [b, yb]] = bagian as unknown as [readonly [number, number], readonly [number, number]];
      const Z = P / 2 + 0.45;
      kuas.beginPath();
      for (const [px, pz] of [titik(-a, -Z, ya), titik(-a, Z, ya), titik(-b, Z, yb), titik(-b, -Z, yb)]) kuas.lineTo(px, pz);
      kuas.fill();
    }
  }
}
