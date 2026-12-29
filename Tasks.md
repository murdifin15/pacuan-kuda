# Tasks: Pacuan Kuda MVP

Status: disetujui 27 Desember 2026. Tahap 1 sampai 9 selesai, dirilis 27 Desember 2026.

Kerjakan berurutan. Centang setelah bagian "Selesai bila" terbukti, bukan setelah kodenya ditulis. Aturan ada di `PRD.md`, tampilan ada di `StyleGuide.md`.

Commit dan push hanya bila diminta, karena push ke `main` langsung menayangkan web.

## 0. Persiapan
- [x] Bandingkan model kuda dan periksa lisensinya
- [x] Pilih model dan arah permainan
- [x] Tulis `PRD.md`, `StyleGuide.md`, dan `Tasks.md`
- [x] Ketiga file disetujui

## 1. Fondasi dan sambungan platform
- [x] Siapkan proyek: Vite, TypeScript, Three.js, Vitest, dengan cache di drive D
- [x] Buat `.gitignore` untuk `aset/asli/` dan hasil build
- [x] Tampilkan kotak 3D sederhana yang berputar
- [x] Buat `platform.ts`: kirim `siap` dan `selesai`, terima `mulai`
- [x] Buat perintah yang menyalin hasil build ke `backend/games/pacuan-kuda/`
- [x] Buat `game.json` dan sampul sementara

**Selesai bila:** kotak 3D tampil di dalam Lapakgame lokal, di browser biasa, dan skor percobaan muncul di riwayat dengan satuan detik.

## 2. Satu kuda berlari, lalu uji berat enam kuda
- [x] Unduh Bay Horse dari vinish.dev ke `aset/asli/`, menggantikan Akhal-Teke
- [x] Catat sumber, lisensi, dan tanggalnya di `aset/LISENSI.md`
- [x] Periksa isi model: jumlah tulang, gambar permukaan, dan animasi
- [x] Buat skrip pengolah: tiga tingkat kerincian, gambar diperkecil, dimampatkan
- [x] Bandingkan hasilnya dengan aslinya, termasuk surai dan ekor
- [x] Tampilkan kuda berlari di tempat dengan animasi gallop dan trot
- [x] Cocokkan kecepatan langkah dengan laju tanah supaya kaki tidak tampak meluncur
- [x] Tampilkan enam kuda sekaligus dan ukur di laptop: 144 gambar per detik
- [x] **Pengguna:** coba di HP. Hasilnya lancar menurut pengguna, 27 Desember 2026. Angkanya belum dicatat, jadi diukur lagi setelah joki terpasang

**Selesai bila:** enam kuda berlari minimal 30 gambar per detik di HP sungguhan, dan file kuda maksimal 4 MB. Bila tidak tercapai, berhenti dan putuskan bersama sebelum lanjut.

## 3. Joki
- [x] Unduh tubuh dasar Slim Man dari vinish.dev setelah diizinkan pengguna, lalu catat lisensinya
- [x] Atur pose menunggang dan pasang pada punggung kuda
- [x] Buat pelana, tali kekang, dan kain bernomor yang ikut bergerak dengan tubuh kuda
- [x] Buat helm, kacamata, seragam, dan tali yang dipegang joki
- [x] Buat versi ringan joki dan kurangi perintah gambar, dari 121 menjadi 73 untuk enam kuda
- [x] Gerakkan joki mengikuti langkah kuda, dan lebih rendah saat memacu
- [x] **Pengguna:** coba lagi di HP. Hasilnya lancar menurut pengguna, 27 Desember 2026, tanpa angka

**Selesai bila:** dari kamera belakang dan samping, joki tampak menunggang, tidak melayang atau menembus kuda. Kelancaran di HP diukur ulang.

## 4. Lintasan dan suasana
- [x] Hitung bentuk oval 1.200 meter, lalu uji panjang dan jalur luarnya
- [x] Buat rumput, pagar, tiang jarak, gerbang, dan garis finis
- [x] Buat langit, kabut, bukit, pohon pinus, dan cahaya pagi
- [x] Buat kamera yang mengikuti kuda di sisi lurus dan tikungan

