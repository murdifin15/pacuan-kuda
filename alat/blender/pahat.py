"""Alat pahat: bentuk disusun dari gumpalan lunak yang saling melebur, lalu dijadikan kulit.

Tiap gumpalan dihitung sebagai jarak ke permukaannya. Di mana dua gumpalan bertemu,
`lebur` menentukan seberapa halus sambungannya: kecil menyisakan lekuk otot, besar meratakannya.
"""
import numpy as np

# Letak ditulis (samping, maju, tinggi). Kuda menghadap ke arah maju.


class Pahatan:
    def __init__(self, bawah, atas, kotak, cermin=True):
        """Bila cermin, hanya separuh yang dihitung. Separuh lainnya tinggal dibalik."""
        self.kotak = kotak
        self.cermin = cermin
        self.bawah = np.array([kotak / 2 if cermin else bawah[0], bawah[1], bawah[2]], np.float32)
        n = np.ceil((np.array(atas) - self.bawah) / kotak).astype(int) + 1
        self.n = n
        self.nilai = np.full(n, 0.5, np.float32)
        self.pindah = None  # (skala, titik asal, titik tujuan) untuk memindahkan hasilnya
        self.sumbu = [self.bawah[i] + np.arange(n[i], dtype=np.float32) * kotak for i in range(3)]

    def _potong(self, kiri, kanan):
        a = np.maximum(0, np.floor((np.array(kiri) - self.bawah) / self.kotak).astype(int))
        b = np.minimum(self.n, np.ceil((np.array(kanan) - self.bawah) / self.kotak).astype(int) + 1)
        if np.any(b <= a):
            return None
        s = tuple(slice(a[i], b[i]) for i in range(3))
        grid = np.meshgrid(*(self.sumbu[i][s[i]] for i in range(3)), indexing="ij", sparse=True)
        return s, grid

    def _gabung(self, s, d, lebur, ukir):
        lama = self.nilai[s]
        if ukir:
            d = -d
            h = np.maximum(lebur - np.abs(lama - d), 0) / lebur
            self.nilai[s] = np.maximum(lama, d) + h * h * lebur * 0.25
        else:
            h = np.maximum(lebur - np.abs(lama - d), 0) / lebur
            self.nilai[s] = np.minimum(lama, d) - h * h * lebur * 0.25

    def gumpal(self, pusat, jari, arah=(0, 1, 0), lebur=0.03, ukir=False, samping=(1, 0, 0)):
        """Elipsoid. jari = (samping, sepanjang arah, tegak lurus keduanya)."""
        pusat, jari = np.array(pusat, float), np.array(jari, float)
        v = np.array(arah, float); v /= np.linalg.norm(v)
        u = np.array(samping, float); u -= v * u.dot(v); u /= np.linalg.norm(u)
        w = np.cross(u, v)
        r = jari.max() + lebur + 0.03
        hasil = self._potong(pusat - r, pusat + r)
        if hasil is None: return
        s, (x, y, z) = hasil
        x, y, z = x - pusat[0], y - pusat[1], z - pusat[2]
        q = [x * e[0] + y * e[1] + z * e[2] for e in (u, v, w)]
        k0 = np.sqrt(sum((q[i] / jari[i]) ** 2 for i in range(3)))
        k1 = np.sqrt(sum((q[i] / jari[i] ** 2) ** 2 for i in range(3)))
        self._gabung(s, (k0 * (k0 - 1) / np.maximum(k1, 1e-6)).astype(np.float32), lebur, ukir)

    def batang(self, titik, lebur=0.03, ukir=False, ruas=6, samping=(1, 0, 0), datar=False):
        """Batang melengkung. Tiap titik: (samping, maju, tinggi, tebal, lebar)."""
        jalur = lengkung(np.array(titik, float), ruas)
        r = jalur[:, 3:].max() + lebur + 0.03
        hasil = self._potong(jalur[:, :3].min(0) - r, jalur[:, :3].max(0) + r)
        if hasil is None: return
        s, (x, y, z) = hasil
        d = None
        for a, b in zip(jalur[:-1], jalur[1:]):
            ab = b[:3] - a[:3]; L = np.linalg.norm(ab)
            if L < 1e-6: continue
            v = ab / L
            u = np.array(samping, float); u -= v * u.dot(v); u /= np.linalg.norm(u)
            w = np.cross(u, v)
            px, py, pz = x - a[0], y - a[1], z - a[2]
            t = np.clip((px * v[0] + py * v[1] + pz * v[2]) / L, 0, 1)
            tebal = a[3] + (b[3] - a[3]) * t
            lebar = a[4] + (b[4] - a[4]) * t
            px, py, pz = px - ab[0] * t, py - ab[1] * t, pz - ab[2] * t
            qu = px * u[0] + py * u[1] + pz * u[2]
            qv = px * v[0] + py * v[1] + pz * v[2]
            qw = px * w[0] + py * w[1] + pz * w[2]
            ujung = np.minimum(tebal, lebar)
            k0 = np.sqrt((qu / lebar) ** 2 + (qv / ujung) ** 2 + (qw / tebal) ** 2)
            k1 = np.sqrt((qu / lebar**2) ** 2 + (qv / ujung**2) ** 2 + (qw / tebal**2) ** 2)
            di = k0 * (k0 - 1) / np.maximum(k1, 1e-6)
            d = di if d is None else np.minimum(d, di)
        self._gabung(s, d.astype(np.float32), lebur, ukir)

    def alas(self, tinggi=0.0):
        self.nilai = np.maximum(self.nilai, tinggi - self.sumbu[2][None, None, :])

    def kulit(self):
        """Surface nets: satu titik di tiap kotak yang dilewati permukaan."""
        f = np.concatenate([self.nilai[::-1], self.nilai]) if self.cermin else self.nilai
        f = np.pad(f, 1, constant_values=0.5)
        kiri = -self.bawah[0] - (self.n[0] - 1) * self.kotak if self.cermin else self.bawah[0]
        asal = np.array([kiri, self.bawah[1], self.bawah[2]]) - self.kotak
        dalam = f < 0
        inti = np.zeros(np.array(f.shape) - 1, np.uint8)
        sudut = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
        ambil = lambda a, c: a[c[0]: a.shape[0] - 1 + c[0], c[1]: a.shape[1] - 1 + c[1], c[2]: a.shape[2] - 1 + c[2]]
        for c in sudut: inti += ambil(dalam, c)
        aktif = (inti > 0) & (inti < 8)
        idx = np.argwhere(aktif)
        nomor = np.full(aktif.shape, -1, np.int32); nomor[aktif] = np.arange(len(idx))
        jumlah = np.zeros((len(idx), 3)); banyak = np.zeros(len(idx))
        for c in sudut:
            for ax in range(3):
                if c[ax]: continue
                e = list(c); e[ax] = 1
                fa = f[tuple((idx + c).T)]; fb = f[tuple((idx + e).T)]
                silang = (fa < 0) != (fb < 0)
                t = np.where(silang, fa / np.where(silang, fa - fb, 1), 0)
                p = np.tile(np.array(c, float), (len(idx), 1)); p[:, ax] += t
                jumlah[silang] += p[silang]; banyak += silang
        titik = asal + (idx + jumlah / banyak[:, None]) * self.kotak
        sisi = []
        for ax in range(3):
            b, c = (ax + 1) % 3, (ax + 2) % 3
            pot0 = [slice(1, -1)] * 3; pot0[ax] = slice(0, -1)
            pot1 = [slice(1, -1)] * 3; pot1[ax] = slice(1, None)
            A, B = dalam[tuple(pot0)], dalam[tuple(pot1)]
            for balik, syarat in ((False, A & ~B), (True, ~A & B)):
                g = np.argwhere(syarat); o = np.ones(3, int); o[ax] = 0; g = g + o
                def n(db, dc):
                    q = g.copy(); q[:, b] -= db; q[:, c] -= dc
                    return nomor[tuple(q.T)]
                quad = np.stack([n(1, 1), n(0, 1), n(0, 0), n(1, 0)], 1)
                sisi.append(quad[:, ::-1] if balik else quad)
        if self.pindah:
            skala, dari, ke = self.pindah
            cermin = np.stack([np.where(titik[:, 0] < 0, -1, 1), np.ones(len(titik)), np.ones(len(titik))], 1) if self.cermin else 1
            titik = (np.array(ke) + skala * (titik * cermin - np.array(dari))) * cermin
        return titik, np.concatenate(sisi)


def lengkung(titik, ruas):
    """Kurva Catmull-Rom melewati semua titik."""
    if len(titik) == 2 and ruas > 1: ruas = 1
    p = np.vstack([2 * titik[0] - titik[1], titik, 2 * titik[-1] - titik[-2]])
    hasil = []
    for i in range(1, len(p) - 2):
        for t in np.arange(ruas) / ruas:
            a, b, c, d = p[i - 1:i + 3]
            hasil.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    hasil.append(titik[-1])
    hasil = np.array(hasil); hasil[:, 3:] = np.maximum(hasil[:, 3:], 0.002)
    return hasil
