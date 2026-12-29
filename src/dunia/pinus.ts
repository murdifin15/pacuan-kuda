// Pohon pinus. Tiap pohon satu lembar gambar, tetapi gambarnya dipotret dari delapan arah pada pinus
// 3D (alat/blender/pinus.py) dan disinari di sini, jadi bentuknya ikut berputar saat kamera lewat.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  FileLoader,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  OneFactor,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
  ZeroFactor,
} from "three";
import urlArah from "../../aset/olahan/pinus-arah.webp?url";
import urlWarna from "../../aset/olahan/pinus-warna.webp?url";
import { buatAcak, halus } from "../acak.ts";
import { geserDari, letakDi, LURUS, PAGAR_LUAR, PANJANG, RADIUS } from "../balapan/lintasan.ts";
import { SHADER_ANGIN, waktuAngin } from "./angin.ts";
import { ARAH_MATAHARI } from "./cahaya.ts";
import { kenaTenda } from "./keramaian.ts";
import { tinggiTanah } from "./tanah.ts";

const ARAH = 8; // arah potret, mendatar di gambar
const MACAM = 4; // pohon berbeda, menurun di gambar. Yang terakhir pinus muda
const MUDA = MACAM - 1;
/**
 * Garis luar lembar pohon: tinggi, lalu lebarnya untuk pohon dewasa dan pinus muda, dari 0 sampai 1.
 * Dibuat pas dengan bentuk pohonnya, karena titik kosong tetap harus dihitung kartu grafis.
 * Berhenti di 0,97 supaya akar pohon di petak atasnya tidak ikut terlihat.
 */
const GARIS_LUAR = [
  [0, 0.24, 1],
  [0.24, 0.24, 1],
  [0.33, 1, 0.92],
  [0.72, 1, 0.62],
  [0.97, 0.5, 0.36],
] as const;

export type GambarPinus = { warna: Texture; arah: Texture };

export async function muatPinus(saatMaju: (bita: number) => void): Promise<GambarPinus> {
  const terunduh = [0, 0];
  const [warna, arah] = await Promise.all([urlWarna, urlArah].map(async (url, i) => {
    const berkas = (await new FileLoader().setResponseType("blob").loadAsync(url, ({ loaded }) => {
      terunduh[i] = loaded;
      saatMaju(terunduh[0]! + terunduh[1]!);
    })) as unknown as Blob;
    const alamat = URL.createObjectURL(berkas);
    try {
      return await new TextureLoader().loadAsync(alamat);
    } finally {
      URL.revokeObjectURL(alamat);
    }
  })) as [Texture, Texture];
  warna.colorSpace = SRGBColorSpace;
  warna.anisotropy = arah.anisotropy = 2;
  return { warna, arah };
}

type Pohon = { x: number; z: number; tinggi: number; macam: number };

/** Pinus bergerombol di luar lintasan, dengan pinus muda di sela dan tepi gerombolannya. */
function tentukanLetak(acak: () => number): Pohon[] {
  const letak: Pohon[] = [];
  for (let rumpun = 0; rumpun < 140; rumpun++) {
    const jarak = acak() * PANJANG;
    const pusat = PAGAR_LUAR + 16 + 150 * acak() ** 1.7;
    const isi = 4 + Math.floor(acak() * 10);
    for (let i = 0; i < isi; i++) {
      const { x, z } = letakDi(jarak, pusat);
      const muda = acak() < 0.27;
      const sebar = muda ? 24 : 17;
      const [px, pz] = [x + (acak() + acak() - 1) * sebar, z + (acak() + acak() - 1) * sebar];
      const geser = geserDari(px, pz);
      // Sekitar garis finis dibiarkan lapang.
      const dekatFinis = halus((60 - Math.min(jarak, PANJANG - jarak)) / 30);
      if (geser < PAGAR_LUAR + 11 + dekatFinis * 25) continue;
      letak.push({
        x: px,
        z: pz,
        tinggi: muda ? 2.4 + 4.2 * acak() ** 1.5 : 11 + acak() * 8.5,
        macam: muda ? MUDA : Math.floor(acak() * MUDA),
      });
    }
  }
  return letak.filter(({ x, z }) => !kenaTenda(x, z));
}

const acak = buatAcak(23);
const letak = tentukanLetak(acak);
export const letakPinus: readonly Pohon[] = letak;

