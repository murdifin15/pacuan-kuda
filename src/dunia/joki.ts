import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  SkinnedMesh,
  type Texture,
  Vector3,
} from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import urlJoki from "../../aset/olahan/joki.glb?url";
import type { Kuda } from "./kuda.ts";
import { buatPemuat, satukanTulang } from "./pemuat.ts";
import { putarTulang, sendiTengah } from "./sendi.ts";

const X = new Vector3(1, 0, 0);
const BAWAH = new Vector3(0, -1, 0);
const DEPAN = new Vector3(0, 0, 1);
const BELAKANG = new Vector3(0, 0, -1);

// Letak di tubuh kuda saat berdiri tegak, dalam meter. Kuda menghadap +Z.
// Angkanya sama dengan alat/blender/tunggang.py, tempat posenya dicoba.
const DUDUK = new Vector3(0, 1.44, -0.06);
const PIJAKAN = new Vector3(0.305, 1.255, -0.045);
const TANGAN = new Vector3(0.105, 1.655, 0.265);
const SISI_LEHER = new Vector3(0.175, 1.55, 0.66); // tali kendali lewat di luar leher
const TALI_PELANA = new Vector3(0.262, 1.4, 0);
const PUCUK_SANGGURDI = new Vector3(0.078, 0.1, 0.062); // pada joki yang berdiri

/** Bagian bungkukan yang ditanggung tiap ruas. Makin ke atas makin besar, supaya punggungnya membulat. */
const LENGKUNG = { Hips: 0.5, Spine: 0.82, Spine1: 1.12, Spine2: 1.38, Neck: 0.85, Head: 0.16 } as const;

const TULANG = [
  "Hips", "Spine", "Spine1", "Spine2", "Neck", "Head",
  "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand", "RightShoulder", "RightArm", "RightForeArm", "RightHand",
  "LeftUpLeg", "LeftLeg", "LeftFoot", "RightUpLeg", "RightLeg", "RightFoot",
] as const;
type NamaTulang = (typeof TULANG)[number];

export async function muatJoki(saatMaju: (bita: number) => void): Promise<Object3D> {
  const gltf = await buatPemuat().loadAsync(urlJoki, ({ loaded }) => saatMaju(loaded));
  return gltf.scene;
}

/** Menempelkan satu titik ke tulang kuda, supaya titik itu ikut bergerak. */
class Tempelan {
  readonly #tulang: Object3D;
  readonly #letak: Vector3;
  constructor(kuda: Kuda, tulang: string, titik: Vector3) {
    this.#tulang = kuda.tulang(tulang);
    this.#letak = titik.clone().applyMatrix4(kuda.letakTulang(new Matrix4(), this.#tulang).invert());
  }
  /** Letaknya sekarang, dihitung dari kuda. */
  ambil(hasil: Vector3, kuda: Kuda): Vector3 {
    return hasil.copy(this.#letak).applyMatrix4(kuda.letakTulang(sementara, this.#tulang));
  }
}
const sementara = new Matrix4();

type Sisi = {
  tanda: number;
  nama: "Left" | "Right";
  pijakan: Tempelan;
  tangan: Tempelan;
  kekang: Tempelan;
  pelana: Tempelan;
  leher: Tempelan;
};

export class Joki {
  readonly #kuda: Kuda;
  readonly #tubuh: Object3D;
  readonly #tulang = {} as Record<NamaTulang, Object3D>;
  readonly #asal = {} as Record<NamaTulang, Vector3>; // letak sendi saat berdiri
  readonly #letak = {} as Record<NamaTulang, Vector3>; // letak sendi sekarang
  readonly #putar = {} as Record<NamaTulang, Quaternion>;
  readonly #bentuk: { dekat: Object3D; jauh: Object3D };
  readonly #duduk: Tempelan;
  readonly #sisi: Sisi[];
  readonly #tali = new Tali(4);
  readonly #wujud = new Group();
  readonly #pinggul = new Vector3();
  #ayun = 0; // 0 sampai 1, seberapa jauh badan mengikuti irama lari
  #condong = 0; // 0 duduk tegak, 1 setengah berdiri, lebih dari 1 merunduk saat memacu
  #pertama = true;

