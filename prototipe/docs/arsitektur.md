# Arsitektur Ruang Judul v3

Panduan singkat untuk developer yang baru membuka kode ini.

## Struktur folder

```
prototipe/
├── index.html          kerangka halaman + urutan script
├── sw.js               service worker minimal: tampilkan notifikasi perangkat dan buka aplikasi saat diketuk
├── css/
│   ├── tokens.css      warna, jarak (kelipatan 8), radius, bayangan, durasi animasi
│   ├── layout.css      sidebar, topbar, tab bar, ukuran layar (laptop, <= 900 px, <= 600 px)
│   ├── components.css  kartu, tombol, form, tabel, dialog, toast, tombol "?"
│   ├── pages.css       login, dashboard, pengaturan, bantuan
│   ├── dash.css        kartu status berilustrasi, stepper tahap, meter, periode, linimasa, perayaan, tampilan HP ringkas
│   ├── pesan.css       pesan, titik status aktif, akun aktif, rekap respons dosen, form ACC
│   ├── kelola.css      bar saring, kartu akun 3 kolom, kotak bantuan sandi, daftar pilihan menurun
│   ├── muat.css        layar pembuka, kerangka halaman, penanda proses, banner koneksi
│   └── hp.css          tipografi dan kerapatan khusus HP (dimuat paling akhir)
├── assets/fonts/       Bricolage Grotesque (judul dan angka, lisensi OFL di folder ini)
├── assets/demo/        impor-akun.xlsx: contoh file impor untuk demo (3 baris valid, 2 bermasalah)
├── js/
│   ├── core/           aturan bisnis, tanpa DOM, bisa diuji di Node
│   │   ├── base.js     konstanta, trace, Jaccard, hitung kuota, notifikasi
│   │   ├── auth.js     login, ganti sandi, pilih peran, lupa sandi (kode 6 digit), bantuan sandi untuk admin, verifikasi email pribadi
│   │   ├── mhs.js      pilih bidang (tanpa batal), gerbang periode, cek kemiripan, kirim/revisi judul
│   │   ├── dosen.js    ACC P1 (checklist + catatan wajib), revisi, bimbingan, usul ubah judul, rekap respons
│   │   ├── prodi.js    plotting P1/P2, ACC judul, SK, perubahan judul
│   │   ├── master.js   pengaturan prodi, arsip, akun, bidang, dosen
│   │   ├── impor.js    baca dan simpan impor Excel
│   │   ├── pesan.js    pesan antar akun dan status aktif (siapa boleh menghubungi/melihat siapa)
│   │   ├── teman.js    pertemanan antar-mahasiswa: cari NIM, permintaan, terima/tolak, hapus teman
│   │   └── temu.js     undangan pertemuan di obrolan: ajak, terima/tolak, batal, pertemuan terdekat
│   ├── data/           data statis
│   │   ├── seed.js     data awal fiktif (prodi, akun uji, contoh pengajuan)
│   │   ├── arsip.js    350 judul lama untuk cek kemiripan
│   │   └── bantuan.js  teks tombol "?" dan FAQ
│   ├── ui/             tampilan
│   │   ├── common.js   komponen dasar: tombol, kartu, form, dialog, toast
│   │   ├── saring.js   bar cari + saring (prodi, peran, status) untuk daftar
│   │   ├── akun.js     Kelola akun: kartu semua akun, aksi per akun, bantuan kata sandi
│   │   ├── surel.js    panel Kotak masuk (simulasi) berisi email kode, kolom kode 6 kotak (UI.otp)
│   │   ├── muat.js     animasi memuat (dimuat setelah app.js, membungkus App.go), banner koneksi
│   │   ├── icons.js    ikon SVG dan avatar
│   │   ├── ilustrasi.js ilustrasi SVG keadaan (menunggu, revisi, disetujui, SK, kosong)
│   │   ├── status.js   kartu status mahasiswa, stepper, meter, kartu periode, linimasa, pembimbing
│   │   ├── rayakan.js  kartu ucapan + confetti saat judul disetujui dan SK terbit (sekali per pengajuan)
│   │   ├── pesan-temu.js form undangan pertemuan, kartu undangan, bilah pertemuan tersemat
│   │   ├── pesan-teman.js permintaan pertemanan, tambah teman lewat NIM, info kontak
│   │   ├── pesan-daftar.js panel daftar obrolan: cari, chip saring, sematkan, panel kosong (laptop)
│   │   ├── pesan.js    layar Pesan dan ruang obrolan, titik status aktif
│   │   ├── pesan-aksi.js menu pesan (tekan lama): reaksi, balas, salin, edit, hapus; lampiran foto/dokumen
│   │   ├── notif-perangkat.js notifikasi sistem laptop/HP (Notification API + sw.js), saklar di Pengaturan
│   │   ├── pesan-live.js sedang mengetik, notifikasi pesan masuk, geser untuk balas (dimuat setelah app.js)
│   │   ├── statistik.js statistik data untuk admin (per prodi, angkatan, bidang)
│   │   ├── galat.js    halaman galat 400/401/403/404/500 (demo: index.html?galat=404)
│   │   ├── nav.js      menu sidebar dan tab bar bawah per peran
│   │   ├── bantuan.js  tombol "?" dan halaman Bantuan
│   │   ├── dash.js     dashboard 4 peran
│   │   ├── auth.js, mhs.js, dosen.js, prodi-alur.js, prodi-kelola.js, admin.js, impor.js, profil.js
│   └── app.js          state, sesi, navigasi, render, penanganan klik
├── tests/              tes core, uji UI otomatis, cek cakupan flowchart
└── docs/               dokumen ini
```

