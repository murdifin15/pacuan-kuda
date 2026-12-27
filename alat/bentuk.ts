// Alat bersama untuk membuat pakaian dan perlengkapan yang menempel di tubuh sebuah model.
import type { Document, Primitive } from "@gltf-transform/core";
import { BufferAttribute, BufferGeometry, type Color, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";

/** Satu titik di kulit model, beserta tulang yang menggerakkannya. */
export type Kulit = { p: Vector3; n: Vector3; tulang: number[]; bobot: number[] };
export type Titik = Kulit & { uv: [number, number]; warna: Color };

export const DERAJAT = Math.PI / 180;

export function angkat(kulit: Kulit, jarak: number): Kulit {
  return { ...kulit, p: kulit.p.clone().addScaledVector(kulit.n, jarak) };
}

/** Membuang pengaruh tulang tertentu, misalnya kaki, lalu membagi rata sisanya. */
export function tanpaTulang(kulit: Kulit, dibuang: Set<number>, ganti: number): Kulit {
  const bobot = kulit.bobot.map((b, i) => (dibuang.has(kulit.tulang[i]!) ? 0 : b));
  const jumlah = bobot.reduce((a, b) => a + b, 0);
  if (jumlah < 0.05) return { ...kulit, tulang: [ganti, 0, 0, 0], bobot: [1, 0, 0, 0] };
  return { ...kulit, bobot: bobot.map((b) => b / jumlah) };
}

export function halus(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** Kulit model yang bisa ditembak sinar. */
export class Permukaan {
  readonly #sinar = new Raycaster();
  readonly #jaring: { mesh: Mesh; asal: Primitive }[];

  readonly #geser: number[];

  /** `adaHelai` untuk model berbulu: helai yang menonjol dari kulit akan diabaikan. */
  constructor(primitif: Primitive[], adaHelai: boolean) {
    this.#geser = adaHelai ? [-0.012, -0.006, 0, 0.006, 0.012] : [0];
    this.#jaring = primitif.map((asal) => {
      const bentuk = new BufferGeometry();
      bentuk.setAttribute("position", new BufferAttribute(new Float32Array(asal.getAttribute("POSITION")!.getArray()!), 3));
      bentuk.setIndex(new BufferAttribute(new Uint32Array(asal.getIndices()!.getArray()!), 1));
      return { mesh: new Mesh(bentuk, new MeshBasicMaterial({ side: DoubleSide })), asal };
    });
  }

  /** Mencari kulit dari titik sejauh `mulai` meter di luar pusat, bergerak ke dalam. */
  tembak(pusat: Vector3, arah: Vector3, mulai: number): Kulit {
    const satuan = arah.clone().normalize();
    // Median dari beberapa sinar berdekatan mengabaikan helai surai.
    const samping = new Vector3().crossVectors(satuan, new Vector3(1, 0.01, 0)).normalize();
    const kena = this.#geser
      .map((geser) => this.#satu(pusat.clone().addScaledVector(samping, geser), satuan, mulai))
      .filter((hasil) => hasil !== null)
      .sort((a, b) => a.jauh - b.jauh);
    const tengah = kena[Math.floor(kena.length / 2)];
    if (!tengah) return this.#terdekat(pusat.clone().addScaledVector(satuan, mulai), satuan);

    const { asal, titik, jauh } = tengah;
    return {
      p: pusat.clone().addScaledVector(satuan, jauh),
      n: satuan,
      tulang: asal.getAttribute("JOINTS_0")!.getElement(titik, []),
      bobot: asal.getAttribute("WEIGHTS_0")!.getElement(titik, []),
    };
  }

  /** Titik awal sinar sudah berada di dalam tubuh, misalnya di pangkal lengan. Pakai kulit terdekat. */
  #terdekat(p: Vector3, n: Vector3): Kulit {
    let hasil = { jarak: 0.1, asal: null as Primitive | null, titik: 0 };
    const q = new Vector3();
    for (const { mesh, asal } of this.#jaring) {
      const posisi = mesh.geometry.getAttribute("position");
      for (let titik = 0; titik < posisi.count; titik++) {
        const jarak = q.fromBufferAttribute(posisi, titik).distanceTo(p);
        if (jarak < hasil.jarak) hasil = { jarak, asal, titik };
      }
    }
    if (!hasil.asal) throw new Error(`Tidak ada kulit di dekat ${p.toArray().map((x) => x.toFixed(2))}`);
    return {
      p,
      n,
      tulang: hasil.asal.getAttribute("JOINTS_0")!.getElement(hasil.titik, []),
      bobot: hasil.asal.getAttribute("WEIGHTS_0")!.getElement(hasil.titik, []),
    };
  }

  #satu(pusat: Vector3, arah: Vector3, mulai: number) {
    this.#sinar.far = mulai; // jangan tembus sampai ke sisi seberang
    this.#sinar.set(pusat.clone().addScaledVector(arah, mulai), arah.clone().negate());
    let hasil: { jauh: number; asal: Primitive; titik: number } | null = null;
    for (const { mesh, asal } of this.#jaring) {
      const [kena] = this.#sinar.intersectObject(mesh);
      if (!kena?.face) continue;
      const jauh = mulai - kena.distance;
      if (hasil && hasil.jauh >= jauh) continue;
      const posisi = mesh.geometry.getAttribute("position");
      const [titik] = [kena.face.a, kena.face.b, kena.face.c]
        .map((i) => ({ i, d: new Vector3().fromBufferAttribute(posisi, i).distanceTo(kena.point) }))
        .sort((a, b) => a.d - b.d);
      hasil = { jauh, asal, titik: titik!.i };
    }
    return hasil;
  }
}

