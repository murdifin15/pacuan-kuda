import {
  AnimationMixer,
  Group,
  Matrix4,
  type AnimationAction,
  type AnimationClip,
  type MeshStandardMaterial,
  type Object3D,
  SkinnedMesh,
  type Texture,
  Vector3,
} from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import urlKuda from "../../aset/olahan/kuda.glb?url";
import type { Langkah, NamaLangkah } from "../suara/langkah.ts";
import { BULU, warnaiBulu } from "./bulu.ts";
import { buatPemuat, satukanTulang } from "./pemuat.ts";

export type Tingkat = "dekat" | "sedang" | "jauh";
const TINGKAT: Tingkat[] = ["dekat", "sedang", "jauh"];

// Laju asli tiap animasi dalam meter per detik, diukur dari gerak kaki saat menapak.
// Dipakai supaya kaki tidak tampak meluncur di tanah.
const LANGKAH = [
  { nama: "Idle", laju: 0 },
  { nama: "Walk", laju: 0.98 },
  { nama: "Trot", laju: 3.35 },
  { nama: "Gallop", laju: 9.5 },
] as const;

// Di atas ini kaki tampak bergetar. Sisanya terasa sebagai langkah yang lebih panjang.
const IRAMA_TERCEPAT = 1.8;

export type BahanKuda = { model: Object3D; animasi: AnimationClip[] };

export async function muatKuda(saatMaju: (bita: number) => void): Promise<BahanKuda> {
  const gltf = await buatPemuat().loadAsync(urlKuda, ({ loaded }) => saatMaju(loaded));
  return { model: gltf.scene, animasi: gltf.animations };
}

export class Kuda {
  readonly wujud = new Group();
  readonly #pencampur: AnimationMixer;
  readonly #aksi: AnimationAction[];
  readonly #bentuk: Record<Tingkat, Object3D>;

  readonly #kulit: Object3D;
  readonly #tubuh: Object3D;
  readonly #kebalikan = new Matrix4();
  readonly #letakAwal = new Map<string, Vector3>();
  tingkat: Tingkat = "dekat";
  /** Keringatnya: 0 kering, 1 basah. */
  readonly basah: { value: number };

  readonly #irama: number;

  /** awalLangkah (0 sampai 1) membuat tiap kuda melangkah di waktu yang berbeda. */
  constructor({ model, animasi }: BahanKuda, nomor: number, gambarKain: Texture, awalLangkah = 0) {
    const tubuh = clone(model);
    const bulu = BULU[nomor];
    this.basah = warnaiBulu(tubuh, bulu);
    this.#irama = bulu?.irama ?? 1;
    satukanTulang(tubuh);
    this.#tubuh = tubuh;
    this.wujud.add(tubuh);
    tubuh.updateMatrixWorld(true);
    for (const nama of ["kekang_kiri", "kekang_kanan"]) {
      this.#letakAwal.set(nama, this.tulang(nama).getWorldPosition(new Vector3()));
    }

    this.#bentuk = Object.fromEntries(
      TINGKAT.map((nama) => [nama, tubuh.getObjectByName(nama)!]),
    ) as Record<Tingkat, Object3D>;
    this.#kulit = tubuh.getObjectByName("kulit")!;
    this.pakaiTingkat("dekat");

    const kain = tubuh.getObjectByName("kain_kain") as SkinnedMesh;
    const bahan = (kain.material as MeshStandardMaterial).clone();
    bahan.map = gambarKain;
    kain.material = bahan;

    // Yang menempel di badan tidak perlu bayangan sendiri. Ini memangkas kerja HP.
    tubuh.traverse((satu) => {
      if (/_(kain|kulit|mata)$/.test(satu.name)) satu.castShadow = false;
    });

    this.#pencampur = new AnimationMixer(tubuh);
    this.#aksi = LANGKAH.map(({ nama }) => {
      const klip = animasi.find((a) => a.name === nama);
      if (!klip) throw new Error(`Animasi ${nama} tidak ada di model kuda`);
      const aksi = this.#pencampur.clipAction(klip).play();
      aksi.time = awalLangkah * klip.duration;
      return aksi;
    });
  }

  tulang(nama: string): Object3D {
    const tulang = this.#tubuh.getObjectByName(nama);
    if (!tulang) throw new Error(`Tulang ${nama} tidak ada di model kuda`);
    return tulang;
  }

  /** Letak penanda saat kuda berdiri di pose asalnya. */
  letakAwal(nama: string): Vector3 {
    return this.#letakAwal.get(nama)!;
  }

  /** Letak tulang terhadap kuda, bukan terhadap dunia. */
  letakTulang(hasil: Matrix4, tulang: Object3D): Matrix4 {
    return hasil.multiplyMatrices(this.#kebalikan, tulang.matrixWorld);
  }

  pakaiTingkat(tingkat: Tingkat): void {
    this.tingkat = tingkat;
    for (const nama of TINGKAT) this.#bentuk[nama].visible = nama === tingkat;
    // Tali kekang terlalu tipis untuk terlihat dari jauh. Kain bernomor selalu tampil.
    this.#kulit.visible = tingkat !== "jauh";
  }

  /** Langkah yang sedang paling terlihat, untuk mencocokkan bunyi derapnya. */
  get langkah(): Langkah {
    const aksi = this.#aksi.reduce((a, b) => (b.getEffectiveWeight() > a.getEffectiveWeight() ? b : a));
    const { duration, name } = aksi.getClip();
    return { nama: name as NamaLangkah, fase: (aksi.time / duration) % 1, irama: aksi.getEffectiveTimeScale() / duration };
  }

  /** Memajukan animasi. Dua langkah terdekat dicampur sesuai laju kuda. Laju negatif berarti melangkah mundur. */
  perbarui(dt: number, laju: number): void {
    const bobot = campuranLangkah(Math.abs(laju));
    this.#aksi.forEach((aksi, i) => {
      const asli = LANGKAH[i]!.laju;
      aksi.setEffectiveWeight(bobot[i]!);
      aksi.setEffectiveTimeScale(asli === 0 ? 1 : Math.min(laju / asli, IRAMA_TERCEPAT) * this.#irama);
    });
    this.#pencampur.update(dt);
    // Hanya tubuh kuda. Joki membaca hasilnya, lalu menghitung tubuhnya sendiri.
    this.wujud.updateWorldMatrix(false, false);
    this.#tubuh.updateMatrixWorld(true);
    this.#kebalikan.copy(this.wujud.matrixWorld).invert();
  }
}

/** Bobot tiap animasi untuk satu laju. Jumlahnya selalu 1. */
export function campuranLangkah(laju: number): number[] {
  const bobot: number[] = LANGKAH.map(() => 0);
  const atas = LANGKAH.findIndex((langkah) => langkah.laju > laju);
  if (atas === -1) {
    bobot[LANGKAH.length - 1] = 1;
    return bobot;
  }
  const bawah = atas - 1;
  const jarak = LANGKAH[atas]!.laju - LANGKAH[bawah]!.laju;
  // Kuda berpindah langkah dengan cepat, jadi campurannya hanya di tengah rentang.
  const posisi = (laju - LANGKAH[bawah]!.laju) / jarak;
  const halus = Math.min(1, Math.max(0, (posisi - 0.35) / 0.3));
  bobot[atas] = halus;
  bobot[bawah] = 1 - halus;
  return bobot;
}
