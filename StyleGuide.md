# StyleGuide: Pacuan Kuda

Status: disetujui 27 Desember 2026.

## 1. Konsep: pagi berkabut di dataran tinggi

Balapan berlangsung sesaat setelah matahari terbit, di lapangan rumput yang dikelilingi bukit dan pohon pinus. Suasananya terinspirasi pacuan kuda di dataran tinggi Gayo, Aceh. Ini suasana, bukan tiruan tempat tertentu.

**Satu hal yang harus diingat orang: napas kuda.** Di udara dingin, napas kuda terlihat sebagai uap. Saat tenaganya penuh, uapnya tipis dan teratur. Saat lelah, uapnya tebal dan cepat. Jadi pemain membaca stamina dari kudanya sendiri, bukan hanya dari angka.

Kabut juga berguna secara teknis: benda jauh memudar, sehingga pohon dan bukit bisa dibuat sederhana dan HP bekerja lebih ringan.

### Prinsip
1. **Kudanya yang dilihat.** Tulisan dan tombol berada di tepi. Bagian tengah layar selalu bersih.
2. **Dunia bercerita lebih dulu, angka menegaskan.** Lelah terlihat dari uap napas, kecepatan dari rumput yang terlempar.
3. **Nomor dan warna selalu bersama.** Tiap kuda dikenali dari nomor di kain pelananya, bukan dari warna saja.
4. **Realistis tetapi tenang.** Tidak ada kilatan, ledakan, atau tulisan beterbangan.

## 2. Warna

| Nama | Hex | Dipakai untuk |
|---|---|---|
| Kabut | `#DCE5E3` | Langit dekat cakrawala, kabut, latar panel hasil |
| Pinus | `#1B322E` | Teks di atas Kabut, latar tombol, pohon jauh |
| Pinus muda | `#40605A` | Teks pendukung di atas Kabut |
| Rumput | `#5F7D3A` | Lintasan |
| Tanah | `#8B5E3F` | Gerbang, tanah yang terinjak |
| Kuning pelana | `#FFC629` | Kuda pemain dan tombol utama, tidak untuk yang lain |

| Pasangan | Rasio | Boleh untuk teks |
|---|---|---|
| Pinus di atas Kabut | 10,61 | Ya |
| Pinus muda di atas Kabut | 5,38 | Ya |
| Kabut di atas Pinus | 10,61 | Ya |
| Pinus di atas Kuning pelana | 8,66 | Ya |

### Warna kain pelana
Mengikuti kebiasaan pacuan sungguhan: tiap nomor punya warna tetap, dipakai di kain pelana dan seragam joki. Helmnya memakai warna yang senada, kecuali helm pemain yang biru tua bercorak garis warna-warni supaya mudah dikenali dari belakang.

| Nomor | Kain | Angka | Rasio |
|---|---|---|---|
| 1 | Merah `#C4202B` | Putih | 5,85 |
| 2 | Putih `#FFFFFF` | Pinus | 13,62 |
| 3 | Biru `#1F4FA3` | Putih | 7,76 |
| **4, pemain** | Kuning pelana `#FFC629` | Pinus | 8,66 |
| 5 | Hijau `#1E7A46` | Putih | 5,35 |
| 6 | Hitam `#17191B` | Putih | 17,63 |

Pemain memakai nomor 4 karena kuning paling mudah ditemukan di antara rumput hijau dan kabut.

## 3. Huruf

**Archivo**, satu keluarga dengan lebar yang bisa diatur. Angkanya dibuat **lebar dan tebal** seperti nomor di kain pelana, sedangkan teks biasa memakai lebar normal. Berlisensi OFL, dipasang lewat Fontsource, hanya subset latin.

| Peran | Tebal | Lebar | Layar kecil | Layar besar |
|---|---|---|---|---|
| Judul game | 800 | 125% | Selebar layar, paling tinggi 25% layar | Sama |
| Tombol mulai | 800 | 125% | 19px | 26px |
| Waktu di hasil | 800 | 125% | 40px | 72px |
| Waktu saat balapan | 700 | 125% | 18px | 28px |
| Nomor kuda | 800 | 125% | 14px | 18px |
| Tombol | 700 | 100% | 16px | 18px |
| Isi | 400 | 100% | 15px | 16px |
| Keterangan | 500 | 100% | 14px | 14px |

- "Layar kecil" berarti tinggi area game di bawah 420px.
- Di layar mendatar setinggi 950px, 1250px, dan 1800px ke atas, semua tulisan dan tombol membesar 1,25, 1,6, dan 2,4 kali.
- Angka waktu memakai lebar yang sama untuk tiap digit, supaya tidak bergoyang saat berjalan.
- Tidak ada label huruf besar semua. Huruf besar hanya di awal kalimat dan nama.

