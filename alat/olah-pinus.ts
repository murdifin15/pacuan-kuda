// Menyatukan potret pinus dari Blender menjadi dua gambar ringan untuk game.
// Dijalankan lewat: npm run olah-pinus, setelah alat/blender/pinus.py
import path from "node:path";
import sharp from "sharp";

const AKAR = path.join(import.meta.dirname, "..", "aset");
const mentah = (nama: string) => path.join(AKAR, "asli", "mentah", `${nama}.png`);
const olahan = (nama: string) => path.join(AKAR, "olahan", `${nama}.webp`);
const SISI = 2048; // 8 arah x 4 pohon, tiap petak 256 x 512

const baca = (nama: string) => sharp(mentah(nama)).resize(SISI, SISI, { fit: "fill", kernel: "lanczos3" });

const bentuk = await baca("pinus-warna-bentuk").extractChannel(0).raw().toBuffer();
const warna = await baca("pinus-warna").removeAlpha().raw().toBuffer();
const satu = await sharp(warna, { raw: { width: SISI, height: SISI, channels: 3 } })
  .joinChannel(bentuk, { raw: { width: SISI, height: SISI, channels: 1 } })
  // Warna di titik yang tembus pandang ikut disimpan, supaya tepi daun tidak menghitam saat diperkecil.
  .webp({ quality: 80, alphaQuality: 70, smartSubsample: true, exact: true, effort: 6 })
  .toFile(olahan("pinus-warna"));
const dua = await baca("pinus-arah").removeAlpha().webp({ quality: 72, smartSubsample: true, effort: 6 }).toFile(olahan("pinus-arah"));
for (const [nama, { size }] of [["pinus-warna", satu], ["pinus-arah", dua]] as const) console.log(nama, Math.round(size / 1024), "KB");
