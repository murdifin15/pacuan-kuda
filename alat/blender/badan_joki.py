"""Joki anak setinggi 1,32 m, seukuran anak SD. Berdiri dengan tangan terentang. Letak: (samping, maju, tinggi).

Proporsinya proporsi anak: kepala besar, bahu sempit, tangan dan kaki pendek, pipi bulat.
Kerangkanya dibuat di sini, dengan nama tulang yang sama seperti di src/dunia/joki.ts.
"""
import numpy as np
from pahat import Pahatan
from warna import campur, mulus, srgb

SENDI = {
    "Hips": (0, 0, .70), "Spine": (0, 0, .765), "Spine1": (0, -.003, .84), "Spine2": (0, -.008, .925), "Neck": (0, -.018, 1.048), "Head": (0, -.004, 1.105),
    "Shoulder": (.018, -.012, 1.012), "Arm": (.118, -.018, 1.018), "ForeArm": (.318, -.018, 1.018), "Hand": (.503, -.018, 1.018),
    "UpLeg": (.066, 0, .665), "Leg": (.070, .008, .365), "Foot": (.074, -.020, .066),
}
INDUK = {"Hips": None, "Spine": "Hips", "Spine1": "Spine", "Spine2": "Spine1", "Neck": "Spine2", "Head": "Neck", "Shoulder": "Spine2", "Arm": "Shoulder",
         "ForeArm": "Arm", "Hand": "ForeArm", "UpLeg": "Hips", "Leg": "UpLeg", "Foot": "Leg"}
KULIT, KULIT_MERAH, RAMBUT = srgb("#cf9670"), srgb("#b9654c"), srgb("#2a1a12")
L = -.018  # poros lengan


def lipatan(p, titik, dalam=.006, lebur=.02, samping=(1, 0, 0)):
    n = len(titik) - 1
    p.batang([(*q, dalam * (.35 + .65 * np.sin(np.pi * i / n)), dalam * (.35 + .65 * np.sin(np.pi * i / n))) for i, q in enumerate(titik)], lebur=lebur, ukir=True, ruas=5, samping=samping)


def baju(kotak):
    p = Pahatan((0, -.16, .66), (.53, .16, 1.09), kotak)
    p.batang([(0, 0, .705, .076, .106), (0, .002, .745, .090, .119), (0, .004, .80, .092, .119), (0, .002, .87, .092, .122), (0, -.003, .94, .089, .124),
              (0, -.010, .99, .074, .108), (0, -.015, 1.03, .054, .074), (0, -.016, 1.056, .045, .049)], ruas=10)
    p.gumpal((.050, -.060, .955), (.055, .075, .042), arah=(0, 0, 1), lebur=.05)
    p.gumpal((.104, L, 1.006), (.052, .054, .052), lebur=.05)
    p.batang([(.095, L, 1.012, .050, .050), (.17, L, 1.018, .051, .050), (.25, L, 1.018, .047, .046), (.318, L, 1.018, .045, .044), (.385, L, 1.016, .046, .045),
              (.445, L, 1.016, .042, .041), (.480, L, 1.018, .030, .030), (.503, L, 1.018, .024, .024)], lebur=.045, ruas=10, samping=(0, 0, 1))
    # Lipatan kain: melingkar di siku, menyerong dari ketiak, dan menggembung di pinggang
    acak = np.random.default_rng(5)
    for x in (.262, .290, .322, .350, .400, .438, .462):
        a, panjang = acak.uniform(1.2, 3.2), acak.uniform(2.4, 3.8)
        lipatan(p, [(x + .010 * np.sin(q * 1.3 + a), L + .050 * np.cos(q), 1.017 + .050 * np.sin(q)) for q in np.linspace(a, a + panjang, 7)], .0065, .018)
    for f in (1, -1):
        for x0, z0, x1, z1 in ((.098, .955, .030, .905), (.108, .930, .055, .860), (.116, .885, .070, .820), (.040, .735, .100, .790), (.075, .725, .118, .765)):
            q = np.linspace(0, 1, 6)
            lipatan(p, [(x0 + (x1 - x0) * k, f * (.096 * np.sqrt(max(0, 1 - ((x0 + (x1 - x0) * k) / .124) ** 2)) + .001), z0 + (z1 - z0) * k + .008 * np.sin(np.pi * k)) for k in q], .006, .022)
    for x in (.024, .062, .096): lipatan(p, [(x, .092 * np.sqrt(1 - (x / .125) ** 2), .712), (x + .004, .098 * np.sqrt(1 - (x / .125) ** 2), .735), (x + .010, .099 * np.sqrt(1 - (x / .128) ** 2), .758)], .005, .016)
    return p


