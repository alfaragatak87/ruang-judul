# Konteks kerja prototipe Ruang Judul (per 21 Des 2026)

Catatan serah terima agar sesi berikutnya tidak perlu dijelaskan ulang. Baca ini dulu, lalu `docs/arsitektur.md`.

## Proyek

- Mata kuliah Manajemen Proyek TI (dosen Pak Yafi), ITB Widya Gama Lumajang, Kelompok 3: aplikasi pendaftaran judul skripsi.
- Folder dasar: folder `UTS/` (akar repo ini; di laptop pengguna ada di folder kuliah MPTI).
- Sumber alur: `UTS/flowchart-revisi-observasi.mmd` (189 kotak, 349 garis, 195 cabang keputusan). Label `NODE|label` di kode wajib sama persis dengan flowchart.
- Viewer flowchart: `UTS/flowchart-revisi-viewer.html`, dibuat oleh `UTS/tools/viewer/buat.js` (jalankan dari PowerShell/CMD: `node tools/viewer/buat.js` di folder UTS; kotak baru wajib didaftarkan di `tools/viewer/halaman.json`).
- Naskah presentasi 4 jalur: `UTS/naskah-demo.md`. File impor contoh: `prototipe/assets/demo/impor-akun.xlsx`.
- Jangan ubah: dokumen asli dosen, `UTS/FINAL/demo/` (prototipe UTS lama).

## Cara menjalankan dan menguji

- Server: launch config `prototipe` (port 3918, melayani folder UTS). Buka `http://localhost:3918/prototipe/index.html`, tekan Ctrl+F5.
- Setiap ubah CSS/JS naikkan `?v=` di `index.html` (sekarang **v=79**).
- Tes core: `node tests/core.test.js` → **56 lulus**.
- Uji UI: buka `index.html?walk=1` → **20/20**, jejak sama dengan `tests/trace-ui.json`.
- Cakupan: `node tests/cek-cakupan.js` → **195/195, belum 0**.
- Audit jarak: muat `tests/audit-jarak.js` di console lalu `await AUDIT.run()` di lebar 375, 768, 1366. Terakhir: HP 375 px 179 layar + 8 layar autentikasi bersih; tablet layar autentikasi bersih.
- Demo halaman galat: `index.html?galat=404` (juga 400, 401, 403, 500).
- Akun demo (sandi `demo1234`): `2301` Alya (mahasiswa), `0703` Dina dan `0702` Bima (dosen), `0701` Dr. Ratna (prodi + dosen), `admin`, `2305` Bayu (wajib ganti sandi), `2501` Fajar (Akuntansi, periode tutup).

## Keputusan pengguna (jangan ditanyakan ulang)

