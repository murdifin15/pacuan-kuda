import { type Color, CustomToneMapping, ShaderChunk } from "three";

/**
 * Warna seluruh gambar diatur seperti film: bayangan sejuk, cahaya hangat, dan hijau rumput sedikit
 * diredam supaya kudanya menonjol. Dihitung bersama cahaya tiap benda, bukan sebagai lapisan
 * tambahan di atas gambar, jadi hampir tidak membebani HP.
 */
const SHADER_FILM = `
  vec3 warnaFilm(vec3 warna) {
    vec3 c = sqrt(clamp(warna, 0.0, 1.0));
    float hijau = max(0.0, c.g - max(c.r, c.b));
    c += hijau * vec3(0.16, -0.14, 0.02);
    float terang = dot(c, vec3(0.3, 0.59, 0.11));
    c = mix(vec3(terang), c, 1.1);
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.32);
    c *= mix(vec3(0.92, 1.0, 1.1), vec3(1.035, 1.0, 0.945), smoothstep(0.12, 0.7, terang));
    c = clamp(c, 0.0, 1.0);
    return c * c;
  }`;

/** Hitungan yang sama dengan SHADER_FILM, untuk warna kabut yang diatur dari luar shader. */
export function warnaFilm(warna: Color): Color {
  const jepit = (nilai: number) => Math.min(1, Math.max(0, nilai));
  let [r, g, b] = [warna.r, warna.g, warna.b].map((satu) => Math.sqrt(jepit(satu))) as [number, number, number];
  const hijau = Math.max(0, g - Math.max(r, b));
  r += hijau * 0.16;
  g -= hijau * 0.14;
  b += hijau * 0.02;
  const terang = r * 0.3 + g * 0.59 + b * 0.11;
  const t = jepit((terang - 0.12) / 0.58);
  const hangat = t * t * (3 - 2 * t);
  const olah = (satu: number, sejuk: number, panas: number) => {
    const c = terang + (satu - terang) * 1.1;
    return jepit((c + (c * c * (3 - 2 * c) - c) * 0.32) * (sejuk + (panas - sejuk) * hangat)) ** 2;
  };
  return warna.setRGB(olah(r, 0.92, 1.035), olah(g, 1, 1), olah(b, 1.1, 0.945));
}

// Tempat yang disediakan Three.js untuk pengaturan warna sendiri.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  `${SHADER_FILM}\nvec3 CustomToneMapping( vec3 color ) { return warnaFilm( ACESFilmicToneMapping( color ) ); }`,
);

export const PETA_WARNA = CustomToneMapping;
