# PRD: Pacuan Kuda

Status: disetujui 27 Desember 2026. Pada hari yang sama model kudanya diganti dari Akhal-Teke ke Bay Horse, karena mengunduh dari Sketchfab ternyata memerlukan akun Epic Games. Setelah rilis, tubuh kuda dan jokinya dibuat ulang sendiri dengan Blender atas permintaan pengguna, dan dari Bay Horse hanya kerangka dan geraknya yang masih dipakai.

## 1. Ringkasan

Pacuan Kuda adalah game balap kuda 3D di browser untuk Karyaria. Pemain menjadi joki, dilihat dari belakang kuda, dan berlomba satu putaran melawan lima kuda komputer.

Yang membuatnya menarik bukan menekan tombol secepat mungkin, melainkan **mengatur tenaga kuda**: kapan memacu, kapan menahan, dan kapan berlindung di belakang kuda lain.

## 2. Tujuan

1. Pemain baru paham cara main dalam satu balapan, tanpa membaca panduan panjang.
2. Kuda tampak dan bergerak meyakinkan, karena itulah daya tarik utamanya.
3. Berjalan lancar di HP kelas menengah, bukan hanya di laptop.
4. Semua bahan gratis dan boleh disebarkan di repositori GitHub publik.
5. Menjadi bahan belajar 3D di web, dibangun bertahap dan bisa dilihat hasilnya di tiap tahap.

## 3. Pengguna

Pemain umum semua umur, di HP dan laptop, dengan sesi singkat sekitar dua menit. Karena itu tidak ada taruhan, tidak ada cambuk, dan kuda maupun joki tidak pernah jatuh atau cedera.

## 4. Lingkup MVP

### 4.1 Alur

```
Memuat -> Menu utama -> Bersiap di gerbang -> Balapan -> Hasil
            |     ^          ^      ^                      |  |
            v     |          |      +---- Balapan lagi ----+  |
          Pilih kuda --------+                                |
                  ^------------------ Menu utama -------------+
```

- **Memuat:** kemajuan ditampilkan dalam persen.
- **Menu utama:** Balapan, Pilih kuda, Rekor, Pengaturan, Cara main, dan Kredit. Kuda pilihan pemain berdiri di sampingnya.
- **Pilih kuda:** enam kuda berbaris. Pilihannya dipakai sampai halaman ditutup. Semua kuda **sama kuat**, bedanya hanya rupa. Kuda pilihan bertukar petak gerbang dengan nomor 4, karena petak dalam rata-rata sampai 0,5 detik lebih cepat. Dengan begitu catatan waktunya adil untuk kuda mana pun.
- **Rekor:** waktu terbaik dari Karyaria, dan lima balapan tercepat sejak game dibuka.
- **Bersiap:** gerbang terbuka setelah jeda 2 sampai 3 detik yang lamanya acak.
- **Balapan:** satu putaran, sekitar 70 sampai 77 detik.
- **Hasil:** urutan finis, waktu, waktu terbaik, dan daftar keenam kuda.
- **Jeda:** tombol P, tombol di layar, atau otomatis saat pemain pindah tab atau menekan sesuatu di luar game. Waktu ikut berhenti. Dari sini dan dari hasil, pemain bisa kembali ke menu utama.

### 4.2 Lintasan
- Satu oval 1.200 meter: dua sisi lurus dan dua tikungan setengah lingkaran, lebar 15 meter, permukaan tanah berpasir.
- Jalur dalam lebih pendek. Tiap 1,2 meter lebih ke luar menambah sekitar 7,5 meter dalam satu putaran, kira-kira 0,45 detik.
- Kuda mengikuti lengkung lintasan dengan sendirinya. Pemain hanya bergeser ke kiri dan ke kanan.
- Arah lari berlawanan jarum jam, jadi pagar dalam di sebelah kiri. Radius tikungan 100 meter.
- Garis mulai dan garis finis berada di tempat yang sama, 205 meter setelah tikungan terakhir. Gerbang disingkirkan setelah semua kuda pergi.

### 4.3 Kontrol

| Tindakan | Keyboard | Sentuhan |
|---|---|---|
| Geser kiri dan kanan | Panah kiri/kanan atau A/D | Dua tombol di kiri bawah |
| Pacu | Tahan Spasi, panah atas, atau W | Tahan tombol Pacu di kanan bawah |
| Jeda | P | Tombol Jeda di kanan atas |
| Mulai, balapan lagi | Enter | Tombol di layar |

