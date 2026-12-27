"""Menyesuaikan gerakan lari Bay Horse: kaki depan lebih terjulur, ekor terbang ke belakang."""
import math
import bpy
from mathutils import Quaternion

LARI = 24  # jumlah tahap dalam satu langkah
EKOR = ("Tail1", "Tail2", "Tail3", "Tail4", "Tail5", "Tail_End")


def lari(rangka):
    sc = bpy.context.scene; tulang = rangka.pose.bones
    segar = bpy.context.view_layer.update

    def putar(nama, sudut):
        """Memutar tulang ke belakang sebesar sudut derajat, dilihat dari samping."""
        t = tulang[nama]; m = t.matrix.copy()
        baru = (Quaternion((1, 0, 0), math.radians(sudut)).to_matrix() @ m.to_3x3()).to_4x4(); baru.translation = m.translation
        t.matrix = baru; segar()

    def arah(a, b):
        a, b = tulang[a].matrix.translation, tulang[b].matrix.translation
        return math.degrees(math.atan2(b.y - a.y, -(b.z - a.z)))

    asli = bpy.data.actions["Gallop"]; panjang = asli.frame_range[1]
    tahap = []
    for i in range(LARI):
        rangka.animation_data_create(); rangka.animation_data.action = asli
        if asli.slots: rangka.animation_data.action_slot = asli.slots[0]
        f = i / LARI * panjang; sc.frame_set(int(f), subframe=f - int(f))
        simpan = {t.name: t.matrix_basis.copy() for t in tulang}
        rangka.animation_data.action = None
        for t in tulang: t.matrix_basis = simpan[t.name]
        segar()
        b = i / LARI
        for sisi, puncak in (("Left", .27), ("Right", .37)):
            # Tulang bahu aslinya terayun 85 derajat. Kuda sungguhan jauh lebih sedikit.
            lengan = -arah(f"{sisi}ArmUpper", f"{sisi}ArmLower")
            lebih = lengan + 35
            koreksi = lebih * (.45 if lebih > 0 else .15)
            putar(f"{sisi}ArmUpper", koreksi); putar(f"{sisi}ArmLower", -koreksi)
            # Kaki dijulurkan sebelum menapak. Di animasi aslinya betisnya tetap menggantung.
            jauh = abs((b - puncak + .5) % 1 - .5) / .16
            if jauh < 1:
                k = (1 - jauh**2) ** 2
                putar(f"{sisi}ArmLower", 6 * k); putar(f"{sisi}Wrist", -50 * k); putar(f"{sisi}Hand", 10 * k)
        for j, tuju in enumerate((103, 90, 72, 64, 86)):
            putar(EKOR[j], tuju + 7 * math.sin(2 * math.pi * b - j * .7) - arah(EKOR[j], EKOR[j + 1]))
        tahap.append({t.name: t.matrix_basis.copy() for t in tulang})
    baru = bpy.data.actions.new("Lari"); baru.use_fake_user = True; rangka.animation_data.action = baru
    lama = {}
    for i in range(LARI + 1):
        for t in tulang:
            m = tahap[i % LARI][t.name]; q = m.to_quaternion()
            if t.name in lama and lama[t.name].dot(q) < 0: q.negate()
            lama[t.name] = q; t.rotation_mode = "QUATERNION"; t.rotation_quaternion = q; t.location = m.translation
            t.keyframe_insert("rotation_quaternion", frame=i)
            if t.name == "Hips": t.keyframe_insert("location", frame=i)
    rangka.animation_data.action = None
    for t in tulang: t.matrix_basis.identity()
    segar()