def celana(kotak):
    p = Pahatan((0, -.15, .15), (.17, .15, .78), kotak)
    p.batang([(0, 0, .745, .076, .106), (0, -.003, .70, .083, .113), (0, -.010, .655, .084, .112)], ruas=8)
    p.gumpal((.050, -.040, .650), (.064, .074, .066), arah=(0, 0, 1), lebur=.045)
    p.batang([(.060, 0, .655, .075, .067), (.067, .005, .55, .066, .061), (.070, .010, .45, .056, .053), (.071, .010, .38, .049, .047),
              (.071, .002, .32, .045, .043), (.073, -.011, .25, .043, .041), (.074, -.016, .17, .033, .031)], lebur=.035, ruas=10)
    p.gumpal((.070, .030, .362), (.032, .040, .024), arah=(0, 0, 1), lebur=.03)
    for z in (.41, .385, .345, .325):
        lipatan(p, [(.071 + .049 * np.cos(q), .008 - .050 * np.sin(q), z + .008 * np.sin(q * 2)) for q in np.linspace(-.4, 3.5, 8)], .0045, .014)
    for z0 in (.675, .650, .628): lipatan(p, [(.020 + .022 * i, .083 - .004 * i, z0 + .012 * i) for i in range(5)], .0045, .016)
    return p


def sepatu(kotak):
    p = Pahatan((0, -.12, -.01), (.15, .17, .31), kotak)
    p.batang([(.073, -.012, .272, .049, .047), (.074, -.016, .20, .047, .044), (.074, -.021, .12, .039, .035), (.074, -.021, .066, .037, .033)], lebur=.02, ruas=10)
    p.batang([(.075, -.043, .037, .031, .030), (.077, .012, .044, .038, .034), (.080, .068, .034, .031, .037), (.082, .116, .029, .021, .029)], lebur=.03, ruas=10)
    p.batang([(.075, -.044, .010, .011, .028), (.075, -.018, .010, .011, .028)], lebur=.005)
    p.batang([(.077, .020, .013, .008, .033), (.080, .072, .010, .008, .038), (.082, .124, .012, .006, .026)], lebur=.005)
    p.nilai = np.maximum(p.nilai, p.sumbu[2][None, None, :] - .282)
    p.alas(.002)
    for z in (.082, .100, .120): lipatan(p, [(.074 + .040 * np.cos(q), -.020 + .044 * np.sin(q), z + .006 * np.sin(q * 2)) for q in np.linspace(-.5, 3.6, 8)], .004, .012)
    return p


