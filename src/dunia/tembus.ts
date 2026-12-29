import type { WebGLProgramParametersWithUniforms } from "three";
import { halus } from "../acak.ts";
import { geserDari, LURUS, PAGAR_DALAM, RADIUS } from "../balapan/lintasan.ts";

const diBalik = { value: 0 };

/** Dipanggil tiap gambar. Saat finis kameranya bisa berada di balik pagar dalam. */
export function catatKamera(x: number, z: number): void {
  diBalik.value = halus((PAGAR_DALAM + 0.7 - geserDari(x, z)) / 1.2);
}

/** Pagar dan tiang di sisi dalam memudar selama kamera di baliknya, supaya kudanya tidak tertutup. */
export function tembusPandang(shader: WebGLProgramParametersWithUniforms): void {
  shader.uniforms.diBalik = diBalik;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 diDunia;")
    .replace("#include <project_vertex>", `#include <project_vertex>
      vec4 letakDunia = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        letakDunia = instanceMatrix * letakDunia;
      #endif
      diDunia = (modelMatrix * letakDunia).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 diDunia;\nuniform float diBalik;")
    .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (diBalik > 0.0) {
        float geser = length(vec2(diDunia.x, max(0.0, abs(diDunia.z) - ${(LURUS / 2).toFixed(3)}))) - ${RADIUS.toFixed(1)};
        float pudar = geser < ${(PAGAR_DALAM + 0.5).toFixed(1)} ? diBalik * (1.0 - smoothstep(9.0, 15.0, distance(diDunia.xz, cameraPosition.xz))) : 0.0;
        // Titiknya dibuang berselang-seling, jadi tidak perlu urutan gambar seperti benda bening.
        if (fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) < pudar) discard;
      }`);
}
