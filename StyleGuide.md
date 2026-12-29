# StyleGuide: Pacuan Kuda

Status: disetujui 27 Desember 2026.

## 1. Konsep: pagi berkabut di dataran tinggi

Balapan berlangsung sesaat setelah matahari terbit, di lintasan tanah berdebu di tengah padang rumput, dikelilingi bukit dan pohon pinus. Suasananya terinspirasi pacuan kuda di dataran tinggi Gayo, Aceh. Ini suasana, bukan tiruan tempat tertentu.

**Satu hal yang harus diingat orang: napas kuda.** Di udara dingin, napas kuda terlihat sebagai uap. Saat tenaganya penuh, uapnya tipis dan teratur. Saat lelah, uapnya tebal dan cepat. Jadi pemain membaca stamina dari kudanya sendiri, bukan hanya dari angka.

Kabut juga berguna secara teknis: benda jauh memudar, sehingga pohon dan bukit bisa dibuat sederhana dan HP bekerja lebih ringan.

### Prinsip
1. **Kudanya yang dilihat.** Tulisan dan tombol berada di tepi. Bagian tengah layar selalu bersih.
2. **Dunia bercerita lebih dulu, angka menegaskan.** Lelah terlihat dari uap napas, kecepatan dari debu dan tanah yang beterbangan.
3. **Nomor dan warna selalu bersama.** Tiap kuda dikenali dari nomor di kain pelananya, bukan dari warna saja.
4. **Realistis tetapi tenang.** Tidak ada kilatan, ledakan, atau tulisan beterbangan.

## 2. Warna

| Nama | Hex | Dipakai untuk |
|---|---|---|
| Kabut | `#DCE5E3` | Langit dekat cakrawala, kabut, latar panel hasil |
| Pinus | `#1B322E` | Teks di atas Kabut, latar tombol, pohon jauh |
| Pinus muda | `#40605A` | Teks pendukung di atas Kabut |
| Rumput | `#5F7D3A` | Padang di dalam dan di luar lintasan |
| Tanah | `#8B5E3F` | Gerbang |
| Tanah lintasan | `#A79684` sampai `#7F6E5C` | Lintasan. Pucat bila kering, gelap bila sering terinjak |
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

Pemain memakai nomor 4 karena kuning paling mudah ditemukan di antara tanah cokelat, rumput hijau, dan kabut.

## 3. Huruf

**Archivo**, satu keluarga dengan lebar yang bisa diatur. Angkanya dibuat **lebar dan tebal** seperti nomor di kain pelana, sedangkan teks biasa memakai lebar normal. Berlisensi OFL, dipasang lewat Fontsource, hanya subset latin.

| Peran | Tebal | Lebar | Layar kecil | Layar besar |
|---|---|---|---|---|
| Judul game | 800 | 125% | Selebar papan menu | Sama |
| Tombol Balapan di menu | 800 | 125% | 22px | 30px |
| Menu lain | 700 | 112% | 17px | 20 sampai 26px |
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

### Menu utama

**Papan Kabut setinggi layar di kiri, kuda pilihan pemain besar di kanan.** Kuda itu bernapas, dan para lawan menunggu di dekat pagar di belakangnya. Judulnya dua baris di atas papan.

Balapan adalah kain pelana kuning yang tersampir melewati tepi papan, dan satu-satunya yang berwarna. Menu lain cukup tulisan. Di kanannya ada nilai saat ini: nomor kuda dan waktu terbaik. Saat memuat, seluruh layar tertutup Kabut dan nomor 4 bergerak di pagar jarak. Judulnya sudah di tempat yang sama, jadi tidak meloncat saat kudanya siap.

