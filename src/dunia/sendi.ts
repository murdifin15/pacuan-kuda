import { Matrix4, Quaternion, Vector3 } from "three";

const sumbuY = new Vector3();
const sumbuZ = new Vector3();
const dari = new Matrix4();
const ke = new Matrix4();

function rangka(hasil: Matrix4, arah: Vector3, tekuk: Vector3): Matrix4 {
  sumbuZ.copy(tekuk).addScaledVector(arah, -tekuk.dot(arah)).normalize();
  sumbuY.crossVectors(sumbuZ, arah);
  return hasil.makeBasis(arah, sumbuY, sumbuZ);
}

/**
 * Putaran yang membawa tulang dari arah asal ke arah tujuan. Arah tekuk menentukan
 * ke mana lutut atau siku menghadap, supaya tulang tidak terpuntir.
 */
export function putarTulang(
  hasil: Quaternion,
  asal: Vector3,
  tekukAsal: Vector3,
  tujuan: Vector3,
  tekukTujuan: Vector3,
): Quaternion {
  rangka(dari, asal, tekukAsal);
  rangka(ke, tujuan, tekukTujuan);
  return hasil.setFromRotationMatrix(ke.multiply(dari.transpose()));
}

/**
 * Letak sendi tengah (lutut atau siku) bila pangkal dan ujungnya diketahui.
 * Bila ujungnya terlalu jauh, anggota badan diluruskan ke arahnya.
 */
export function sendiTengah(
  hasil: Vector3,
  pangkal: Vector3,
  ujung: Vector3,
  panjangAtas: number,
  panjangBawah: number,
  tekuk: Vector3,
): Vector3 {
  const arah = ujung.clone().sub(pangkal);
  const jarak = Math.min(arah.length(), (panjangAtas + panjangBawah) * 0.999);
  arah.normalize();
  const maju = (panjangAtas ** 2 - panjangBawah ** 2 + jarak ** 2) / (2 * jarak);
  const keluar = Math.sqrt(Math.max(0, panjangAtas ** 2 - maju ** 2));
  const samping = tekuk.clone().addScaledVector(arah, -tekuk.dot(arah)).normalize();
  return hasil.copy(pangkal).addScaledVector(arah, maju).addScaledVector(samping, keluar);
}
