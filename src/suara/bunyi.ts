// Semua bunyi dibuat dari hitungan, tanpa rekaman. Jadi tidak ada file untuk diunduh dan tidak ada lisensi.
import { buatAcak } from "../acak.ts";

const PUTAR = 2 * Math.PI;

/** Penyaring sederhana: hanya meloloskan nada di sekitar `pusat`. Pita lebar bila `sempit` kecil. */
function saringPita(laju: number, sempit: number): (masuk: number, pusat: number) => number {
  let rendah = 0;
  let pita = 0;
  return (masuk, pusat) => {
    const f = 2 * Math.sin((Math.PI * Math.min(pusat, laju / 7)) / laju);
    rendah += f * pita;
    pita += f * (masuk - rendah - pita / sempit);
    return pita;
  };
}

function buat(laju: number, detik: number, hitung: (t: number) => number): Float32Array<ArrayBuffer> {
  const hasil = new Float32Array(Math.round(laju * detik));
  for (let i = 0; i < hasil.length; i++) hasil[i] = hitung(i / laju);
  return ratakan(hasil);
}

/** Menyamakan kerasnya, dan memudarkan ujungnya supaya tidak terdengar "klik". */
function ratakan(bunyi: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  let puncak = 1e-6;
  for (const nilai of bunyi) puncak = Math.max(puncak, Math.abs(nilai));
  const ujung = Math.min(200, bunyi.length >> 2);
  for (let i = 0; i < bunyi.length; i++) {
    bunyi[i] = (bunyi[i]! / puncak) * 0.9 * Math.min(1, (bunyi.length - 1 - i) / ujung);
  }
  return bunyi;
}

/** Cukup untuk bunyi-bunyi ini, dan setengah lebih ringan dihitung daripada 44.100. */
export const LAJU_BUNYI = 24000;

/**
 * Satu kuku di atas rumput: dentum pendek, tanah yang tertekan, lalu sedikit rumput terlempar.
 * Nadanya sengaja tidak terlalu rendah, karena speaker HP tidak bisa membunyikan nada di bawah 200 Hz.
 */
export function bunyiKuku(laju: number, benih: number): Float32Array<ArrayBuffer> {
  const acak = buatAcak(benih);
  const nada = 0.88 + acak() * 0.24;
  const tanah = saringPita(laju, 1.1);
  const ketuk = saringPita(laju, 1.3);
  const rumput = saringPita(laju, 0.7);
  let fase = 0;
  return buat(laju, 0.2, (t) => {
    fase += (PUTAR * nada * (105 + 190 * Math.exp(-t * 55))) / laju;
    const desis = acak() * 2 - 1;
    const lempar = t > 0.03 ? Math.exp(-(t - 0.03) * 38) : 0;
    return (
      Math.sin(fase) * Math.exp(-t * 44) * 0.5 +
      tanah(desis, 430 * nada) * Math.exp(-t * 44) * 1.9 +
      ketuk(desis, 950 * nada) * Math.exp(-t * 75) * 1.3 +
      rumput(desis, 2300) * (Math.exp(-t * 130) * 0.35 + lempar * 0.1)
    ) * Math.min(1, t * 900);
  });
}

/** Hembusan lewat lubang hidung kuda. Getaran halusnya membuatnya tidak terdengar seperti angin. */
export function bunyiNapas(laju: number, benih: number): Float32Array<ArrayBuffer> {
  const acak = buatAcak(benih);
  const bawah = saringPita(laju, 1.6);
  const atas = saringPita(laju, 1.2);
  const getar = 24 + acak() * 9;
  return buat(laju, 0.42, (t) => {
    const desis = acak() * 2 - 1;
    const turun = Math.exp(-t * 5);
    const amplop = Math.min(1, t / 0.035) * Math.max(0, 1 - t / 0.42) ** 1.6;
    const bergetar = 1 - 0.32 * turun * (0.5 + 0.5 * Math.sin(PUTAR * getar * t));
    return (bawah(desis, 420 + 260 * turun) + atas(desis, 1500 + 900 * turun) * 0.45) * amplop * bergetar;
  });
}