def wajah(kotak, telinga=True):
    p = Pahatan((0, -.14, .98), (.12, .14, 1.36), kotak)
    p.batang([(0, -.020, 1.01, .042, .043), (0, -.014, 1.07, .039, .039), (0, -.004, 1.14, .042, .042)], ruas=8)
    p.gumpal((0, -.003, 1.243), (.079, .092, .086), lebur=.03)
    p.gumpal((0, .020, 1.180), (.067, .069, .066), lebur=.035)
    p.gumpal((.040, .053, 1.166), (.030, .030, .028), lebur=.03)  # pipi bulat
    p.batang([(.050, -.004, 1.158, .018, .012), (.036, .040, 1.134, .017, .014), (0, .062, 1.124, .017, .022)], lebur=.03, ruas=8)
    p.gumpal((0, .071, 1.123), (.018, .015, .013), lebur=.016)
    p.batang([(0, .086, 1.208, .008, .008), (0, .097, 1.184, .010, .010)], lebur=.02, ruas=4)
    p.gumpal((0, .102, 1.180), (.0115, .011, .0095), lebur=.010)
    p.gumpal((.0095, .096, 1.176), (.007, .009, .0065), lebur=.008)
    # Senyum kecil
    p.batang([(0, .091, 1.1535, .0055, .009), (.013, .088, 1.1545, .005, .008), (.025, .079, 1.1585, .002, .004)], lebur=.010, ruas=6)
    p.batang([(0, .089, 1.143, .0065, .009), (.012, .086, 1.1445, .005, .008), (.022, .079, 1.150, .002, .004)], lebur=.010, ruas=6)
    p.batang([(0, .099, 1.1485, .0015, .008), (.014, .0955, 1.1495, .0015, .008), (.029, .083, 1.1565, .0015, .006)], lebur=.004, ukir=True, ruas=5)
    # Rongga mata dan kelopak
    p.gumpal((.0335, .090, 1.2055), (.0205, .020, .0145), lebur=.006, ukir=True)
    p.batang([(.0125, .083, 1.204, .0030, .004), (.022, .0900, 1.2155, .0040, .005), (.0345, .0895, 1.2195, .0044, .005), (.047, .0800, 1.214, .0040, .005), (.0555, .068, 1.2035, .0030, .004)], lebur=.006, ruas=6)
    p.batang([(.0145, .083, 1.2015, .0022, .003), (.024, .0875, 1.1935, .0026, .004), (.036, .0855, 1.1915, .0026, .004), (.052, .072, 1.199, .0022, .003)], lebur=.006, ruas=6)
    if not telinga: return p
    p.gumpal((.079, -.010, 1.196), (.009, .018, .026), arah=(0, 1, 0), lebur=.008)
    p.gumpal((.090, -.004, 1.197), (.006, .010, .016), arah=(0, 1, 0), lebur=.006, ukir=True)
    return p


def warna_wajah(p):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    c = np.tile(KULIT, (len(p), 1))
    senyum = 1.1485 + 7 * x**2
    bibir = np.exp(-((z - senyum) / .0072) ** 2 - (x / .021) ** 4) * (y > .07)
    pipi = np.exp(-((x - .045) / .017) ** 2 - ((z - 1.168) / .016) ** 2) * (y > .03)
    return campur(c, KULIT_MERAH, np.maximum(.75 * bibir, .45 * pipi))


MATA = np.array([.0330, .0705, 1.2055])


def mata(kotak):
    p = Pahatan((0, .04, 1.17), (.06, .10, 1.24), kotak)
    p.gumpal(MATA, (.0190, .0190, .0190), lebur=.001)
    return p


def warna_mata(p):
    d = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - MATA; d /= np.linalg.norm(d, axis=1, keepdims=True)
    arah = np.array([-.02, 1, -.05]); arah /= np.linalg.norm(arah)
    s = np.degrees(np.arccos(np.clip(d @ arah, -1, 1)))
    c = campur(np.tile(srgb("#f4f1ec"), (len(p), 1)), srgb("#4a2a16"), mulus(-s, -36, -33))
    c = campur(c, srgb("#0c0705"), mulus(-s, -20, -17))
    kilat = d @ (np.array([-.22, 1, .25]) / np.linalg.norm([-.22, 1, .25]))
    return campur(c, srgb("#ffffff"), mulus(kilat, .989, .993))