Aturan pembagian: logika di `core/`, teks di `data/`, HTML di `ui/`. Layar tidak boleh mengubah state langsung; selalu lewat fungsi `Core`.

## Aturan bisnis penting (revisi 21 Des 2026)

- Mahasiswa **tidak bisa membatalkan bidang**. Halaman Pilih bidang menampilkan deskripsi tiap bidang dan wajib mencentang pernyataan yakin. Prodi tetap bisa melepas lewat Pengajuan tidak aktif.
- **Periode pengajuan per prodi** (`prodi.periode`, diatur di Data prodi). Di luar periode, pilih bidang dan kirim judul baru ditolak (`S_PERIODE`, `S_PERIODE_JUDUL`); revisi dan proses berjalan tetap lanjut. Keadaan periode: `Core.periodeOf`.
- **ACC P1** wajib mencentang `Core.ACC_CHECKS` dan mengisi catatan. Setiap keputusan P1 dicatat di `state.reviews` untuk rekap prodi (`Core.reviewStats`).
- **Lupa kata sandi** pakai kode 6 digit (berlaku 10 menit) ke email kampus atau email pribadi yang sudah diverifikasi; bisa kirim ulang kode (jeda 30 detik, `UI.resendBtn`) atau hubungi admin (`Core.forgot`, `verifyResetCode`, `helpRequest`). Admin melihat daftar `Core.pwHelpList` (minta kode, minta bantuan, terkunci) di Kelola akun. Email pribadi hanya tersimpan setelah kodenya benar (`Core.sendEmailCode`, `verifyEmail`). Prototipe menampilkan email itu di panel Kotak masuk (simulasi), `js/ui/surel.js`.
- **Kelola akun**: semua akun tampil sebagai kartu; aksi Ubah, Reset sandi, Nonaktifkan/Aktifkan. Akun tidak dihapus permanen agar riwayat tetap utuh.
- Tombol "Kembali" yang merupakan cabang flowchart (`A_BIDANG_ACT`, `A_DOSEN_ACT`, `A_IMP_TYPE`, `A_IMP_MENU`) ada di topbar: layar mengembalikan `backEdge`, tombol ← membawa `data-edge` itu.
- **Pesan**: staf (dosen, prodi, admin) bebas; mahasiswa hanya ke P1/P2 dan prodinya (`Core.canChat`). **Status aktif** = aktivitas 5 menit terakhir, hanya terlihat kontak relevan (`Core.canSeeStatus`). Tanpa server: tersimpan di localStorage, tab lain diperbarui lewat event `storage`.
- Ubah bentuk data → naikkan `Core.SCHEMA` (data lama di browser otomatis diganti data awal).
- Menu yang belum bisa dipakai tampil bergembok (`lock` di `ui/nav.js`) tetapi tetap bisa diketuk agar gerbang flowchart menampilkan alasannya.
- Tombol ber-`data-confirm` (opsi `confirm` di `UI.btn`/`UI.choices`) menampilkan dialog "Yakin ...?" dulu; cabang flowchart baru dicatat setelah Ya.
- Profil: data kampus (NIM, nama, prodi, angkatan, email kampus) hanya diubah admin; kontak (`Core.saveContact`) diisi pengguna.
- Topbar selalu punya tombol kembali kecuali di beranda (`UI.acts.back`: riwayat browser bila ada, selain itu layar induk).

## Alur satu klik