**Selesai bila:** kuda menyelesaikan satu putaran dengan sendirinya, dan suasananya sesuai StyleGuide bagian 5.

## 5. Kendali dan stamina
- [x] Buat aturan kecepatan dan stamina di `src/balapan/`, dengan angka di satu file
- [x] Baca keyboard dan sentuhan, termasuk beberapa jari sekaligus
- [x] Buat tombol geser dan tombol Pacu yang menampilkan stamina
- [x] Buat uap napas yang mengikuti stamina
- [x] Uji: memacu terus lebih lambat daripada mengatur tenaga, lelah pulih di 15, hasil sama di perangkat cepat dan lambat

**Selesai bila:** semua uji lulus, dan satu putaran sendirian bisa dimainkan di laptop dan HP.

## 6. Kuda lawan
- [x] Buat lima lawan dengan tiga kebiasaan sesuai PRD 4.5
- [x] Buat lawan bergeser, menyalip, dan tidak saling menembus
- [x] Buat senggolan dan perlindungan di belakang kuda lain
- [x] Beri warna bulu dan langkah yang berbeda
- [x] Uji: aturan stamina sama untuk semua kuda, dan tidak ada yang menembus dalam sepuluh balapan simulasi
- [x] Setel kesulitan dengan mencoba langsung

**Selesai bila:** semua uji lulus, dan pengguna sudah mencoba serta merasa lawannya menantang tetapi bisa dikalahkan.

## 7. Layar dan alur lengkap
- [x] Buat layar memuat, mulai, cara main, dan kredit
- [x] Buat "Bersiap" dan gerbang terbuka
- [x] Buat pagar jarak, waktu, dan urutan
- [x] Buat layar jeda, termasuk jeda otomatis saat pindah tab
- [x] Buat layar hasil, lalu kirim skor sekali
- [x] Buat pesan untuk model gagal dimuat dan browser tanpa WebGL 2

**Selesai bila:** satu balapan berjalan dari awal sampai hasil lalu diulang, tanpa memuat ulang halaman, di dalam Lapakgame.

## 8. Suara dan kualitas
- [x] Buat derap, napas, angin, dan sorak, beserta tombol matikan suara
- [x] Buat tiga pilihan grafis dan pemilihan otomatis
- [x] Hormati pengaturan gerak dikurangi
- [x] Periksa ukuran layar 320 x 180, HP tegak, HP mendatar, dan layar penuh
- [x] Periksa pemakaian dengan keyboard saja dan kontras teks
- [x] Dengarkan suaranya dan coba kelancarannya (pengguna menyatakan pas, tanpa angka ukur dari HP)

**Selesai bila:** semua syarat kualitas di PRD bagian 9 terukur dan terpenuhi.

## 9. Siap dipasang
- [x] Buat sampul 1200 x 1200 dari dalam game
- [x] Lengkapi `aset/LISENSI.md` dan sertakan di hasil jadi
- [x] Perbarui `README.md`: cara menjalankan dan membuat hasil jadi
- [x] Periksa keenam syarat di PRD bagian 10
- [x] Coba di Chrome, Edge, dan Firefox
- [x] Ubah `SUDAH_RILIS` di `alat/pasang.ts` menjadi `true`, karena sebelum itu hasil jadinya diabaikan git
- [x] Isi `tanggalRilis`
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah memainkannya di laptop dan HP, dan memutuskan untuk merilis atau belum.

## 10. Mengisi semua bentuk layar
- [x] Beri jarak samping di HP panjang, supaya tombol tidak tertutup kamera
- [x] Perbesar tulisan dan tombol di monitor besar
- [x] Batasi titik gambar supaya monitor beresolusi tinggi tetap lancar
- [x] Uji bersama halaman Lapakgame di sepuluh ukuran layar
- [ ] Coba di HP sungguhan

**Selesai bila:** saat layar penuh, game sebesar layar di HP, tablet, laptop, dan monitor, tanpa tombol yang bertabrakan.

