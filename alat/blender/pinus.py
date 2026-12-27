"""Menumbuhkan empat pinus lalu memotretnya dari delapan arah, untuk pohon yang ringan di game.

blender -b --factory-startup -P alat/blender/pinus.py -- <folder tujuan>
Hasilnya dua gambar berisi 4 baris pohon x 8 kolom arah:
pinus-warna.png (warna dan bentuk) dan pinus-arah.png (arah permukaan dan teduhnya, untuk cahaya di game).
Setelah itu: npm run olah-pinus
"""
import math, os, sys, time
import bpy
import numpy as np

TUJUAN = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
UJI = "uji" in sys.argv
ARAH = 8
LEBAR, TINGGI = 384, 768  # piksel per pohon per arah
PENUH = .925              # bagian tinggi gambar yang ditempati pohon

# tinggi (m), awal tajuk, panjang dahan terpanjang (m), bengkok (m), kerapatan, muda, benih
POHON = [
    (15.0, .40, 3.05, .35, 1.00, False, 3),
    (15.0, .55, 2.70, .75, .95, False, 11),
    (15.0, .30, 3.20, .25, 1.05, False, 27),
    (6.0, .05, 1.16, .08, 1.00, True, 41),
]


def srgb(hex_):
    c = np.array([int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def satuan(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Jala:
    """Mengumpulkan segi empat beserta warna dan arah permukaannya."""

    def __init__(self): self.v, self.f, self.w, self.n, self.jumlah = [], [], [], [], 0

    def tambah(self, v, f, w, n):
        self.v.append(v); self.f.append(f + self.jumlah); self.w.append(w); self.n.append(n); self.jumlah += len(v)

    def jadi(self, nama):
        v, f = np.concatenate(self.v), np.concatenate(self.f)
        me = bpy.data.meshes.new(nama); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.astype("f4").ravel())
        me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.astype("i4").ravel())
        me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4, dtype="i4"))
        for nama_, isi in (("Warna", self.w), ("Arah", self.n)):
            me.attributes.new(nama_, "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.concatenate(isi).astype("f4").ravel())
        me.update(calc_edges=True)
        o = bpy.data.objects.new(nama, me); bpy.context.collection.objects.link(o); return o


def pipa(jala, garis, jari, warna, sisi=7):
    """Tabung sepanjang garis. `warna` menerima letak dan sudut tiap titik."""
    maju = satuan(np.gradient(garis, axis=0)); acuan = np.array([0, 0, 1.]) if abs(maju[0, 2]) < .8 else np.array([1., 0, 0])
    a = satuan(np.cross(maju, acuan)); b = np.cross(maju, a)
    s = np.arange(sisi) / sisi * 2 * np.pi
    n = a[:, None] * np.cos(s)[None, :, None] + b[:, None] * np.sin(s)[None, :, None]
    v = garis[:, None] + n * np.asarray(jari).reshape(len(garis), -1, 1)
    i, j = np.meshgrid(np.arange(len(garis) - 1), np.arange(sisi), indexing="ij"); k = (j + 1) % sisi
    f = np.stack([i * sisi + j, i * sisi + k, (i + 1) * sisi + k, (i + 1) * sisi + j], -1).reshape(-1, 4)
    jala.tambah(v.reshape(-1, 3), f, warna(v, s).reshape(-1, 3), n.reshape(-1, 3))


def kulit_batang(v, s, tinggi, acak):
    """Kulit pinus: lempeng memanjang yang retak, abu-abu di bawah dan jingga di atas."""
    z, r = v[..., 2], np.random.default_rng(acak)
    retak = np.zeros(z.shape); lempeng = np.zeros(z.shape)
    for ke, (mendatar, menegak) in enumerate([(5, 1.6), (9, 3.4), (17, 8.0)]):
        geser = r.random(400) * 6.28
        kolom = s[None] / (2 * np.pi) * mendatar + .35 * np.sin(z * menegak * 1.3 + ke) + geser[ke]
        baris = z * menegak + geser[(np.floor(kolom) % mendatar).astype(int) + 20]
        tepi = np.minimum(np.abs(kolom % 1 - .5), np.abs(baris % 1 - .5) * 1.3)
        retak += (tepi > .40 + .03 * ke) * [.6, .35, .2][ke]
        lempeng += geser[((np.floor(kolom) % mendatar) * 7 + np.floor(baris) * 13).astype(int) % 399] / 6.28 * [.5, .3, .2][ke]
    atas = np.clip((z / tinggi - .28) / .4, 0, 1)[..., None]
    c = srgb("#7d6857") * (1 - atas) + srgb("#a8683f") * atas
    return c * (.62 + .75 * lempeng[..., None]) * (1 - .62 * np.clip(retak, 0, 1)[..., None])


def jumbai(jala, pusat, arah, besar, r, inti):
    """Kumpulan jarum di ujung ranting. Arah permukaannya mengikuti gumpalan, supaya cahayanya lembut."""
    m, banyak = len(pusat), 54
    p = np.repeat(pusat, banyak, 0); d = np.repeat(satuan(arah), banyak, 0); besar = np.repeat(besar, banyak)
    sebar = satuan(r.normal(size=p.shape)); buka = r.random(len(p))
    j = satuan(d * (.25 + .9 * r.random(len(p)))[:, None] + sebar * (.55 + .5 * buka)[:, None])
    p = p + d * ((r.random(len(p)) - .75) * .30 * besar)[:, None]
    panjang = besar * (.17 + .11 * r.random(len(p)))
    lintang = satuan(np.cross(j, satuan(r.normal(size=p.shape)))) * (.0062 * besar)[:, None]
    ujung = p + j * panjang[:, None]; ujung[:, 2] -= .035 * besar * r.random(len(p))
    v = np.stack([p - lintang, p + lintang, ujung + lintang * .45, ujung - lintang * .45], 1)
    rona = np.repeat(r.random(m), banyak)[:, None]; kering = np.repeat(r.random(m) < .035, banyak)[:, None]
    pangkal = srgb("#38502a") * (1 - rona) + srgb("#48602c") * rona
    ujung_ = srgb("#6d8a3f") * (1 - rona) + srgb("#8a9c4c") * rona
    pangkal, ujung_ = np.where(kering, srgb("#7a5a34"), pangkal), np.where(kering, srgb("#a17a48"), ujung_)
    w = np.stack([pangkal, pangkal, ujung_, ujung_], 1) * (.8 + .4 * r.random(len(p)))[:, None, None]
    luar = satuan((p - np.repeat(inti, banyak, 0)) * np.array([1, 1, .8]))
    n = satuan(luar * .55 + j * .55 + d * .25 + np.array([0, 0, .28]))
    f = np.arange(len(p) * 4).reshape(-1, 4)
    jala.tambah(v.reshape(-1, 3), f, w.reshape(-1, 3), np.repeat(n, 4, 0))


def tumbuhkan(ke):
    tinggi, awal, terpanjang, bengkok, rapat, muda, benih = POHON[ke]
    r = np.random.default_rng(benih); kayu, daun = Jala(), Jala()
    skala = 1 if not muda else .62
    fase = r.random(4) * 6.28
    def sumbu(z):
        t = np.maximum(np.asarray(z) / tinggi, 0)
        return np.stack([bengkok * (np.sin(t * 2.6 + fase[0]) - np.sin(fase[0])) * t ** .7 + .05 * np.sin(t * 13 + fase[1]),
                         bengkok * (np.sin(t * 2.1 + fase[2]) - np.sin(fase[2])) * t ** .7 + .05 * np.sin(t * 11 + fase[3]), np.asarray(z)], -1)
    z = np.linspace(-.25, tinggi - .12, 900 if not muda else 300)
    t = np.clip(z / tinggi, 0, 1); s = np.arange(56) / 56 * 2 * np.pi
    jari = (.175 if not muda else .055) * (1 - t) ** .72 + .014 + (.09 if not muda else .02) * np.exp(-np.maximum(z, 0) / .35)
    akar = 1 + .16 * np.exp(-np.maximum(z, 0) / .5)[:, None] * np.sin(s * 5 + fase[0])[None]
    pipa(kayu, sumbu(z), jari[:, None] * akar, lambda v, s_: kulit_batang(v, s_, tinggi, benih), 56)

    warna_dahan = lambda gelap: lambda v, s_: np.broadcast_to(srgb("#6b4f39") * gelap, v.shape).copy()
    def dahan(pangkal, arah, panjang, naik, tebal, bagian=9):
        u = np.linspace(0, 1, bagian)[:, None]
        g = pangkal + arah * panjang * u + np.array([0, 0, 1]) * (naik * panjang * u ** 2.2 - .10 * panjang * np.sin(u * np.pi))
        samping = np.array([-arah[1], arah[0], 0]); g += samping * .06 * panjang * np.sin(u * 5 + r.random() * 6)
        pipa(kayu, g, tebal * (1 - .85 * u[:, 0]) + .004, warna_dahan(.7 + .4 * r.random()), 6); return g

    # Tunggul dahan mati di bawah tajuk
    for _ in range(0 if muda else 9):
        h = tinggi * (awal - .24 * r.random()); a = r.random() * 6.28
        dahan(sumbu(h), np.array([np.cos(a), np.sin(a), -.1]), .3 + .8 * r.random() ** 2, 0, .02, 5)

    pusat, arah_, besar, inti = [], [], [], []
    h, putar = tinggi * awal, r.random() * 6.28
    while h < tinggi * .985:
        t = (h / tinggi - awal) / (1 - awal)
        bentuk = (1 - t) ** .95 if muda else (1 - t) ** .64 * min(1, .5 + t / .28)
        for i in range(r.integers(4, 7) if muda else r.integers(3, 6)):
            putar += 2.4 + r.normal() * .35
            L = terpanjang * bentuk * (.62 + .5 * r.random()) + .16 * skala
            naik_awal = -.12 + .75 * t + r.normal() * .10
            arah = satuan(np.array([np.cos(putar), np.sin(putar), naik_awal]))
            pangkal = sumbu(h + r.normal() * .1 * skala)
            g = dahan(pangkal, arah, L, .16 + .10 * r.random(), .012 + .017 * L)
            banyak = max(2, int(L * 6.6 * rapat / skala))
            for k in range(banyak):
                u = 1 - (.72 if L > .9 else .95) * (k / banyak) ** 1.15
                p0 = np.array([np.interp(u * 8, np.arange(9), g[:, d]) for d in range(3)])
                sisi = 1 if k % 2 else -1
                belok = sisi * (.55 + .5 * r.random()); ca, sa = np.cos(belok), np.sin(belok)
                q = satuan(np.array([arah[0] * ca - arah[1] * sa, arah[0] * sa + arah[1] * ca, arah[2] * .5 + .22 + .25 * r.normal()]))
                l = (.24 + .30 * L * (1.15 - u) + .12 * r.random()) * (1 if not muda else .8)
                if k == 0: q, l = satuan(g[-1] - g[-2]), .12 * skala
                r2 = p0 + q * l * np.linspace(0, 1, 4)[:, None]
                pipa(kayu, r2, np.linspace(.011, .005, 4) * (skala + .2), warna_dahan(.8), 4)
                for e in np.arange(1, 0, -.21 / max(l, .21) * skala)[:6]:
                    pusat.append(p0 + q * l * e); arah_.append(q + np.array([0, 0, .55])); besar.append((.86 + .4 * r.random()) * (1 if not muda else .74))
                    inti.append(pangkal * .55 + p0 * .45 - np.array([0, 0, .25 * L]))
        h += (.44 + .20 * r.random()) * skala / rapat * (1 if t < .7 else .72)
    puncak = sumbu(tinggi - .15)
    for i in range(5): pusat.append(puncak - np.array([0, 0, .13 * i * skala])); arah_.append(np.array([0, 0, 1.])); besar.append(.9 * skala + .1); inti.append(puncak - np.array([0, 0, 1.]))
    pusat = np.array(pusat); print("POHON", ke, len(pusat), "jumbai")
    jumbai(daun, pusat, np.array(arah_), np.array(besar), r, np.array(inti))
    return [kayu.jadi(f"kayu{ke}"), daun.jadi(f"daun{ke}")]


def bahan_untuk(macam):
    b = bpy.data.materials.new(macam); b.use_nodes = True; t = b.node_tree; t.nodes.clear()
    pancar, keluar = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(pancar.outputs[0], keluar.inputs[0])
    if macam == "teduh":
        ao = t.nodes.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = 1.6; ao.samples = 8
        a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "Arah"
        t.links.new(a.outputs["Vector"], ao.inputs["Normal"]); t.links.new(ao.outputs["AO"], pancar.inputs[0])
    else:
        a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "Warna" if macam == "warna" else "Arah"
        if macam == "arah":
            kali = t.nodes.new("ShaderNodeVectorMath"); kali.operation = "MULTIPLY_ADD"
            kali.inputs[1].default_value = (.5, .5, .5); kali.inputs[2].default_value = (.5, .5, .5)
            t.links.new(a.outputs["Vector"], kali.inputs[0]); t.links.new(kali.outputs[0], pancar.inputs[0])
        else: t.links.new(a.outputs["Vector"], pancar.inputs[0])
    return b


bpy.ops.wm.read_factory_settings(use_empty=True)
mulai = time.time(); adegan = bpy.context.scene
adegan.render.engine = "CYCLES"; adegan.cycles.use_denoising = False
pref = bpy.context.preferences.addons["cycles"].preferences
for jenis in ("OPTIX", "CUDA"):
    try:
        pref.compute_device_type = jenis; pref.get_devices()
        for d in pref.devices: d.use = d.type == jenis
        if any(d.use for d in pref.devices): adegan.cycles.device = "GPU"; print("GPU", jenis); break
    except TypeError: pass
adegan.render.film_transparent = True; adegan.view_settings.view_transform = "Raw"
adegan.render.resolution_x, adegan.render.resolution_y = LEBAR, TINGGI
adegan.render.image_settings.file_format = "OPEN_EXR"; adegan.render.image_settings.color_mode = "RGBA"; adegan.render.image_settings.color_depth = "32"
adegan.cycles.pixel_filter_type = "BLACKMAN_HARRIS"; adegan.cycles.filter_width = 1.2
kamera = bpy.data.objects.new("Kamera", bpy.data.cameras.new("Kamera")); bpy.context.collection.objects.link(kamera)
kamera.data.type = "ORTHO"; kamera.data.clip_end = 200; adegan.camera = kamera
bahan = {m: bahan_untuk(m) for m in ("warna", "arah", "teduh")}


def potret(nama):
    jalur = os.path.join(TUJUAN, f"_{nama}.exr"); adegan.render.filepath = jalur; bpy.ops.render.render(write_still=True)
    g = bpy.data.images.load(jalur); g.colorspace_settings.name = "Non-Color"
    isi = np.empty(LEBAR * TINGGI * 4, "f4"); g.pixels.foreach_get(isi); bpy.data.images.remove(g); os.remove(jalur)
    return isi.reshape(TINGGI, LEBAR, 4)[::-1]


def isi_tepi(rgb, a):
    """Mengisi titik kosong dengan warna tetangganya, supaya tepi daun tidak menghitam saat diperkecil."""
    lapis = [(rgb * a[..., None], a)]
    while min(lapis[-1][1].shape) > 1:
        c, w = lapis[-1]; h, l = w.shape; c, w = c[:h // 2 * 2, :l // 2 * 2], w[:h // 2 * 2, :l // 2 * 2]
        lapis.append((sum(c[i::2, j::2] for i in (0, 1) for j in (0, 1)) / 4, sum(w[i::2, j::2] for i in (0, 1) for j in (0, 1)) / 4))
    hasil = lapis[-1][0] / np.maximum(lapis[-1][1][..., None], 1e-6)
    for c, w in lapis[-2::-1]:
        besar = np.repeat(np.repeat(hasil, 2, 0), 2, 1)
        besar = np.pad(besar, ((0, max(0, w.shape[0] - besar.shape[0])), (0, max(0, w.shape[1] - besar.shape[1])), (0, 0)), "edge")[:w.shape[0], :w.shape[1]]
        k = np.clip(w * 6, 0, 1)[..., None]; hasil = c / np.maximum(w[..., None], 1e-6) * k + besar * (1 - k)
    return hasil


os.makedirs(TUJUAN, exist_ok=True)
arah_dipotret = [0, 3] if UJI else range(ARAH)
warna_, arah_g = (np.zeros((TINGGI * len(POHON), LEBAR * len(arah_dipotret), k), "f4") for k in (4, 3))
for ke, (tinggi, *_ ) in enumerate(POHON):
    benda = tumbuhkan(ke); bidang = tinggi / PENUH
    kamera.data.ortho_scale = bidang
    for kolom, a in enumerate(arah_dipotret):
        # Arah ke-0 dilihat dari +Z di game, lalu berputar ke +X.
        phi = a / ARAH * 2 * math.pi; menuju, kanan = np.array([math.sin(phi), -math.cos(phi), 0]), np.array([math.cos(phi), math.sin(phi), 0])
        kamera.location = (*(menuju[:2] * 60), bidang / 2); kamera.rotation_euler = (math.pi / 2, 0, phi)
        hasil = {}
        for m, contoh in (("warna", 64), ("arah", 32), ("teduh", 48)):
            adegan.cycles.samples = contoh
            for o in benda: o.data.materials.clear(); o.data.materials.append(bahan[m])
            hasil[m] = potret(m)
        A = np.clip(hasil["warna"][..., 3], 0, 1); buka = lambda g: g[..., :3] / np.maximum(g[..., 3:], 1e-4)
        n = buka(hasil["arah"]) * 2 - 1
        n = np.stack([n @ kanan, n[..., 2], n @ menuju], -1); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), .3)
        teduh = buka(hasil["teduh"])[..., :1]
        c = isi_tepi(np.concatenate([buka(hasil["warna"]), n[..., :2] * .5 + .5, teduh], -1), A)
        b, k = ke * TINGGI, kolom * LEBAR; petak = np.s_[b:b + TINGGI, k:k + LEBAR]
        lin = np.clip(c[..., :3], 0, 1); warna_[petak] = np.concatenate([np.where(lin <= .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055), A[..., None]], -1)
        arah_g[petak] = np.clip(c[..., 3:6], 0, 1)
    for o in benda: bpy.data.objects.remove(o)
    print("SELESAI", ke, round(time.time() - mulai), "dtk")

for nama, isi in (("pinus-warna", warna_), ("pinus-arah", np.concatenate([arah_g, np.ones((*arah_g.shape[:2], 1), "f4")], -1))):
    # Alfa disimpan terpisah, karena Blender menghapus warna di titik yang tembus pandang.
    for akhiran, data in ((("", np.concatenate([isi[..., :3], np.ones_like(isi[..., :1])], -1)), ("-bentuk", np.concatenate([np.repeat(isi[..., 3:], 3, -1), np.ones_like(isi[..., :1])], -1))) if nama == "pinus-warna" else (("", isi),)):
        g = bpy.data.images.new(nama, isi.shape[1], isi.shape[0], alpha=False); g.colorspace_settings.name = "Non-Color"
        g.pixels.foreach_set(data[::-1].astype("f4").ravel()); g.filepath_raw = os.path.join(TUJUAN, nama + akhiran + ".png"); g.file_format = "PNG"; g.save()
print("PINUS", round(time.time() - mulai), "dtk")