Beberapa jari harus terbaca bersamaan, karena pemain sering menggeser sambil memacu.

### 4.4 Stamina
Angka di bawah boleh berubah setelah dicoba. Semuanya disimpan di `src/balapan/setelan.ts` supaya mudah disetel.

| Keadaan | Kecepatan | Stamina per detik (dari 100) |
|---|---|---|
| Lari biasa | 16 m/dtk (58 km/jam) | +1 |
| Dipacu | 19 m/dtk (68 km/jam) | -4 |
| Lelah: stamina habis, sampai pulih ke 15 | 13,5 m/dtk (49 km/jam) | +1 |
| Lari biasa di belakang kuda lain | 16 m/dtk | +1,8 |
| Dipacu di belakang kuda lain | 19 m/dtk | -2,6 |

"Di belakang kuda lain" berarti celahnya paling jauh 5 meter dan hampir satu garis.

Setiap kali **mulai** memacu, stamina langsung berkurang 5. Aturan ini ditambahkan di tahap 6: tanpanya, menekan Pacu putus-putus sepanjang balapan menang 99% dalam simulasi, tanpa perlu strategi.

Kecepatan berubah bertahap: 7 m/dtk tiap detik saat keluar gerbang, 2,5 saat mulai memacu atau melambat, dan 5 saat kuda mendadak lelah. Kecepatan lelah semula 14 m/dtk, lalu diturunkan karena dengan perubahan bertahap, memacu terus tidak lagi menjadi cara terburuk.

Hasil hitungan dengan angka itu untuk 1.200 meter dari gerbang, tanpa bergeser:

| Cara bermain | Waktu |
|---|---|
| Menekan putus-putus tiap 20 meter | 80,82 detik |
| Memacu terus dari awal | 78,78 detik |
| Tidak pernah memacu | 76,20 detik |
| Terlalu cepat memacu, mulai 600 meter | 73,37 detik |
| Hemat dulu, memacu mulai 700 meter | 72,22 detik |
| Selalu berlindung, memacu mulai 500 meter | 69,40 detik |

Jadi memacu tanpa perhitungan adalah cara terburuk, dan mengatur tenaga memberi beda sekitar 6 sampai 9 detik.

### 4.5 Kuda lawan
- Lima kuda dengan aturan kecepatan dan stamina yang **sama persis** dengan pemain. Tidak ada kuda yang diam-diam dipercepat saat tertinggal.
- Perbedaannya pada kebiasaan: dua kuda memimpin sejak awal, dua menyimpan tenaga untuk akhir, satu menempel di jalur dalam.
- Lawan bergeser untuk menyalip dan tidak menembus kuda lain. Bila bersenggolan, kuda terdorong ke samping dan sedikit melambat.
- Sasaran kesulitan: pemain baru finis di urutan 4 sampai 6, dan bisa menang setelah beberapa kali mencoba.
- Lawan berpikir sekitar lima kali per detik dan hanya mengirim perintah geser dan pacu, sama seperti pemain. Tiap balapan perhitungannya sedikit berbeda, supaya juaranya tidak selalu sama.
- Kuda yang tepat menutupi pandangan kamera ke pemain tidak digambar, tetapi tetap ikut balapan.

Hasil 300 balapan simulasi untuk tiap cara main:

| Pemain tiruan | Menang | Finis 4 sampai 6 |
|---|---|---|
| Menahan Pacu sampai lelah | 0% | 100% |
| Terlalu hemat, baru memacu di 950 meter | 0% | 87% |
| Hemat, adu cepat dari 700 meter | 26% | 6% |
| Memacu di awal dan akhir, berlindung di tengah | 100% | 0% |

### 4.6 Skor
- Skor adalah waktu tempuh dalam detik dengan dua angka desimal. Makin kecil makin baik.
- Dikirim sekali setiap mencapai garis finis, pada urutan berapa pun.
- Balapan yang ditinggalkan di tengah tidak dikirim.

