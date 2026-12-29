/** Waktu untuk semua yang tertiup angin. Satu nilai dipakai bersama, supaya anginnya terasa dari satu arah. */
export const waktuAngin = { value: 0 };

/**
 * Tiupan angin di satu tempat, kira-kira -0.6 sampai 1.4. Hembusannya berjalan melintasi lapangan,
 * jadi rumput dan pohon yang berjauhan tidak bergoyang serempak.
 */
export const SHADER_ANGIN = `
  uniform float waktuAngin;
  float tiupan(vec2 letak) {
    float maju = dot(letak, vec2(0.83, 0.55));
    float besar = 0.5 + 0.5 * sin(maju * 0.11 - waktuAngin * 1.1 + sin(letak.y * 0.07) * 1.7);
    return besar * 0.8 + (0.25 + 0.35 * besar) * sin(maju * 0.9 - waktuAngin * 4.3 + letak.x * 0.4);
  }`;
