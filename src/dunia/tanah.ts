import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
} from "three";
import { geserDari, letakDi, LURUS, PAGAR_DALAM, PAGAR_LUAR, PANJANG, RADIUS } from "../balapan/lintasan.ts";
import { buatAcak, gelombang, halus } from "../acak.ts";
import { SHADER_ANGIN, waktuAngin } from "./angin.ts";

const UBIN = 6; // meter, ukuran satu gambar rumput

/** Bayangan pohon di tanah, dari pinus.ts. Diisi belakangan, karena menunggu gambar pohonnya selesai diunduh. */
export class TeduhPohon {
  readonly nilai = { teduhPohon: { value: null as Texture | null }, luasTeduh: { value: new Vector2(1, 1) } };

  isi(gambar: Texture, luas: { x: number; z: number }): void {
    this.nilai.teduhPohon.value = gambar;
    this.nilai.luasTeduh.value.set(luas.x, luas.z);
  }
}

/** `letak` dalam meter. Di tempat teduh yang tersisa hanya cahaya langit, jadi warnanya sedikit kebiruan. */
const SHADER_TEDUH = `
  uniform sampler2D teduhPohon;
  uniform vec2 luasTeduh;
  vec3 kenaTeduh(vec2 letak) {
    return mix(vec3(1.0), vec3(0.4, 0.47, 0.56), texture2D(teduhPohon, letak / luasTeduh * 0.5 + 0.5).a);
  }`;

/** Tinggi tanah. Datar di sekitar lintasan, lalu berbukit di luarnya. */
export function tinggiTanah(x: number, z: number): number {
  const naik = halus((geserDari(x, z) - 38) / 210);
  if (naik === 0) return 0;
  return naik * (6 + 34 * gelombang(x / 95 + 7, z / 95 + 3) + 5 * gelombang(x / 28, z / 28));
}

/** Satu permukaan utuh: lapangan tengah, lintasan, dan bukit di luarnya. */
export function buatTanah(teduh: TeduhPohon): Mesh {
  const DALAM = [-RADIUS, -72, -45, -24, -11, -4, PAGAR_DALAM];
  const JALUR = [PAGAR_DALAM, -0.7, 0.3, 1.2, 2.2, 3.6, 6, 9, 12, PAGAR_LUAR];
  const LUAR = [PAGAR_LUAR, 16, 21, 30, 40, 55, 75, 100, 135, 180, 240, 310, 390];
  const RUAS = 240;

  // Pengali untuk gambar rumput, jadi nilainya boleh di atas 1.
  const lapangan = new Color().setRGB(1.75, 1.42, 1.75);
  const jalur = new Color().setRGB(1.45, 1.42, 1.5);
  const luar = new Color().setRGB(1.35, 1.2, 1.6);
  const terinjak = new Color().setRGB(3.1, 1.75, 2.9);
  const posisi: number[] = [];
  const arahAtas: number[] = [];
  const warna: number[] = [];
  const indeks: number[] = [];
  const c = new Color();
  const n = new Vector3();

  const tambah = (jarak: number, geser: number, ruas: number, macam: "dalam" | "jalur" | "luar") => {
    const { x, z } = letakDi(jarak, geser);
    const y = macam === "luar" ? tinggiTanah(x, z) : 0;
    posisi.push(x, y, z);
    n.set(0, 1, 0);
    if (y > 0) n.set(tinggiTanah(x - 2, z) - tinggiTanah(x + 2, z), 4, tinggiTanah(x, z - 2) - tinggiTanah(x, z + 2)).normalize();
    arahAtas.push(n.x, n.y, n.z);

    const bercak = gelombang(x / 7, z / 7) * 0.6 + gelombang(x / 23, z / 23) * 0.4;
    if (macam === "jalur") {
      // Belang bekas mesin potong rumput, dan jalur dalam yang sering terinjak.
      c.copy(jalur).multiplyScalar(ruas % 2 === 0 ? 1.09 : 0.87);
      const injak = Math.exp(-(((geser - 0.9) / 1.5) ** 2)) * (0.3 + 0.65 * bercak);
      c.lerp(terinjak, injak);
    } else {
      c.copy(macam === "dalam" ? lapangan : luar).multiplyScalar(0.78 + 0.4 * bercak);
    }
    warna.push(c.r, c.g, c.b);
  };

  for (const [macam, baris] of [["dalam", DALAM], ["jalur", JALUR], ["luar", LUAR]] as const) {
    for (let r = 0; r < RUAS; r++) {
      const awal = posisi.length / 3;
      for (const geser of baris) {
        tambah((r / RUAS) * PANJANG, geser, r >> 1, macam);
        tambah(((r + 1) / RUAS) * PANJANG, geser, r >> 1, macam);
      }
      for (let g = 0; g < baris.length - 1; g++) {
        const a = awal + g * 2;
        indeks.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }

  const bentuk = new BufferGeometry();
  const letak = new Float32Array(posisi);
  const uv = new Float32Array((letak.length / 3) * 2);
  for (let i = 0; i < uv.length / 2; i++) {
    uv[i * 2] = letak[i * 3]! / UBIN;
    uv[i * 2 + 1] = letak[i * 3 + 2]! / UBIN;
  }
  bentuk.setAttribute("position", new BufferAttribute(letak, 3));
  bentuk.setAttribute("normal", new BufferAttribute(new Float32Array(arahAtas), 3));
  bentuk.setAttribute("color", new BufferAttribute(new Float32Array(warna), 3));
  bentuk.setAttribute("uv", new BufferAttribute(uv, 2));
  bentuk.setIndex(indeks);

  const bahan = new MeshStandardMaterial({ map: gambarRumput(), vertexColors: true, roughness: 1, envMapIntensity: 0.8 });
  // Gambar yang sama dibaca sekali lagi dalam ukuran besar, supaya ubinnya tidak tampak berulang.
  bahan.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, teduh.nilai, { waktuAngin });
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${SHADER_TEDUH}\n${SHADER_ANGIN}`).replace(
      "#include <map_fragment>",
      `#include <map_fragment>
       vec3 lebar = texture2D(map, vMapUv.yx * 0.137).rgb;
       diffuseColor.rgb *= 0.55 + lebar * vec3(3.4, 2.5, 6.0);
       vec2 diTanah = vMapUv * ${UBIN.toFixed(1)};
       diffuseColor.rgb *= kenaTeduh(diTanah);
       diffuseColor.rgb *= 0.96 + 0.09 * tiupan(diTanah); // rumput yang rebah tertiup tampak lebih terang`,
    );
  };
  const tanah = new Mesh(bentuk, bahan);
  tanah.receiveShadow = true;
  tanah.frustumCulled = false;
  return tanah;
}

