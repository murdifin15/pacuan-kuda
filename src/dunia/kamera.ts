import { Frustum, MathUtils, Matrix4, PerspectiveCamera, Sphere, Vector3 } from "three";
import { letakDi } from "../balapan/lintasan.ts";

/** `siap` bernilai true selama gerbang masih tertutup. */
export type Sasaran = { jarak: number; geser: number; pacu: number; siap: boolean };

/** Balapan: di belakang joki. Yang lain dari samping, supaya kudanya terlihat utuh. */
export type Pandangan = "mulai" | "balapan" | "finis" | "hasil";

/** Letak kamera dan titik yang dilihat, diukur dari kuda: ke depan, ke luar, dan ke atas. Lalu lebar pandangannya dalam derajat. */
const DARI_SAMPING = {
  mulai: { mata: [2.45, -3.85, 1.25], lihat: [0.1, 0, 1.24], sudut: 38 },
  finis: { mata: [1.6, -5.2, 1.35], lihat: [0.5, 0, 1.3], sudut: 42 },
  hasil: { mata: [4.6, -4.4, 1.9], lihat: [0.1, 0, 1.25], sudut: 38 },
} as const;

const DI_BELAKANG = 5.4;
const DI_DEPAN = 8; // titik yang dilihat, di depan kuda
const TINGGI = 2.75;

/** Kamera di belakang joki. Berjalan di sepanjang lintasan, jadi ikut melengkung di tikungan. */
export class KameraBalap {
  readonly kamera = new PerspectiveCamera(45, 1, 0.2, 2200);
  readonly #tenang = matchMedia("(prefers-reduced-motion: reduce)");
  readonly #lihat = new Vector3();
  readonly #pandangan = new Frustum();
  readonly #gabungan = new Matrix4();
  readonly #bola = new Sphere(new Vector3(), 4);
  #modus: Pandangan = "balapan";
  #geser = 0;
  #siap = 0;
  #pacu = 0;
  #pertama = true;
  /** Mata, lihat, sudut, lalu geseran gambar mendatar dan tegak. Berubah perlahan saat berpindah dari finis ke hasil. */
  readonly #samping = new Float64Array(9);

  /** Apakah sebuah kuda terlihat. Jari-jarinya dilebihkan supaya bayangannya ikut dihitung. */
  melihat(titik: Vector3): boolean {
    this.#bola.center.copy(titik).setY(1.2);
    return this.#pandangan.intersectsSphere(this.#bola);
  }


  get pandangan(): Pandangan {
    return this.#modus;
  }

  set pandangan(nilai: Pandangan) {
    // Menjelang finis kameranya berayun dari belakang ke samping, lalu ke pandangan hasil. Selain itu langsung berganti.
    this.#pertama = !(nilai === "finis" || (nilai === "hasil" && this.#modus === "finis"));
    this.#modus = nilai;
    if (nilai === "balapan") this.kamera.clearViewOffset();
  }

  #dariSamping(dt: number, { jarak, geser }: Sasaran, modus: keyof typeof DARI_SAMPING): void {
    const { mata, lihat, sudut } = DARI_SAMPING[modus];
    const s = this.#samping;
    [...mata, ...lihat, sudut, ...this.#ruangKosong()].forEach((tujuan, i) => {
      s[i] = this.#pertama ? tujuan : MathUtils.damp(s[i]!, tujuan, i > 2 && i < 6 ? 8 : 3, dt); // arah pandang menyusul lebih cepat, supaya kudanya tetap di gambar
    });
    this.#pertama = false;
    const letak = letakDi(jarak + s[0]!, geser + s[1]!);
    const titik = letakDi(jarak + s[3]!, geser + s[4]!);
    this.kamera.position.set(letak.x, s[2]!, letak.z);
    this.#lihat.set(titik.x, s[5]!, titik.z);
    this.#aturLebar(s[6]!);
    this.kamera.setViewOffset(innerWidth, innerHeight, s[7]! * innerWidth, s[8]! * innerHeight, innerWidth, innerHeight);
  }

  /** Tombol menempati sisi kiri, atau sisi bawah di layar tegak. Kudanya digeser ke bagian yang kosong. */
  #ruangKosong(): [mendatar: number, tegak: number] {
    if (this.#modus === "finis") return [0, 0];
    return innerWidth > innerHeight ? [-0.2, 0] : [0, this.#modus === "hasil" ? 0.24 : 0.1];
  }

  perbarui(dt: number, sasaran: Sasaran): void {
    if (this.#modus === "balapan") this.#dariBelakang(dt, sasaran);
    else this.#dariSamping(dt, sasaran, this.#modus);
    this.kamera.lookAt(this.#lihat);
    this.kamera.updateMatrixWorld();
    this.#pandangan.setFromProjectionMatrix(
      this.#gabungan.multiplyMatrices(this.kamera.projectionMatrix, this.kamera.matrixWorldInverse),
    );
  }

  #dariBelakang(dt: number, { jarak, geser, pacu, siap }: Sasaran): void {
    // Kamera tertinggal sedikit saat kuda bergeser, sehingga gerakannya terasa.
    this.#geser = this.#pertama ? geser : MathUtils.damp(this.#geser, geser, 3.2, dt);
    this.#pacu = this.#pertama || this.#tenang.matches ? 0 : MathUtils.damp(this.#pacu, pacu, 1.6, dt);
    // Selama bersiap kamera lebih tinggi dan jauh, lalu tertarik ke joki saat gerbang terbuka.
    const tujuan = siap && !this.#tenang.matches ? 1 : 0;
    this.#siap = this.#pertama ? tujuan : MathUtils.damp(this.#siap, tujuan, 3.4, dt);
    this.#pertama = false;

    const belakang = letakDi(jarak - DI_BELAKANG - 0.5 * this.#pacu - 3.4 * this.#siap, this.#geser);
    const depan = letakDi(jarak + DI_DEPAN, MathUtils.lerp(this.#geser, geser, 0.5));
    // Turun lebih dulu, supaya lewat di bawah papan nomor gerbang dan tidak menembusnya.
    this.kamera.position.set(belakang.x, TINGGI + 2 * Math.max(0, this.#siap - 0.25), belakang.z);
    this.#lihat.set(depan.x, 1.35, depan.z);
    const sudut = 45 + 8 * this.#pacu;
    this.#aturLebar(sudut);
    // Dicatat dari kuda juga, sebagai awal ayunan kamera menjelang finis.
    this.#samping.set([-DI_BELAKANG - 0.5 * this.#pacu, this.#geser - geser, TINGGI, DI_DEPAN, 0, 1.35, sudut, 0, 0]);
  }

  /** Di layar tegak, pandangan dilebarkan supaya kuda di samping tetap terlihat. */
  #aturLebar(sudut: number): void {
    const { aspect } = this.kamera;
    const paling = 2 * Math.atan(Math.tan(MathUtils.degToRad(sudut) / 2) * Math.max(1, 0.95 / aspect));
    const fov = Math.min(72, MathUtils.radToDeg(paling));
    if (Math.abs(fov - this.kamera.fov) < 0.01) return;
    this.kamera.fov = fov;
    this.kamera.updateProjectionMatrix();
  }

  ukuran(lebar: number, tinggi: number): void {
    this.kamera.aspect = lebar / tinggi;
    this.kamera.updateProjectionMatrix();
  }
}
