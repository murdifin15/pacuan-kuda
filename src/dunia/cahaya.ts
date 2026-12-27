import {
  BackSide,
  Color,
  DirectionalLight,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  Vector3,
  type WebGLRenderer,
} from "three";

/** Arah datangnya sinar matahari pagi, tetap terhadap lintasan: rendah dari luar sisi lurus depan. */
export const ARAH_MATAHARI = [-9, 6.2, -5] as const;

export function buatMatahari(): DirectionalLight {
  const matahari = new DirectionalLight("#ffe2b8", 3.2);
  const { shadow } = matahari;
  shadow.mapSize.set(1024, 1024);
  shadow.bias = -0.0004;
  shadow.normalBias = 0.03;
  Object.assign(shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
  sorotkan(matahari, new Vector3());
  return matahari;
}

/** Bayangan hanya dihitung di sekitar satu titik, jadi titik itu harus mengikuti pemain. */
export function sorotkan(matahari: DirectionalLight, pusat: Vector3): void {
  matahari.target.position.copy(pusat);
  matahari.position.set(...ARAH_MATAHARI).multiplyScalar(2.4).add(pusat);
  matahari.target.updateMatrixWorld();
  matahari.updateMatrixWorld();
}

/** Cahaya dari langit dan pantulan rumput, supaya bulu kuda mengilap dengan wajar. */
export function buatCahayaLangit(penggambar: WebGLRenderer): Texture {
  const langit = new Mesh(
    new SphereGeometry(10, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      uniforms: {
        atas: { value: new Color("#8fb0c4") },
        cakrawala: { value: new Color("#f1ece0") },
        bawah: { value: new Color("#4c6331") },
      },
      vertexShader: `
        varying vec3 arah;
        void main() {
          arah = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 atas, cakrawala, bawah;
        varying vec3 arah;
        void main() {
          float t = normalize(arah).y;
          vec3 warna = t > 0.0 ? mix(cakrawala, atas, sqrt(t)) : mix(cakrawala * 0.6, bawah, min(1.0, -t * 6.0));
          gl_FragColor = vec4(warna, 1.0);
        }`,
    }),
  );
  const adegan = new Scene();
  adegan.add(langit);
  const pembuat = new PMREMGenerator(penggambar);
  const hasil = pembuat.fromScene(adegan).texture;
  pembuat.dispose();
  langit.geometry.dispose();
  langit.material.dispose();
  return hasil;
}
