// Lukisan helm: sapuan di kedua sisi, garis tengah, dan bintang. Sama dengan warna_helm di alat/blender/badan_joki.py.

/** Tinggi gambar helm. Mendatar mengelilingi helm mulai dari dahi, menurun dari puncak ke tepinya. */
export const TINGGI_HELM = 164;
const JANGKAUAN = (140 * Math.PI) / 180;
const PIKSEL_PENUH = 0.31 * 512; // bagian gambar yang ditempati 140 derajat

export const LAPIS = { dasar: 0, bawah: 1, putih: 2, tengah: 3, garis: 4, tepiGaris: 5, bintang: 6, bibir: 7 } as const;

const BINTANG = [
  [0.052, 1.315, 0.013],
  [-0.035, 1.335, 0.011],
  [0.012, 1.337, 0.008],
] as const;

let simpanan: Uint8Array | undefined;

/** Lapisan warna di tiap titik gambar. Dihitung sekali, lalu diberi warna berbeda untuk tiap joki. */
export function lapisHelm(lebar: number): Uint8Array {
  if (simpanan?.length === lebar * TINGGI_HELM) return simpanan;
  simpanan = new Uint8Array(lebar * TINGGI_HELM);
  for (let baris = 0; baris < TINGGI_HELM; baris++) {
    const turun = (baris / PIKSEL_PENUH) * JANGKAUAN;
    for (let kolom = 0; kolom < lebar; kolom++) {
      const putar = (kolom / lebar) * 2 * Math.PI;
      // Dari arah ke letak di permukaan helm: kubah di atas, tegak lurus ke bawah di sisinya
      const x = Math.sin(putar) * Math.sin(turun);
      const y = Math.cos(putar) * Math.sin(turun);
      const z = Math.cos(turun);
      const jari = 1 / Math.hypot(x / 0.1095, y / 0.1275, Math.max(z, 0) / 0.108);
      simpanan[baris * lebar + kolom] = lapisDi(Math.abs(x) * jari, y * jari - 0.006, z * jari + 1.257);
    }
  }
  return simpanan;
}

/** `a` jarak dari garis tengah, `y` ke arah depan, `z` tinggi, dalam meter pada joki yang berdiri. */
function lapisDi(a: number, y: number, z: number): number {
  if (z < 1.188 + 0.066 * halus((y - 0.005) / 0.055)) return LAPIS.bibir;
  for (const [y0, z0, r] of BINTANG) {
    if (a > 0.03 && dalamBintang(y - y0, z - z0, r)) return LAPIS.bintang;
  }
  if (z > 1.264) {
    if (a < 0.0075) return LAPIS.garis;
    if (a < 0.0125) return LAPIS.tepiGaris;
    if (a > 0.0175 && a < 0.02) return LAPIS.putih;
  }
  // Sapuan: naik dari belakang telinga ke dahi, meruncing di ujungnya
  const s = (y + 0.11) / 0.22;
  const lebar = 0.03 * Math.min(1, Math.max(0, 1.08 - s)) * halus((s + 0.1) / 0.2);
  if (a < 0.0375 || lebar < 0.005) return LAPIS.dasar;
  const naik = (z - (1.215 + 0.085 * Math.max(0, s) ** 1.4 + 0.006 * Math.sin(s * 9))) / lebar;
  if (naik > -1 && naik < -0.42) return LAPIS.bawah;
  if (naik > -0.34 && naik < -0.1) return LAPIS.putih;
  if (naik > -0.02 && naik < 0.5) return LAPIS.tengah;
  if (naik > 0.58 && naik < 0.92) return LAPIS.tepiGaris;
  return LAPIS.dasar;
}

function dalamBintang(y: number, z: number, r: number): boolean {
  const RUAS = Math.PI / 5;
  const f = Math.abs(((((Math.atan2(z, y) - Math.PI / 2) / RUAS) % 2) + 2) % 2 - 1) * RUAS; // 0 di lekuk, RUAS di ujung
  const lekuk = 0.45;
  return Math.hypot(y, z) < (r * lekuk * Math.sin(RUAS)) / (lekuk * Math.sin(f) + Math.sin(RUAS - f));
}

function halus(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}
