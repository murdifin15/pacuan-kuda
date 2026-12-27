# Pacuan Kuda

Game pacuan kuda 3D untuk Lapakgame. Pemain menjadi joki dan mengatur tenaga kudanya selama satu putaran. Dirilis 27 Desember 2026; daftar pekerjaannya ada di [Tasks.md](Tasks.md).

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
| `npm run olah-kuda` | Membuat ulang versi ringan kuda, pelana, dan kekang dari `aset/asli/bay-horse.glb` |
| `npm run olah-joki` | Membuat ulang joki dan seragamnya dari `aset/asli/man-slim.glb` |
| `npm run cek` | Memeriksa tipe TypeScript |
| `npm test` | Menjalankan pengujian |
| `npm run pasang` | Membuat hasil jadi, lalu menyalinnya ke `backend/games/pacuan-kuda/` |

Setelah `npm run pasang`, nyalakan ulang server Lapakgame supaya perubahannya terlihat.

## Menayangkan perubahan

1. Jalankan `npm test`, lalu `npm run pasang`. Jangan mengubah isi `backend/games/pacuan-kuda/` langsung, karena folder itu dikosongkan setiap kali memasang.
2. Coba di Lapakgame di laptop sendiri.
3. Commit folder ini bersama `backend/games/pacuan-kuda/`. Push ke `main` langsung menayangkannya.

`npm run olah-kuda` dan `npm run olah-joki` memerlukan model asli yang tidak ada di repositori karena besar. Alamat unduhannya ada di [aset/LISENSI.md](aset/LISENSI.md).

## Lisensi

Kodenya MIT. Model kuda dan joki memakai CC BY 4.0, jadi nama pembuatnya harus tetap disebut. Rinciannya di [aset/LISENSI.md](aset/LISENSI.md).

## Susunan

```
src/       kode game
test/      pengujian
aset/      model 3D beserta catatan lisensinya di LISENSI.md
alat/      skrip pembantu untuk mengolah model dan memasang hasil jadi
katalog/   game.json dan sampul untuk Lapakgame
```
