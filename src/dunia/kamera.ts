import { Frustum, MathUtils, Matrix4, PerspectiveCamera, Sphere, Vector3 } from "three";
import { letakDi } from "../balapan/lintasan.ts";

/** `siap` bernilai true selama gerbang masih tertutup. */
export type Sasaran = { jarak: number; geser: number; pacu: number; siap: boolean };

/** Balapan: di belakang joki. Mulai dan hasil: dari samping depan, supaya kudanya terlihat utuh. */
export type Pandangan = "mulai" | "balapan" | "hasil";

/** Letak kamera dan titik yang dilihat, diukur dari kuda: ke depan, ke luar, dan ke atas. */
const DARI_SAMPING = {
  mulai: { mata: [2.45, -3.85, 1.25], lihat: [0.1, 0, 1.24] },
  hasil: { mata: [4.6, -4.4, 1.9], lihat: [0.1, 0, 1.25] },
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

  /** Apakah sebuah kuda terlihat. Jari-jarinya dilebihkan supaya bayangannya ikut dihitung. */
  melihat(titik: Vector3): boolean {
    this.#bola.center.copy(titik).setY(1.2);
    return this.#pandangan.intersectsSphere(this.#bola);
  }


  get pandangan(): Pandangan {
    return this.#modus;
  }

  set pandangan(nilai: Pandangan) {
    this.#modus = nilai;
    this.#pertama = true;
    this.#pusatkan();
  }

  #dariSamping({ jarak, geser }: Sasaran, { mata, lihat }: (typeof DARI_SAMPING)["mulai" | "hasil"]): void {
    const letak = letakDi(jarak + mata[0], geser + mata[1]);
    const titik = letakDi(jarak + lihat[0], geser + lihat[1]);
    this.kamera.position.set(letak.x, mata[2], letak.z);
    this.#lihat.set(titik.x, lihat[2], titik.z);
    this.#aturLebar(38);
  }

  /** Tombol menempati sisi kiri, atau sisi bawah di layar tegak. Kudanya digeser ke bagian yang kosong. */
  #pusatkan(): void {
    const { innerWidth: lebar, innerHeight: tinggi } = window;
    if (this.#modus === "balapan") this.kamera.clearViewOffset();
    else if (lebar > tinggi) this.kamera.setViewOffset(lebar, tinggi, -0.2 * lebar, 0, lebar, tinggi);
    else this.kamera.setViewOffset(lebar, tinggi, 0, (this.#modus === "hasil" ? 0.24 : 0.1) * tinggi, lebar, tinggi);
  }

  perbarui(dt: number, sasaran: Sasaran): void {
    if (this.#modus === "balapan") this.#dariBelakang(dt, sasaran);
    else this.#dariSamping(sasaran, DARI_SAMPING[this.#modus]);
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
    this.#aturLebar(45 + 8 * this.#pacu);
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
    this.#pusatkan();
  }
}
