import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, Mesh, ShaderMaterial, Vector4 } from "three";

/** Jarak judul dari kamera dalam meter. Di belakang kuda pemain, di depan lawan, pagar, dan pohon. */
const JAUH = 7.2;

/**
 * Judul raksasa yang berdiri di dalam kabut, di belakang kuda pemain.
 * Letak dan ukurannya mengikuti tulisan HTML-nya, jadi cukup diatur lewat CSS.
 */
export class JudulKabut {
  readonly wujud: Mesh<BufferGeometry, ShaderMaterial>;
  readonly #kertas = document.createElement("canvas");
  readonly #kata: readonly HTMLElement[];
  #gambar: CanvasTexture | null = null;

  constructor(kata: readonly HTMLElement[]) {
    this.#kata = kata;
    const lembar = new BufferGeometry();
    lembar.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3));
    lembar.setIndex([0, 2, 1, 1, 2, 3]);
    this.wujud = new Mesh(
      lembar,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          gambar: { value: null },
          kotak: { value: new Vector4() }, // letak tulisan di layar: kiri, atas, lebar, tinggi, dari 0 sampai 1
          kabut: { value: new Color().setStyle("#e6ebe6", "srgb-linear") }, // langsung warna layar, tanpa diolah lagi
          pinus: { value: new Color().setStyle("#1b322e", "srgb-linear") },
        },
        vertexShader: `
          uniform vec4 kotak;
          varying vec2 layar;
          void main() {
            layar = vec2(position.x, position.y * min(1.0, kotak.y + kotak.w * 1.7));
            vec4 jauh = projectionMatrix * vec4(0.0, 0.0, ${(-JAUH).toFixed(2)}, 1.0);
            gl_Position = vec4((layar.x * 2.0 - 1.0) * jauh.w, (1.0 - layar.y * 2.0) * jauh.w, jauh.zw);
          }`,
        fragmentShader: `
          uniform sampler2D gambar;
          uniform vec4 kotak;
          uniform vec3 kabut, pinus;
          varying vec2 layar;
          void main() {
            vec2 di = (layar - kotak.xy) / kotak.zw;
            float tebal = 0.86 * (1.0 - smoothstep(0.45, 1.7, di.y));
            bool diDalam = di.x > 0.0 && di.x < 1.0 && di.y > 0.0 && di.y < 1.0;
            float huruf = diDalam ? texture2D(gambar, vec2(di.x, 1.0 - di.y)).a : 0.0;
            gl_FragColor = vec4(mix(kabut, pinus, huruf), max(tebal, huruf));
          }`,
      }),
    );
    this.wujud.renderOrder = 2; // setelah pohon, sebelum uap napas
    this.wujud.frustumCulled = false;
  }

  /** Menulis ulang judul sesuai letaknya di halaman. Dipanggil saat ukuran layar berubah. */
  tata(ketajaman: number): void {
    const letak = this.#kata.map((satu) => satu.getBoundingClientRect());
    const kiri = Math.min(...letak.map((satu) => satu.left));
    const atas = Math.min(...letak.map((satu) => satu.top));
    const lebar = Math.max(...letak.map((satu) => satu.right)) - kiri;
    const tinggi = Math.max(...letak.map((satu) => satu.bottom)) - atas;
    if (lebar < 1 || tinggi < 1) return; // sedang disembunyikan

    const skala = Math.min(ketajaman, 4096 / lebar);
    this.#kertas.width = Math.ceil(lebar * skala);
    this.#kertas.height = Math.ceil(tinggi * skala);
    const kuas = this.#kertas.getContext("2d")!;
    kuas.scale(this.#kertas.width / lebar, this.#kertas.height / tinggi);
    this.#kata.forEach((satu, i) => {
      const { left, top, width, height } = letak[i]!;
      kuas.font = `expanded 800 ${getComputedStyle(satu).fontSize} 'Archivo Variable', sans-serif`;
      const tulisan = satu.textContent;
      const ukuran = kuas.measureText(tulisan);
      const garis = (height + ukuran.fontBoundingBoxAscent - ukuran.fontBoundingBoxDescent) / 2;
      kuas.save();
      kuas.translate(left - kiri, top - atas + garis);
      kuas.scale(width / ukuran.width, 1); // berjaga bila browser tidak bisa melebarkan huruf di kanvas
      kuas.fillText(tulisan, 0, 0);
      kuas.restore();
    });

    // Ukuran gambar di kartu grafis tidak bisa diubah, jadi dibuat baru.
    this.#gambar?.dispose();
    this.#gambar = new CanvasTexture(this.#kertas);
    this.#gambar.generateMipmaps = false;
    this.#gambar.minFilter = LinearFilter;
    const { gambar, kotak } = this.wujud.material.uniforms;
    gambar!.value = this.#gambar;
    (kotak!.value as Vector4).set(kiri / innerWidth, atas / innerHeight, lebar / innerWidth, tinggi / innerHeight);
  }
}