def rambut(kotak):
    """Bulu mata. Rambut dan alisnya tertutup topeng."""
    p = Pahatan((0, .04, 1.18), (.08, .12, 1.24), kotak)
    p.batang([(.0135, .0850, 1.2065, .0010, .002), (.023, .0935, 1.2155, .0017, .003), (.035, .0930, 1.2190, .0019, .003), (.0485, .0820, 1.2130, .0017, .003), (.0585, .0690, 1.2030, .0010, .002)], lebur=.002, ruas=6)
    return p


def tangan(kotak):
    """Mengepal memegang tali kendali."""
    p = Pahatan((.70, -.10, 1.36), (.88, .06, 1.51), kotak)
    p.batang([(.72, -.024, 1.44, .028, .024), (.765, -.022, 1.440, .036, .027), (.80, -.018, 1.436, .037, .026)], lebur=.02, samping=(0, 0, 1))
    for i, y in enumerate((-.048, -.028, -.008, .012)):
        r = .0125 - .0008 * abs(i - 1.5)
        p.batang([(.803, y, 1.452, r, r), (.835 - .003 * abs(i - 1.5), y, 1.446, r, r), (.838, y, 1.424, r, r), (.815, y, 1.408, r, r), (.795, y, 1.413, r, r)], lebur=.004, ruas=5, samping=(0, 1, 0))
    p.batang([(.765, .008, 1.432, .014, .014), (.798, .026, 1.424, .012, .012), (.825, .018, 1.416, .010, .010)], lebur=.012, ruas=5, samping=(0, 1, 0))
    p.pindah = (.80, (.739, -.026, 1.44), SENDI["Hand"])
    return p

def _oval(x, z, x0, z0, rx, rz):
    k = np.sqrt(((x - x0) / rx) ** 2 + ((z - z0) / rz) ** 2)
    return (k - 1) * min(rx, rz)


def _lubang(x, z):
    """Jarak ke tepi lubang topeng: dua lubang mata, lalu satu lubang untuk hidung dan mulut."""
    mata_ = _oval(x + .25 * (z - 1.206), z, .0370, 1.2085, .0275, .0215)
    mulut = _oval(x, z, 0, 1.1600, .0375, .0315)
    return np.minimum(mata_, mulut)


def topeng(kotak, rajutan=1):
    """Topeng rajut yang menutup kepala dan leher, dengan kerah bergulung."""
    p = wajah(kotak, telinga=False)
    x, y, z = p.sumbu[0][:, None, None], p.sumbu[1][None, :, None], p.sumbu[2][None, None, :]
    # Hidung dan bibir menonjol lewat lubangnya, jadi kainnya mengikuti wajah yang lebih rata.
    sudut = np.arctan2(x, y + .01)
    rajut = np.abs(np.sin(sudut * 27)) ** .7 * (.75 + .25 * np.sin(z * 1150 + 2.2 * np.abs(np.sin(sudut * 27))))
    lubang = np.where(y > .02, _lubang(x, z), 1.0)
    tepi = np.exp(-(lubang / .0055) ** 2)
    tebal = .0062 + .0024 * (rajut * rajutan + .7 * (1 - rajutan)) + .0028 * tepi
    p.nilai = np.maximum(p.nilai - tebal, .0015 - lubang).astype(np.float32)
    p.nilai = np.maximum(p.nilai, 1.050 - z).astype(np.float32)
    # Kerah: tiga gulungan kain rajut yang longgar
    a = np.linspace(0, np.pi, 17)
    for i, (z0, r, tebal_, geser) in enumerate(((1.036, .066, .0150, .0), (1.058, .063, .0140, .9), (1.079, .058, .0120, 2.0))):
        p.batang([(r * np.sin(q), -.013 + (r + .004) * np.cos(q) + .004 * (1 - z0), z0 - .010 * np.cos(q) + .0035 * np.sin(q * 3 + geser), tebal_, tebal_ * .8) for q in a], lebur=.004, ruas=2)
    kerah = (z < 1.100)
    p.nilai = (p.nilai - np.where(kerah, .0020 * rajutan * (np.abs(np.sin(sudut * 24 + z * 60)) - .5), 0)).astype(np.float32)
    return p


