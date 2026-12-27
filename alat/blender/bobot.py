"""Bobot tulang badan kuda, dihitung dari letak tiap titik terhadap sendinya.

Bahu dan pinggul memakai peralihan lebar supaya ototnya memanjang halus saat kaki terayun.
Sendi kaki memakai peralihan sempit supaya tetap terlihat menekuk.
"""
import numpy as np
from badan_kuda import MAJU
from warna import mulus


def badan(p, ikut_kaki=True):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    n = len(p); w = {}; sisa = np.ones(n)

    def tambah(nama, b):
        w[nama] = w.get(nama, np.zeros(n)) + b

    def lewat(titik, arah, lebar):
        """0 sebelum bidang sendi, 1 sesudahnya."""
        a = np.array(arah, float); a /= np.linalg.norm(a)
        return mulus((y - titik[0]) * a[0] + (z - titik[1]) * a[1], -lebar, lebar)

    kiri = p[:, 0] < 0  # sisi kiri kuda bila dilihat dari penunggangnya
    # Di badan, bagian tengah tidak ikut kaki. Di bawah perut, seluruh kaki ikut.
    tengah = 1 - mulus(x, .015, .11)
    dalam = 1 - tengah * (1 - mulus(-z, -.94, -.84)); dalam2 = 1 - tengah * (1 - mulus(-z, -1.10, -.80))
    # Kaki depan
    depan = mulus(-z - .75 * np.maximum(0, y - .43), -1.42, -.92) * mulus(y - .11 * mulus(z, .90, 1.10), -.06 + MAJU, .20 + MAJU) * dalam * ikut_kaki * mulus(-(y - .25 * (1.15 - z)), -.91, -.63)
    siku = lewat((.27 + MAJU, .93), (.0, -1), .13); lutut = lewat((.285 + MAJU, .535), (0, -1), .055); boyok = lewat((.26 + MAJU, .165), (.25, -1), .035)
    # Kaki belakang
    pinggul = mulus(-z, -1.58, -1.00) * mulus(-y, .24, .54) * dalam2 * ikut_kaki
    stifle = lewat((-.47, .94), (-.18, -.95), .17); hock = lewat((-.785, .605), (-.36, -.93), .075); boyok2 = lewat((-.75, .165), (.25, -1), .035)
    for tanda, sisi in ((True, "Left"), (False, "Right")):
        s = kiri == tanda
        a = depan * s
        tambah(f"{sisi}ArmUpper", a * (1 - siku)); tambah(f"{sisi}ArmLower", a * siku * (1 - lutut))
        tambah(f"{sisi}Wrist", a * siku * lutut * (1 - boyok)); tambah(f"{sisi}Hand", a * siku * lutut * boyok)
        b = pinggul * s
        tambah(f"{sisi}Thigh", b * (1 - stifle)); tambah(f"{sisi}Shin", b * stifle * (1 - hock))
        tambah(f"{sisi}Hock", b * stifle * hock * (1 - boyok2)); tambah(f"{sisi}Foot", b * stifle * hock * boyok2)
    sisa = 1 - depan - pinggul
    # Punggung, leher, kepala: berantai ke depan
    rantai = [("Hips", None), ("Spine1", ((-.30, 1.2), (1, 0), .16)), ("Spine2", ((0, 1.2), (1, 0), .15)), ("Chest", ((.26, 1.2), (1, 0), .14)),
              ("Neck1", ((.54, 1.39), (.7, .72), .13)), ("Neck2", ((.69, 1.57), (.6, .8), .09)), ("Neck3", ((.79, 1.72), (.6, .8), .08)),
              ("Head", ((.838, 1.775), (.98, .2), .055))]
    lewati = [np.ones(n)] + [lewat(*r[1]) for r in rantai[1:]]
    for i in range(len(rantai)):
        b = sisa.copy()
        for j in range(1, i + 1): b = b * lewati[j]
        if i + 1 < len(rantai): b = b * (1 - lewati[i + 1])
        tambah(rantai[i][0], b)
    # Telinga
    telinga = mulus(z, 1.955, 1.985) * (y > .86)
    for nama in w: w[nama] = w[nama] * (1 - telinga)
    for tanda, sisi in ((True, "Left"), (False, "Right")): tambah(f"{sisi}Ear1", telinga * (kiri == tanda))
    jumlah = sum(w.values())
    return {nama: b / jumlah for nama, b in w.items()}