## 4. Tata letak

Teks rata kiri. Jarak: 4, 8, 12, 16, 24, 32, 48px. Tepi layar 12px di layar kecil, 24px di layar besar, dan tidak tertutup lekukan layar HP. Di HP panjang jarak kiri dan kanannya 60px, sedangkan pemandangannya tetap sampai ke tepi. Tepi kanan, 64 sampai 108px dari atas, dikosongkan untuk tombol keluar layar penuh milik Lapakgame.

### Layar mulai

**Judulnya berdiri di dalam kabut, di belakang kuda.** Tulisan "Pacuan Kuda" selebar layar menjadi bagian dari dunia 3D, sehingga telinga kuda dan helm joki menutupi sebagian hurufnya. Kuda pemain berdiri di kanan dan bernapas. Para lawan menunggu di dekat pagar di belakangnya. Tidak ada selubung di belakang tombol, karena tiap tombol sudah punya alas sendiri.

Tombol mulai adalah kain pelana nomor 4, sama dengan yang dipakai kuda pemain. Baris kecilnya berisi jarak dan jumlah lawan, lalu diganti waktu terbaik setelah pemain punya catatan. Cara main, Pengaturan, dan Kredit menjadi satu papan selebar tombol mulai.

Di layar tegak, judulnya dua baris di atas, kuda di tengah, dan tombol di bawah. Saat memuat, layar tertutup Kabut dan nomor 4 bergerak di pagar jarak sebagai penanda kemajuan. Setelah siap, kabutnya menyingkir. Lembar Pengaturan juga bisa dibuka saat jeda.

