type Isi = Node | string;

/** Membuat unsur HTML dengan singkat: unsur("button", { class: "x" }, "Mulai"). */
export function unsur<K extends keyof HTMLElementTagNameMap>(
  nama: K,
  sifat: Record<string, string> = {},
  ...isi: Isi[]
): HTMLElementTagNameMap[K] {
  const hasil = document.createElement(nama);
  for (const [kunci, nilai] of Object.entries(sifat)) hasil.setAttribute(kunci, nilai);
  hasil.append(...isi);
  return hasil;
}

/** 71.84 menjadi "71,84". */
export function tulisDetik(detik: number): string {
  return detik.toFixed(2).replace(".", ",");
}

/** 71.84 menjadi "01:11,84", untuk penghitung waktu yang berjalan. */
export function tulisWaktu(detik: number): string {
  const ratusan = Math.floor(Math.max(0, detik) * 100);
  const dua = (angka: number) => String(angka).padStart(2, "0");
  return `${dua(Math.floor(ratusan / 6000))}:${dua(Math.floor(ratusan / 100) % 60)},${dua(ratusan % 100)}`;
}
