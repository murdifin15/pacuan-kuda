import {
  CanvasTexture,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  PlaneGeometry,
  type Texture,
  Vector3,
} from "three";
import type { KeadaanKuda } from "../balapan/kuda.ts";
import { STAMINA } from "../balapan/setelan.ts";
import { buatAcak } from "../acak.ts";
import type { Kuda } from "./kuda.ts";

const PER_KUDA = 30;

/** Seberapa payah napas kuda: 0 saat tenaganya masih banyak, 1 saat kelelahan. */
export function kepayahan({ stamina, lelah }: Pick<KeadaanKuda, "stamina" | "lelah">): number {
  if (lelah) return 1;
  return MathUtils.clamp(1 - stamina / (0.7 * STAMINA.penuh), 0, 0.85);
}

type Butir = { letak: Vector3; arah: Vector3; umur: number; usia: number; besar: number; pekat: number; putar: number };

/** Uap napas kuda di udara dingin. Makin lelah kudanya, makin tebal dan cepat uapnya. */
export class Uap {
  readonly wujud: InstancedMesh;
  readonly #butir: Butir[];
  readonly #letak: InstancedBufferAttribute;
  readonly #rupa: InstancedBufferAttribute;
  readonly #napas: { fase: number; tunggu: number }[];
  readonly #acak = buatAcak(77);
  #berikut = 0;

  constructor(jumlahKuda: number, gambar: Texture) {
    const jumlah = jumlahKuda * PER_KUDA;
    this.#butir = Array.from({ length: jumlah }, () => ({
      letak: new Vector3(), arah: new Vector3(), umur: 1, usia: 1, besar: 0, pekat: 0, putar: 0,
    }));
    this.#napas = Array.from({ length: jumlahKuda }, (_, i) => ({ fase: i * 0.31, tunggu: 0 }));
    this.#letak = new InstancedBufferAttribute(new Float32Array(jumlah * 4), 4).setUsage(DynamicDrawUsage);
    this.#rupa = new InstancedBufferAttribute(new Float32Array(jumlah * 2), 2).setUsage(DynamicDrawUsage);
    const bentuk = new PlaneGeometry(1, 1);
    bentuk.setAttribute("letak", this.#letak);
    bentuk.setAttribute("rupa", this.#rupa);

    const bahan = new MeshBasicMaterial({ map: gambar, color: "#f4f6f3", transparent: true, depthWrite: false, toneMapped: false });
    bahan.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec4 letak;
          attribute vec2 rupa;
          varying float pekat;`)
        .replace("#include <project_vertex>", `
          vec4 mvPosition = viewMatrix * vec4(letak.xyz, 1.0);
          float s = sin(rupa.y), k = cos(rupa.y);
          mvPosition.xy += mat2(k, s, -s, k) * position.xy * letak.w;
          // Uap yang hampir menyentuh kamera memudar, supaya tidak menutupi layar.
          pekat = rupa.x * smoothstep(1.2, 3.2, -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float pekat;")
        .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a *= pekat;");
    };
    this.wujud = new InstancedMesh(bentuk, bahan, jumlah);
    this.wujud.frustumCulled = false;
    this.wujud.renderOrder = 5;
  }

  /** Dipanggil untuk tiap kuda yang terlihat, setelah tubuhnya digerakkan. */
  hembuskan(ke: number, dt: number, kuda: Kuda, keadaan: KeadaanKuda, arahHadap: number): void {
    const napas = this.#napas[ke]!;
    const payah = kepayahan(keadaan);
    const lari = MathUtils.clamp(keadaan.laju / 12, 0, 1);
    napas.fase += dt * MathUtils.lerp(0.35, MathUtils.lerp(1.5, 2.6, payah), lari);
    if (napas.fase % 1 > 0.45) return; // sedang menarik napas
    napas.tunggu -= dt;
    if (napas.tunggu > 0) return;
    napas.tunggu = 1 / MathUtils.lerp(13, 24, payah);

    const acak = this.#acak;
    const [s, k] = [Math.sin(arahHadap), Math.cos(arahHadap)];
    for (const [sisi, tulang] of [[1, "kekang_kiri"], [-1, "kekang_kanan"]] as const) {
      const satu = this.#butir[this.#berikut]!;
      this.#berikut = (this.#berikut + 1) % this.#butir.length;
      satu.letak.setFromMatrixPosition(kuda.tulang(tulang).matrixWorld);
      const depan = keadaan.laju * 0.94 + 1.4 + acak() * 0.8;
      const samping = sisi * (0.7 + acak() * 1.1 + 0.5 * payah);
      satu.arah.set(s * depan + k * samping, -0.15 + acak() * 0.6, k * depan - s * samping);
      satu.letak.addScaledVector(satu.arah, 0.012);
      satu.umur = 0;
      satu.usia = MathUtils.lerp(0.55, 0.95, payah) * (0.8 + acak() * 0.4) * (lari < 0.5 ? 1.8 : 1);
      satu.besar = MathUtils.lerp(0.5, 1.15, payah) * (0.75 + acak() * 0.5);
      satu.pekat = MathUtils.lerp(0.3, 0.55, payah);
      satu.putar = acak() * 6.28;
    }
  }

  /** Apakah seekor kuda sedang menghembuskan napas, supaya bunyinya serempak dengan uapnya. */
  menghembus(ke: number): boolean {
    return this.#napas[ke]!.fase % 1 <= 0.45;
  }

  perbarui(dt: number): void {
    const hambat = Math.exp(-1.5 * dt);
    this.#butir.forEach((satu, i) => {
      satu.umur = Math.min(satu.usia, satu.umur + dt);
      const t = satu.umur / satu.usia;
      satu.arah.multiplyScalar(hambat);
      satu.arah.y += 0.5 * dt;
      satu.letak.addScaledVector(satu.arah, dt);
      const { x, y, z } = satu.letak;
      this.#letak.setXYZW(i, x, y, z, 0.09 + satu.besar * Math.sqrt(t));
      this.#rupa.setXY(i, satu.pekat * Math.min(1, t * 9) * (1 - t) ** 1.4, satu.putar + t * 0.8);
    });
    this.#letak.needsUpdate = true;
    this.#rupa.needsUpdate = true;
  }

  /** Menghapus uap yang tersisa, misalnya saat kuda dikembalikan ke gerbang. */
  bersihkan(): void {
    for (const satu of this.#butir) satu.umur = satu.usia;
  }
}

/** Gumpalan lembut, dipakai juga oleh debu. */
export function gambarUap(): CanvasTexture {
  const L = 128;
  const acak = buatAcak(5);
  const kertas = document.createElement("canvas");
  kertas.width = kertas.height = L;
  const kuas = kertas.getContext("2d")!;
  for (let i = 0; i < 26; i++) {
    const sudut = acak() * 6.28;
    const jauh = Math.sqrt(acak()) * 30;
    const r = 16 + acak() * 16;
    const [x, y] = [L / 2 + Math.cos(sudut) * jauh, L / 2 + Math.sin(sudut) * jauh];
    const pudar = kuas.createRadialGradient(x, y, 0, x, y, r);
    pudar.addColorStop(0, "rgb(255 255 255 / 0.2)");
    pudar.addColorStop(1, "rgb(255 255 255 / 0)");
    kuas.fillStyle = pudar;
    kuas.fillRect(0, 0, L, L);
  }
  return new CanvasTexture(kertas);
}
