"""Warna bulu menurut letaknya di tubuh kuda yang berdiri tegak. Nilai RGB linear."""
import numpy as np
from badan_kuda import B, N, POLL, T


def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def mulus(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def campur(a, b, t):
    return a + (b - a) * np.reshape(t, (-1, 1))


BULU_KILAU = srgb("#d27a35")
BULU, BULU_TERANG, BULU_TUA = srgb("#a34818"), srgb("#bd6129"), srgb("#74300f")
PUTIH, KUKU, MONCONG, MERAH_MUDA = srgb("#f1ebe4"), srgb("#9a6f55"), srgb("#5a4640"), srgb("#c79a8c")


def badan(p):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    c = np.tile(BULU, (len(p), 1))
    c = campur(c, BULU_TUA, .55 * mulus(z, 1.36, 1.56) * mulus(-np.abs(y + .1), -1, -.5))
    c = campur(c, BULU_TERANG, .6 * mulus(-z, -1.15, -.88) * mulus(z, .72, .92))
    c = campur(c, BULU_TUA, .85 * mulus(-z, -.86, -.56))
    # Otot yang menonjol sedikit lebih terang, lembahnya lebih gelap
    def noda(titik, besar): return np.exp(-((y - titik[0]) ** 2 + (z - titik[1]) ** 2) / besar**2)
    terang = noda((-.56, 1.40), .13) + noda((-.77, 1.16), .10) + noda((-.52, 1.16), .11) + noda((.43, 1.30), .11) + noda((.33, 1.10), .09) + noda((.54, 1.18), .08) + .6 * noda((.62, 1.55), .13)
    gelap_ = noda((-.655, 1.10), .055) + noda((-.32, 1.10), .07) + noda((.25, 1.28), .06)
    c = campur(c, BULU_KILAU, .50 * np.clip(terang, 0, 1)); c = campur(c, BULU_TUA, .35 * np.clip(gelap_, 0, 1))
    # Kaus kaki putih, tepinya tidak rata
    kaki = np.arctan2(p[:, 0] - np.sign(p[:, 0]) * .12, y - np.where(y > 0, .27, -.76))
    batas = np.where(y > 0, .415, .455) + .012 * np.sin(kaki * 3 + np.sign(p[:, 0])) + .006 * np.sin(kaki * 8)
    c = campur(c, PUTIH, mulus(-z, -batas - .008, -batas + .008))
    maju = np.where(y > 0, y - .31, y + .69)
    c = campur(c, KUKU, mulus(-(z - .30 * maju), -.088, -.080))
    # Kepala: garis putih di dahi, moncong gelap
    t = ((y - POLL[0]) * T[0] + (z - POLL[1]) * T[1]) / B
    n = ((y - POLL[0]) * N[0] + (z - POLL[1]) * N[1]) / B
    di_kepala = (t > -.02) & (y > .84) & (z < 2.02)
    lebar = np.interp(t, [.03, .10, .20, .34, .50, .60], [.004, .026, .024, .019, .027, .034])
    garis = mulus(lebar - x + .003 * np.sin(t * 60), -.003, .003) * mulus(n, .0, .02) * mulus(t, .02, .05)
    gelap = mulus(t - .25 * n, .525, .60)
    c = np.where(di_kepala[:, None], campur(campur(c, MONCONG, .92 * gelap), PUTIH, garis * (1 - .95 * mulus(t, .57, .62))), c)
    hidung = np.sqrt((t - .608) ** 2 + (1.4 * (n - .018)) ** 2) + np.maximum(0, .052 - x) * 2
    c = campur(c, srgb('#1d1210'), .9 * mulus(-hidung, -.030, -.014) * di_kepala)
    dalam_telinga = (z > 1.965) & (y > .955 + (z - 1.98) * .28) & (z > 1.98)
    return np.where(dalam_telinga[:, None], campur(c, BULU_TUA * .55, np.full(len(p), .7)), c)


def rambut(p, garis):
    c = np.tile(srgb("#74300f"), (len(p), 1))
    return campur(c, srgb("#b0531f"), garis)
