# Pacuan Kuda

Game pacuan kuda 3D untuk browser. Pemain menjadi joki dan mengatur tenaga kudanya selama satu putaran. Dirilis 27 Desember 2026; daftar pekerjaannya ada di [Tasks.md](Tasks.md).

**Mainkan: https://lapakgame.murdifin15.workers.dev/main/pacuan-kuda**

Game ini dipajang di [Karyaria](https://github.com/murdifin15/karyaria), etalase karya digital yang punya repo sendiri. Repo ini berisi kode sumbernya, sedangkan Karyaria hanya menyimpan hasil jadinya.

Rencananya ada di [PRD.md](PRD.md), dan tampilannya di [StyleGuide.md](StyleGuide.md).

## Menjalankan

Semua perintah dijalankan dari folder ini. Butuh Node.js 24 atau lebih baru.

```sh
npm install
npm run dev
```

Buka http://localhost:5500. Tambahkan `?uji` untuk melihat angka kelancaran, `kuda=1` untuk berlari sendirian, `benih=3` untuk mengulang balapan yang sama, dan `dari=900` untuk mulai dari meter ke-900, dan `kualitas=hemat` untuk memaksa satu pilihan grafis. Contoh: `http://localhost:5500/?uji&benih=3`.

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Mencoba game sendirian, perubahan kode langsung terlihat |
| `npm run coba-hp` | Membuat hasil jadi dan menyajikannya, supaya bisa dibuka dari HP di Wi-Fi yang sama |
| `npm run olah-model` | Membuat ulang versi ringan kuda dan joki dari hasil Blender di `aset/asli/mentah/` |
| `npm run olah-pinus` | Membuat ulang gambar pohon dari potret Blender di `aset/asli/mentah/` |
| `npm run cek` | Memeriksa tipe TypeScript |
| `npm test` | Menjalankan pengujian |
| `npm run pasang` | Membuat hasil jadi, lalu menyalinnya ke Karyaria |

`npm run pasang` hanya bekerja bila repo ini berada di dalam folder Karyaria:

```
Karyaria/              repo Karyaria
  backend/games/       hasil jadi tiap game
  Game/
    Pacuan Kuda/       repo ini, diabaikan oleh git Karyaria
```

Setelah memasang, nyalakan ulang server Karyaria supaya perubahannya terlihat.

## Menayangkan perubahan

1. Jalankan `npm test`, lalu `npm run pasang`. Hasilnya masuk ke `backend/games/pacuan-kuda/` di Karyaria. Jangan mengubah isi folder itu langsung, karena dikosongkan setiap kali memasang.
2. Coba di Karyaria di laptop sendiri.
3. Commit dan push repo ini untuk menyimpan kode sumbernya. Langkah ini belum menayangkan apa pun.
4. Commit semua perubahan di `backend/games/pacuan-kuda/` sekaligus di repo Karyaria. Push ke `main` di sana langsung menayangkannya.

## Mengubah bentuk kuda dan joki

Keduanya dipahat dengan skrip Python di `alat/blender/`, dijalankan oleh Blender 5.3. Kerangkanya diambil dari `bay-horse.glb`, yang tidak ada di repositori karena besar. Alamat unduhannya ada di [aset/LISENSI.md](aset/LISENSI.md).

```sh
# 1. Memahat model lengkap. Angka 0.007 adalah kehalusannya dalam meter
blender -b --factory-startup -P alat/blender/susun.py -- 0.007 aset/asli/bay-horse.glb aset/asli/kuda-baru.blend
# 2. Meringankan dan memanggang warnanya
blender -b aset/asli/kuda-baru.blend -P alat/blender/ekspor.py -- aset/asli/mentah
# 3. Memampatkan untuk game
npm run olah-model
```

Pohon pinusnya ditumbuhkan dan dipotret dari delapan arah oleh skrip lain, sekitar 10 menit:

```sh
blender -b --factory-startup -P alat/blender/pinus.py -- aset/asli/mentah
npm run olah-pinus
```

| Yang ingin diubah | File |
|---|---|
| Bentuk badan, surai, ekor | `badan_kuda.py` |
| Wajah, topeng, helm, dan badan joki | `badan_joki.py` |
| Pelana dan kekang | `perlengkapan.py` |
| Gerakan lari | `gerak.py` |
| Warna bulu kuda pemain | `warna.py` |
| Bentuk pohon pinus | `pinus.py` |
| Letak, cahaya, dan bayangan pohon | `src/dunia/pinus.ts`, tanpa Blender |
| Sinar pagi, angin, dan warna gambar | `src/dunia/sorot.ts`, `src/dunia/angin.ts`, `src/dunia/warna.ts` |
| Debu, tanah yang terlempar, dan keringat kuda | `src/dunia/debu.ts`, `src/dunia/serpihan.ts`, `src/dunia/bulu.ts` |
| Gerak lambat di garis finis | `src/balapan/gerakLambat.ts` |
| Warna bulu lawan, corak seragam, corak helm | `bulu.ts`, `kain.ts`, `helm.ts` di `src/dunia/`, tanpa Blender |

## Lisensi

Kodenya [MIT](LICENSE). Kerangka dan gerak kudanya memakai CC BY 4.0, jadi nama pembuatnya harus tetap disebut. Rinciannya di [aset/LISENSI.md](aset/LISENSI.md).

## Susunan

```
src/       kode game
test/      pengujian
aset/      model 3D beserta catatan lisensinya di LISENSI.md
alat/      skrip pembantu untuk mengolah model dan memasang hasil jadi
katalog/   game.json dan sampul untuk Karyaria
```
