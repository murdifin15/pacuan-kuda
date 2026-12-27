/** Angka acak yang selalu sama untuk benih yang sama, supaya pemandangan tidak berubah-ubah. */
export function buatAcak(benih: number): () => number {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function titikAcak(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Perubahan halus antara 0 dan 1, seperti lekuk bukit. */
export function gelombang(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = halus(x - xi);
  const v = halus(y - yi);
  const atas = titikAcak(xi, yi) * (1 - u) + titikAcak(xi + 1, yi) * u;
  const bawah = titikAcak(xi, yi + 1) * (1 - u) + titikAcak(xi + 1, yi + 1) * u;
  return atas * (1 - v) + bawah * v;
}

/** Naik mulus dari 0 ke 1. */
export function halus(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}