def warna_topeng(p):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    sudut = np.arctan2(x, y + .01)
    alur = np.where(z < 1.10, np.abs(np.sin(sudut * 24 + z * 60)), np.abs(np.sin(sudut * 27)) ** .7 * (.75 + .25 * np.sin(z * 1150 + 2.2 * np.abs(np.sin(sudut * 27)))))
    return campur(np.tile(srgb("#33291a"), (len(p), 1)), srgb("#75633f"), .15 + .85 * np.clip(alur, 0, 1))


def _tepi_helm(y):
    """Tinggi tepi bawah helm: di atas alis di depan, turun menutup telinga dan belakang kepala."""
    return 1.176 + .066 * mulus(y, .005, .060)


def helm(kotak):
    """Helm bulat tanpa pet yang menutup sampai telinga."""
    p = Pahatan((0, -.17, 1.13), (.15, .17, 1.40), kotak)
    y, z = p.sumbu[1][None, :, None], p.sumbu[2][None, None, :]
    p.gumpal((0, -.006, 1.257), (.1095, .1275, .1080), lebur=.002)
    p.batang([(0, -.006, 1.257, .1275, .1095), (0, -.010, 1.150, .1170, .1020)], lebur=.02, ruas=1)
    p.nilai = np.maximum(p.nilai, z - 1.366)
    batas = _tepi_helm(y) - z
    dalam = p.nilai + .013
    # Bibir karet di sepanjang tepi, sedikit lebih tebal
    p.nilai = np.where(batas > -.012, p.nilai - .0032 * np.sqrt(np.clip(1 - ((batas + .006) / .0062) ** 2, 0, 1)), p.nilai)
    h = np.maximum(.004 - np.abs(p.nilai - batas), 0) / .004
    p.nilai = np.maximum(p.nilai, batas) + h * h * .001
    p.nilai = np.maximum(p.nilai, -np.maximum(dalam, z - 1.33)).astype(np.float32)
    return p