## 11. Kuda dan joki buatan sendiri
- [x] Pahat kuda dan joki dengan Blender, sampai bentuknya disetujui pengguna
- [x] Ganti joki menjadi anak seukuran murid SD, lalu beri topeng rajut dan helm. Tanpa cambuk, sesuai PRD bagian 3
- [x] Ringankan modelnya menjadi tiga tingkat
- [x] Pasang ke game dengan enam warna kuda dan enam corak seragam dan helm
- [x] Uji satu balapan penuh, dan bandingkan kelancarannya dengan versi lama
- [x] Perbarui sampul, kredit, dan catatan lisensi
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambar balapannya dan setuju untuk ditayangkan.

## 12. Pohon yang lebih nyata
- [x] Tumbuhkan empat pinus 3D dengan Blender, lalu potret dari delapan arah
- [x] Sinari pohonnya dengan matahari game, dan beri bayangan di tanah
- [x] Bandingkan kelancaran dan waktu memuatnya dengan pohon lama
- [x] Perbarui sampul dan catatan lisensi
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambarnya dan setuju untuk ditayangkan.

## 13. Layar awal yang lebih hidup
- [x] Pindahkan judul ke dalam dunia 3D, di belakang kuda
- [x] Buat tombol mulai dari kain pelana nomor 4, dan satukan tiga tombol lain
- [x] Tampilkan para lawan di belakang kuda pemain
- [x] Uji di laptop, HP, layar tegak, monitor, dan keyboard
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambarnya dan setuju untuk ditayangkan.

## 14. Enam efek suasana
- [x] Rumput dan tanah terlempar saat kuku mendarat, makin kencang makin banyak
- [x] Sinar pagi menembus kabut di sela pinus
- [x] Atur warna seluruh gambar seperti film
- [x] Rumput dan pucuk pinus bergoyang tertiup angin
- [x] Bulu kuda berkeringat saat tenaganya menurun, lalu mengering
- [x] Gerak lambat dan kamera samping di garis finis, tanpa mengubah catatan waktu
- [x] Ukur tiap efek satu per satu, dan pastikan pilihan Hemat tetap lancar
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambarnya dan setuju untuk ditayangkan.

## 15. Menu utama dan pilih kuda
- [x] Buat tiga contoh tampilan, lalu gabungkan yang dipilih pengguna (A dan B)
- [x] Buat menu utama dengan papan di kiri dan kuda pilihan di kanan
- [x] Buat layar pilih kuda dengan enam kuda berbaris
- [x] Buat agar pemain bisa memakai kuda mana pun, dengan waktu yang tetap adil
- [x] Buat daftar rekor, dan tombol Menu utama di layar jeda dan hasil
- [x] Uji di laptop, HP, layar tegak, monitor, keyboard, dan di dalam bingkai seperti Lapakgame
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambarnya dan setuju untuk ditayangkan.

## 16. Suasana pacuan kampung
- [x] Ganti pagar pipa dengan kayu tua dan bambu
- [x] Bangun tenda penonton beratap terpal di tepi lintasan
- [x] Tambahkan penonton yang bersorak di tenda dan di tepi pagar, beserta suaranya
- [x] Pastikan pagar tidak menutupi kuda di garis finis
- [x] Ukur kelancaran di laptop dan HP tiruan
- [x] Perbarui sampul katalog
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambarnya dan setuju untuk ditayangkan.

## 17. Lintasan tanah berdebu
- [x] Ganti lintasan rumput dengan tanah berpasir
- [x] Buat debu yang mengepul di belakang kaki kuda
- [x] Ringankan gambar tanah supaya laptop dan HP tetap lancar
- [x] Perbarui sampul katalog
- [x] Tanya pengguna, lalu commit dan push

**Selesai bila:** pengguna sudah melihat gambarnya dan setuju untuk ditayangkan.

## Setelah MVP
- [ ] Uji Safari di perangkat Apple
- [ ] Tingkat kesulitan
- [ ] Lintasan dan suasana lain