export function buatPinus({ warna, arah }: GambarPinus): InstancedMesh {
  const bentuk = buatLembar();
  const ciri = new Float32Array(letak.length * 2); // macam, lalu putaran pohonnya
  const bahan = new MeshBasicMaterial({
    map: warna,
    alphaToCoverage: true,
    // Tepi daun yang dihaluskan tidak boleh melubangi kanvas, karena halaman di baliknya ikut terlihat.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: ZeroFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
  bahan.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      waktuAngin,
      gambarArah: { value: arah },
      matahari: { value: new Vector3(...ARAH_MATAHARI).normalize() },
      sinar: { value: new Color("#ffe2b8").multiplyScalar(1.25) },
      langit: { value: new Color("#c3d3d6").multiplyScalar(0.78) },
      pantulan: { value: new Color("#6d7d52").multiplyScalar(0.9) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec2 ciri, lebar;
        varying vec4 petak;
        varying float campur;
        varying vec3 kanan, hadap;
        ${SHADER_ANGIN}`)
      .replace("#include <uv_vertex>", `#include <uv_vertex>
        hadap = cameraPosition - instanceMatrix[3].xyz;
        hadap = normalize(vec3(hadap.x, 0.0, hadap.z));
        kanan = vec3(hadap.z, 0.0, -hadap.x);
        // Dua potret yang arahnya paling dekat dengan kamera, dan seberapa jauh di antara keduanya.
        float ke = fract((atan(hadap.x, hadap.z) - ciri.y) / 6.2831853) * ${ARAH.toFixed(1)};
        campur = smoothstep(0.3, 0.7, fract(ke));
        float mendatar = position.x * (ciri.x > ${(MUDA - 0.5).toFixed(1)} ? lebar.y : lebar.x);
        vec2 asal = vec2(mendatar + 0.5, position.y + ${(MACAM - 1).toFixed(1)} - ciri.x);
        petak = vec4(asal, asal) + vec4(floor(ke), 0.0, mod(floor(ke) + 1.0, ${ARAH.toFixed(1)}), 0.0);
        petak /= vec4(${ARAH.toFixed(1)}, ${MACAM.toFixed(1)}, ${ARAH.toFixed(1)}, ${MACAM.toFixed(1)});`)
      .replace("#include <project_vertex>", `
        vec3 titik = instanceMatrix[3].xyz + kanan * mendatar * 0.5 * instanceMatrix[0].x + vec3(0.0, position.y * instanceMatrix[1].y, 0.0);
        // Batangnya melentur sedikit di pucuk, dan kedua sisi tajuknya bergerak sendiri-sendiri.
        float lentur = position.y * position.y;
        titik.xz += vec2(0.83, 0.55) * lentur * 0.42 * tiupan(titik.xz);
        titik += kanan * position.x * lentur * 0.5 * sin(waktuAngin * 2.3 + titik.x * 0.7 + position.x * 2.0);
        vec4 mvPosition = viewMatrix * vec4(titik, 1.0);
        gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D gambarArah;
        uniform vec3 matahari, sinar, langit, pantulan;
        varying vec4 petak;
        varying float campur;
        varying vec3 kanan, hadap;`)
      .replace("#include <map_fragment>", `
        // Kebanyakan pohon cukup dilihat dari satu potret. Dua potret hanya dibaca saat berganti arah.
        vec4 isi = texture2D(map, campur < 1.0 ? petak.xy : petak.zw);
        bool berganti = campur > 0.0 && campur < 1.0;
        if (berganti) isi = mix(isi, texture2D(map, petak.zw), campur);
        // Gambar yang diperkecil menjadi samar. Tepinya ditajamkan lagi supaya pohon jauh tidak menipis.
        isi.a = clamp((isi.a - 0.36) / max(fwidth(isi.a), 0.08) + 0.5, 0.0, 1.0);
        diffuseColor *= isi;`)
      .replace("#include <alphatest_fragment>", `
        // Perataan tepinya sudah dihitung di atas. Bawaan Three.js akan membuatnya bergerigi lagi.
        if (diffuseColor.a < 0.04) discard;
        vec3 data = texture2D(gambarArah, campur < 1.0 ? petak.xy : petak.zw).rgb;
        if (berganti) data = mix(data, texture2D(gambarArah, petak.zw).rgb, campur);
        vec2 datar = data.xy * 2.0 - 1.0;
        vec3 n = normalize(kanan * datar.x + vec3(0.0, datar.y, 0.0) + hadap * sqrt(max(0.02, 1.0 - dot(datar, datar))));
        float teduh = data.z;
        // Daun bagian dalam terlindung dari matahari oleh daun di luarnya.
        float kena = clamp((dot(n, matahari) + 0.25) / 1.25, 0.0, 1.0) * smoothstep(0.15, 0.75, teduh);
        // Jarum yang tipis menyala saat dilihat melawan matahari.
        float tembus = pow(max(0.0, dot(-hadap, normalize(vec3(matahari.x, 0.0, matahari.z)))), 3.0) * teduh * teduh * 0.55;
        diffuseColor.rgb *= sinar * (kena + tembus) + mix(pantulan, langit, n.y * 0.5 + 0.5) * (0.3 + 0.7 * teduh);`);
  };

  const pinus = new InstancedMesh(bentuk, bahan, letak.length);
  const penanda = new Object3D();
  const rona = new Color();
  letak.forEach(({ x, z, tinggi, macam }, i) => {
    penanda.position.set(x, tinggiTanah(x, z) - 0.02 * tinggi, z);
    penanda.scale.set(tinggi * (0.9 + acak() * 0.25), tinggi, 1);
    penanda.updateMatrix();
    pinus.setMatrixAt(i, penanda.matrix);
    pinus.setColorAt(i, rona.setRGB(0.68 + acak() * 0.26, 0.74 + acak() * 0.18, 0.78 + acak() * 0.22));
    ciri.set([macam, acak() * Math.PI * 2], i * 2);
  });
  bentuk.setAttribute("ciri", new InstancedBufferAttribute(ciri, 2));
  pinus.frustumCulled = false;
  pinus.renderOrder = 1; // setelah tanah dan kuda, supaya bagian yang tertutup tidak perlu dihitung
  return pinus;
}

function buatLembar(): BufferGeometry {
  const posisi: number[] = [];
  const lebar: number[] = [];
  const indeks: number[] = [];
  GARIS_LUAR.forEach(([tinggi, dewasa, muda], i) => {
    posisi.push(-0.5, tinggi, 0, 0.5, tinggi, 0);
    lebar.push(dewasa, muda, dewasa, muda);
    const a = i * 2;
    if (i > 0) indeks.push(a - 2, a - 1, a, a - 1, a + 1, a);
  });
  const bentuk = new BufferGeometry();
  bentuk.setAttribute("position", new BufferAttribute(new Float32Array(posisi), 3));
  bentuk.setAttribute("lebar", new BufferAttribute(new Float32Array(lebar), 2));
  bentuk.setAttribute("uv", new BufferAttribute(new Float32Array((posisi.length / 3) * 2), 2)); // dihitung di shader
  bentuk.setIndex(indeks);
  return bentuk;
}

/** Luas tanah yang bayangannya digambar, dalam meter dari tengah lintasan. Di luar ini sudah tertutup kabut. */
export const LUAS_TEDUH = { x: RADIUS + 110, z: LURUS / 2 + RADIUS + 110 } as const;

/**
 * Bayangan semua pinus di tanah, dilihat dari atas. Mataharinya tetap, jadi cukup digambar sekali.
 * Seberapa gelapnya ada di alfa, dan dibaca oleh tanah dan rumput.
 * `gambarLain` menambahkan bayangan benda lain. Kuasnya sudah diatur supaya ukurannya dalam meter.
 */
export function gambarTeduhPinus({ warna }: GambarPinus, gambarLain: (kuas: CanvasRenderingContext2D) => void): CanvasTexture {
  const [W, H] = [1024, 2048];
  const [kertas, kuas] = siapkanKertas(W, H);
  const [mx, my, mz] = ARAH_MATAHARI;
  const datar = Math.hypot(mx, mz);
  const [rebahX, rebahZ] = [-mx / datar, -mz / datar]; // arah jatuhnya bayangan
  const skalaX = W / (2 * LUAS_TEDUH.x);
  const skalaZ = H / (2 * LUAS_TEDUH.z);

  // Bentuk tiap pohon dikecilkan dulu, supaya ratusan salinannya cepat digambar.
  const sumber = warna.image as HTMLImageElement;
  const [petakX, petakY] = [sumber.width / ARAH, sumber.height / MACAM];
  const siluet = Array.from({ length: MACAM }, (_, macam) => {
    const [kecil, k] = siapkanKertas(64, 128);
    k.drawImage(sumber, petakX, macam * petakY, petakX, petakY, 0, 0, 64, 128);
    return kecil;
  });

  for (const { x, z, tinggi, macam } of letak) {
    const [px, pz] = [(x + LUAS_TEDUH.x) * skalaX, (z + LUAS_TEDUH.z) * skalaZ];
    if (px < -80 || pz < -80 || px > W + 80 || pz > H + 80) continue;
    const panjang = (tinggi * datar) / my;
    const lebar = tinggi * 0.55;
    // Sumbu mendatar gambar tegak lurus bayangan, sumbu menurunnya dari pucuk ke akar.
    kuas.globalAlpha = 0.85;
    kuas.setTransform(
      (-rebahZ * lebar * skalaX) / 64, (rebahX * lebar * skalaZ) / 64,
      (-rebahX * panjang * skalaX) / 128, (-rebahZ * panjang * skalaZ) / 128,
      px + (rebahX * panjang + (rebahZ * lebar) / 2) * skalaX, pz + (rebahZ * panjang - (rebahX * lebar) / 2) * skalaZ,
    );
    kuas.drawImage(siluet[macam]!, 0, 0);
    // Teduh lembut tepat di bawah tajuknya
    kuas.globalAlpha = 0.6;
    const jari = tinggi * (macam === MUDA ? 0.26 : 0.2);
    kuas.setTransform(jari * skalaX, 0, 0, jari * skalaZ, px, pz);
    const pudar = kuas.createRadialGradient(0, 0, 0, 0, 0, 1);
    pudar.addColorStop(0, "#000");
    pudar.addColorStop(1, "transparent");
    kuas.fillStyle = pudar;
    kuas.fillRect(-1, -1, 2, 2);
  }
  kuas.setTransform(skalaX, 0, 0, skalaZ, W / 2, H / 2);
  gambarLain(kuas);
  const gambar = new CanvasTexture(kertas);
  gambar.flipY = false;
  gambar.anisotropy = 4;
  return gambar;
}

function siapkanKertas(lebar: number, tinggi: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const kertas = document.createElement("canvas");
  kertas.width = lebar;
  kertas.height = tinggi;
  return [kertas, kertas.getContext("2d")!];
}