```
+----------------------------------------------------+
|  Pacuan  Kuda      (selebar layar, dalam kabut)    |
|                          ^        (helm)           |
|   lawan        lawan    / \____    |    lawan      |
|   [1]           [6]    / o   ___\__|_    [5]       |
|                       `--'  |   [4]  \             |
|  +--------------------+     |  ____  |             |
|  | 4  Mulai balapan   |     | |    | |             |
|  |    1.200 meter     |                            |
|  +--------------------+                            |
|  [ Cara main | Pengaturan | Kredit ]               |
+----------------------------------------------------+
```

### Balapan

```
+----------------------------------------------------+
|  |----|-[2]--|-[4][1]|--[6]-|----|----|     00:41,20 |
|  0   200    400    600    800  1000  finis   [Jeda] |
|                                                    |
|                  .  bukit dan kabut  .             |
|              pagar \      joki     / pagar         |
|                     \    [kuda]   /                |
|                      \           /                 |
|  Ke-3                                              |
|  [ < ] [ > ]                           (  Pacu  )  |
+----------------------------------------------------+
```

- **Pagar jarak** di atas: garis berbentuk pagar lintasan dengan tiang tiap 200 meter. Nomor kuda bergerak di sepanjang pagar sesuai posisi sebenarnya. Lawan berada di atas rel dan pemain di bawahnya, supaya tidak saling menutupi. Di layar kecil angka jaraknya disembunyikan.
- **Tombol Pacu sekaligus pengukur stamina.** Isi kuningnya turun saat dipakai dan naik saat pulih. Jadi hanya ada satu tempat yang dilihat. Tombol ini tetap tampil untuk pemain keyboard.
- **Selubung kabut** di tepi atas, 88% di belakang tulisan lalu memudar di bawahnya, menjaga tulisan Pinus tetap terbaca, apa pun yang ada di belakangnya.

### Balapan, layar tegak

```
+----------------------+
| |--[2]-[4][1]--[6]-| |
| 00:41,20      [Jeda] |
|                      |
|    bukit dan kabut   |
|         joki         |
|        [kuda]        |
|                      |
| Ke-3                 |
| [ < ] [ > ]  ( Pacu )|
+----------------------+
```

### Hasil

Muncul 1,3 detik setelah kuda melewati garis. Kamera pindah ke samping kuda, yang berlari pelan dan perlahan pulih. Panel Kabut berada di kiri.

```
+----------------------------------------------------+
|  Finis ke-2 dari 6          |                      |
|  71,84 detik                |                      |
|  Lebih cepat 0,62 detik     |    kuda melambat     |
|                             |    setelah finis     |
|  1  [2] 71,60               |                      |
|  2  [4] 71,84  kamu         |                      |
|  3  [1] 72,15               |                      |
|  ...                        |                      |
|  [ Balapan lagi ]           |                      |
+----------------------------------------------------+
```

Di layar kecil, daftar kuda bisa digulir, sedangkan tombol "Balapan lagi" selalu terlihat.

## 5. Dunia 3D

| Unsur | Arahan |
|---|---|
| Cahaya | Matahari rendah dari samping, hangat pucat. Bayangan panjang dan lembut |
| Langit | Biru keabuan di atas, melebur ke Kabut di cakrawala |
| Kabut | Mulai terasa di 80 meter, hampir menutup di 350 meter |
| Sinar pagi | Berkas cahaya hangat menembus kabut di sela pinus, searah matahari. Paling terang saat kamera menghadap matahari, tetapi tidak pernah sampai menyilaukan atau menutupi kuda |
| Warna gambar | Diatur seperti film: bayangan sejuk, cahaya hangat, hijau rumput sedikit diredam supaya kuda menonjol |
| Angin | Rumput dan pucuk pinus bergoyang pelan. Hembusannya berjalan melintasi lapangan, jadi goyangannya tidak serempak |
| Bukit | Tiga lapis bentuk sederhana, makin jauh makin pucat |
| Pohon | Pinus dataran tinggi: batang lurus berkulit jingga, tajuk bertingkat di bagian atas, dengan pinus muda di selanya. Bergerombol di luar lintasan, tidak berjajar rapi. Terkena cahaya matahari yang sama dengan kuda, dan bayangannya rebah panjang di rumput |
| Lintasan | Rumput dengan bekas injakan di jalur dalam |
| Pagar | Putih, dengan tiang jarak tiap 200 meter. Ini sumber bentuk pagar jarak di layar |
| Penonton | Tidak ada di MVP. Hanya suara sorak dan beberapa bendera kain dekat finis |

**Kuda.** Bergaya kartun yang rapi: badan berotot yang mengilap, surai dan ekor berhelai tebal. Kuda pemain cokelat keemasan, bergaris putih di dahi dan berkaus kaki putih. Lawan memakai model yang sama dengan warna bulu berbeda: hitam, abu-abu, cokelat tua, keemasan bersurai putih, dan krem. Langkah tiap kuda dimulai di waktu berbeda supaya tidak kompak seperti robot. Saat tenaganya menurun, bulunya basah oleh keringat: lebih gelap dan mengilap, mulai dari leher, bahu, dan pinggang. Mengering perlahan saat pulih.

**Joki.** Anak seukuran murid SD, setinggi 1,32 meter. Memakai topeng rajut warna khaki yang hanya membuka mata, hidung, dan mulut, helm bulat tanpa pet yang bercorak bintang dan garis, seragam lengan panjang, celana putih, dan sepatu bot. Corak seragam dan warna helm tiap nomor berbeda. Topengnya harus terbaca sebagai kain, bukan warna kulit, jadi jangan dibuat cokelat tua. Posisi setengah berdiri, badan condong ke depan. Lebih rendah saat memacu.

**Kamera.** Di belakang dan sedikit di atas joki, tertinggal sedikit saat kuda bergeser. Saat memacu, sudut pandang melebar perlahan. Menjelang finis kamera berayun ke samping kuda.

## 6. Komponen

**Tombol utama.** Latar Kuning pelana, teks Pinus 700, sudut 8px. Satu per layar. Di layar mulai berbentuk kain pelana: angka 4, garis jahitan Pinus 2px, dan sudut bawah yang membulat.

**Tombol biasa.** Latar Pinus, teks Kabut.

**Tombol geser.** Kotak 56 x 56px, latar Pinus tembus pandang 70% dengan panah Kabut. Menjadi pekat saat ditekan.

**Tombol Pacu.** Lingkaran 72px di layar kecil, 96px di layar besar. Latar Pinus, isi Kuning pelana setinggi stamina. Tulisannya selalu di atas potongan warna yang kontras. Saat kuda lelah, isinya bergaris miring dan tulisannya "Lelah" sampai pulih.

**Nomor kuda.** Kotak kecil bersudut 3px seperti kain pelana. Nomor pemain sedikit lebih besar dan bergaris tepi Pinus 2px.

**Lembar Pengaturan.** Satu kotak centang Suara dan tiga pilihan Grafis dengan keterangan singkat. Perubahan langsung berlaku, tanpa tombol simpan. Di layar kecil tombol Tutup pindah ke pojok kanan atas.

**Fokus keyboard.** Garis luar 3px berjarak 3px. Pinus di atas Kabut, Kabut di atas Pinus. Tombol mulai langsung terpilih, tetapi garisnya baru muncul setelah keyboard dipakai.

**Pembaca layar.** Urutan finis dan waktu dibacakan saat hasil muncul. Tampilan 3D diberi keterangan singkat.

## 7. Gerak

- **Satu momen istimewa:** gerbang terbuka. Kuda menghentak dan kamera tertarik ke posisi balapan dalam 1,2 detik.
- **Garis finis:** 10 meter terakhir gerakannya melambat dan kamera berpindah ke samping, lalu kembali biasa kurang dari satu detik balapan setelahnya. Catatan waktunya tidak berubah.
- Uap napas, rumput dan tanah yang terlempar, keringat, dan ayunan joki selalu mengikuti keadaan kuda, bukan hiasan acak.
- Kabut di layar mulai menyingkir dalam 900ms setelah kuda siap.
- Tombol berubah dalam 100ms. Panel hasil muncul dalam 200ms.
- Bila perangkat meminta gerak dikurangi: getaran kamera, perubahan sudut pandang, tarikan kamera di awal, gerak lambat di garis finis, dan peralihan kabut dimatikan. Balapannya tetap sama.

## 8. Sampul

1200 x 1200px, WebP, maksimal 150 KB. Diambil dari game sendiri: kuda nomor 4 berlari dilihat dari samping depan, joki kuning, uap napas, satu lawan berseragam merah, dan kabut di belakang. Objek utama di area tengah 55%. Tanpa tulisan judul. Warna Kuning pelana dan hijau pinus akan menjadi cahaya layar di Lapakgame.

## 9. Bahasa

Santai, singkat, memakai "kamu". Satu tindakan memakai satu nama di semua tempat.

| Situasi | Teks |
|---|---|
| Memuat | Menyiapkan kuda, 42% |
| Tombol mulai | Mulai balapan |
| Cara main, keyboard | Panah kiri dan kanan untuk bergeser. Tahan Spasi untuk memacu. |
| Cara main, sentuhan | Tombol kiri dan kanan untuk bergeser. Tahan Pacu untuk memacu. |
| Petunjuk tenaga | Memacu menguras tenaga. Berlari di belakang kuda lain menghematnya. |
| Tombol mulai, belum ada skor | 1.200 meter, lima lawan |
| Tombol mulai, sudah ada skor | Terbaikmu 71,84 detik |
| Sebelum gerbang terbuka | Bersiap |
| Urutan | Ke-3 |
| Jeda | Balapan dijeda |
| Tombolnya | Lanjutkan / Ulangi balapan |
| Hasil | Finis ke-2 dari 6 |
| Waktu terbaik baru | Lebih cepat 0,62 detik dari waktu terbaikmu |
| Tidak lebih cepat | Waktu terbaikmu 71,22 detik |
| Balapan pertama | Ini waktu terbaik pertamamu |
| Lawan yang belum finis | Masih berlari |
| Tombol ulang | Balapan lagi |
| Model gagal diunduh | Kuda gagal dimuat. Periksa koneksi, lalu coba lagi. |
| Tombolnya | Coba lagi |
| Tanpa WebGL 2 | Browser ini belum mendukung grafis 3D. Buka dengan Chrome, Edge, Firefox, atau Safari terbaru. |
| HP tegak | Miringkan HP untuk pandangan lebih luas |

Kredit: "Kerangka dan gerak kuda: "Bay Horse" oleh vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, diubah. Tubuh kuda, joki, dan perlengkapannya: buatan sendiri dengan Blender. Huruf: Archivo, OFL."

## 10. Hasil tinjauan rencana

Rancangan pertama ditinjau ulang, dan bagian yang terlalu umum diganti:

| Semula | Diganti menjadi | Alasan |
|---|---|---|
| Stadion siang hari dengan tribun penuh | Pagi berkabut di dataran tinggi | Tampilan game pacuan pada umumnya. Kabut juga lebih ringan untuk HP |
| Batang stamina hijau-kuning-merah di pojok | Uap napas dan isi tombol Pacu | Batang seperti itu ada di semua game dan menarik mata dari kuda |
| Peta kecil berbentuk oval | Pagar jarak dengan nomor kuda | Di HP peta kecil sulit dibaca, sedangkan jarak antarkuda lebih penting |
| Judul kecil di atas panel kabut dengan tombol berjajar | Judul di dalam dunia, tombol kain pelana | Terlihat seperti halaman web dan menutupi separuh pemandangan |
| Huruf miring dan ramping bergaya balap mobil | Angka lebar bergaya nomor kain pelana | Bentuknya berasal dari dunia pacuan kuda |

## 11. Yang sengaja dihindari

- **Emas, marun, dan huruf klasik.** Kesannya klub taruhan.
- **Garis kecepatan dan layar buram.** Mengganggu dan bisa membuat pusing.
- **Tulisan pujian yang muncul di tengah layar.** Menutupi kuda.
- **Gambar cambuk.** Tidak ada di game maupun di tombol.