1. Empat peran: Mahasiswa, Dosen Pembimbing, Prodi, Admin (super user).
2. Mahasiswa **tidak bisa membatalkan bidang**. Wajib baca deskripsi bidang dan centang pernyataan yakin. Prodi tetap bisa melepas lewat menu Pengajuan tidak aktif.
3. **Periode pengajuan per prodi**, diatur Prodi (riset: kalender dari kampus, prodi menjalankan). Di luar periode: pilih bidang dan kirim judul baru ditutup; revisi dan proses berjalan tetap lanjut.
4. Dosen tidak asal ACC: **checklist 3 poin + catatan wajib** sebelum ACC; prodi melihat **rekap respons dosen**. **Tanpa** batas waktu (SLA).
5. Pesan: staf (dosen, prodi, admin) bebas; mahasiswa ke P1/P2, prodinya, dan **teman mahasiswa** (semua prodi) yang ditambah lewat **NIM + permintaan pertemanan** (terima/tolak, bisa hapus teman; core/teman.js). Edit pesan 15 menit, hapus untuk saya / untuk semua (60 jam), tekan lama di HP. Lampiran: foto dikecilkan (maks 1024 px) dan PDF/Word maks 1 MB. Sentuhan WhatsApp (21 Des): centang ✓/✓✓/✓✓ biru, balas pesan (menu atau geser kanan di HP), salin, reaksi 5 emoji, "sedang mengetik…", notifikasi pesan masuk di layar lain, pembatas "N pesan belum dibaca", tombol ↓, gelembung berkelompok dengan ekor, kotak ketik membesar. Tampilan dua panel ala chat desktop (daftar kiri, obrolan kanan; HP satu panel): cari, chip Semua/Belum dibaca/Disematkan/Kontak, sematkan maks 3, tandai dibaca, pratinjau centang/draf/mengetik. Tidak dibuat: pesan suara, teruskan, bintang.
6. Status aktif (titik hijau, aktif 5 menit terakhir): hanya kontak relevan; **tanpa** fitur sembunyikan status.
7. Profil: data kampus (NIM, nama, prodi, angkatan, email kampus) dari admin, tidak bisa diubah pengguna; kontak (no HP, email pribadi) diisi sendiri, dengan pengingat "Lengkapi" di dashboard.
8. Semua simpan, batal, unggah, ganti foto, keluar, dan reset demo pakai dialog **"Yakin ...?"** (`data-confirm`).
9. Font: **jangan generik** → Bricolage Grotesque (judul dan angka, OFL, `assets/fonts/`) + Plus Jakarta Sans (isi).
10. Tampilan HP: tombol ☰ di kiri atas, tombol ← kembali di semua layar selain beranda, menu terkunci bergembok, scrollbar disembunyikan, ringkas (font isi 14 px, input 16 px, file `css/hp.css`).
11. Cincin persen progres **dihapus** (21 Des, dobel dengan stepper). Kartu status memakai label "3/7 tahap" + stepper bercentang (tahap: Pilih bidang, Plotting P1, Kirim judul, ACC P1, ACC judul (prodi), P2 + ACC plotting, SK terbit; P2 tidak ikut ACC judul); di HP ditambah baris "Sekarang / berikutnya".
12. Admin punya halaman Statistik data (mahasiswa, dosen, judul per prodi; mahasiswa per angkatan; judul per bidang).
13. Halaman galat 400/401/403/404/500: bahasa sederhana, kode kecil di bawah, selalu ada langkah berikutnya.
14. Pesan, status aktif, statistik, galat, Pengaturan, Bantuan = fitur pendukung di luar flowchart (tanpa `data-edge`).
15. Dashboard mahasiswa: sapaan cukup "Selamat …, Nama" (tanpa avatar dan NIM, sudah ada di topbar). Pengingat "Lengkapi nomor HP" punya tombol X; tertutup untuk sesi itu saja dan muncul lagi tiap login sampai nomor HP diisi.
16. Pantau status dibedakan dari dashboard: tanpa kartu status besar; isinya rincian (status + tahap), P1/P2, revisi, unduh SK, riwayat, notifikasi.
17. Ambang Jaccard **tetap diatur Prodi** (pengguna sempat bertanya apakah Admin; dijelaskan: urusan akademik per prodi, Admin super user teknis).
18. Lupa sandi pakai **kode verifikasi 6 digit** (kolom kode 6 kotak, kirim ulang dengan jeda 30 detik, hubungi admin; email ditampilkan di panel "Kotak masuk (simulasi)" di bawah form, dengan tombol Pakai kode ini) ke email kampus atau email pribadi terverifikasi. Email pribadi wajib diverifikasi dengan kode (ada kirim ulang). Admin melihat siapa yang butuh bantuan sandi di Kelola akun dan bisa reset.
19. Kelola akun: langsung tampil semua akun dalam kartu 3 kolom (HP 1 kolom), cari + saring prodi/peran/status, aksi per akun. "Hapus" = **nonaktifkan** (sesuai flowchart, riwayat tetap utuh).
20. Pantau semua proses: cari + saring prodi dan status. Kartu angka dashboard admin bisa diklik. Tombol "Kembali" bawah layar dihapus bila sudah ada ← di topbar (termasuk menu impor). Jenis impor disusun menurun. Uji sebagai peran lain jadi kartu 3 kolom. Dosen dan kuota: ganti prodi langsung berganti (tanpa tombol Tampilkan).
23. SK terbit = tahap selesai: kartu SK diberi tanda **Selesai** dan kalimat "Semua tahap pengajuan sudah selesai"; status di rincian hijau "SK terbit · Selesai". SK terbaru disorot dan berkilau **sekali** tiap layar dibuka (bukan berulang).
28. **Atur pertemuan** di chat (ikon kalender): topik, tanggal, jam, tatap muka/online + tempat/tautan; penerima Terima/Tolak, pengirim bisa batal saat menunggu, salah satu pihak bisa batal setelah diterima; pertemuan terdekat yang diterima tersemat di atas obrolan; notifikasi ke lawan bicara (core/temu.js, ui/pesan-temu.js). Latar obrolan bermotif doodle kampus buatan sendiri (bukan motif WA).
27. **Kontak utama** otomatis tersemat di atas daftar obrolan dan tidak bisa dilepas: mahasiswa = P1, P2, akun Prodi prodinya (label digabung bila satu orang punya dua peran, mis. "Pembimbing 2 · Prodi"); dosen = Prodi prodinya + mahasiswa bimbingan. Tidak memakai jatah sematan (maks 3).
26. Info kontak (ketuk kepala obrolan): NIM, peran, prodi, **kelas** (data kampus dari admin), **semester** (otomatis dari angkatan, tahun ajaran mulai Agustus), angkatan, email kampus. Kelas dan semester juga tampil di daftar kontak, Pengaturan, dan Kelola akun.
24. **Ingat saya 30 hari** (centang di login, bawaan mati, peringatan komputer bersama). Sesi batal bila lewat 30 hari, akun dinonaktifkan, peran dicabut, kata sandi diganti/direset (`sessionVer`), atau keluar. Flowchart: `S_REMEMBER` setelah buka aplikasi.
25. **Notifikasi perangkat** (laptop/HP) lewat Notification API + `sw.js`, dinyalakan sendiri di Pengaturan > Notifikasi. Hanya selama aplikasi terbuka di salah satu tab (tanpa server push; aplikasi Android sungguhan pakai FCM). Butuh https/localhost. Notifikasi chat di dalam aplikasi tetap ada (kotak kanan atas + angka di ikon chat).
21. Tip "?" muncul di kanan tombol dengan geser halus (di HP pindah ke bawah bila kanan tidak muat).
22. Animasi memuat: layar pembuka saat aplikasi dibuka, kerangka singkat (±0,3 dtk) tiap pindah halaman, penanda proses saat baca Excel/kecilkan foto, banner saat internet putus/tersambung. Mati di uji UI dan audit.

