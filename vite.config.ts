import { statSync } from "node:fs";
import { defineConfig } from "vite";

const ukuran = (file: string) => statSync(new URL(`aset/olahan/${file}`, import.meta.url)).size;

export default defineConfig({
  base: "./", // alamat file relatif, karena game dibuka dari /games/pacuan-kuda/
  // Lapakgame memampatkan file sambil mengirimnya, jadi browser tidak tahu ukuran totalnya.
  // Ukurannya dicatat saat membangun, supaya persen saat memuat bisa dihitung.
  define: {
    UKURAN_KUDA: ukuran("kuda.glb"),
    UKURAN_JOKI: ukuran("joki.glb"),
    UKURAN_PINUS: ukuran("pinus-warna.webp") + ukuran("pinus-arah.webp"),
  },
  server: { port: 5500, strictPort: true },
  build: {
    target: "es2023",
    chunkSizeWarningLimit: 900, // Three.js memang besar, sekitar 200 KB setelah dimampatkan
  },
});