function gambarRumput(): CanvasTexture {
  const L = 1024;
  const acak = buatAcak(4);
  const kertas = document.createElement("canvas");
  kertas.width = kertas.height = L;
  const kuas = kertas.getContext("2d")!;
  kuas.fillStyle = "#56703a";
  kuas.fillRect(0, 0, L, L);
  for (let i = 0; i < 42_000; i++) {
    const x = acak() * L;
    const y = acak() * L;
    const kering = acak() < 0.12;
    kuas.strokeStyle = kering
      ? `hsl(${46 + acak() * 14} 34% ${44 + acak() * 18}% / 0.5)`
      : `hsl(${80 + acak() * 24} ${28 + acak() * 14}% ${20 + acak() * 28}% / 0.6)`;
    kuas.lineWidth = 0.8 + acak();
    const dx = acak() * 7 - 3.5;
    const dy = -3 - acak() * 8;
    // Digambar ulang di seberang tepi supaya ubinnya menyambung.
    for (const ox of x < 8 ? [0, L] : x > L - 8 ? [0, -L] : [0]) {
      for (const oy of y < 12 ? [0, L] : [0]) {
        kuas.beginPath();
        kuas.moveTo(x + ox, y + oy);
        kuas.lineTo(x + ox + dx, y + oy + dy);
        kuas.stroke();
      }
    }
  }
  const gambar = new CanvasTexture(kertas);
  gambar.wrapS = gambar.wrapT = RepeatWrapping;
  gambar.colorSpace = SRGBColorSpace;
  gambar.anisotropy = 8;
  return gambar;
}

/**
 * Helai rumput sungguhan di sekitar kamera. Jumlahnya tetap: helai yang tertinggal di
 * belakang dipindahkan ke depan oleh kartu grafis, jadi tidak membebani prosesor.
 */
export class RumputDekat {
  static readonly LEBAR = 26; // meter
  static readonly TERBANYAK = 6000;
  readonly wujud: InstancedMesh;
  readonly #pusat = { value: new Vector3() };