1. Tombol punya `data-act="namaAksi"` dan, bila itu cabang flowchart, `data-edge="NODE|label"`.
2. `app.js` menangkap klik, mencatat `data-edge` ke `Core.trace`, lalu memanggil `UI.acts[namaAksi]`.
3. Aksi memanggil fungsi `Core` (misal `Core.submitJudul`). Galat aturan dilempar sebagai `CoreError` dan tampil sebagai toast.
4. `App.save()` menyimpan state ke localStorage, lalu `App.go(layar)` merender layar baru.

## Menambah layar

```js
// di file ui/<peran>.js
UI.screens.P_CONTOH = (state, session, params) => ({
  title: 'Judul layar',
  back: 'P_DASH',                 // opsional: tombol Kembali di topbar
  body: UI.card('Isi', '...') + UI.choices('P_CONTOH_ACT', [
    { label: 'Kembali', act: 'go', data: { to: 'P_DASH' }, cls: 'ghost' },
    { label: 'Simpan', act: 'pSimpan', cls: 'primary' },
  ]),
});
UI.acts.pSimpan = () => { Core.fungsiBaru(App.state, App.session); App.go('P_DASH'); };
```

- Supaya muncul di menu: tambahkan item di `ui/nav.js` (isi `screens` agar menu aktif tersorot, `tab` agar muncul di tab bar HP).
- Supaya ada tombol "?": tambah teks di `data/bantuan.js` bagian `layar` (judul halaman) atau `aksi` (deretan tombol, kunci = node `UI.choices`).
- Isian form yang lepas di tingkat atas layar otomatis dibungkus kartu oleh `App.groupLoose` di `app.js`; tidak perlu menulis `UI.card` untuk form sederhana.
- Tombol yang bukan cabang flowchart: pakai `UI.btn(label, act)` tanpa `edge`, atau `UI.modal(null, ...)`.
- Layar yang datanya hilang atau tahapnya sudah lewat (mis. dibuka lewat tombol Back) cukup melempar `Core.fail(...)`; `App.view` menangkapnya dan kembali ke beranda peran.
- Setiap `App.go` dicatat ke riwayat browser. `p` disalin jadi objek biasa, jadi `data-*` tombol aman dipakai sebagai parameter.

## Keamanan sesi (prototipe)

- `ROLE_PICK` dan `CHANGE_PW` tanpa token hanya terbuka untuk akun yang baru lolos login di tab itu (`App.pending`) atau akun yang sedang masuk (`App.authOk`). Tombol Back setelah Keluar tidak bisa membuka akun.
- Sesi uji admin (`?uji=`) butuh tiket sekali pakai di localStorage `judul-v3-uji` yang ditulis `App.issueUji`, berlaku 1 menit. URL saja tidak cukup.
- `Core.need` menolak akun nonaktif; dosen nonaktif atau tanpa peran dosen tidak muncul sebagai calon pembimbing.

## Aturan yang tidak boleh dilanggar

- Label `NODE|label` harus sama persis dengan `../flowchart-revisi-observasi.mmd`. Bila berubah, jalankan ketiga uji.
- Kuota bidang dan dosen selalu dihitung dari pengajuan aktif (`Core.bidangUsed`, `Core.dosenUsed`), jangan disimpan.
- Urutan tombol: batal/kembali di kiri (HP: di bawah), aksi utama di kanan (HP: di atas). Aksi berbahaya pakai `cls: 'danger'`.
- Warna dan jarak hanya lewat variabel di `css/tokens.css`. `#3C949E` tidak untuk teks (kontras 3.55:1); pakai `--link` atau `--primary`.
- Efek glass hanya untuk lapisan yang melayang; kartu biasa tetap tanpa blur agar ringan di HP.
- Setelah mengubah CSS/JS, naikkan angka `?v=` di `index.html` agar browser tidak memakai versi lama.

## Pengujian

| Perintah | Isi |
|---|---|
| `node tests/core.test.js` | 30 tes aturan bisnis |
| buka `index.html?walk=1` | 18 skenario klik otomatis; hasil tampil sebagai toast |
| `node tests/cek-cakupan.js` | membandingkan cabang flowchart dengan cabang yang dilalui tes |
| `tests/audit-jarak.js` (di console browser, lihat komentar di file) | menjelajah semua layar 4 peran plus layar autentikasi (login, lupa/ganti sandi, pilih peran, selesai, galat) dan melaporkan jarak < 8 px, isi < 12 px dari tepi kartu, target sentuh < 40 px di HP, teks terpotong, konten meluber atau tertutup tab bar, serta hiasan `::before`/`::after` yang menutupi elemen tetangga. Jalankan di lebar 1366, 768, 375 |
