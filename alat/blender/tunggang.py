"""Mendudukkan joki di kuda yang sedang berlari. Hitungannya sama dengan src/dunia/joki.ts."""
import math
import bpy
from mathutils import Matrix, Quaternion, Vector

UKURAN = 1.0
g = lambda x, y, z: Vector((x, -z, y))  # dari sumbu game ke sumbu Blender
DUDUK, PIJAKAN, TANGAN, LEHER, TALI = g(0, 1.44, -.06), g(.305, 1.255, -.045), g(.105, 1.655, .265), g(.175, 1.55, .66), g(.262, 1.40, .0)
BAWAH, DEPAN, BELAKANG = g(0, -1, 0), g(0, 0, 1), g(0, 0, -1)
balik = lambda v, t: Vector((v.x * t, v.y, v.z))


def rangka_arah(arah, tekuk):
    z = (tekuk - arah * tekuk.dot(arah)).normalized(); y = z.cross(arah)
    return Matrix((arah, y, z)).transposed()


def naik_kuda(bagian, condong=1.0):
    kuda, joki = bpy.data.objects["Armature"], bpy.data.objects["RangkaJoki"]
    joki.scale = (UKURAN,) * 3

    def tempel(tulang, titik):
        b = kuda.pose.bones[tulang]; return b.matrix @ b.bone.matrix_local.inverted() @ titik

    asal = {b.name: b.head_local.copy() for b in joki.data.bones}
    letak, putar = {}, {}
    X = lambda a: Quaternion((1, 0, 0), a)
    c = condong; bd = min(c, 1)
    # Badan mengayun mengikuti langkah: pinggul meredam, punggung membuka dan menutup.
    irama = 2 * math.pi * bagian
    h = tempel("Spine2", DUDUK) + g(0, .122 + .115 * bd + .012 * math.sin(irama + 1.1), -.02 - .165 * bd + .014 * math.cos(irama)); letak["Hips"] = h / UKURAN
    b = math.radians(8 + 50 * bd + 30 * max(0, c - 1) + 4.5 * math.sin(irama + .4))
    for n, k in (("Hips", .50), ("Spine", .82), ("Spine1", 1.12), ("Spine2", 1.38), ("Neck", .85), ("Head", .16)): putar[n] = X(b * k)

    def turun(anak, induk): letak[anak] = putar[induk] @ (asal[anak] - asal[induk]) + letak[induk]
    for a, i in (("Spine", "Hips"), ("Spine1", "Spine"), ("Spine2", "Spine1"), ("Neck", "Spine2"), ("Head", "Neck")): turun(a, i)

    def dua(atas, bawah, ujung, arah0, tekuk0, tekuk):
        A, C = letak[atas], letak[ujung]; la = (asal[atas] - asal[bawah]).length; lb = (asal[bawah] - asal[ujung]).length
        v = C - A; j = min(v.length, (la + lb) * .999); v.normalize()
        maju = (la * la - lb * lb + j * j) / (2 * j); keluar = math.sqrt(max(0, la * la - maju * maju))
        letak[bawah] = A + v * maju + (tekuk - v * tekuk.dot(v)).normalized() * keluar
        dari = rangka_arah(arah0, tekuk0).transposed()
        for t, p, q in ((atas, A, letak[bawah]), (bawah, letak[bawah], C)): putar[t] = (rangka_arah((q - p).normalized(), tekuk) @ dari).to_quaternion()

    tali = []
    for t, n in ((1, "Left"), (-1, "Right")):
        turun(n + "UpLeg", "Hips"); letak[n + "Foot"] = tempel("Spine2", balik(PIJAKAN, t)) / UKURAN
        dua(n + "UpLeg", n + "Leg", n + "Foot", BAWAH, DEPAN, g(t * .42, .30, 1).normalized())
        putar[n + "Foot"] = X(.10) @ Quaternion(BAWAH, -t * .22)
        putar[n + "Shoulder"] = putar["Spine2"]; turun(n + "Shoulder", "Spine2"); turun(n + "Arm", n + "Shoulder")
        letak[n + "Hand"] = (tempel("Neck1", balik(TANGAN, t)) + g(0, 0, .13 * (c - 1))) / UKURAN
        dua(n + "Arm", n + "ForeArm", n + "Hand", Vector((t, 0, 0)), BELAKANG, g(t * .42, -.75, -.55).normalized())
        putar[n + "Hand"] = putar[n + "ForeArm"]
        genggam = (putar[n + "Hand"] @ g(t * .062, 0, .0) + letak[n + "Hand"]) * UKURAN
        tali.append((genggam, tempel("Neck2", balik(LEHER, t)), tempel("Head", Vector((t * BIT[0], -BIT[1], BIT[2])))))
        injak = (putar[n + "Foot"] @ (Vector((t * .078, -.062, .10)) - asal[n + "Foot"]) + letak[n + "Foot"]) * UKURAN
        tali.append((tempel("Spine2", balik(TALI, t)), None, injak))
    for p in joki.pose.bones:
        if p.name in putar:
            m = (putar[p.name].to_matrix() @ p.bone.matrix_local.to_3x3()).to_4x4(); m.translation = letak[p.name]
            p.matrix = m; bpy.context.view_layer.update()
    for i, (a, lewat, z) in enumerate(tali): atur_tali(i, a, lewat, z)


from perlengkapan import BIT


def atur_tali(i, a, lewat, z):
    nama = f"Tali{i}"
    if nama not in bpy.data.objects:
        k = bpy.data.curves.new(nama, "CURVE"); k.dimensions = "3D"; k.bevel_depth = .0065 if lewat else .007; k.bevel_resolution = 3
        s = k.splines.new("POLY"); s.points.add(12); k.materials.append(bpy.data.materials["Tali"])
        o = bpy.data.objects.new(nama, k); bpy.context.scene.collection.objects.link(o)
    s = bpy.data.objects[nama].data.splines[0]
    for j, p in enumerate(s.points):
        t = j / 12; v = a.lerp(z, t)
        if lewat: v += (lewat - (a + z) / 2) * 4 * t * (1 - t)
        p.co = (*v, 1)