## Preferensi pengguna

- Bahasa Indonesia santai, jawaban pendek. Gunakan skill yang tersedia (ui-ux-pro-max, antislop-ui/-layoutmobile/-copywriting/-code) secara maksimal untuk kerja UI.
- **Sangat peduli jarak dan tampilan HP yang ringkas**; selalu cek ulang jarak di semua halaman (termasuk login) setelah mengubah tampilan, pakai `tests/audit-jarak.js`.
- Sering mengirim permintaan baru di tengah pekerjaan; catat dan kerjakan berurutan.
- Bila maksud ambigu, tanya dengan pilihan (AskUserQuestion), sertakan rekomendasi.

## Struktur kode singkat

- `js/core/` aturan bisnis tanpa DOM: base (konstanta, `periodeOf`, `SCHEMA=6`), auth, mhs (pilih bidang, `startJudul`), dosen (`ACC_CHECKS`, `reviewStats`), prodi, master (`saveMaster` + periode, `saveContact`), impor, pesan (`canChat`, `canSeeStatus`, `presence`, edit/hapus/lampiran).
- `js/ui/` layar: dash (4 dashboard), status (kartu status, stepper, periode, linimasa), ilustrasi (SVG), rayakan (confetti sekali per pengajuan), pesan + pesan-aksi, statistik, galat, profil, nav (menu + gembok), dll.
- `js/app.js`: state localStorage `judul-v3`, sesi, riwayat (tombol Back), `App.authOk` (anti Back setelah keluar), `App.view` (galat 400/404/500), konfirmasi umum, sinkron antartab (event `storage`).
- CSS: tokens, layout, components, pages, dash, pesan, hp (terakhir).

## Belum dikerjakan / bisa ditanyakan nanti

- Audit jarak laptop 1366 px belum diulang setelah perubahan terakhir (hanya jarak judul "Masuk" yang berubah di laptop).
- Arti poin observasi dosen nomor 10 (menu Admin "Uji sebagai peran lain") belum pasti; menu masih dipertahankan.
- Data tersimpan di browser (prototipe tanpa server); status aktif dan pesan nyata terlihat bila dua tab dibuka dengan akun berbeda.
