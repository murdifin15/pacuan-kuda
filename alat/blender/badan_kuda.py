"""Badan kuda: tiap otot satu gumpalan. Tulangnya mengikuti kerangka Bay Horse."""
import numpy as np
from pahat import Pahatan

POLL = np.array([0.90, 1.875])  # tengkuk (maju, tinggi)
SUDUT = np.radians(46)
T = np.array([np.cos(SUDUT), -np.sin(SUDUT)])  # dari tengkuk ke moncong
N = np.array([np.sin(SUDUT), np.cos(SUDUT)])  # keluar dari dahi
B = 1.08  # besar kepala
MAJU = .10  # kaki depan digeser ke depan dari kerangka aslinya, supaya tepat di bawah dada


def kepala(x, t, n):
    y, z = POLL + (T * t + N * n) * B
    return (x * B, y, z)


def arah_kepala(t, n, x=0):
    v = T * t + N * n
    return (x, v[0], v[1])


def badan(kotak, bawah=(0, -1.05, -.02), atas=(.40, 1.50, 2.24)):
    p = Pahatan(bawah, atas, kotak)
    # Rongga badan, dari pantat ke dada
    p.batang([(0, -.78, 1.24, .17, .13), (0, -.62, 1.25, .240, .205), (0, -.35, 1.215, .242, .240), (0, -.05, 1.175, .288, .270),
              (0, .20, 1.165, .308, .260), (0, .38, 1.185, .272, .20), (0, .515, 1.215, .190, .145)], ruas=10)
    p.gumpal((0, .33, 1.415), (.075, .20, .105), arah=(0, 1, -.12), lebur=.10)  # gumba
    # Leher: tebal di pangkal, tengkuknya melengkung
    p.batang([(0, .32, 1.27, .26, .16), (0, .50, 1.435, .245, .135), (0, .65, 1.615, .20, .108),
              (0, .775, 1.755, .160, .092), (0, .865, 1.84, .128, .082)], lebur=.10, ruas=10)
    # Bahu dan dada
    p.gumpal((.128, .410, 1.240), (.110, .24, .125), arah=(0, .42, -.62), lebur=.045)
    p.gumpal((.146, .475, 1.10), (.090, .14, .105), arah=(0, .5, -.6), lebur=.035)
    p.gumpal((.164, .315, 1.07), (.086, .17, .112), arah=(0, 1, -.55), lebur=.035)
    p.gumpal((.074, .562, 1.165), (.092, .155, .102), arah=(0, .30, -1), lebur=.06)
    # Kaki depan
    p.batang([(.135, .435, 1.02, .125, .090), (.135, .395, .88, .102, .083), (.130, .380, .72, .071, .061), (.122, .383, .58, .053, .049)], lebur=.05, ruas=8)
    p.gumpal((.155, .430, .90), (.056, .14, .060), arah=(0, -.08, -1), lebur=.03)
    p.gumpal((.122, .390, .535), (.053, .066, .054), arah=(0, 0, 1), lebur=.03)
    p.batang([(.12, .378, .49, .046, .043), (.12, .366, .33, .039, .036), (.12, .362, .20, .042, .039)], lebur=.03, ruas=8)
    p.batang([(.12, .332, .47, .016, .018), (.12, .324, .30, .015, .017), (.12, .326, .19, .018, .022)], lebur=.025, ruas=8)
    p.gumpal((.12, .354, .170), (.050, .050, .050), lebur=.03)
    p.batang([(.12, .364, .15, .043, .042), (.12, .403, .088, .046, .047)], lebur=.03)
    p.batang([(.12, .410, .070, .052, .053), (.12, .435, -.01, .073, .069)], lebur=.006)
    # Pinggul dan paha: satu lengkungan bulat dari punggung sampai tumit
    p.gumpal((.100, -.56, 1.325), (.135, .29, .170), arah=(0, 1, .16), lebur=.07)
    p.gumpal((.118, -.715, 1.195), (.125, .25, .185), arah=(0, .10, 1), lebur=.055)
    p.gumpal((.150, -.555, 1.10), (.104, .24, .150), arah=(0, -.30, 1), lebur=.055)
    p.gumpal((.158, -.455, 1.01), (.076, .11, .080), arah=(0, -.4, 1), lebur=.055)
    p.batang([(.115, -.79, 1.20, .108, .085), (.130, -.775, 1.05, .112, .082), (.137, -.725, .90, .088, .064), (.130, -.752, .77, .046, .038), (.122, -.795, .665, .027, .025)], lebur=.055, ruas=10)
    p.batang([(.150, -.515, .985, .112, .088), (.146, -.615, .84, .084, .070), (.133, -.705, .71, .058, .051), (.122, -.765, .62, .050, .046)], lebur=.055, ruas=10)
    p.gumpal((.164, -.585, .875), (.050, .13, .056), arah=(0, -.62, -.72), lebur=.04)
    p.gumpal((.12, -.806, .645), (.028, .060, .029), arah=(0, -.12, 1), lebur=.05)
    p.gumpal((.12, -.775, .575), (.049, .080, .057), arah=(0, 0, 1), lebur=.045)
    p.batang([(.12, -.770, .53, .051, .045), (.12, -.757, .36, .042, .038), (.12, -.747, .20, .043, .040)], lebur=.03, ruas=8)
    p.batang([(.12, -.812, .52, .017, .019), (.12, -.795, .33, .015, .017), (.12, -.782, .19, .018, .022)], lebur=.025, ruas=8)
    p.gumpal((.12, -.752, .170), (.050, .051, .051), lebur=.03)
    p.batang([(.12, -.742, .15, .044, .043), (.12, -.698, .088, .047, .047)], lebur=.03)
    p.batang([(.12, -.690, .070, .052, .053), (.12, -.665, -.01, .073, .069)], lebur=.006)
    # Alur antarotot: lebar dan landai, supaya terbaca sebagai otot dan bukan sayatan
    p.batang([(.215, .245, 1.39, .016, .030), (.258, .315, 1.24, .020, .034), (.268, .375, 1.12, .016, .030)], lebur=.09, ukir=True, ruas=8)
    p.batang([(.150, .62, 1.30, .014, .026), (.135, .715, 1.47, .016, .026), (.108, .80, 1.62, .014, .022)], lebur=.09, ukir=True, ruas=8)
    # Lekuk besar yang landai: bola di luar kulit hanya menyentuh permukaannya
    p.gumpal((.341, -.318, 1.18), (.100, .24, .050), arah=(0, -.10, 1), lebur=.07, ukir=True)
    p.gumpal((.345, -.645, 1.14), (.110, .20, .042), arah=(0, -.30, 1), lebur=.06, ukir=True)
    p.gumpal((.318, -.500, 1.395), (.110, .15, .050), arah=(0, 1, -.7), lebur=.06, ukir=True)

    # Kepala
    k = kepala
    p.gumpal(k(0, .080, -.022), (.084 * B, .130 * B, .096 * B), arah=arah_kepala(1, 0), lebur=.06)
    p.gumpal(k(.042, .175, -.082), (.050 * B, .130 * B, .112 * B), arah=arah_kepala(1, .05), lebur=.035)
    p.batang([(*k(0, .12, -.008), .078 * B, .072 * B), (*k(0, .26, -.002), .074 * B, .061 * B), (*k(0, .40, -.006), .064 * B, .050 * B),
              (*k(0, .53, -.010), .060 * B, .052 * B)], lebur=.035, ruas=10)
    p.batang([(*k(.018, .24, -.118), .052 * B, .034 * B), (*k(.012, .38, -.096), .042 * B, .032 * B), (*k(.008, .52, -.080), .036 * B, .034 * B)], lebur=.035, ruas=10)
    p.gumpal(k(0, .560, -.012), (.060 * B, .072 * B, .066 * B), arah=arah_kepala(1, -.1), lebur=.03)
    p.gumpal(k(0, .540, -.086), (.040 * B, .050 * B, .034 * B), arah=arah_kepala(1, .1), lebur=.02)
    p.gumpal(k(.038, .585, .014), (.024 * B, .040 * B, .034 * B), arah=arah_kepala(1, .5), lebur=.025)
    p.gumpal(k(.024, .36, -.048), (.040 * B, .15 * B, .045 * B), arah=arah_kepala(1, -.03), lebur=.04)
    p.batang([(*k(.072, .19, -.022), .010, .012), (*k(.062, .30, -.036), .008, .010), (*k(.050, .38, -.040), .002, .003)], lebur=.035, ruas=8)
    p.gumpal(k(.070, .148, .030), (.026 * B, .050 * B, .026 * B), arah=arah_kepala(1, -.22), lebur=.035)  # alis
    p.gumpal(k(.095, .166, .000), (.024 * B, .037 * B, .023 * B), arah=arah_kepala(1, -.10), lebur=.012, ukir=True)
    p.gumpal(k(.064, .606, .018), (.020 * B, .032 * B, .015 * B), arah=arah_kepala(.8, 1), lebur=.010, ukir=True)
    p.batang([(*k(.060, .445, -.060), .0030, .014), (*k(.058, .53, -.054), .004, .018), (*k(.03, .625, -.050), .005, .02), (*k(0, .64, -.050), .005, .02)], lebur=.010, ukir=True, ruas=8)
    # Telinga: daun runcing dengan cekungan menghadap ke depan
    p.batang([(.050, .925, 1.955, .030, .032), (.060, .940, 2.015, .036, .042), (.070, .955, 2.080, .026, .032), (.076, .972, 2.150, .006, .007)],
             lebur=.02, ruas=8, samping=(1, -.35, 0))
    p.batang([(.062, .968, 1.985, .014, .017), (.071, .984, 2.030, .023, .026), (.079, .994, 2.085, .014, .017), (.083, .998, 2.125, .003, .004)],
             lebur=.006, ukir=True, ruas=8, samping=(1, -.35, 0))
    p.alas(0)
    return p