### 4.7 Suara
Derap kaki mengikuti langkah kuda, napas saat lelah, angin, dan sorak penonton. Sorakan terdengar setiap melewati kerumunan dan paling riuh menjelang finis. Semuanya dibuat dengan kode (Web Audio), jadi tidak ada file rekaman dan tidak ada lisensi tambahan. Derap dua kuda lawan terdekat terdengar dari arahnya. Angin mereda saat berlindung di belakang kuda lain. Suara bisa dimatikan di Pengaturan dan berhenti saat balapan dijeda.

### 4.8 Kualitas grafis
Tiga pilihan: **Hemat**, **Seimbang**, **Tinggi**. Yang berubah adalah kerincian kuda jauh, bayangan, jumlah rumput, debu, dan penonton, dan ketajaman gambar. Saat memuat, game mengukur lamanya menggambar enam kuda, lalu memilih Seimbang atau Hemat. Bila balapan terus tersendat, grafis turun sendiri ke Hemat. Tinggi hanya dipakai bila dipilih pemain. Setelah pemain memilih sendiri di Pengaturan, game tidak mengubahnya lagi. Jumlah titik gambar juga dibatasi, paling banyak 1,35 juta di Seimbang, supaya monitor beresolusi tinggi tetap lancar. Pilihan ini tidak tersimpan setelah halaman ditutup, karena platform tidak mengizinkan penyimpanan di dalam game.

## 5. Di luar MVP

**Mungkin nanti:** lintasan lain, cuaca, tingkat kesulitan, jarak lebih jauh, tayangan ulang.

**Tidak direncanakan:** taruhan, pembelian, multiplayer online.

## 6. Bahan dan lisensi

Syarat: gratis, boleh dipakai di web publik, **dan** boleh disebarkan ulang di GitHub publik. Yang diterima: CC0, CC BY, MIT, OFL, Apache 2.0. Yang ditolak: NonCommercial, NoDerivs, Royalty Free toko model, dan yang lisensinya tidak jelas.