/** Angin yang bisa diputar terus. Ujung dan awalnya dilebur supaya sambungannya tidak terdengar. */
export function bunyiAngin(laju: number): Float32Array<ArrayBuffer> {
  const acak = buatAcak(31);
  const panjang = 5;
  const lebur = 0.8;
  const pita = saringPita(laju, 0.9);
  const mentah = buat(laju, panjang + lebur, (t) => {
    const pusat = 420 + 60 * Math.sin(PUTAR * 0.2 * t) + 35 * Math.sin(PUTAR * 0.6 * t + 1);
    return pita(acak() * 2 - 1, pusat);
  });
  const hasil = mentah.slice(0, Math.round(laju * panjang));
  const n = Math.round(laju * lebur);
  for (let i = 0; i < n; i++) {
    const masuk = Math.sqrt(i / n);
    hasil[i] = hasil[i]! * masuk + mentah[hasil.length + i]! * Math.sqrt(1 - i / n);
  }
  return hasil;
}

/** Pintu gerbang besi yang terbuka serentak: dua hentakan dan dengung pendek. */
export function bunyiGerbang(laju: number): Float32Array<ArrayBuffer> {
  const acak = buatAcak(12);
  const besi = [310, 742, 1180, 1935, 2710].map((nada, i) => ({ nada, redam: 11 + i * 7, kuat: 0.5 / (i + 1) }));
  const pita = saringPita(laju, 0.8);
  return buat(laju, 0.5, (t) => {
    const hentak = Math.exp(-t * 60) + (t > 0.045 ? 0.7 * Math.exp(-(t - 0.045) * 45) : 0);
    const dengung = besi.reduce((jumlah, { nada, redam, kuat }) => jumlah + Math.sin(PUTAR * nada * t) * Math.exp(-t * redam) * kuat, 0);
    return pita(acak() * 2 - 1, 900) * hentak * 1.6 + dengung * 0.5;
  });
}

/**
 * Sorak orang banyak: puluhan suara "aaa" dan "eee" yang naik turun sendiri-sendiri.
 * Dihitung browser di belakang layar, karena terlalu berat untuk dihitung sambil menggambar.
 */
export async function bunyiSorak(laju: number): Promise<AudioBuffer> {
  const panjang = 6;
  const ruang = new OfflineAudioContext(2, laju * panjang, laju);
  const acak = buatAcak(2024);
  const MULUT = [[730, 1090], [600, 1500], [500, 900], [430, 1900]] as const;
  for (let i = 0; i < 42; i++) {
    const mulai = acak() * (panjang - 1.6);
    const lama = 0.8 + acak() * 1.5;
    const selesai = Math.min(panjang - 0.05, mulai + lama);
    const nada = (i % 3 === 0 ? 150 : 260) * (0.8 + acak() * 0.7);
    const pita = ruang.createOscillator();
    pita.type = "sawtooth";
    pita.frequency.setValueAtTime(nada * 0.85, mulai);
    pita.frequency.linearRampToValueAtTime(nada * 1.15, mulai + lama * 0.35);
    pita.frequency.linearRampToValueAtTime(nada * 0.8, selesai);
    const keras = ruang.createGain();
    keras.gain.setValueAtTime(0, mulai);
    keras.gain.linearRampToValueAtTime(0.05 + acak() * 0.05, mulai + 0.18);
    keras.gain.setValueAtTime(0.06, Math.max(mulai + 0.2, selesai - 0.5));
    keras.gain.linearRampToValueAtTime(0, selesai);
    const letak = ruang.createStereoPanner();
    letak.pan.value = acak() * 1.7 - 0.85;
    for (const nadaMulut of MULUT[i % MULUT.length]!) {
      const mulut = ruang.createBiquadFilter();
      mulut.type = "bandpass";
      mulut.frequency.value = nadaMulut * (0.9 + acak() * 0.2);
      mulut.Q.value = 5;
      pita.connect(mulut).connect(keras);
    }
    keras.connect(letak).connect(ruang.destination);
    pita.start(mulai);
    pita.stop(selesai);
  }
  // Riuh yang menyatukan suara-suara itu, seperti orang banyak dari kejauhan.
  const riuh = ruang.createBufferSource();
  const kertas = ruang.createBuffer(1, laju * panjang, laju);
  const isi = kertas.getChannelData(0);
  for (let i = 0; i < isi.length; i++) isi[i] = acak() * 2 - 1;
  riuh.buffer = kertas;
  const saring = ruang.createBiquadFilter();
  saring.type = "bandpass";
  saring.frequency.value = 950;
  saring.Q.value = 0.7;
  const kerasRiuh = ruang.createGain();
  kerasRiuh.gain.value = 0.09;
  riuh.connect(saring).connect(kerasRiuh).connect(ruang.destination);
  riuh.start();
  return ruang.startRendering();
}
