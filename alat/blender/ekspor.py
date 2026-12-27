"""Versi ringan untuk game: segitiga dikurangi, warna halusnya dipanggang ke gambar.

blender -b aset/asli/kuda-baru.blend -P alat/blender/ekspor.py -- <folder tujuan>
Hasilnya kuda-mentah.glb, joki-mentah.glb, dan gambar warnanya. Setelah itu: npm run olah-model
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
import badan_joki as aj
import perlengkapan as alat
import warna

TUJUAN = os.path.abspath(sys.argv[-1])
sc = bpy.context.scene
kuda, rj = bpy.data.objects["Armature"], bpy.data.objects["RangkaJoki"]
for r in (kuda, rj):
    if r.animation_data: r.animation_data.action = None
    r.data.pose_position = "REST"; r.scale = (1, 1, 1)
for o in list(bpy.data.objects):
    if o.name.startswith("Tali") and o.type == "CURVE": bpy.data.objects.remove(o)
KUDA = ["Badan", "Surai", "Ekor", "MataK", "MataN", "Kain", "Pelana", "Kekang", "Gelang"]
JOKI = ["Joki", "Celana", "Sepatu", "Wajah", "Tangan", "Helm", "Topeng", "MataJoki", "RambutJoki", "Sanggurdi"]
obj = bpy.data.objects
mulai = time.time()


def catat(*a): print("EKSPOR", round(time.time() - mulai), "dtk", *a, flush=True)


def pilih(aktif, *lain):
    bpy.ops.object.select_all(action="DESELECT")
    for o in (aktif, *lain): o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = aktif


def larik(kumpulan, sifat, lebar):
    a = np.zeros(len(kumpulan) * lebar, np.float32); kumpulan.foreach_get(sifat, a)
    return a.reshape(-1, lebar) if lebar > 1 else a


def letak(me): return larik(me.vertices, "co", 3)
def pahat(v): return np.stack([-v[:, 0], -v[:, 1], v[:, 2]], 1)  # dari sumbu Blender ke sumbu pahatan


# ---- Bayangan lembut di lekukan, dihitung sekali pada bentuk aslinya
sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; sc.cycles.samples = 48
p = bpy.context.preferences.addons["cycles"].preferences
for jenis in ("OPTIX", "CUDA"):
    try: p.compute_device_type = jenis; p.get_devices(); break
    except TypeError: pass
for d in p.devices: d.use = True
if not sc.world: sc.world = bpy.data.worlds.new("w")


def warna_asal(o):
    a = o.data.color_attributes.get("Warna")
    if a: return larik(a.data, "color", 4)[:, :3]
    c = o.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
    return np.tile(np.array(c[:3], np.float32), (len(o.data.vertices), 1))


sc.render.bake.target = "VERTEX_COLORS"
for kelompok, jangkau, kuat_ in ((KUDA, .22, .62), (JOKI, .05, .55)):
    for o in obj:
        if o.type == "MESH": o.hide_render = o.name not in kelompok
    sc.world.light_settings.distance = jangkau
    for nama in kelompok:
        o = obj[nama]; c = warna_asal(o); kuat = kuat_
        a = o.data.color_attributes.new("Teduh", "FLOAT_COLOR", "POINT"); o.data.color_attributes.active_color = a
        pilih(o); bpy.ops.object.bake(type="AO")
        ao = larik(o.data.color_attributes["Teduh"].data, "color", 4)[:, :1]
        if nama == "Kain": c[:] = 1
        # Di game mataharinya sering di belakang joki. Tanpa ini wajah dan topengnya tampak hitam.
        if nama in ("Topeng", "Wajah", "MataJoki"): kuat = .25
        if nama == "Topeng": c = c ** .85 * np.array([1.45, 1.68, 1.75])
        if nama == "Wajah": c = np.minimum(c * 1.4, 1)
        c = c * (1 - kuat + kuat * np.clip(ao * 1.08, 0, 1))
        a = o.data.color_attributes.new("Jadi", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1), np.float32)], 1).ravel())
        if nama == "Badan":
            z = letak(o.data)[:, 2]; k = np.repeat(warna.mulus(-z, -.80, -.56)[:, None], 4, 1).astype(np.float32)
            a = o.data.color_attributes.new("Kaki", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", k.ravel())
catat("teduhan")


# Alur rajutan terlalu rapat untuk disederhanakan. Bentuk ringannya berangkat dari topeng yang polos.
v, f = aj.topeng(.0030, rajutan=0).kulit()
me = bpy.data.meshes.new("TopengPolos"); me.from_pydata(np.stack([-v[:, 0], -v[:, 1], v[:, 2]], 1).tolist(), [], f.tolist()); me.shade_smooth()
o = bpy.data.objects.new("TopengPolos", me); sc.collection.objects.link(o)
for nama, w in aj.bobot(v, "wajah").items():
    g = o.vertex_groups.new(name=nama)
    for i in np.nonzero(w > .004)[0]: g.add([int(i)], float(w[i]), "REPLACE")
va = letak(obj["Topeng"].data); kd = KDTree(len(va))
for i, q in enumerate(va): kd.insert(q, i)
kd.balance(); d = [kd.find(q)[1] for q in letak(me)]
for nama in ("Teduh", "Jadi"):
    a = me.color_attributes.new(nama, "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", larik(obj["Topeng"].data.color_attributes[nama].data, "color", 4)[d].ravel())


# ---- Bentuk ringan
def sederhana(nama, segitiga, *, licin=0, saring=None, normal="asal", iris=(), besar=1):
    """Salinan dengan lebih sedikit segitiga. Arah permukaannya diambil dari bentuk asli supaya tetap tampak halus."""
    asal = obj[nama]
    me = asal.data.copy(); o = bpy.data.objects.new(nama + "_ringan", me); sc.collection.objects.link(o)
    for g in asal.vertex_groups: o.vertex_groups.new(name=g.name)
    pilih(o)
    if saring is not None:
        bm = bmesh.new(); bm.from_mesh(me); ya = saring(pahat(letak(me))); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not ya[v.index]], context="VERTS"); bm.to_mesh(me); bm.free()
    if licin:
        m = o.modifiers.new("l", "SMOOTH"); m.factor = .5; m.iterations = licin; bpy.ops.object.modifier_apply(modifier="l")
    n = sum(len(f.vertices) - 2 for f in me.polygons)
    if segitiga < n:
        m = o.modifiers.new("d", "DECIMATE"); m.ratio = segitiga / n; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier="d")
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    for titik, arah in iris:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=titik, plane_no=arah, dist=1e-4)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    # Warna dan arah permukaan dari titik asli yang terdekat
    va = letak(asal.data); kd = KDTree(len(va))
    for i, v in enumerate(va): kd.insert(v, i)
    kd.balance(); v = letak(me); dekat = np.array([kd.find(q)[1] for q in v])
    c = larik(asal.data.color_attributes["Jadi"].data, "color", 4)[dekat]
    if "Kaki" in asal.data.color_attributes: c[:, 3] = 1 - .5 * larik(asal.data.color_attributes["Kaki"].data, "color", 4)[dekat, 0]
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    a = me.color_attributes.new("Titik", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", c.ravel())
    me.shade_smooth(); me.update()
    sudut = larik(me.loops, "vertex_index", 1).astype(int)
    nv = larik(asal.data.vertices, "normal", 3)[dekat][sudut] if normal == "asal" else np.array([q.vector[:] for q in me.corner_normals], np.float32)
    a = me.attributes.new("Besar", "FLOAT", "FACE"); a.data.foreach_set("value", np.full(len(me.polygons), besar, np.float32))
    a = me.attributes.new("N", "FLOAT_VECTOR", "CORNER"); a.data.foreach_set("vector", nv.ravel())
    return o


def gabung(nama, bagian, bahan, rangka):
    """Menyatukan beberapa bagian jadi satu benda, supaya cukup sekali perintah gambar."""
    jumlah = [len(q.data.polygons) for q in bagian]; pilih(*bagian)
    if len(bagian) > 1: bpy.ops.object.join()
    o = bagian[0]; o.name = nama; me = o.data; me.name = nama
    me.validate(); me.materials.clear(); me.materials.append(bahan); me.polygons.foreach_set("material_index", np.zeros(len(me.polygons), int))
    me.normals_split_custom_set(larik(me.attributes["N"].data, "vector", 3).tolist()); me.attributes.remove(me.attributes["N"])
    for m in list(o.modifiers): o.modifiers.remove(m)
    m = o.modifiers.new("rangka", "ARMATURE"); m.object = rangka; o.parent = rangka
    catat(nama, *jumlah, "=", len(me.polygons), "segitiga")
    return o


def bahan(nama):
    if nama + "_g" in bpy.data.materials: return bpy.data.materials[nama + "_g"]
    b = bpy.data.materials.new(nama + "_g"); b.use_nodes = True
    return b


def pasang_uv(o, uv):
    """uv dihitung per sudut bidang, dengan V dari atas seperti di game."""
    u = o.data.uv_layers.get("UVMap") or o.data.uv_layers.new(name="UVMap")
    u.data.foreach_set("uv", np.stack([uv[:, 0], 1 - uv[:, 1]], 1).astype(np.float32).ravel())


def sudut_bidang(o):
    """Letak tiap sudut (n*3, 3) dan pusat bidangnya, dalam sumbu pahatan."""
    v = pahat(letak(o.data)); s = larik(o.data.loops, "vertex_index", 1).astype(int); p = v[s].reshape(-1, 3, 3)
    return p.reshape(-1, 3), np.repeat(p.mean(1), 3, 0)


def putaran(a, tengah):
    """Sudut 0 sampai 1 yang tidak melompat di dalam satu bidang."""
    u = a / (2 * np.pi); return u - np.round(u - tengah / (2 * np.pi)) + (tengah < 0)


# ---- Memanggang warna
panggang = bpy.data.materials.new("panggang"); panggang.use_nodes = True; n = panggang.node_tree
sumber = n.nodes.new("ShaderNodeVertexColor"); pancar = n.nodes.new("ShaderNodeEmission")
n.links.new(sumber.outputs[0], pancar.inputs[0]); n.links.new(pancar.outputs[0], n.nodes["Material Output"].inputs[0])


def panggangkan(o, asal, lapis, ukuran, file, jarak):
    sc.render.bake.target = "IMAGE_TEXTURES"; sc.cycles.samples = 16
    simpan = {}
    for nama in asal:
        h = obj[nama]; h.hide_render = False; simpan[nama] = h.data.materials[0]; h.data.materials[0] = panggang
    sumber.layer_name = lapis
    g = bpy.data.images.new(file, ukuran, ukuran); g.colorspace_settings.name = "sRGB" if lapis == "Jadi" else "Non-Color"
    n = o.data.materials[0].node_tree; t = n.nodes.new("ShaderNodeTexImage"); t.image = g; n.nodes.active = t
    pilih(o, *[obj[q] for q in asal]); o.hide_render = False
    bpy.ops.object.bake(type="EMIT", use_selected_to_active=True, cage_extrusion=jarak, max_ray_distance=jarak * 2.5, margin=8)
    g.filepath_raw = os.path.join(TUJUAN, file + ".png"); g.file_format = "PNG"; g.save(); n.nodes.remove(t)
    for nama in asal: obj[nama].data.materials[0] = simpan[nama]
    catat("gambar", file)


def buka_uv(o, sela=.004):
    pilih(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=np.radians(62), island_margin=sela, area_weight=.3); bpy.ops.object.mode_set(mode="OBJECT")
    besar = larik(o.data.attributes["Besar"].data, "value", 1)
    if besar.min() == besar.max(): return
    # Bagian polos tidak perlu setajam wajah, jadi tempatnya di gambar diperkecil.
    u = o.data.uv_layers.active; a = larik(u.data, "uv", 2) * np.repeat(besar, 3)[:, None]; u.data.foreach_set("uv", a.ravel())
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=sela); bpy.ops.object.mode_set(mode="OBJECT")


def tanpa_titik(o):
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)


hasil = []


def wadah(nama, *bagian):
    """Nama benda dibaca oleh olah-model.ts: tingkat, lalu bagiannya."""
    for o in bagian: o.name = f"{nama}.{o.name}"; o.data.name = o.name; hasil.append(o)


# ---- Kuda
for tingkat, badan_, surai_, ekor_, gambar in (("dekat", 13000, 3800, 2200, 1024), ("sedang", 5200, 1000, 600, 512), ("jauh", 2500, 420, 260, 0)):
    b = gabung("bulu", [sederhana("Badan", badan_)], bahan(f"Bulu-{tingkat}"), kuda)
    if gambar:
        buka_uv(b)
        panggangkan(b, ["Badan"], "Jadi", gambar, f"bulu-{tingkat}", .02); panggangkan(b, ["Badan"], "Kaki", gambar // 2, f"kaki-{tingkat}", .02)
        tanpa_titik(b)
    r = gabung("rambut", [sederhana("Surai", surai_), sederhana("Ekor", ekor_)], bahan("Rambut"), kuda)
    wadah(tingkat, b, r)
    if tingkat != "jauh": wadah(tingkat, gabung("mata", [sederhana(q, 160 if tingkat == "dekat" else 60) for q in ("MataK", "MataN")], bahan("Mata"), kuda))
wadah("kulit", gabung("kulit", [sederhana("Pelana", 1500, normal="sendiri"), sederhana("Kekang", 1700, normal="sendiri"), sederhana("Gelang", 260)], bahan("Kulit"), kuda))
k = gabung("kain", [sederhana("Kain", 700, normal="sendiri")], bahan("Kain"), kuda)
p, tengah = sudut_bidang(k); u = (p[:, 1] + .10 * (1.3 - p[:, 2]) - alat.KAIN[0]) / (alat.KAIN[1] - alat.KAIN[0])
pasang_uv(k, np.stack([np.where(tengah[:, 0] > 0, u / 2, 1 - u / 2), 1 - (p[:, 2] - alat.KAIN[2]) / .5], 1)); wadah("kain", k)

# ---- Joki
HITAM, KAIN_POLOS = (.25, .965), (.75, .965)


def uv_seragam(o, jenis):
    """Letaknya sama dengan gambar di src/dunia/kain.ts."""
    p, m = sudut_bidang(o)
    if jenis == "Sepatu": return np.where((m[:, 2] > .239)[:, None], KAIN_POLOS, HITAM)
    if jenis == "Helm":
        c = np.array([0, -.006, 1.257]); q, r = p - c, m - c
        polar = lambda a: np.arctan2(np.hypot(a[:, 0], a[:, 1]), a[:, 2])
        au, at = np.arctan2(-q[:, 0], q[:, 1]), np.arctan2(-r[:, 0], r[:, 1])
        au = np.where(np.hypot(q[:, 0], q[:, 1]) < .006, at, au)
        dalam = np.sqrt((r[:, 0] / .1095) ** 2 + (r[:, 1] / .1275) ** 2 + (np.maximum(r[:, 2], 0) / .108) ** 2) < .93
        return np.where(dalam[:, None], HITAM, np.stack([putaran(au, at), .60 + .31 * polar(q) / np.radians(140)], 1))
    badan_ = np.stack([putaran(np.arctan2(-p[:, 0], p[:, 1] + .008), np.arctan2(-m[:, 0], m[:, 1] + .008)), .005 + .39 * np.clip((1.06 - p[:, 2]) / .36, 0, 1)], 1)
    a, b = np.arctan2(p[:, 2] - 1.017, p[:, 1] - aj.L), np.arctan2(m[:, 2] - 1.017, m[:, 1] - aj.L)
    lengan = np.stack([putaran(a, b), .42 + .16 * np.clip((np.abs(p[:, 0]) - .115) / .393, 0, 1)], 1)
    return np.where((np.abs(m[:, 0]) > .115)[:, None], lengan, badan_)


def terlihat(p):
    """Wajah di balik topeng dibuang, menyisakan yang tampak lewat lubangnya."""
    return (p[:, 1] > .02) & (aj._lubang(p[:, 0], p[:, 2]) < .012)


for tingkat, k in (("dekat", 1), ("jauh", .27)):
    iris = [((s * .115, 0, 0), (1, 0, 0)) for s in (1, -1)]
    seragam = []
    for nama, jumlah, potong in (("Joki", 3000, iris), ("Helm", 1300, ()), ("Sepatu", 1000, [((0, 0, .239), (0, 0, 1))])):
        o = sederhana(nama, int(jumlah * k), iris=potong)
        pasang_uv(o, uv_seragam(o, nama))
        # Warnanya dari gambar. Yang tersisa di titik hanya teduhannya.
        a = o.data.color_attributes["Titik"]; c = larik(a.data, "color", 4); asal = obj[nama]
        kd = KDTree(len(asal.data.vertices)); va = letak(asal.data)
        for i, q in enumerate(va): kd.insert(q, i)
        kd.balance(); d = [kd.find(q)[1] for q in letak(o.data)]
        ao = larik(asal.data.color_attributes["Teduh"].data, "color", 4)[d, :1]; c[:, :3] = 1 - .55 * (1 - np.clip(ao * 1.08, 0, 1)); a.data.foreach_set("color", c.ravel())
        seragam.append(o)
    s = gabung("seragam", seragam, bahan("Seragam"), rj)
    umum = [("TopengPolos", 1700, dict(licin=2)), ("Celana", 1100, dict(besar=.35)), ("Tangan", 1100, dict(besar=.7)), ("Wajah", 900, dict(saring=terlihat, besar=1.5)),
            ("MataJoki", 220, dict(besar=1.6)), ("Sanggurdi", 320, dict(besar=.3)), ("RambutJoki", 120, {})]
    if tingkat == "jauh": umum = umum[:5]
    asal = [q[0].replace("Polos", "") for q in umum]
    t = gabung("tubuh", [sederhana(nama, max(60, int(jumlah * k)), **lain) for nama, jumlah, lain in umum], bahan(f"Tubuh-{tingkat}"), rj)
    if tingkat == "dekat":
        t.data.uv_layers.active = t.data.uv_layers.get("UVMap") or t.data.uv_layers.new(name="UVMap")
        buka_uv(t, .003); panggangkan(t, asal, "Jadi", 1024, "tubuh-dekat", .005); tanpa_titik(t)
    wadah(tingkat + "-joki", s, t)

# ---- Gerakan: semua dibulatkan ke 100 gambar per detik, supaya putarannya pas menyambung
LAMA = {"Idle": 5.0, "Walk": 1.25, "Trot": .74, "Lari": .6}
for a in list(bpy.data.actions):
    if a.name not in LAMA: bpy.data.actions.remove(a); continue
    skala = LAMA[a.name] * 100 / a.frame_range[1]
    for fc in [f for l in a.layers for s in l.strips for b in s.channelbags for f in b.fcurves]:
        for q in fc.keyframe_points: q.co.x *= skala; q.handle_left.x *= skala; q.handle_right.x *= skala
        fc.update()
bpy.data.actions["Lari"].name = "Gallop"
sc.render.fps = 100

for r in (kuda, rj): r.data.pose_position = "POSE"
for r, file in ((kuda, "kuda-mentah"), (rj, "joki-mentah")):
    ikut = [o for o in hasil if o.parent == r]; pilih(r, *ikut)
    if r is kuda: r.animation_data_create()
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(TUJUAN, file + ".glb"), export_format="GLB", use_selection=True, export_yup=True, export_image_format="NONE",
        export_animations=r is kuda, export_animation_mode="ACTIONS", export_force_sampling=True, export_optimize_animation_size=False,
        export_rest_position_armature=True, export_vertex_color="NAME", export_vertex_color_name="Titik", export_all_vertex_colors=False, export_skins=True, export_morph=False, export_tangents=False)
    catat(file, os.path.getsize(os.path.join(TUJUAN, file + ".glb")) // 1024, "KB")