| Bahan | Sumber | Lisensi | Kewajiban |
|---|---|---|---|
| Kerangka dan gerak kuda | [Bay Horse oleh vinish.dev](https://vinish.dev/free-3d-models/premium-farm-animals-and-pets) | CC BY 4.0 | Cantumkan pembuat, alamat webnya, lisensi, dan keterangan "diubah" |
| Tubuh kuda dan joki | Dibuat sendiri dengan Blender | Milik proyek | Tidak ada |
| Helm, pelana, tali kekang, kain nomor, gerbang, pagar, tenda, penonton | Dibuat sendiri dengan kode | Milik proyek | Tidak ada |
| Pohon pinus | Dibuat sendiri dengan Blender | Milik proyek | Tidak ada |
| Langit, tanah, debu, rumput, bukit, bendera | Dibuat sendiri dengan kode | Milik proyek | Tidak ada |

- Menu utama punya bagian "Kredit". Alamat web ditulis sebagai teks biasa, karena iframe platform tidak mengizinkan membuka tab baru.
- `aset/LISENSI.md` mencatat setiap bahan: sumber, pembuat, lisensi, tanggal diambil, dan apa yang diubah. Salinannya ikut di hasil jadi.
- Lisensi MIT repositori **tidak** berlaku untuk kerangka dan gerak kuda. Hal ini ditulis di `aset/LISENSI.md`.

**Data model** (diperiksa dari filenya, 27 Desember 2026): kuda 43 tulang dengan empat animasi, `Idle`, `Walk`, `Trot`, dan `Gallop`. Laju asli langkahnya 0,98, 3,35, dan 9,5 m/dtk untuk tiga yang terakhir. `Gallop` dibuat sendiri. Joki 20 tulang, tingginya 1,32 meter, dan posenya diatur lewat kode.

## 7. Rekomendasi Stack

| Bagian | Pilihan | Alasan |
|---|---|---|
| Mesin 3D | Three.js | Gratis, paling banyak contoh dan bahan belajarnya, mendukung animasi GLB |
| Bahasa | TypeScript | Sama dengan platform, dan salah ketik ketahuan lebih awal |
| Proses build | Vite, `base: "./"` | Sama dengan platform, dan alamat file menjadi relatif |
| Tampilan di atas game | HTML dan CSS biasa | Hanya tiga layar dan beberapa tombol, jadi React tidak perlu |
| Fisika | Hitungan sendiri | Kuda hanya maju dan bergeser di lintasan. Mesin fisika menambah ukuran tanpa manfaat |
| Pengolah model | glTF Transform | Menyederhanakan dan memampatkan GLB lewat perintah, tanpa aplikasi besar |
| Pengujian | Vitest | Menguji aturan balapan tanpa membuka browser |

**Alternatif:**
- **Babylon.js:** lebih lengkap dari awal, tetapi ukurannya lebih besar dan contohnya lebih sedikit.
- **Unity atau Godot:** punya editor visual, tetapi hasil webnya jauh lebih berat untuk HP dan harus mempelajari aplikasi baru.

**Blender** (gratis, versi portabel di drive D) dipakai untuk membuat kuda dan joki, dijalankan lewat skrip di `alat/blender/`. Yang menjalankan atau mengubah kode game tidak perlu memasangnya, karena versi ringannya sudah ada di repositori.

## 8. Susunan teknis

```
pacuan-kuda/
  PRD.md  StyleGuide.md  Tasks.md  README.md
  src/
    balapan/    aturan murni: lintasan, stamina, lawan, tabrakan
    dunia/      tampilan 3D: kuda, joki, lintasan, kamera, cahaya
    layar/      tampilan HTML: menu, pilih kuda, rekor, balapan, hasil
    platform.ts penghubung ke Karyaria
  test/         uji untuk src/balapan
  aset/
    asli/       unduhan asli, tidak di-commit
    olahan/     versi ringan yang dipakai game
    LISENSI.md
  alat/         skrip Blender, pengolah model, dan penyalin hasil build
  katalog/      game.json dan sampul.webp
```

- **Aturan dipisah dari gambar.** `balapan/` tidak mengenal Three.js. Aturannya dihitung 60 kali per detik dengan langkah tetap, jadi hasil di HP lambat dan laptop cepat tetap adil.
- **Game ini punya repo sendiri** sejak 30 Desember 2026. Sebelumnya kodenya berada di repo Karyaria.
- Hasil build disalin ke `backend/games/pacuan-kuda/` di repo Karyaria dengan satu perintah, bersama `game.json` dan `sampul.webp`.

### Aturan platform yang berpengaruh

| Aturan | Penanganan |
|---|---|
| `siap` harus dikirim dalam 10 detik | Dikirim begitu layar memuat tampil, sebelum model kuda selesai diunduh |
| Tidak ada `localStorage` | Skor terbaik diterima dari pesan `mulai`. Pilihan kuda, grafis, suara, dan daftar balapan di Rekor berlaku sampai halaman ditutup |
| Iframe `sandbox="allow-scripts"` | Tanpa tautan keluar dan kunci arah layar. Pemampatan model memakai Meshopt, bukan Draco, karena tidak butuh Worker dari file terpisah |
| Satu file maksimal 25 MB | Batas di bagian 9 jauh lebih kecil |

### `game.json`

```json
{
  "judul": "Pacuan Kuda",
  "deskripsi": "Jadi joki dan atur tenaga kudamu sampai garis finis.",
  "kategori": "arkade",
  "sampul": "sampul.webp",
  "rasio": "16:9",
  "kontrol": {
    "keyboard": "Panah kiri dan kanan untuk bergeser, tahan Spasi untuk memacu, P untuk jeda",
    "sentuh": "Tombol kiri dan kanan untuk bergeser, tahan tombol Pacu untuk memacu"
  },
  "skor": { "urutan": "terendah", "satuan": "detik" },
  "tanggalRilis": "2026-12-27"
}
```

`tanggalRilis` diganti saat game benar-benar dirilis.

## 9. Syarat kualitas

| Hal | Sasaran |
|---|---|
| Kelancaran di HP kelas menengah, pilihan Hemat | Minimal 30 gambar per detik dengan enam kuda |
| Kelancaran di laptop, pilihan Seimbang | 60 gambar per detik |
| Seluruh file game | Maksimal 15 MB |
| Satu file model kuda, semua tingkat kerincian | Maksimal 4 MB |
| Segitiga per kuda, tanpa joki | Dekat 24 ribu, sedang 11 ribu, jauh 5 ribu, sudah termasuk pelana dan kekang |
| Ukuran layar | Dari 320 x 180 sampai monitor 4K dan ultrawide, mendatar dan tegak, tanpa jalur kosong |
| Target sentuh | Minimal 44 x 44px |
| Kontras teks | Minimal 4,5:1 |
| Gerak dikurangi | Getaran kamera dan perubahan sudut pandang dimatikan |

Hasil ukur tahap 8 dan 9, 27 Desember 2026, di laptop pengembangan:

| Hal | Hasil |
|---|---|
| Laptop, enam kuda baru | Hemat 95 sampai 98, Seimbang 75 sampai 79, Tinggi 68 sampai 72 gambar per detik. Versi lama diukur bergantian: 95 sampai 100, 73 sampai 78, dan 68 sampai 69 |
| Tiruan HP, prosesor diperlambat 6 kali, Hemat | 26 sampai 30 gambar per detik saat laptop sedang sibuk. Tepat di batas, jadi perlu diukur di HP sungguhan |
| Tiruan HP yang sama, kuda baru | 24 sampai 31 gambar per detik, versi lama 19 sampai 26 bila diukur bergantian. Memuat 10 sampai 12 detik, sama dengan versi lama |
| Pohon pinus baru, diukur bergantian dengan pohon lama | Tiruan HP 25 sampai 29 gambar per detik, pohon lama 28. Laptop pilihan Seimbang 70 sampai 87, pohon lama 87 sampai 93. Waktu memuat tidak bertambah |
| Enam efek suasana, diukur bergantian dengan versi sebelumnya | Tiruan HP pilihan Hemat 39 sampai 41 gambar per detik, sebelumnya 40 sampai 42. Laptop pilihan Seimbang 77 sampai 80, sebelumnya 85 sampai 88. Ukuran game hampir tidak bertambah |
| Satu balapan penuh di Chrome 159, Edge 159, dan Firefox 162 | Berhasil, 97 sampai 132 gambar per detik di laptop |
| Seimbang di 1920 x 1080 dan 2560 x 1440 | 60 sampai 63 gambar per detik, sebelumnya 48 dan 30 |
| Seluruh file game | 3,00 MB. Kuda 0,75 MB, joki 0,4 MB, dan pohon 0,9 MB |
| Kontras teks terendah | 5,0:1 |
| Target sentuh di 320 x 180 | Semua minimal 44 x 44px |

Bila browser tidak mendukung WebGL 2 atau model gagal diunduh, tampil pesan jelas dengan tombol "Coba lagi", bukan layar kosong.

## 10. MVP dianggap selesai bila

1. Satu balapan bisa dimainkan dari mulai sampai hasil, di laptop dengan keyboard dan di HP dengan sentuhan.
2. Skor muncul di halaman main dan riwayat Karyaria, dan waktu yang lebih kecil dianggap lebih baik.
3. Uji otomatis membuktikan bahwa memacu terus lebih lambat daripada mengatur tenaga, dan berlindung di belakang kuda lain menghemat stamina.
4. Tidak ada kuda yang saling menembus dalam sepuluh balapan percobaan.
5. Syarat kualitas di bagian 9 terpenuhi, diukur di HP sungguhan.
6. Kredit kerangka kuda terlihat di dalam game, dan `aset/LISENSI.md` lengkap.

## 11. Risiko

| Risiko | Penanganan |
|---|---|
| Enam kuda terlalu berat untuk HP | Diuji paling awal, di tahap 2, sebelum membuat lintasan. Bila gagal, jumlah lawan atau kerincian dikurangi |
| Kuda rusak bentuknya setelah poligon dikurangi | Dibandingkan berdampingan dengan aslinya. Sudah diperiksa di tahap 2: tingkat dekat dan sedang nyaris sama dengan aslinya |
| Anak kecil sebagai joki tampak dalam bahaya | Kuda dan joki tidak pernah jatuh atau cedera, dan tidak ada cambuk |
| Joki tampak menempel, bukan menunggang | Pinggul dan lutut joki digerakkan mengikuti punggung kuda |
| Model dihapus dari situs pembuatnya | Versi olahan disimpan di repositori, disertai catatan lisensi dan tanggal pengambilan |
| Area game kecil di HP yang dipegang tegak | Karyaria membuka game layar penuh dan mendatar. Tampilan tetap terbaca di 320 x 180 |
