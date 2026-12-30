// Penghubung ke Karyaria, sesuai docs/PRD.md bagian 6.3 di repo Karyaria.
// Nama lama "lapakgame" sengaja tetap dipakai, karena Karyaria memeriksanya.
const SUMBER = "lapakgame";
const VERSI = 1;

export type PesanMulai = { skorTerbaik: number | null };

/** Mengubah data mentah menjadi pesan "mulai", atau null bila bukan pesan itu. */
export function bacaMulai(mentah: unknown): PesanMulai | null {
  if (!objek(mentah) || mentah.sumber !== SUMBER || mentah.versi !== VERSI) return null;
  if (mentah.jenis !== "mulai" || !objek(mentah.data)) return null;
  const { skorTerbaik } = mentah.data;
  return { skorTerbaik: typeof skorTerbaik === "number" ? skorTerbaik : null };
}

/** Waktu tempuh yang dikirim sebagai skor: detik dengan dua angka desimal. */
export function bulatkanWaktu(detik: number): number {
  return Math.round(detik * 100) / 100;
}

/** Memberi tahu Karyaria bahwa game sudah tampil. Balasannya berisi waktu terbaik pemain. */
export function kirimSiap(saatMulai: (pesan: PesanMulai) => void): void {
  addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const pesan = bacaMulai(event.data);
    if (pesan) saatMulai(pesan);
  });
  kirim("siap");
}

/** Dikirim sekali setiap kuda pemain mencapai garis finis. */
export function kirimSelesai(detik: number): void {
  kirim("selesai", { skor: bulatkanWaktu(detik) });
}

function kirim(jenis: string, data: object = {}): void {
  // Saat game dibuka langsung tanpa Karyaria, tidak ada yang perlu dikirimi.
  if (parent === window) return;
  parent.postMessage({ sumber: SUMBER, versi: VERSI, jenis, data }, "*");
}

function objek(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === "object" && nilai !== null;
}