  /** Dibuat saat kuda masih berdiri di pose asalnya, sebelum animasinya berjalan. */
  constructor(bahan: Object3D, kuda: Kuda, seragam: Texture) {
    this.#kuda = kuda;
    this.#tubuh = clone(bahan);
    satukanTulang(this.#tubuh);
    this.#tubuh.updateMatrixWorld(true);
    for (const nama of TULANG) {
      const tulang = this.#tubuh.getObjectByName(nama);
      if (!tulang) throw new Error(`Tulang ${nama} tidak ada di model joki`);
      this.#tulang[nama] = tulang;
      this.#asal[nama] = tulang.getWorldPosition(new Vector3());
      this.#letak[nama] = this.#asal[nama].clone();
      this.#putar[nama] = new Quaternion();
    }
    const bahanSeragam = new MeshStandardMaterial({ map: seragam, roughness: 0.36, vertexColors: true });
    this.#tubuh.traverse((satu) => {
      if (!(satu instanceof SkinnedMesh)) return;
      const bahan = satu.material as MeshStandardMaterial;
      if (bahan.name === "Seragam") satu.material = bahanSeragam;
    });

    this.#bentuk = {
      dekat: this.#tubuh.getObjectByName("dekat")!,
      jauh: this.#tubuh.getObjectByName("jauh")!,
    };
    this.#duduk = new Tempelan(kuda, "Spine2", DUDUK);
    this.#sisi = ([1, -1] as const).map((tanda) => ({
      tanda,
      nama: tanda > 0 ? "Left" : "Right",
      pijakan: new Tempelan(kuda, "Spine2", balik(PIJAKAN, tanda)),
      tangan: new Tempelan(kuda, "Neck1", balik(TANGAN, tanda)),
      pelana: new Tempelan(kuda, "Spine2", balik(TALI_PELANA, tanda)),
      leher: new Tempelan(kuda, "Neck2", balik(SISI_LEHER, tanda)),
      kekang: new Tempelan(kuda, tanda > 0 ? "kekang_kiri" : "kekang_kanan", kuda.letakAwal(tanda > 0 ? "kekang_kiri" : "kekang_kanan")),
    }));

    this.#wujud.add(this.#tubuh, this.#tali.wujud);
    kuda.wujud.add(this.#wujud);
  }

  /** Dipanggil setelah kuda.perbarui. `pacu` 0 sampai 1. */
  perbarui(dt: number, laju: number, pacu: number): void {
    const sasaran = laju < 2 ? 0.05 : laju < 6 ? 0.55 : 1 + 0.35 * pacu;
    this.#condong = this.#pertama ? sasaran : MathUtils.damp(this.#condong, sasaran, 3.5, dt);
    const dekat = this.#kuda.tingkat === "dekat";
    this.#bentuk.dekat.visible = dekat;
    this.#bentuk.jauh.visible = !dekat;
    this.#tali.wujud.visible = this.#kuda.tingkat !== "jauh";

    this.#aturBadan(dt);
    for (const sisi of this.#sisi) {
      this.#aturKaki(sisi);
      this.#aturTangan(sisi);
    }
    this.#pasang();
    this.#wujud.updateMatrixWorld(true);
    this.#pertama = false;
  }

  #aturBadan(dt: number): void {
    const c = this.#condong;
    const duduk = this.#duduk.ambil(v1, this.#kuda);
    // Lutut joki meredam guncangan, jadi pinggulnya mengikuti punggung kuda dengan terlambat.
    if (this.#pertama) this.#pinggul.copy(duduk);
    this.#pinggul.x = duduk.x;
    this.#pinggul.y = MathUtils.damp(this.#pinggul.y, duduk.y, 14, dt);
    this.#pinggul.z = MathUtils.damp(this.#pinggul.z, duduk.z, 14, dt);
    const berdiri = MathUtils.clamp(c, 0, 1);
    this.#letak.Hips.copy(this.#pinggul);
    // Saat berlari, punggungnya membuka dan menutup mengikuti langkah kuda.
    const { nama, fase } = this.#kuda.langkah;
    this.#ayun = MathUtils.damp(this.#ayun, nama === "Gallop" ? berdiri : 0, 3, dt);
    const irama = 2 * Math.PI * fase;
    this.#letak.Hips.y += 0.122 + 0.115 * berdiri - 0.03 * Math.max(0, c - 1) + 0.012 * this.#ayun * Math.sin(irama + 1.1);
    this.#letak.Hips.z += -0.02 - 0.165 * berdiri + 0.014 * this.#ayun * Math.cos(irama);

    const bungkuk = MathUtils.degToRad(8 + 50 * berdiri + 22 * Math.max(0, c - 1) + 4.5 * this.#ayun * Math.sin(irama + 0.4));
    for (const [ruas, bagian] of Object.entries(LENGKUNG)) this.#putar[ruas as NamaTulang].setFromAxisAngle(X, bungkuk * bagian);
    this.#putar.LeftShoulder.copy(this.#putar.Spine2);
    this.#putar.RightShoulder.copy(this.#putar.Spine2);
    this.#turunkan("Spine", "Hips");
    this.#turunkan("Spine1", "Spine");
    this.#turunkan("Spine2", "Spine1");
    this.#turunkan("Neck", "Spine2");
    this.#turunkan("Head", "Neck");
  }

  #aturKaki({ tanda, nama, pijakan, pelana }: Sisi): void {
    const [paha, betis, kaki] = [`${nama}UpLeg`, `${nama}Leg`, `${nama}Foot`] as const;
    this.#turunkan(paha, "Hips");
    pijakan.ambil(this.#letak[kaki], this.#kuda);
    const tekuk = v2.set(tanda * 0.42, 0.3, 1).normalize();
    this.#duaRuas(paha, betis, kaki, BAWAH, DEPAN, tekuk);
    // Ujung kaki sedikit keluar.
    this.#putar[kaki].setFromAxisAngle(X, 0.1).multiply(q1.setFromAxisAngle(BAWAH, -tanda * 0.22));

    const injak = v3.set(PUCUK_SANGGURDI.x * tanda, PUCUK_SANGGURDI.y, PUCUK_SANGGURDI.z).sub(this.#asal[kaki]);
    injak.applyQuaternion(this.#putar[kaki]).add(this.#letak[kaki]);
    this.#tali.atur(tanda > 0 ? 2 : 3, pelana.ambil(v4, this.#kuda), injak);
  }

  #aturTangan({ tanda, nama, tangan, kekang, leher }: Sisi): void {
    const [bahu, lengan, siku, telapak] = [`${nama}Shoulder`, `${nama}Arm`, `${nama}ForeArm`, `${nama}Hand`] as const;
    this.#turunkan(bahu, "Spine2");
    this.#turunkan(lengan, bahu);
    const tujuan = tangan.ambil(this.#letak[telapak], this.#kuda);
    // Saat duduk tegak tangan ditarik mendekat, saat memacu didorong ke depan.
    tujuan.z += 0.13 * (this.#condong - 1);
    const tekuk = v2.set(tanda * 0.42, -0.75, -0.55).normalize();
    this.#duaRuas(lengan, siku, telapak, v3.set(tanda, 0, 0), BELAKANG, tekuk);
    this.#putar[telapak].copy(this.#putar[siku]);

    const genggam = v3.set(tanda * 0.062, 0, 0).applyQuaternion(this.#putar[telapak]);
    genggam.add(this.#letak[telapak]);
    this.#tali.atur(tanda > 0 ? 0 : 1, genggam, kekang.ambil(v4, this.#kuda), leher.ambil(v5, this.#kuda));
  }

  /** Menghitung letak sendi dari sendi induknya. */
  #turunkan(anak: NamaTulang, induk: NamaTulang): void {
    this.#letak[anak]
      .subVectors(this.#asal[anak], this.#asal[induk])
      .applyQuaternion(this.#putar[induk])
      .add(this.#letak[induk]);
  }

  /** Mengarahkan paha-betis atau lengan atas-bawah supaya ujungnya tepat di tujuan. */
  #duaRuas(atas: NamaTulang, bawah: NamaTulang, ujung: NamaTulang, arahAsal: Vector3, tekukAsal: Vector3, tekuk: Vector3): void {
    const p = this.#letak;
    const panjangAtas = this.#asal[atas].distanceTo(this.#asal[bawah]);
    const panjangBawah = this.#asal[bawah].distanceTo(this.#asal[ujung]);
    sendiTengah(p[bawah], p[atas], p[ujung], panjangAtas, panjangBawah, tekuk);
    const arah = v5.subVectors(p[bawah], p[atas]).normalize();
    putarTulang(this.#putar[atas], arahAsal, tekukAsal, arah, tekuk);
    arah.subVectors(p[ujung], p[bawah]).normalize();
    putarTulang(this.#putar[bawah], arahAsal, tekukAsal, arah, tekuk);
  }

  /** Memindahkan hasil hitungan ke tulang model. */
  #pasang(): void {
    this.#tulang.Hips.position.copy(this.#letak.Hips);
    for (const nama of TULANG) {
      const tulang = this.#tulang[nama];
      const induk = this.#putar[tulang.parent!.name as NamaTulang];
      tulang.quaternion.copy(this.#putar[nama]);
      if (induk) tulang.quaternion.premultiply(q1.copy(induk).invert());
    }
  }
}

const v1 = new Vector3();
const v2 = new Vector3();
const v3 = new Vector3();
const v4 = new Vector3();
const v5 = new Vector3();
const p1 = new Vector3();
const q1 = new Quaternion();

function balik(titik: Vector3, tanda: number): Vector3 {
  return new Vector3(titik.x * tanda, titik.y, titik.z);
}

/** Beberapa tali tipis dalam satu benda: dua tali kendali dan dua tali sanggurdi. */
class Tali {
  static readonly RUAS = 8;
  static readonly JARI = 0.0065;
  readonly wujud: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly #posisi: BufferAttribute;

  constructor(jumlah: number) {
    const cincin = Tali.RUAS + 1;
    this.#posisi = new BufferAttribute(new Float32Array(jumlah * cincin * 3 * 3), 3).setUsage(DynamicDrawUsage);
    const arah = new Float32Array(jumlah * cincin * 3 * 3);
    const indeks: number[] = [];
    for (let i = 0; i < jumlah * cincin * 3; i++) arah.set(SISI[i % 3]!.toArray(), i * 3);
    for (let t = 0; t < jumlah; t++) {
      for (let r = 0; r < Tali.RUAS; r++) {
        for (let s = 0; s < 3; s++) {
          const a = (t * cincin + r) * 3 + s;
          const b = (t * cincin + r) * 3 + ((s + 1) % 3);
          indeks.push(a, b, a + 3, b, b + 3, a + 3);
        }
      }
    }
    const bentuk = new BufferGeometry();
    bentuk.setAttribute("position", this.#posisi);
    bentuk.setAttribute("normal", new BufferAttribute(arah, 3));
    bentuk.setIndex(indeks);
    this.wujud = new Mesh(bentuk, BAHAN_TALI);
    this.wujud.frustumCulled = false;
  }

  /** Tali melengkung melewati titik `lewat` di tengahnya, atau lurus bila tidak diisi. */
  atur(ke: number, dari: Vector3, sampai: Vector3, lewat?: Vector3): void {
    const awal = ke * (Tali.RUAS + 1) * 3;
    for (let r = 0; r <= Tali.RUAS; r++) {
      const t = r / Tali.RUAS;
      p1.lerpVectors(dari, sampai, t);
      if (lewat) {
        const geser = 4 * t * (1 - t);
        p1.addScaledVector(lewat, geser).addScaledVector(dari, -geser / 2).addScaledVector(sampai, -geser / 2);
      }
      for (let s = 0; s < 3; s++) {
        const n = SISI[s]!;
        this.#posisi.setXYZ(
          awal + r * 3 + s,
          p1.x + n.x * Tali.JARI,
          p1.y + n.y * Tali.JARI,
          p1.z,
        );
      }
    }
    this.#posisi.needsUpdate = true;
  }
}
const SISI = [0, 1, 2].map((i) => new Vector3(Math.sin((i * 2 * Math.PI) / 3), Math.cos((i * 2 * Math.PI) / 3), 0));
const BAHAN_TALI = new MeshStandardMaterial({ color: "#2a1a12", roughness: 0.6, side: DoubleSide });
