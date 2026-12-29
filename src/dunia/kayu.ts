// Kayu tua dan bambu untuk pagar dan tenda penonton. Gambarnya dibuat dengan kode.
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from "three";
import { buatAcak } from "../acak.ts";

export const KAYU = "#8d7f6e"; // kelabu karena panas dan hujan
export const BAMBU = "#b9a27a";
export const KAPUR = "#eceae1"; // papan yang dicat putih

type Titik = readonly [x: number, y: number, z: number];
type Serat = "kayu" | "bambu";
/** Panjang batang, dalam meter, yang ditutup satu gambar. */
const PANJANG_SERAT = 1.4;

/** Batang bulat dari satu titik ke titik lain. `ujung` menutup kedua ujungnya. */
export function batang(dari: Titik, ke: Titik, jari: readonly [bawah: number, atas: number], warna: string, serat: Serat, sisi = 6, ujung = false): BufferGeometry {
  const awal = new Vector3(...dari);
  const arah = new Vector3(...ke).sub(awal);
  const panjang = arah.length();
  const bentuk = new CylinderGeometry(jari[1], jari[0], panjang, sisi, 1, !ujung);
  tempelkan(bentuk, warna, serat, panjang);
  return bentuk
    .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah.normalize()))
    .translate(...awal.addScaledVector(arah, panjang / 2).toArray());
}

/** Papan tipis. Seratnya mengikuti sumbu Z. */
export function papan(ukuran: Titik, tengah: Titik, warna: string): BufferGeometry {
  const [lebar, tinggi, panjang] = ukuran;
  const bentuk = new BoxGeometry(lebar, panjang, tinggi).rotateX(-Math.PI / 2);
  tempelkan(bentuk, warna, "kayu", panjang);
  return bentuk.translate(...tengah);
}

/** Memberi warna pada tiap titik, dan memilih separuh gambar: kayu di kiri, bambu di kanan. */
function tempelkan(bentuk: BufferGeometry, warna: string, serat: Serat, panjang: number): void {
  const { r, g, b } = new Color(warna);
  const uv = bentuk.getAttribute("uv");
  const isi = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) {
    isi.set([r, g, b], i * 3);
    uv.setXY(i, uv.getX(i) * 0.46 + (serat === "kayu" ? 0.02 : 0.52), (uv.getY(i) * panjang) / PANJANG_SERAT);
  }
  bentuk.setAttribute("color", new BufferAttribute(isi, 3));
}

let gambar: CanvasTexture | null = null;

/** Hampir putih, karena warnanya datang dari tiap batang. */
export function gambarKayu(): CanvasTexture {
  if (gambar) return gambar;
  const L = 256;
  const kertas = document.createElement("canvas");
  kertas.width = kertas.height = L;
  const kuas = kertas.getContext("2d")!;
  const acak = buatAcak(81);
  kuas.fillStyle = "#e9e5de";
  kuas.fillRect(0, 0, L, L);
  // Serat dan retakan kayu
  for (let i = 0; i < 190; i++) {
    const [x, y, panjang] = [acak() * 128, acak() * L, 30 + acak() * 150];
    kuas.strokeStyle = acak() < 0.6 ? `rgba(70,56,42,${0.08 + acak() * 0.28})` : `rgba(255,250,238,${0.1 + acak() * 0.3})`;
    kuas.lineWidth = 0.5 + acak() * 1.6;
    for (const naik of [0, -L]) { // digambar dua kali supaya sambungannya tidak terlihat
      kuas.beginPath();
      kuas.moveTo(x, y + naik);
      kuas.lineTo(x + acak() * 3 - 1.5, y + naik + panjang);
      kuas.stroke();
    }
  }
  for (let i = 0; i < 5; i++) {
    kuas.fillStyle = "rgba(60,44,30,0.5)";
    kuas.beginPath();
    kuas.ellipse(acak() * 128, 20 + acak() * 216, 3, 5 + acak() * 4, 0, 0, Math.PI * 2);
    kuas.fill();
  }
  // Bambu: licin, dengan buku setiap kira-kira 45 cm
  kuas.fillStyle = "#f3eddd";
  kuas.fillRect(128, 0, 128, L);
  for (let i = 0; i < 60; i++) {
    kuas.fillStyle = `rgba(${acak() < 0.5 ? "96,74,40" : "120,124,70"},${0.04 + acak() * 0.12})`;
    kuas.fillRect(128 + acak() * 126, acak() * L, 1 + acak() * 5, 30 + acak() * 120);
  }
  for (const y of [38, 122, 206]) {
    kuas.fillStyle = "rgba(72,50,26,0.75)";
    kuas.fillRect(128, y, 128, 3);
    kuas.fillStyle = "rgba(255,252,240,0.8)";
    kuas.fillRect(128, y + 3, 128, 4);
    kuas.fillStyle = "rgba(110,84,48,0.22)";
    kuas.fillRect(128, y - 12, 128, 12);
  }
  gambar = new CanvasTexture(kertas);
  gambar.colorSpace = SRGBColorSpace;
  gambar.wrapT = RepeatWrapping;
  gambar.anisotropy = 4;
  return gambar;
}
