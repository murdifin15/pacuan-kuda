"""Pelana, kain bernomor, tali perut, dan kekang. Bentuknya diambil dari kulit kuda yang ditebalkan."""
import numpy as np
from badan_kuda import B, N, POLL, T, badan, kepala, arah_kepala
from pahat import Pahatan
from warna import campur, mulus, srgb

COKELAT, COKELAT_TUA, BESI = srgb("#6e4128"), srgb("#4a2a1a"), srgb("#c9ccce")


def _dasar(kotak, bawah, atas):
    return badan(kotak, bawah, atas).nilai


def _petak(p):
    return p.sumbu[1][None, :, None], p.sumbu[2][None, None, :], p.sumbu[0][:, None, None]


def _kotak_bulat(y, z, y0, y1, z0, z1, r):
    qy = np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; qz = np.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r
    return np.sqrt(np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2) + np.minimum(np.maximum(qy, qz), 0) - r


def _iris(a, b, k=.006):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.maximum(a, b) + h * h * k * .25


KAIN = (-.37, .215, 1.045, 1.70)


def kain(kotak):
    bawah, atas = (0, -.45, .96), (.40, .32, 1.60)
    p = Pahatan(bawah, atas, kotak); y, z, x = _petak(p)
    d = _dasar(kotak, bawah, atas)
    daerah = _kotak_bulat(y + .10 * (1.3 - z), z, *KAIN, .07)
    p.nilai = _iris(d - .013, daerah.astype(np.float32)).astype(np.float32)
    return p


def pelana(kotak):
    bawah, atas = (0, -.36, .80), (.40, .36, 1.62)
    p = Pahatan(bawah, atas, kotak); y, z, x = _petak(p)
    d = _dasar(kotak, bawah, atas)
    # Sayap pelana, condong ke depan
    sayap = _kotak_bulat(y - .20 * (1.32 - z), z, -.085, .135, 1.115, 1.62, .06)
    p.nilai = _iris(d - .024, sayap, .012).astype(np.float32)
    # Tali perut
    p._gabung((slice(None),) * 3, _iris(d - .017, np.abs(y - .075 - .05 * (1.2 - z)) - .032 + 0 * x + np.maximum(0, z - 1.2)).astype(np.float32), .004, False)
    # Dudukan: naik di depan dan belakang
    p.batang([(0, .175, 1.515, .026, .040), (0, .11, 1.497, .034, .078), (0, -.02, 1.482, .034, .112), (0, -.14, 1.492, .032, .122), (0, -.225, 1.506, .020, .105), (0, -.255, 1.514, .012, .075)], lebur=.03, ruas=8)
    p.gumpal((.105, .015, 1.425), (.035, .10, .075), arah=(0, 1, 0), lebur=.03)
    return p


BIT = kepala(.066, .505, -.052)


def kekang(kotak):
    bawah, atas = (0, .72, 1.28), (.16, 1.50, 2.10)
    p = Pahatan(bawah, atas, kotak); y, z, x = _petak(p)
    d = _dasar(kotak, bawah, atas)
    t = ((y - POLL[0]) * T[0] + (z - POLL[1]) * T[1]) / B; n = ((y - POLL[0]) * N[0] + (z - POLL[1]) * N[1]) / B

    def ruas(a, b, tebal):
        a, b = np.array(a), np.array(b); ab = b - a
        h = np.clip(((t - a[0]) * ab[0] + (n - a[1]) * ab[1]) / ab.dot(ab), 0, 1)
        return (np.sqrt((t - a[0] - ab[0] * h) ** 2 + (n - a[1] - ab[1] * h) ** 2) - tebal) * B

    tali = [
        np.maximum((np.abs(t - .355 - .12 * n) - .014) * B, -10),  # tali hidung
        np.maximum((np.abs(t - .075 + .25 * (n - .06)) - .011) * B, (-n - .012) * B),  # tali dahi
        ruas((-.115, .13), (-.008, -.02), .011),  # tali tengkuk
        ruas((-.008, -.02), (.10, -.045), .011), ruas((.10, -.045), (.50, -.052), .010),  # tali pipi
        ruas((-.008, -.02), (.105, -.25), .007),  # tali leher
    ]
    p.nilai = _iris(d - .0085, np.maximum(np.minimum.reduce(tali), np.maximum(z - 1.985, -10 * (t + .3))), .004).astype(np.float32)
    return p


def gelang(kotak):
    p = Pahatan((0, BIT[1] - .06, BIT[2] - .06), (.14, BIT[1] + .06, BIT[2] + .06), kotak)
    a = np.linspace(0, 2 * np.pi, 21); jari = .030
    p.batang([(BIT[0] + .014, BIT[1] + jari * np.sin(q), BIT[2] + jari * np.cos(q), .0055, .0055) for q in a], lebur=.004, ruas=1)
    return p


def warna_pelana(p):
    c = np.tile(COKELAT, (len(p), 1))
    return campur(c, COKELAT_TUA, np.maximum(mulus(-p[:, 2], -1.10, -1.05), .5 * mulus(p[:, 2], 1.47, 1.50)))


def uv_kain(p):
    """Sisi kiri dan kanan kuda memakai gambar yang sama, dibaca benar dari kedua sisi."""
    u = (p[:, 1] + .10 * (1.3 - p[:, 2]) - KAIN[0]) / (KAIN[1] - KAIN[0])
    return np.stack([np.where(p[:, 0] > 0, u, 1 - u), (p[:, 2] - KAIN[2]) / .5], 1)
