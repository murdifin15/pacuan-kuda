"""Memotret kuda dalam pose lari, dengan latar seperti gambar contoh."""
import sys, math
import bpy
from mathutils import Quaternion, Vector
import os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gerak import LARI
from tunggang import naik_kuda
S = sys.argv[-1]; mana = sys.argv[-2].split(",")
sc = bpy.context.scene; rangka = bpy.data.objects["Armature"]
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.30, .36, .46, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .75


def lampu(jenis, letak, ke, daya, besar, warna=(1, 1, 1)):
    l = bpy.data.lights.new("l", jenis); l.energy = daya; l.color = warna
    if jenis == "AREA": l.size = besar
    o = bpy.data.objects.new("l", l); sc.collection.objects.link(o); o.location = letak
    o.rotation_euler = (Vector(ke) - Vector(letak)).to_track_quat("-Z", "Y").to_euler()


lampu("AREA", (-3.2, -1.6, 4.2), (0, 0, 1.2), 300, 1.6, (1, .95, .88))
lampu("AREA", (-4, 3.2, 2.0), (0, 0, 1.1), 90, 3, (.85, .92, 1))
lampu("AREA", (1.6, 5.5, 2.6), (0, 0, 1.2), 160, 1.4, (.62, .66, 1))
lampu("AREA", (3.2, 1.5, 3.6), (0, 0, 1.4), 60, 3.0, (1, .97, .92))
bpy.ops.mesh.primitive_plane_add(size=60); lantai = bpy.context.object
b = bpy.data.materials.new("lantai"); b.use_nodes = True; b.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.012, .11, .018, 1); b.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .8
lantai.data.materials.append(b); lantai.is_shadow_catcher = True
cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); sc.camera = cam; cd.lens = 85
sc.render.engine = "CYCLES"; sc.cycles.samples = 64; sc.cycles.use_denoising = True
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    for j in ("OPTIX", "CUDA"):
        try: pr.compute_device_type = j; pr.get_devices(); break
        except TypeError: pass
    for d in pr.devices: d.use = d.type != "CPU"
    sc.cycles.device = "GPU"
except Exception as e: print("GPU", e)
sc.view_settings.view_transform = "Standard"; sc.render.film_transparent = True


def pose(bagian):
    a = bpy.data.actions["Lari"]; rangka.animation_data_create(); rangka.animation_data.action = a
    if a.slots: rangka.animation_data.action_slot = a.slots[0]
    f = bagian * LARI; sc.frame_set(int(f), subframe=f - int(f)); bpy.context.view_layer.update()
    if "Joki" in bpy.data.objects: naik_kuda(bagian)


def foto(nama, letak, ke, a, b, lens=85):
    cam.location = letak; cd.lens = lens; cam.rotation_euler = (Vector(ke) - Vector(letak)).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = a, b; sc.render.filepath = f"{S}/bl/{nama}.png"; bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    pose(.35)
    if "utama" in mana: foto("p_utama", (-9.6, -1.6, 1.75), (0, .06, 1.10), 900, 900, 100)
    if "dekat" in mana: foto("p_dekat", (-3.4, -4.0, 2.1), (0, -1.0, 1.65), 700, 560, 110)
    if "joki" in mana: foto("p_joki", (-3.2, -2.6, 2.25), (0, -.02, 1.72), 800, 800, 120)
    if "muka" in mana: foto("p_muka", (-2.2, -4.6, 2.15), (0, -.10, 1.80), 800, 800, 190)
    if "dada" in mana: foto("p_dada", (-5, -4, 1.4), (0, -.42, 1.05), 700, 700, 150)
    if "paha" in mana: foto("p_paha", (-6, 1.2, 1.5), (0, .55, 1.12), 700, 700, 150)
    if "belakang" in mana: foto("p_belakang", (-2.2, 6.0, 2.6), (0, 0, 1.15), 700, 560, 70)
    if "langkah" in mana:
        lantai.hide_render = True; sc.cycles.samples = 16
        for i in range(12): pose(i / 12); foto(f"p_l{i}", (-9, 0, 1.3), (0, 0, 1.1), 420, 340, 95)
