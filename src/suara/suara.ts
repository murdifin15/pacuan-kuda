import { buatAcak } from "../acak.ts";
import type { KeadaanKuda } from "../balapan/kuda.ts";
import { PANJANG } from "../balapan/lintasan.ts";
import { LAJU } from "../balapan/setelan.ts";
import { keramaian } from "../dunia/keramaian.ts";
import { bunyiAngin, bunyiGerbang, bunyiKuku, bunyiNapas, bunyiSorak, LAJU_BUNYI } from "./bunyi.ts";
import { kukuMendarat, type Langkah } from "./langkah.ts";

/** Yang perlu diketahui suara tentang balapan pada satu saat. Peserta pertama adalah pemain. */
export type Adegan = {
  waktu: number;
  keadaan: readonly KeadaanKuda[];
  langkah: Langkah;
  /** Seberapa payah kuda pemain, 0 sampai 1, dan apakah ia sedang menghembuskan napas. */
  payah: number;
  menghembus: boolean;
};

/** Menghitung semua bunyi. Dilakukan sekali saat memuat, sebelum pemain menekan tombol mulai. */
async function buatBunyi() {
  const sorak = bunyiSorak(LAJU_BUNYI); // dihitung browser di belakang layar
  return {
    kuku: Array.from({ length: 7 }, (_, i) => bunyiKuku(LAJU_BUNYI, 100 + i)),
    napas: Array.from({ length: 4 }, (_, i) => bunyiNapas(LAJU_BUNYI, 200 + i)),
    gerbang: bunyiGerbang(LAJU_BUNYI),
    angin: bunyiAngin(LAJU_BUNYI),
    sorak: await sorak,
  };
}

const TERDENGAR = 22; // meter, sejauh ini derap lawan masih terdengar
const LAWAN_TERBANYAK = 2;
const jepit = (nilai: number, bawah = 0, atas = 1) => Math.min(atas, Math.max(bawah, nilai));

/**
 * Suara balapan. Browser hanya mengizinkan suara setelah pemain menekan sesuatu,
 * jadi `nyalakan` harus dipanggil dari dalam penekanan tombol.
 */
export class Suara {
  #ruang: BaseAudioContext | null;
  #bunyi: ReturnType<typeof buatBunyi> | null = null;
  #induk: GainNode | null = null;
  #angin: GainNode | null = null;
  #sorak: GainNode | null = null;
  #kuku: AudioBuffer[] = [];
  #napas: AudioBuffer[] = [];
  #gerbang: AudioBuffer | null = null;
  #bisu = false;
  #fase: number[] = [];
  #tadiMenghembus = false;
  #tadiWaktu = 0;
  #sejakFinis = 0;
  #terakhirDiatur = -1;
  readonly #acak = buatAcak(9);

  /** `ruang` hanya diisi saat menguji campuran suaranya tanpa pengeras suara. */
  constructor(ruang: BaseAudioContext | null = null) {
    this.#ruang = ruang;
  }

  get bisu(): boolean {
    return this.#bisu;
  }