  constructor(teduh: TeduhPohon) {
    const HELAI = 6;
    const acak = buatAcak(11);
    const posisi: number[] = [];
    const warna: number[] = [];
    for (let i = 0; i < HELAI; i++) {
      const sudut = (i / HELAI) * Math.PI * 2 + acak();
      const [s, k] = [Math.sin(sudut), Math.cos(sudut)];
      const jauh = 0.02 + acak() * 0.05;
      const tinggi = 0.6 + acak() * 0.4;
      const rebah = 0.05 + acak() * 0.09;
      posisi.push(s * jauh - k * 0.006, 0, k * jauh + s * 0.006);
      posisi.push(s * jauh + k * 0.006, 0, k * jauh - s * 0.006);
      posisi.push(s * (jauh + rebah), tinggi, k * (jauh + rebah));
      const t = 0.85 + acak() * 0.3;
      for (const [r, g, b] of [[0.07, 0.1, 0.03], [0.07, 0.1, 0.03], [0.21, 0.25, 0.1]] as const) {
        warna.push(r * t, g * t, b * t);
      }
    }
    const bentuk = new BufferGeometry();
    bentuk.setAttribute("position", new BufferAttribute(new Float32Array(posisi), 3));
    bentuk.setAttribute("color", new BufferAttribute(new Float32Array(warna), 3));
    const benih = new Float32Array(RumputDekat.TERBANYAK * 4);
    for (let i = 0; i < benih.length; i++) benih[i] = acak();
    bentuk.setAttribute("benih", new InstancedBufferAttribute(benih, 4));

    const bahan = new MeshBasicMaterial({ vertexColors: true, side: 2 });
    bahan.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, teduh.nilai, { pusat: this.#pusat, waktuAngin });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec4 benih;
          uniform vec3 pusat;
          ${SHADER_TEDUH}
          ${SHADER_ANGIN}`)
        .replace("#include <project_vertex>", `
          float lebar = ${RumputDekat.LEBAR.toFixed(1)};
          vec2 relatif = mod(benih.xy * lebar - pusat.xz, lebar) - lebar * 0.5;
          vec2 akar = pusat.xz + relatif;
          float geser = length(vec2(akar.x, max(0.0, abs(akar.y) - ${(LURUS / 2).toFixed(3)}))) - ${RADIUS.toFixed(1)};
          // Pendek di lintasan, tinggi di luar pagar, dan mengecil di tepi jangkauan.
          float luar = max(smoothstep(${PAGAR_DALAM.toFixed(1)} + 0.15, ${PAGAR_DALAM.toFixed(1)} - 0.3, geser), smoothstep(${PAGAR_LUAR.toFixed(1)} - 0.15, ${PAGAR_LUAR.toFixed(1)} + 0.3, geser));
          float injak = exp(-pow((geser - 0.9) / 1.4, 2.0));
          float tinggi = mix(0.055 * (1.0 - 0.6 * injak), 0.26, luar) * (0.6 + 0.8 * benih.z);
          tinggi *= 1.0 - smoothstep(0.62, 1.0, length(relatif) / (lebar * 0.5));
          float putar = benih.w * 6.283;
          vec2 datar = mat2(cos(putar), sin(putar), -sin(putar), cos(putar)) * transformed.xz * mix(0.9, 1.7, luar);
          float tiup = tiupan(akar) + 0.25 * sin(waktuAngin * 6.0 + benih.w * 30.0);
          datar += vec2(0.83, 0.55) * transformed.y * tinggi * 0.75 * tiup;
          vec4 mvPosition = viewMatrix * vec4(akar.x + datar.x, transformed.y * tinggi * (1.0 - 0.16 * tiup * tiup), akar.y + datar.y, 1.0);
          vColor.rgb *= kenaTeduh(akar);
          gl_Position = projectionMatrix * mvPosition;`);
    };
    this.wujud = new InstancedMesh(bentuk, bahan, RumputDekat.TERBANYAK);
    this.wujud.frustumCulled = false;
  }

  /** `depan` adalah titik di tanah beberapa meter di depan kamera. */
  perbarui(depan: Vector3, jumlah: number): void {
    this.#pusat.value.copy(depan);
    this.wujud.count = jumlah;
    this.wujud.visible = jumlah > 0;
  }
}

/** Bayangan lembut tepat di bawah tiap kuda. Tetap ada saat bayangan matahari dimatikan. */
export class Teduhan {
  readonly wujud: InstancedMesh;
  constructor(jumlah: number) {
    const kertas = document.createElement("canvas");
    kertas.width = kertas.height = 64;
    const kuas = kertas.getContext("2d")!;
    const pudar = kuas.createRadialGradient(32, 32, 2, 32, 32, 31);
    pudar.addColorStop(0, "rgb(0 0 0 / 1)");
    pudar.addColorStop(0.5, "rgb(0 0 0 / 0.55)");
    pudar.addColorStop(1, "rgb(0 0 0 / 0)");
    kuas.fillStyle = pudar;
    kuas.fillRect(0, 0, 64, 64);
    const bentuk = new BufferGeometry();
    bentuk.setAttribute("position", new BufferAttribute(new Float32Array([-0.7, 0, -1.4, 0.7, 0, -1.4, 0.7, 0, 1.4, -0.7, 0, 1.4]), 3));
    bentuk.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    bentuk.setIndex([0, 2, 1, 0, 3, 2]);
    this.wujud = new InstancedMesh(
      bentuk,
      new MeshBasicMaterial({
        map: new CanvasTexture(kertas),
        color: "#141d0c",
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      jumlah,
    );
    this.wujud.instanceMatrix.setUsage(DynamicDrawUsage);
    this.wujud.frustumCulled = false;
  }
}