/** Kumpulan bidang berpetak yang digabung menjadi satu benda. */
export class Lembaran {
  readonly #titik: Titik[] = [];
  readonly #indeks: number[] = [];

  get segitiga(): number {
    return this.#indeks.length / 3;
  }

  isi(lebar: number, tinggi: number, buat: (u: number, v: number) => Titik): void {
    const awal = this.#titik.length;
    for (let y = 0; y <= tinggi; y++) {
      for (let x = 0; x <= lebar; x++) this.#titik.push(buat(x / lebar, y / tinggi));
    }
    for (let y = 0; y < tinggi; y++) {
      for (let x = 0; x < lebar; x++) {
        const a = awal + y * (lebar + 1) + x;
        const c = a + lebar + 1;
        this.#indeks.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
  }

  primitif(dokumen: Document): Primitive {
    this.#hadapkanKeluar();
    const bentuk = new BufferGeometry();
    bentuk.setAttribute("position", new BufferAttribute(this.#larik((t) => t.p.toArray()), 3));
    bentuk.setIndex(this.#indeks);
    bentuk.computeVertexNormals();
    const normal = bentuk.getAttribute("normal");

    const wadah = dokumen.getRoot().listBuffers()[0]!;
    const data = (tipe: "SCALAR" | "VEC2" | "VEC3" | "VEC4", isi: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>) =>
      dokumen.createAccessor().setType(tipe).setArray(isi).setBuffer(wadah);
    return dokumen
      .createPrimitive()
      .setIndices(data("SCALAR", new Uint16Array(this.#indeks)))
      .setAttribute("POSITION", data("VEC3", this.#larik((t) => t.p.toArray())))
      .setAttribute("NORMAL", data("VEC3", new Float32Array(normal.array)))
      .setAttribute("TEXCOORD_0", data("VEC2", this.#larik((t) => t.uv)))
      .setAttribute("COLOR_0", data("VEC3", this.#larik((t) => t.warna.toArray())))
      .setAttribute("JOINTS_0", data("VEC4", new Uint16Array(this.#titik.flatMap((t) => t.tulang))))
      .setAttribute("WEIGHTS_0", data("VEC4", this.#larik((t) => t.bobot)));
  }

  /** Urutan titik menentukan sisi depan segitiga. Yang menghadap ke dalam dibalik. */
  #hadapkanKeluar(): void {
    for (let i = 0; i < this.#indeks.length; i += 3) {
      const [a, b, c] = this.#indeks.slice(i, i + 3).map((n) => this.#titik[n]!) as [Titik, Titik, Titik];
      const arah = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      if (arah.dot(a.n) >= 0) continue;
      const simpan = this.#indeks[i + 1]!;
      this.#indeks[i + 1] = this.#indeks[i + 2]!;
      this.#indeks[i + 2] = simpan;
    }
  }

  #larik(ambil: (titik: Titik) => number[]): Float32Array<ArrayBuffer> {
    return new Float32Array(this.#titik.flatMap(ambil));
  }
}
