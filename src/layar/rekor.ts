import { bukaKertas } from "./kertas.ts";
import { kotakNomor } from "./pagarJarak.ts";
import { tulisDetik, unsur } from "./unsur.ts";

export type Catatan = { waktu: number; nomor: number; urutan: number };

/** `terbaik` datang dari Lapakgame. `kini` adalah balapan sejak game dibuka, karena game tidak boleh menyimpan data sendiri. */
export type Rekor = { terbaik: number | null; kini: Catatan[] };

const TERBANYAK = 5;

/** Balapan tercepat sejak game dibuka, dari yang paling cepat. */
export function tercepat(kini: readonly Catatan[]): Catatan[] {
  return [...kini].sort((a, b) => a.waktu - b.waktu).slice(0, TERBANYAK);
}

export function bukaRekor({ terbaik, kini }: Rekor): void {
  if (terbaik === null) {
    return bukaKertas("Rekor", [unsur("p", {}, "Belum ada catatan. Selesaikan satu balapan, dan waktumu muncul di sini.")]);
  }
  const daftar = tercepat(kini).map(({ waktu, nomor, urutan }, i) =>
    unsur(
      "li",
      {},
      unsur("span", { class: "peringkat" }, String(i + 1)),
      kotakNomor(nomor, false),
      unsur("span", { class: "catatan-waktu" }, `${tulisDetik(waktu)} detik`),
      unsur("span", { class: "catatan-urutan" }, `finis ke-${urutan}`),
    ),
  );
  bukaKertas("Rekor", [
    unsur("p", {}, "Waktu terbaikmu"),
    unsur("p", { class: "waktu-akhir" }, `${tulisDetik(terbaik)} detik`),
    ...(daftar.length ? [unsur("h3", {}, "Tercepat sejak game dibuka"), unsur("ol", { class: "daftar" }, ...daftar)] : []),
    unsur("p", { class: "banding" }, "Balapan sebelumnya ada di Riwayat main, di menu Lapakgame."),
  ]);
}