  set bisu(nilai: boolean) {
    this.#bisu = nilai;
    if (this.#induk) this.#induk.gain.setTargetAtTime(nilai ? 0 : 0.85, this.#ruang!.currentTime, 0.03);
  }

  /** Boleh dipanggil lebih awal, karena menghitung bunyi tidak perlu izin. */
  siapkanBunyi(): Promise<unknown> {
    this.#bunyi ??= buatBunyi();
    return this.#bunyi.catch(() => {}); // kegagalannya dilaporkan oleh nyalakan
  }

  /** Selesai setelah semua bunyi siap. Balapan tidak perlu menunggunya. */
  async nyalakan(): Promise<void> {
    try {
      this.#ruang ??= new AudioContext({ latencyHint: "interactive" });
      if (this.#ruang instanceof AudioContext) void this.#ruang.resume();
      if (!this.#induk) await this.#siapkan(this.#ruang);
    } catch (sebab) {
      console.warn("Suara tidak bisa dinyalakan", sebab); // balapan tetap jalan tanpa suara
    }
  }

  jeda(): void {
    if (this.#ruang instanceof AudioContext) void this.#ruang.suspend();
  }

  lanjut(): void {
    if (this.#ruang instanceof AudioContext) void this.#ruang.resume();
  }

  mulaiUlang(): void {
    this.#sejakFinis = 0;
    this.#tadiWaktu = -1;
    this.#tadiMenghembus = false;
  }

  async #siapkan(ruang: BaseAudioContext): Promise<void> {
    void this.siapkanBunyi();
    const bunyi = await this.#bunyi!;
    if (this.#induk) return; // tombolnya ditekan dua kali sebelum bunyinya siap
    const simpan = (isi: Float32Array<ArrayBuffer>) => {
      const hasil = ruang.createBuffer(1, isi.length, LAJU_BUNYI);
      hasil.copyToChannel(isi, 0);
      return hasil;
    };
    const batas = ruang.createDynamicsCompressor(); // menjaga supaya enam kuda sekaligus tidak pecah
    batas.threshold.value = -16;
    batas.ratio.value = 5;
    batas.connect(ruang.destination);
    this.#induk = ruang.createGain();
    this.#induk.gain.value = this.#bisu ? 0 : 0.85;
    this.#induk.connect(batas);

    this.#kuku = bunyi.kuku.map(simpan);
    this.#napas = bunyi.napas.map(simpan);
    this.#gerbang = simpan(bunyi.gerbang);
    this.#angin = this.#putarTerus(ruang, simpan(bunyi.angin));
    this.#sorak = this.#putarTerus(ruang, bunyi.sorak);
  }

  #putarTerus(ruang: BaseAudioContext, isi: AudioBuffer): GainNode {
    const sumber = ruang.createBufferSource();
    sumber.buffer = isi;
    sumber.loop = true;
    const keras = ruang.createGain();
    keras.gain.value = 0;
    sumber.connect(keras).connect(this.#induk!);
    sumber.start();
    return keras;
  }

  #bunyikan(isi: AudioBuffer | undefined | null, saat: number, keras: number, arah = 0, cepat = 1): void {
    if (!isi || keras < 0.01) return;
    const ruang = this.#ruang!;
    const sumber = ruang.createBufferSource();
    sumber.buffer = isi;
    sumber.playbackRate.value = cepat;
    const volume = ruang.createGain();
    volume.gain.value = keras;
    sumber.connect(volume);
    if (arah === 0) volume.connect(this.#induk!);
    else {
      const letak = ruang.createStereoPanner();
      letak.pan.value = arah;
      volume.connect(letak).connect(this.#induk!);
    }
    sumber.start(saat);
  }

  /** Dipanggil sekali tiap gambar. `kini` hanya diisi saat menguji. */
  perbarui(dt: number, { waktu, keadaan, langkah, payah, menghembus }: Adegan, kini = this.#ruang?.currentTime ?? 0): void {
    if (!this.#induk || this.#bisu || dt <= 0) return;
    const pemain = keadaan[0]!;
    // Sedikit ke depan, supaya kuku yang mendarat di antara dua gambar tetap jatuh di saat yang tepat.
    const saat = kini + 0.05;

    this.#derap(0, langkah, saat, 0.35 + 0.3 * jepit(pemain.laju / LAJU.pacu), 0);
    this.#derapLawan(dt, keadaan, saat);

    if (menghembus && !this.#tadiMenghembus) {
      const keras = 0.05 + 0.4 * payah ** 1.3;
      this.#bunyikan(this.#pilih(this.#napas), saat, keras, 0, 0.92 + 0.22 * payah);
    }
    this.#tadiMenghembus = menghembus;

    if (this.#tadiWaktu < 0 && waktu >= 0) this.#bunyikan(this.#gerbang, saat, 0.6);
    this.#tadiWaktu = waktu;

    if (pemain.jarak >= PANJANG) this.#sejakFinis += dt;
    // Angin dan sorak berubah pelan, jadi cukup diatur beberapa kali per detik supaya HP tidak terbebani.
    if (kini - this.#terakhirDiatur < 0.15) return;
    this.#terakhirDiatur = kini;
    // Di belakang kuda lain anginnya mereda, jadi pemain juga bisa mendengar bahwa ia terlindung.
    const angin = 0.03 + 0.3 * jepit(pemain.laju / LAJU.pacu) ** 2 * (pemain.terlindung ? 0.35 : 1);
    this.#angin?.gain.setTargetAtTime(angin, kini, 0.25);

    const mendekat = jepit((pemain.jarak - 880) / (PANJANG - 880)) ** 2;
    const pudar = jepit(1 - (this.#sejakFinis - 3) / 7);
    // Sorakan terdengar setiap kali melewati kerumunan, dan paling riuh menjelang finis.
    const lewat = waktu < 0 ? 0.08 : 0.3 * keramaian(pemain.jarak);
    this.#sorak?.gain.setTargetAtTime(2.4 * Math.max(mendekat, lewat) * pudar, kini, 0.5);
  }

  #pilih(daftar: AudioBuffer[]): AudioBuffer | undefined {
    return daftar[Math.floor(this.#acak() * daftar.length)];
  }

  #derap(ke: number, langkah: Langkah, saat: number, keras: number, arah: number): void {
    const lalu = this.#fase[ke] ?? langkah.fase;
    this.#fase[ke] = langkah.fase;
    for (const lewat of kukuMendarat(lalu, langkah)) {
      const ragam = 0.75 + this.#acak() * 0.5;
      this.#bunyikan(this.#pilih(this.#kuku), Math.max(0, saat - lewat), keras * ragam, arah, 0.92 + this.#acak() * 0.16);
    }
  }

  /** Lawan di belakang tidak terlihat, tetapi derapnya terdengar mendekat dari sisinya. */
  #derapLawan(dt: number, keadaan: readonly KeadaanKuda[], saat: number): void {
    const pemain = keadaan[0]!;
    const dekat = keadaan
      .map((kuda, ke) => ({ kuda, ke, jauh: Math.hypot(kuda.jarak - pemain.jarak, (kuda.geser - pemain.geser) * 1.5) }))
      .filter(({ ke, jauh }) => ke > 0 && jauh < TERDENGAR)
      .sort((a, b) => a.jauh - b.jauh)
      .slice(0, LAWAN_TERBANYAK);
    for (const { kuda, ke, jauh } of dekat) {
      if (kuda.laju < 1) continue;
      const irama = (Math.min(kuda.laju / 9.8, 1.8) / 0.6) * (0.97 + 0.012 * ke);
      const fase = ((this.#fase[ke] ?? ke * 0.17) + irama * dt) % 1;
      const keras = 0.34 * (1 - jauh / TERDENGAR) ** 1.5;
      this.#derap(ke, { nama: "Gallop", fase, irama }, saat, keras, jepit((kuda.geser - pemain.geser) / 5, -0.85, 0.85));
    }
  }
}