```
+---------------------+------------------------------+
|  Pacuan             |              ^  (helm)       |
|  Kuda               |     lawan   / \____          |
| +-----------------------+  [6]   / o   ___\__     |
| | Balapan  1.200 meter  |       `--'  |   [4] \    |
| +-----------------------+             |  ____  |   |
|  Pilih kuda     [4] |                 | |    | |   |
|  Rekor  71,84 detik |                              |
|  Pengaturan         |                              |
|  Cara main          |                              |
|  Kredit             |                              |
+---------------------+------------------------------+
```

Di layar tegak papannya pindah ke bawah dan kudanya di atas. Di bingkai yang sangat pendek, menunya dua kolom.

### Pilih kuda

Enam kuda berbaris menghadap pemain, nomor 1 di kiri. Kuda yang dipilih melangkah maju dan nomornya membesar. Nomor berada tepat di bawah kudanya, dan menekan kudanya sama dengan menekan nomornya.

```
+----------------------------------------------------+
|  Pilih kudamu                                      |
|                                                    |
|    1       2       3               5       6       |
|                            4                       |
|   [1]     [2]     [3]    [[4]]    [5]     [6]      |
+----------------------------------------------------+
|  [Kembali]  Cokelat kemerahan    Waktu terbaikmu   |
|             Kaus kaki putih...   71,84  [Balapan]  |
+----------------------------------------------------+
```

Di layar tegak kameranya mengikuti kuda yang dipilih, dan keenam nomornya berbaris tetap di bawah.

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
|  [Balapan lagi] [Menu utama]|                      |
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
| Pohon | Pinus dataran tinggi: batang lurus berkulit jingga, tajuk bertingkat di bagian atas, dengan pinus muda di selanya. Bergerombol di luar lintasan, tidak berjajar rapi. Terkena cahaya matahari yang sama dengan kuda, dan bayangannya rebah panjang di tanah |
| Lintasan | Tanah berpasir dengan cekungan bekas tapak dan kerikil kecil. Jalur dalam lebih gelap karena paling sering dilewati. Tepinya tidak rata, rumput tumbuh lagi di dekat pagar |
| Debu | Mengepul di belakang kaki kuda, lalu melayang pelan mengikuti angin. Makin kencang makin tebal, dan menyala hangat saat melawan matahari. Tidak pernah menutupi kuda pemain, dan memudar di dekat kamera |
| Pagar | Pagar kampung dari kayu tua dan bambu, tidak ada tiang yang benar-benar tegak. Pagar dalam: papan bercat putih di atas satu palang bambu. Pagar luar: empat batang bersusun. Tiang jarak tiap 200 meter. Saat kamera finis berada di baliknya, pagar dalam memudar supaya kuda tidak tertutup |
| Tenda | Rangka kayu dan bambu dengan panggung bertingkat, beratap terpal hijau, sesekali biru atau jingga, dengan tambalan. Berjajar di dekat finis dan di sisi seberangnya. Terpalnya bergerak tertiup angin |
| Penonton | Hampir seribu orang di dalam tenda dan di tepi pagar: berambut pendek, berkerudung, atau bertopi, dewasa dan anak-anak. Menunggu dengan santai, lalu mengangkat tangan, melambai, dan bertepuk tangan saat kuda mendekat. Badannya menoleh mengikuti kuda. Warna bajunya diredam supaya kuda tetap paling menonjol |

**Kuda.** Bergaya kartun yang rapi: badan berotot yang mengilap, surai dan ekor berhelai tebal. Nomor 4, kuda awal pemain, cokelat kemerahan dan berkaus kaki putih. Kuda lain memakai model yang sama dengan warna bulu berbeda: hitam, abu-abu, cokelat tua, keemasan bersurai putih, dan krem. Langkah tiap kuda dimulai di waktu berbeda supaya tidak kompak seperti robot. Saat tenaganya menurun, bulunya basah oleh keringat: lebih gelap dan mengilap, mulai dari leher, bahu, dan pinggang. Mengering perlahan saat pulih.

**Joki.** Anak seukuran murid SD, setinggi 1,32 meter. Memakai topeng rajut warna khaki yang hanya membuka mata, hidung, dan mulut, helm bulat tanpa pet yang bercorak bintang dan garis, seragam lengan panjang, celana putih, dan sepatu bot. Corak seragam dan warna helm tiap nomor berbeda. Topengnya harus terbaca sebagai kain, bukan warna kulit, jadi jangan dibuat cokelat tua. Posisi setengah berdiri, badan condong ke depan. Lebih rendah saat memacu.

**Kamera.** Di belakang dan sedikit di atas joki, tertinggal sedikit saat kuda bergeser. Saat memacu, sudut pandang melebar perlahan. Menjelang finis kamera berayun ke samping kuda.

## 6. Komponen

**Tombol utama.** Latar Kuning pelana, teks Pinus 700, sudut 8px. Satu per layar. Tombol Balapan berbentuk kain pelana: garis jahitan Pinus 2px dan sudut bawah yang membulat.

**Tombol biasa.** Latar Pinus, teks Kabut.

**Tombol geser.** Kotak 56 x 56px, latar Pinus tembus pandang 70% dengan panah Kabut. Menjadi pekat saat ditekan.

**Tombol Pacu.** Lingkaran 72px di layar kecil, 96px di layar besar. Latar Pinus, isi Kuning pelana setinggi stamina. Tulisannya selalu di atas potongan warna yang kontras. Saat kuda lelah, isinya bergaris miring dan tulisannya "Lelah" sampai pulih.

**Nomor kuda.** Kotak kecil bersudut 3px seperti kain pelana. Nomor pemain sedikit lebih besar dan bergaris tepi Pinus 2px.

**Lembar Pengaturan.** Satu kotak centang Suara dan tiga pilihan Grafis dengan keterangan singkat. Perubahan langsung berlaku, tanpa tombol simpan. Di layar kecil tombol Tutup pindah ke pojok kanan atas.

**Fokus keyboard.** Garis luar 3px berjarak 3px. Pinus di atas Kabut, Kabut di atas Pinus. Tombol Balapan langsung terpilih, tetapi garisnya baru muncul setelah keyboard dipakai. Panah atas dan bawah berpindah menu, panah kiri dan kanan berpindah kuda, Enter memulai balapan, dan Esc kembali ke menu.

**Pembaca layar.** Urutan finis dan waktu dibacakan saat hasil muncul. Tampilan 3D diberi keterangan singkat.

## 7. Gerak

- **Satu momen istimewa:** gerbang terbuka. Kuda menghentak dan kamera tertarik ke posisi balapan dalam 1,2 detik.
- **Garis finis:** 10 meter terakhir gerakannya melambat dan kamera berpindah ke samping, lalu kembali biasa kurang dari satu detik balapan setelahnya. Catatan waktunya tidak berubah.
- Uap napas, debu dan tanah yang terlempar, keringat, dan ayunan joki selalu mengikuti keadaan kuda, bukan hiasan acak.
- Kabut menyingkir dalam 350ms setelah kuda siap, dan setiap berpindah antara menu dan pilih kuda.
- Di layar pilih kuda, kuda yang dipilih berjalan maju dan yang tadi dipilih berjalan mundur ke barisan.
- Tombol berubah dalam 100ms. Panel hasil muncul dalam 200ms.
- Penonton di dekat kuda bersorak paling kencang. Di menu hanya beberapa yang melambai.
- Bila perangkat meminta gerak dikurangi: sorakan penonton diperlambat, dan getaran kamera, perubahan sudut pandang, tarikan kamera di awal, gerak lambat di garis finis, dan peralihan kabut dimatikan. Balapannya tetap sama.

## 8. Sampul

1200 x 1200px, WebP, maksimal 150 KB. Diambil dari game sendiri: kuda nomor 4 berlari dilihat dari samping depan, joki kuning, satu lawan berseragam merah, pagar bambu, dan tenda yang penuh penonton di belakang. Objek utama di area tengah 55%. Tanpa tulisan judul. Warna Kuning pelana dan hijau pinus akan menjadi cahaya layar di Lapakgame.

## 9. Bahasa

Santai, singkat, memakai "kamu". Satu tindakan memakai satu nama di semua tempat.

| Situasi | Teks |
|---|---|
| Memuat | Menyiapkan kuda, 42% |
| Menu utama | Balapan / Pilih kuda / Rekor / Pengaturan / Cara main / Kredit |
| Pilih kuda | Pilih kudamu |
| Rekor kosong | Belum ada catatan. Selesaikan satu balapan, dan waktumu muncul di sini. |
| Cara main, keyboard | Panah kiri dan kanan untuk bergeser. Tahan Spasi untuk memacu. |
| Cara main, sentuhan | Tombol kiri dan kanan untuk bergeser. Tahan Pacu untuk memacu. |
| Petunjuk tenaga | Memacu menguras tenaga. Berlari di belakang kuda lain menghematnya. |
| Sebelum gerbang terbuka | Bersiap |
| Urutan | Ke-3 |
| Jeda | Balapan dijeda |
| Tombolnya | Lanjutkan / Ulangi balapan / Pengaturan / Menu utama |
| Hasil | Finis ke-2 dari 6 |
| Waktu terbaik baru | Lebih cepat 0,62 detik dari waktu terbaikmu |
| Tidak lebih cepat | Waktu terbaikmu 71,22 detik |
| Balapan pertama | Ini waktu terbaik pertamamu |
| Lawan yang belum finis | Masih berlari |
| Tombol setelah finis | Balapan lagi / Menu utama |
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
| Judul di dalam dunia 3D dengan satu tombol mulai | Papan menu setinggi layar dan barisan kuda untuk dipilih | Pengguna ingin menu seperti game konsol, bukan langsung masuk balapan |
| Huruf miring dan ramping bergaya balap mobil | Angka lebar bergaya nomor kain pelana | Bentuknya berasal dari dunia pacuan kuda |
| Pagar pipa putih dan lapangan tanpa penonton | Pagar bambu, tenda terpal, dan penonton yang bersorak | Pengguna ingin suasana pacuan kuda kampung, sesuai foto acuannya |

## 11. Yang sengaja dihindari

- **Emas, marun, dan huruf klasik.** Kesannya klub taruhan.
- **Garis kecepatan dan layar buram.** Mengganggu dan bisa membuat pusing.
- **Tulisan pujian yang muncul di tengah layar.** Menutupi kuda.
- **Gambar cambuk.** Tidak ada di game maupun di tombol.
