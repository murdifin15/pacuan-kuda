"""Memahat, mewarnai, dan memasang kuda ke kerangka Bay Horse. Hasilnya disimpan sebagai .blend."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector
from badan_kuda import EKOR, MAJU, TENGKUK, badan, ekor, mata, surai
import badan_joki as aj
import bobot
import perlengkapan as alat
import warna
from gerak import lari

kotak, asal, tujuan = float(sys.argv[-3]), os.path.abspath(sys.argv[-2]), os.path.abspath(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=asal)
for o in list(bpy.data.objects):
    if o.type != "ARMATURE": bpy.data.objects.remove(o)
rangka = bpy.data.objects["Armature"]
if rangka.animation_data:
    rangka.animation_data.action = None
    for t in list(rangka.animation_data.nla_tracks): rangka.animation_data.nla_tracks.remove(t)
for a in bpy.data.actions: a.use_fake_user = True
for b in rangka.pose.bones: b.matrix_basis.identity()
# Pangkal kaki depan dimajukan. Putaran sendinya tetap, jadi gerakan larinya tidak berubah.
bpy.context.view_layer.objects.active = rangka; bpy.ops.object.mode_set(mode="EDIT")
geser = rangka.matrix_world.to_3x3().inverted() @ Vector((0, -MAJU, 0))
kaki = [b for b in rangka.data.edit_bones if b.name.startswith(("Left", "Right")) and any(k in b.name for k in ("Arm", "Wrist", "Hand"))]
for b in kaki: b.use_connect = False
letak = {b.name: (b.head.copy(), b.tail.copy()) for b in kaki}
for b in kaki: b.head = letak[b.name][0] + geser; b.tail = letak[b.name][1] + geser
bpy.ops.object.mode_set(mode="OBJECT")
bpy.context.view_layer.update()


def benda(nama, pahatan, halus, segitiga):
    t = time.time()
    v, f = pahatan.kulit()
    # Blender: kuda menghadap -Y, jadi letaknya diputar setengah lingkaran.
    v = np.stack([-v[:, 0], -v[:, 1], v[:, 2]], 1)
    me = bpy.data.meshes.new(nama); me.from_pydata(v.tolist(), [], f.tolist()); me.shade_smooth()
    o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new("halus", "SMOOTH"); m.factor = .5; m.iterations = halus
    if segitiga and segitiga < len(f) * 2:
        m = o.modifiers.new("ringkas", "DECIMATE"); m.ratio = segitiga / (len(f) * 2)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    print(nama, len(o.data.vertices), "titik", len(o.data.polygons), "bidang", round(time.time() - t, 1), "detik")
    return o


def titik(o):
    v = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get("co", v); v = v.reshape(-1, 3)
    return np.stack([-v[:, 0], -v[:, 1], v[:, 2]], 1)


def warnai(o, c):
    a = o.data.color_attributes.new("Warna", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).ravel())


def beri_bobot(o, tabel, rangka=rangka):
    """tabel: {nama tulang: bobot per titik}"""
    for nama, w in tabel.items():
        g = o.vertex_groups.new(name=nama)
        for i in np.nonzero(w > .004)[0]: g.add([int(i)], float(w[i]), "REPLACE")
    m = o.modifiers.new("rangka", "ARMATURE"); m.object = rangka; m.show_viewport = False; o.parent = rangka


def sepanjang(p, jalur, nama):
    """Bobot rambut: dibagi antara tulang-tulang menurut letaknya di sepanjang jalur."""
    jarak = np.stack([np.linalg.norm(p[:, 1:] - q, axis=1) for q in jalur], 1)
    w = np.exp(-(jarak / .10) ** 2); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    hasil = {}
    for i, n in enumerate(nama): hasil[n] = hasil.get(n, 0) + w[:, i]
    return hasil


ringkas = kotak >= .0065
kulit = benda("Badan", badan(kotak), int(.06 / kotak), 170_000 if ringkas else 0)
warnai(kulit, warna.badan(titik(kulit)))
rambut = benda("Surai", surai(kotak * .7), 3, 30_000 if ringkas else 0)
buntut = benda("Ekor", ekor(kotak * .7), 3, 24_000 if ringkas else 0)
for o in (rambut, buntut):
    p = titik(o); me = o.data
    nz = np.zeros(len(p) * 3); me.vertices.foreach_get("normal", nz); nz = nz.reshape(-1, 3)
    if o is rambut:
        jauh = np.min([np.linalg.norm(p[:, 1:] - q, axis=1) for a, b in zip(TENGKUK[:-1], TENGKUK[1:]) for q in np.linspace(a, b, 6)], 0)
        warnai(o, warna.rambut(p, warna.mulus(jauh, .03, .15)))
        w = sepanjang(p, TENGKUK, ["Head", "Neck3", "Neck2", "Neck2", "Neck1", "Chest"])
        depan = warna.mulus(p[:, 1] - .6 * (p[:, 2] - 1.95), .84, .90)
        w = {n: b * (1 - depan) for n, b in w.items()}; w["Head"] = w["Head"] + depan
    else:
        warnai(o, warna.rambut(p, warna.mulus(-p[:, 2], -1.2, -.5) * .8))
        w = sepanjang(p, np.vstack([EKOR[0], EKOR[1:6], EKOR[6]]), ["Tail1", "Tail1", "Tail2", "Tail3", "Tail4", "Tail5", "Tail5"])
    beri_bobot(o, w)

beri_bobot(kulit, bobot.badan(titik(kulit)))

pm, rm = mata()
for s in (1, -1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=rm, location=(-s * pm[0], -pm[1], pm[2]))
    e = bpy.context.object; e.name = f"Mata{'K' if s > 0 else 'N'}"; bpy.ops.object.transform_apply(location=True); bpy.ops.object.shade_smooth()
    beri_bobot(e, {"Head": np.ones(len(e.data.vertices))})


def bahan(nama, kasar, warna_tetap=None, logam=0, kilap=0):
    b = bpy.data.materials.new(nama); b.use_fake_user = True; b.use_nodes = True; n = b.node_tree; s = n.nodes["Principled BSDF"].inputs
    s["Roughness"].default_value = kasar; s["Metallic"].default_value = logam; s["Coat Weight"].default_value = kilap
    if warna_tetap: s["Base Color"].default_value = (*warna_tetap, 1)
    else:
        a = n.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Warna"; n.links.new(a.outputs[0], s["Base Color"])
    return b


kulit.data.materials.append(bahan("Kulit", .43))
b = bahan("Rambut", .40); rambut.data.materials.append(b); buntut.data.materials.append(b)
b = bahan("Mata", .06, (.012, .006, .004))
for n in ("MataK", "MataN"): bpy.data.objects[n].data.materials.append(b)

# ---- Perlengkapan kuda
def ringan(n): return n if ringkas else 0


kulit_sapi = bahan("KulitSapi", .42); besi = bahan("Besi", .22, tuple(warna.srgb("#c9ccce")), 1); bahan("Tali", .5, tuple(warna.srgb("#4a2a1a")))
kain = benda("Kain", alat.kain(kotak * .7), 4, ringan(9000)); p = titik(kain)
uv = kain.data.uv_layers.new(name="UVMap"); sudut = np.zeros(len(kain.data.loops), int); kain.data.loops.foreach_get("vertex_index", sudut)
uv.data.foreach_set("uv", alat.uv_kain(p)[sudut].ravel())
beri_bobot(kain, bobot.badan(p, False))
b = bahan("Kain", .78, (1, 1, 1)); n = b.node_tree; g_ = n.nodes.new("ShaderNodeTexImage"); g_.image = bpy.data.images.load(os.path.join(os.path.dirname(tujuan), "kain4.png")); g_.image.pack(); g_.extension = "EXTEND"
n.links.new(g_.outputs[0], n.nodes["Principled BSDF"].inputs["Base Color"]); kain.data.materials.append(b)
o = benda("Pelana", alat.pelana(kotak * .7), 4, ringan(14000)); p = titik(o); warnai(o, alat.warna_pelana(p)); beri_bobot(o, bobot.badan(p)); o.data.materials.append(kulit_sapi)
o = benda("Kekang", alat.kekang(kotak * .5), 2, ringan(14000)); p = titik(o); warnai(o, np.tile(alat.COKELAT_TUA, (len(p), 1))); beri_bobot(o, bobot.badan(p, False)); o.data.materials.append(kulit_sapi)
o = benda("Gelang", alat.gelang(.0025), 1, ringan(1500)); beri_bobot(o, {"Head": np.ones(len(o.data.vertices))}); o.data.materials.append(besi)

lari(rangka)

# ---- Joki
rj = bpy.data.objects.new("RangkaJoki", bpy.data.armatures.new("RangkaJoki")); bpy.context.scene.collection.objects.link(rj)
bpy.context.view_layer.objects.active = rj; bpy.ops.object.mode_set(mode="EDIT")
for sisi, s in (("", 0), ("Left", 1), ("Right", -1)):
    for nama, (x, y, z) in aj.SENDI.items():
        samping = x > 0
        if samping == (s == 0): continue
        b = rj.data.edit_bones.new(sisi + nama if samping else nama); b.head = (s * x, -y, z); b.tail = (s * x, -y, z + .05)
for b in rj.data.edit_bones:
    nama = b.name.replace("Left", "").replace("Right", ""); induk = aj.INDUK[nama]
    if induk: b.parent = rj.data.edit_bones.get(b.name[:len(b.name) - len(nama)] + induk) or rj.data.edit_bones[induk]
bpy.ops.object.mode_set(mode="OBJECT")
for b in rj.pose.bones: b.rotation_mode = "QUATERNION"
KUNING, TUA = warna.srgb("#f5b612"), warna.srgb("#1b322e")
satin = bahan("Satin", .30, kilap=.25); putih = bahan("Celana", .55, tuple(warna.srgb("#eeeae2"))); boot = bahan("Sepatu", .25, kilap=.4)
kulit_orang = bahan("KulitOrang", .45); helm_ = bahan("Helm", .20, kilap=.6); wol = bahan("Wol", .95); mata_ = bahan("MataJoki", .08, kilap=1)
k = .0030
for nama, buat, jenis, b, w in (
    ("Joki", aj.baju, "baju", satin, None), ("Celana", aj.celana, "celana", putih, 0), ("Sepatu", aj.sepatu, "sepatu", boot, None),
    ("Wajah", aj.wajah, "wajah", kulit_orang, aj.warna_wajah), ("Tangan", aj.tangan, "tangan", kulit_orang, lambda p: np.tile(aj.KULIT, (len(p), 1))),
    ("Helm", aj.helm, "kepala", helm_, aj.warna_helm), ("Topeng", aj.topeng, "wajah", wol, aj.warna_topeng),
    ("MataJoki", aj.mata, "kepala", mata_, aj.warna_mata), ("RambutJoki", aj.rambut, "kepala", bahan("RambutJoki", .5, tuple(aj.RAMBUT)), 0), ("Sanggurdi", aj.sanggurdi, "kaki", besi, 0)):
    halus = nama in ("Joki", "Celana", "Sepatu")
    o = benda(nama, buat(k if halus else .0010 if nama == "MataJoki" else .0014 if nama == "Topeng" else .0018), 3 if halus else 1, 0 if nama in ("Joki", "Sepatu", "Wajah", "MataJoki", "Helm", "Topeng") else ringan(16000)); p = titik(o)
    if nama == "Joki":
        x = np.abs(p[:, 0]); z = p[:, 2]
        gelang_ = warna.mulus(x, .188, .190) * warna.mulus(-x, -.247, -.245) + warna.mulus(x, .474, .476)
        kerah = warna.mulus(z, 1.0445, 1.0460) * (x < .065)
        warnai(o, warna.campur(np.tile(KUNING, (len(p), 1)), TUA, np.clip(gelang_ + kerah, 0, 1)))
    elif nama == "Sepatu": warnai(o, warna.campur(np.tile(warna.srgb("#1c1a1b"), (len(p), 1)), KUNING, warna.mulus(p[:, 2], .238, .240)))
    elif w: warnai(o, w(p))
    beri_bobot(o, aj.bobot(p, jenis), rj); o.data.materials.append(b)

bpy.ops.wm.save_as_mainfile(filepath=tujuan)