def mata():
    return kepala(.0730, .166, .001), .0275 * B


# Garis atas leher, tempat surai tumbuh, dari tengkuk ke gumba
TENGKUK = np.array([(.845, 1.945), (.72, 1.895), (.56, 1.795), (.42, 1.69), (.30, 1.595), (.17, 1.505)])


def _di_tengkuk(u):
    i = min(int(u * (len(TENGKUK) - 1)), len(TENGKUK) - 2)
    f = u * (len(TENGKUK) - 1) - i
    a, b = TENGKUK[i], TENGKUK[i + 1]
    maju = (b - a) / np.linalg.norm(b - a)
    return a + (b - a) * f, maju, np.array([maju[1], -maju[0]]) * (1 if maju[0] < 0 else -1)


def surai(kotak):
    """Gumpalan rambut besar yang tertiup ke belakang, seperti lidah api."""
    acak = np.random.default_rng(4)
    p = Pahatan((-.16, -.10, 1.40), (.16, 1.12, 2.22), kotak, cermin=False)
    dasar = [(0, *(_di_tengkuk(u)[0] - _di_tengkuk(u)[2] * .012), .030, .030) for u in np.linspace(0, .97, 9)]
    p.batang(dasar, lebur=.01)
    n = 12
    for i in range(n):
        for sisi in (-1, 0, 1):
            u = np.clip((i + .33 * (sisi + 1) + acak.uniform(-.15, .15)) / n, 0, .97)
            c, belakang, atas = _di_tengkuk(u)
            besar = (.75 + .5 * np.sin(np.pi * (u * .85 + .12))) * acak.uniform(.85, 1.15)
            L = .185 * besar
            miring = sisi * .030 + acak.uniform(-.006, .006)
            titik = []
            for t, ke_atas, ke_belakang, tebal in ((0, -.02, -.01, .030), (.3, .070, .018, .034), (.62, .118, .070, .027), (.85, .138, .128, .015), (1, .168, .172, .003)):
                q = c + atas * ke_atas * besar + belakang * ke_belakang * besar * (1.05 if sisi == 0 else .95)
                q = q + np.array([0, -1]) * abs(sisi) * t**1.5 * .075
                titik.append((miring * (1 + 1.5 * t), *q, tebal * besar, tebal * .62 * besar))
            p.batang(titik, lebur=.007, ruas=5)
    # Jambul di antara telinga, jatuh ke dahi
    for x, L in ((-.026, .15), (0, .19), (.024, .16), (.010, .12)):
        p.batang([(x * .5, *(kepala(0, -.03, .060)[1:]), .026, .020), (x, *(kepala(0, .02, .098)[1:]), .026, .020),
                  (x * 1.3, *(kepala(0, .02 + L * .5, .094)[1:]), .019, .017), (x * 1.5, *(kepala(0, .02 + L, .082)[1:]), .003, .004)], lebur=.007, ruas=5)
    return p