def warna_helm(p):
    """Biru tua dengan sapuan warna-warni di sisinya, dan bibir merah."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; a = np.abs(x)
    c = np.tile(srgb("#141a34"), (len(p), 1))
    pita = lambda v, l, r, t=.0008: mulus(v, l - t, l + t) * mulus(-v, -r - t, -r + t)
    # Sapuan di sisi: naik dari belakang telinga ke dahi, meruncing di ujungnya
    s = (y + .11) / .22; naik = 1.215 + .085 * s ** 1.4 + .006 * np.sin(s * 9)
    lebar = .030 * np.clip(1.08 - s, 0, 1) * mulus(s, -.10, .10)
    samping = mulus(a, .035, .040)
    for awal, akhir, warna in ((-1.0, -.42, "#d8262f"), (-.34, -.10, "#ffffff"), (-.02, .50, "#1f7fd1"), (.58, .92, "#ffc629")):
        c = campur(c, srgb(warna), pita(z - naik, awal * lebar, akhir * lebar) * samping * mulus(lebar, .004, .007))
    # Garis tengah dari dahi ke belakang
    atas = mulus(z, 1.262, 1.266)
    c = campur(c, srgb("#ffc629"), pita(a, -.01, .0125) * atas); c = campur(c, srgb("#d8262f"), pita(a, -.01, .0075) * atas)
    c = campur(c, srgb("#ffffff"), pita(a, .0175, .0200) * atas)
    # Bintang kecil di belakang garis
    for y0, z0, r in ((.052, 1.315, .013), (-.035, 1.335, .011), (.012, 1.337, .008)):
        d = np.stack([y - y0, z - z0], 1); sd = np.arctan2(d[:, 1], d[:, 0]); f = np.abs((sd - np.pi / 2) / (np.pi / 5) % 2 - 1) * np.pi / 5
        jari = r * .45 * np.sin(np.pi / 5) / (.45 * np.sin(np.pi / 5 - (np.pi / 5 - f)) + np.sin(np.pi / 5 - f) + 1e-6)
        c = campur(c, srgb("#ffffff"), mulus(-np.linalg.norm(d, axis=1), -jari - .0008, -jari + .0008) * (a > .03))
    tepi = z - _tepi_helm(y)
    c = campur(c, srgb("#c21f2b"), mulus(-tepi, -.0125, -.0115))
    dalam = np.sqrt((x / .1095) ** 2 + ((y + .006) / .1275) ** 2 + (np.maximum(z - 1.257, 0) / .108) ** 2)
    return campur(c, srgb("#1a1614"), mulus(-dalam, -.955, -.935))


def sanggurdi(kotak):
    """Besi pijakan, menempel di telapak sepatu."""
    p = Pahatan((.02, .02, -.02), (.20, .12, .20), kotak)
    lebar, f = .058, .070
    p.batang([(.111 - lebar, f, -.004, .006, .016), (.111 + lebar, f, -.004, .006, .016)], lebur=.004, samping=(0, 1, 0))
    p.batang([(.111 - lebar, f, -.002, .0055, .008), (.111 - lebar, f, .05, .0055, .008), (.111 - lebar * .72, f, .105, .0055, .008), (.111, f, .132, .006, .010),
              (.111 + lebar * .72, f, .105, .0055, .008), (.111 + lebar, f, .05, .0055, .008), (.111 + lebar, f, -.002, .0055, .008)], ruas=6, lebur=.004, samping=(0, 1, 0))
    p.pindah = (.82, (.106, -.030, .091), SENDI["Foot"])
    return p


def bobot(p, bagian):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; n = len(p); w = {}
    kiri = p[:, 0] < 0
    antara = lambda v, c, l: mulus(v, c - l, c + l)
    if bagian == "wajah":
        a = antara(z + .3 * y, 1.093, .028); b = antara(z, 1.043, .02)
        return {"Head": a, "Neck": (1 - a) * b, "Spine2": (1 - a) * (1 - b)}
    if bagian == "kepala": return {"Head": np.ones(n)}
    if bagian == "baju":
        lengan = antara(x, .098, .050) * mulus(z, .885, .975); siku = antara(x, .318, .050); ujung = antara(x, .505, .010)
        s = [antara(z, .735, .05), antara(z, .805, .06), antara(z, .885, .06), antara(z, 1.054, .012)]
        lalu = np.ones(n)
        for i, nama in enumerate(("Hips", "Spine", "Spine1", "Spine2", "Neck")):
            w[nama] = (lalu * (1 - s[i]) if i < 4 else lalu) * (1 - lengan)
            if i < 4: lalu = lalu * s[i]
        for t, sisi in ((True, "Left"), (False, "Right")):
            a = lengan * (kiri == t); w[f"{sisi}Arm"] = a * (1 - siku); w[f"{sisi}ForeArm"] = a * siku * (1 - ujung); w[f"{sisi}Hand"] = a * siku * ujung
        return w
    for t, sisi in ((True, "Left"), (False, "Right")):
        s = (kiri == t).astype(float)
        if bagian == "tangan": w[f"{sisi}Hand"] = s
        elif bagian == "kaki": w[f"{sisi}Foot"] = s
        elif bagian == "sepatu":
            f = antara(-z, -.074, .028); w[f"{sisi}Leg"] = s * (1 - f); w[f"{sisi}Foot"] = s * f
        elif bagian == "celana":
            paha = antara(-(z - .55 * y), -.662, .070) * mulus(x, .0, .035); lutut = antara(-(z - .25 * y), -.363, .050)
            w[f"{sisi}UpLeg"] = s * paha * (1 - lutut); w[f"{sisi}Leg"] = s * paha * lutut; w["Hips"] = w.get("Hips", 0) + s * (1 - paha)
    return w
