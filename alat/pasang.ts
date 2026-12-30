// Menyalin hasil build ke folder game di Karyaria.
// Dijalankan lewat: npm run pasang
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// Bila false, folder hasilnya diabaikan git, sehingga game setengah jadi tidak
// ikut tayang bila seseorang melakukan commit.
const SUDAH_RILIS = true;

// Lisensi paket yang ikut di hasil jadi mewajibkan teks lengkapnya disertakan.
const PAKET = {
  "Three.js": "three/LICENSE",
  Meshoptimizer: "meshoptimizer/LICENSE.md",
  "Huruf Archivo": "@fontsource-variable/archivo/LICENSE",
};

const AKAR = path.join(import.meta.dirname, "..");
const HASIL_BUILD = path.join(AKAR, "dist");
const KATALOG = path.join(AKAR, "katalog"); // game.json dan sampul.webp
// Repo ini harus berada di dalam folder Karyaria, di Game/<nama game>.
const GAMES = path.join(AKAR, "..", "..", "backend", "games");
const TUJUAN = path.join(GAMES, "pacuan-kuda");

await stat(path.join(HASIL_BUILD, "index.html")).catch(() => {
  console.error("Hasil build belum ada. Jalankan npm run build lebih dulu.");
  process.exit(1);
});

// Tanpa pemeriksaan ini, hasilnya terpasang diam-diam di tempat yang salah.
await stat(GAMES).catch(() => {
  console.error(`Folder Karyaria tidak ditemukan. Yang dicari: ${GAMES}`);
  process.exit(1);
});

// Folder tujuan hanya berisi salinan, jadi aman dikosongkan supaya file lama tidak tertinggal.
await rm(TUJUAN, { recursive: true, force: true });
await mkdir(TUJUAN, { recursive: true });
await cp(HASIL_BUILD, TUJUAN, { recursive: true });
await cp(KATALOG, TUJUAN, { recursive: true });
await cp(path.join(AKAR, "aset", "LISENSI.md"), path.join(TUJUAN, "LISENSI.md"));
const teks = Object.entries(PAKET).map(async ([nama, file]) => {
  const isi = await readFile(path.join(AKAR, "node_modules", file), "utf8");
  return `${nama}\n${"=".repeat(nama.length)}\n\n${isi.trim()}\n`;
});
await writeFile(path.join(TUJUAN, "LISENSI-PAKET.txt"), (await Promise.all(teks)).join("\n\n"));
if (!SUDAH_RILIS) await writeFile(path.join(TUJUAN, ".gitignore"), "*\n");

let total = 0;
for (const file of await readdir(TUJUAN, { recursive: true })) {
  const info = await stat(path.join(TUJUAN, file));
  if (info.isFile()) total += info.size;
}
console.log(`Terpasang di ${TUJUAN}, ${(total / 1024 / 1024).toFixed(2)} MB`);
console.log("Nyalakan ulang server Karyaria supaya game muncul di katalog.");