EKOR = np.array([(-.835, 1.425), (-.925, 1.385), (-.985, 1.27), (-1.005, 1.13), (-1.012, .93), (-1.0, .73), (-.98, .54)])


def ekor(kotak):
    """Untaian yang melilit satu sama lain dan mengembang di ujungnya."""
    acak = np.random.default_rng(9)
    p = Pahatan((-.24, -1.30, .36), (.24, -.76, 1.54), kotak, cermin=False)
    p.batang([(0, *q, r, r * .9) for q, r in zip(EKOR, (.050, .048, .048, .052, .050, .030, .006))], lebur=.02)
    for i in range(17):
        a0 = i / 17 * 2 * np.pi + acak.uniform(-.2, .2)
        ujung, sebar = acak.uniform(.66, 1.0), acak.uniform(.5, 1.5)
        besar = acak.uniform(.75, 1.2)
        titik = []
        for t in np.linspace(0, 1, 9):
            s = t * ujung * (len(EKOR) - 1); j = min(int(s), len(EKOR) - 2); c = EKOR[j] + (EKOR[j + 1] - EKOR[j]) * (s - j)
            r = .024 + .054 * np.sin(np.pi * min(1, t * .75)) ** 1.1 + .060 * sebar * max(0, t - .55) ** 1.4
            a = a0 + 1.7 * t + .3 * np.sin(t * 6 + i)
            tebal = .031 * besar * np.sin(np.pi * (t * .84 + .14)) ** .8 if t < 1 else .002
            titik.append((r * np.cos(a), c[0] + r * np.sin(a) + .03 * np.sin(t * 8 + i) * t, c[1], tebal, tebal * .75))
        p.batang(titik, lebur=.006, ruas=5)
    return p
