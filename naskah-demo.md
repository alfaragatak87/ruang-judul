# Naskah demo prototipe Ruang Judul

Panduan presentasi 4 jalur (Mahasiswa, Dosen Pembimbing, Prodi, Admin), dari login sampai selesai.
Semua langkah sudah dijalankan dari data awal dan urutannya dicocokkan dengan `flowchart-revisi-observasi.mmd`:
163 langkah, 94 cabang keputusan, semuanya urut sesuai panah flowchart (dicek 20 Des 2026).

Sandi semua akun: `demo1234`.

## Persiapan (sebelum maju)

1. Jalankan server di folder `UTS`: `python -m http.server 3918`
2. Buka `http://localhost:3918/prototipe/index.html`, lalu tekan **Ctrl+F5** agar memakai versi terbaru.
3. Di halaman login buka **Akun demo** → **Reset data demo**. Angka di naskah ini berlaku dari data awal.
4. Siapkan file `prototipe/assets/demo/impor-akun.xlsx` untuk jalur Admin.
5. Aturan kecil: setelah menyimpan, tekan **Kembali** (bukan menu samping), lalu **Keluar** lewat foto profil di kanan atas.
   Menu samping hanya jalan pintas; flowchart selalu lewat Kembali → Dashboard → menu.

## Peta jalur

| Jalur | Akun | Mulai | Selesai |
|---|---|---|---|
| Mahasiswa | `2301` Alya Putri | Belum punya bidang | SK terbit dan diunduh (bagian 1, 3, 6, lalu penutup) |
| Dosen Pembimbing | `0703` Dina (ACC), `0702` Bima (jalur lengkap) | Login | Usul perubahan judul terkirim |
| Prodi | `0701` Dr. Ratna, pilih peran **Prodi** | Login | Plotting, ACC, SK, kuota, arsip |
| Admin | `admin` | Login | Akun, impor, bidang, dosen |

Urutan presentasi: **1 → 2 → 3 → 4 → 5 → 6** (cerita Alya dari nol sampai SK), lalu **Dosen lengkap → Prodi lengkap → Penutup Mahasiswa → Admin**.

---

## Bagian 1. Mahasiswa memilih bidang (Alya, `2301`)

1. Login: klik **Akun demo** → **Alya Putri** → **Masuk**.
2. Dashboard: kartu status berilustrasi "Mulai dari memilih bidang" dengan label "0/7 tahap" dan stepper 7 tahap, dan kartu **Periode pengajuan** (hitung mundur hari menuju tutup).
   Di menu, **Judul** bergembok karena baru terbuka setelah P1 ditetapkan. Klik tanda **?** untuk penjelasan singkat.
3. Klik **Pilih bidang**. Tunjukkan kartu bidang beserta deskripsi dan meter kuota: Rekayasa Perangkat Lunak *sisa 3*, Internet of Things *penuh* (tidak bisa dipilih).
4. Pilih **Rekayasa Perangkat Lunak**, lalu coba **Ya, pilih bidang** tanpa mencentang: muncul pesan wajib centang.
   Centang "Saya sudah membaca deskripsinya dan yakin..." → **Ya, pilih bidang**.
   Jelaskan: bidang tidak bisa dibatalkan sendiri, jadi mahasiswa wajib yakin dulu.
5. Halaman Status: ilustrasi jam pasir "Menunggu prodi menetapkan pembimbing" dan linimasa riwayat. Menu **Bidang** sekarang bergembok.
6. Foto profil (kanan atas) → **Keluar**.

Cabang flowchart: `M_MENU|Pilih bidang > S_HAS_BIDANG|Tidak > S_ANY_QUOTA|Ya > M_BIDANG_CONF|Ya > S_BIDANG|Ya > M_STATE`

## Bagian 2. Prodi menetapkan Pembimbing 1 (Dr. Ratna, `0701`)

1. Login `0701`. Akun ini punya 2 peran, jadi muncul **Pilih peran** → pilih **Prodi**.
2. Dashboard: 6 kotak antrean. Plotting P1 berisi 2 mahasiswa (Rina dan Alya).
3. **Plotting P1** → **Buka** pada Alya Putri.
4. Tunjukkan daftar dosen bidang RPL beserta sisa kuotanya. Pilih **Dina Puspita (sisa 2)** → **Ya, tetapkan**.
5. Tekan **Kembali** ke dashboard.
6. **Pengajuan tidak aktif**: Dimas Saputra tanpa kemajuan sejak 40 hari lalu → **Kirim pengingat**.
7. **Kembali** → **Keluar**.

Cabang: `P_QP1_ACT|Buka > S_DOSEN_AVAIL|Ya > P_P1_CONF|Ya > S_P1_QUOTA|Ya > P_INACT_ACT|Kirim pengingat`

## Bagian 3. Mahasiswa mengajukan judul (Alya)

1. Login Alya. Lonceng notifikasi: "Pembimbing 1 Anda: Dina Puspita".
2. Dashboard: "Saatnya ajukan judul" → **Ajukan judul**.
3. Judul: `Sistem Informasi Absensi Pegawai Berbasis Web pada Puskesmas`
   Deskripsi: `Pencatatan kehadiran pegawai puskesmas.`
4. **Cek kemiripan** → hasil **78%** (ambang 70%), kartu kuning. Jelaskan: ini peringatan Jaccard terhadap arsip prodi, bukan penolakan.
5. Ganti judul: `Sistem Absensi Pegawai Puskesmas Berbasis Pengenalan Wajah Menggunakan Flutter` → **Cek kemiripan** → **42%**, aman.
6. **Kirim** → **Ya**. Status: "Menunggu ACC P1".
7. **Keluar**.

Cabang: `M_MENU|Ajukan judul > S_CAN_SUBMIT|Ya > S_JLIMIT|Ya > S_JLIMIT|Tidak > M_CONFIRM|Ya`

## Bagian 4. Dosen P1 memberi ACC (Dina, `0703`)

1. Login `0703`. Dashboard: "Judul menunggu ACC Anda: 1".
2. **Judul masuk (sebagai P1)** → **Buka** pada Alya.
3. Tunjukkan judul, deskripsi, dan hasil Jaccard 42%.
4. **Setujui judul** → muncul form ACC. Jelaskan: agar dosen tidak asal setuju, 3 poin checklist wajib dicentang dan catatan wajib diisi.
   Centang ketiga poin, catatan: `Judul jelas. Perhatikan batasan data wajah yang dipakai.` → **Ya, setujui**.
5. **Kembali** → **Keluar**.

Cabang: `D_QUEUE_ACT|Buka > D_DEC|Setujui judul > D_CONF_ACC|Ya > S_ALREADY_APP|Tidak`

## Bagian 5. Prodi ACC judul, tetapkan P2, terbitkan SK (Dr. Ratna, peran Prodi)

1. Login `0701` → **Prodi**.
2. **ACC judul** → **Buka** pada Alya → **ACC judul** → **Ya**.
3. Aplikasi langsung membuka "Tetapkan P2". Dina tidak muncul karena P2 harus berbeda dari P1. Pilih **Dr. Bima Santoso (sisa 2)** → **Ya, plotting sesuai** → **Ya**.
4. Halaman SK menunggu terbit: tunjukkan draf SK otomatis → **Ya, terbitkan**. Nomor SK: **002/SK-PJ/INF/2026**.
5. **Keluar**.

Cabang: `P_FINAL_DEC|ACC judul > P_FCONF_ACC|Ya > S_DOSEN2_AVAIL|Ya > P_PLOT_DEC|Ya > P_CONF_PLOT|Ya > S_P2_OK|Ya > P_SK_DEC|Ya`

## Bagian 6. Mahasiswa mengunduh SK (Alya)

1. Login Alya. Muncul kartu ucapan **Selamat, Alya Putri!** dengan confetti (sekali saja per pengajuan) → **Lihat SK**.
2. Halaman status: rincian pengajuan (status, tahap 7 dari 7, P1/P2), linimasa lengkap (termasuk catatan ACC dari Dina), kartu SK → **Unduh PDF**.
3. **Keluar**. Jalur Mahasiswa dari nol sampai SK selesai.

Cabang: `M_MENU|Pantau status > M_STATE|SK terbit`

---

## Jalur Dosen lengkap (Dr. Bima, `0702`)

1. Login `0702`. Dashboard 4 kartu: judul menunggu ACC 1, bimbingan 2, sisa kuota 1 dari 3, bisa diusulkan ubah judul 1.
2. **Judul masuk (sebagai P1)** → **Buka** pada Dimas Saputra → **Minta revisi**.
3. Catatan: `Perjelas batasan masalah dan metode pengujian.` → **Ya, minta revisi**. Mahasiswa diberi tahu.
4. **Kembali** → **Mahasiswa bimbingan**: Dimas (sebagai P1) dan Alya (sebagai P2).
5. **Usul perubahan judul** → **Pilih** Alya.
6. Judul baru: `Sistem Absensi Pegawai Puskesmas dengan Pengenalan Wajah dan Lokasi GPS Berbasis Flutter`
   Alasan: `Ditambah validasi lokasi agar absensi tidak bisa dititipkan.`
7. **Cek kemiripan** (33%) → **Kirim** → **Ya**.
8. Ikon **pesan** (sebelah lonceng): buka percakapan dengan Dina Puspita. Titik hijau berarti aktif dalam 5 menit terakhir.
   Tulis `Terima kasih, Bu. Saya tunggu.` lalu tekan Enter.
9. **Keluar**.

Cabang: `D_DEC|Minta revisi > D_CONF_REV|Ya > D_MENU|Mahasiswa bimbingan > D_MENU|Usul perubahan judul > D_CH_ACT|Kirim > D_CHANGE_CONF|Ya`

## Jalur Prodi lengkap (Dr. Ratna, peran Prodi)

1. Login `0701` → **Prodi**.
2. **Perubahan judul** → **Buka** usulan dari Bima → **Setujui perubahan** → **Ya**.
   Pesan: "SK versi 2 terbit, nomor tetap". Jelaskan: nomor SK tidak berubah, hanya versinya.
3. **Kembali** → **Plotting P1** → **Buka** pada Rina Marlina → pilih **Dina Puspita (sisa 1)** → **Ya, tetapkan** → **Kembali**.
4. **Bidang, dosen, kuota, ambang**: ubah kuota Machine Learning dari 3 ke **4** → **Ya, simpan**.
   Jelaskan: kuota tidak bisa diturunkan di bawah jumlah yang sedang dipakai.
5. **Arsip judul lama**: judul `Aplikasi Pemesanan Tiket Wisata Berbasis Android`, tahun `2022`, bidang Rekayasa Perangkat Lunak → **Simpan** → **Selesai / batal**.
6. Dashboard bagian bawah: **Respons dosen**. Tunjukkan Dr. Bima dengan judul menunggu terlama 40 hari (Dimas) dan rata-rata lama keputusan tiap dosen.
7. (Opsional) **Bidang, dosen, kuota, ambang** bagian **Periode pengajuan**: nama, tanggal buka, tanggal tutup.
8. **Keluar**.

Cabang: `P_CHANGE_DEC|Ya > P_CHANGE_CONF|Ya > S_SK_EXISTS|Ya > S_P1_QUOTA|Ya > P_MASTER_CONF|Ya > S_PKUOTA_OK|Ya > P_ARCH_ACT|Simpan > S_ARCH_DUP|Tidak`

## Penutup Mahasiswa (Alya, opsional)

1. Login Alya → **Pantau status**: ada SK versi 1 (lama) dan versi 2 dengan judul baru, nomor tetap 002/SK-PJ/INF/2026.
2. **Keluar**.

## Jalur Admin (`admin`)

1. Login `admin`. Dashboard: jumlah akun, prodi, pengajuan aktif, judul di database, batang **Pengajuan per tahap**, dan kartu **Akun aktif sekarang**.
2. **Pantau semua proses**: tabel semua pengajuan lintas prodi.
3. **Kelola akun** → isi nomor `2309`, nama `Intan Permata`, email `intan@kampus.test`, prodi Informatika, centang **Mahasiswa** → **Ya, simpan**.
   Dialog menampilkan kata sandi sementara; akun wajib ganti sandi saat login pertama → **Selesai**.
4. **Impor data Excel** → **Akun mahasiswa dan dosen** → (boleh tunjukkan **Unduh template**) → **Unggah file** → pilih `impor-akun.xlsx` → **Periksa file**.
5. Pratinjau: 3 baris valid, 2 bermasalah ("Nomor induk sudah terdaftar", "Email tidak valid") → **Simpan baris valid** → **Ya**.
   Ringkasan: 3 tersimpan, 2 dilewati, plus kata sandi sementara akun baru → **Selesai**.
6. **Data prodi, bidang, kuota** → **Buka** Informatika → **Tambah bidang**: `Data Science`, kuota `3` → **Simpan** → **Kembali**.
7. **Dosen dan kuota bimbingan** → **Atur** pada Hana Safitri (dosen hasil impor) → centang **Data Science**, kuota `3` → **Simpan** → **Kembali**.
8. **Uji sebagai peran lain**: tunjukkan daftar akun. Tombol peran membuka jendela baru bertanda MODE UJI (opsional).
9. **Kembali** → **Keluar**.

Cabang: `A_USERS_CONF|Ya > A_IMP_MENU|Unggah file > S_IMP_FORMAT|Ya > S_IMP_ANY|Ya > A_IMP_CONF|Ya > S_BIDANG_VALID|Ya > S_DOSEN_VALID|Ya`

---

## Tambahan singkat (opsional)

- **Periode ditutup**: login `2501` Fajar (Akuntansi). Kartu status menampilkan "Periode pengajuan sudah ditutup" dan menu Bidang bergembok.
- **Status aktif langsung**: buka dua tab, login akun berbeda (misalnya Bima dan Dina). Titik hijau dan pesan baru muncul di tab lain tanpa memuat ulang.
- **Tampilan HP**: tombol ☰ di kiri atas membuka semua menu, tombol ← kembali ke halaman sebelumnya.
- **Konfirmasi**: setiap simpan, batal, unggah, dan keluar menampilkan dialog "Yakin ...?" lebih dulu.
- **Pesan seperti WhatsApp**: tekan lama (HP) atau tombol ⋯ (laptop) pada pesan untuk edit (15 menit) atau hapus. Ikon klip untuk kirim foto atau PDF/Word maks 1 MB.
- **Profil**: Pengaturan → Kontak. Data kampus hanya bisa diubah admin; nomor HP dan email pribadi diisi sendiri. Bila belum lengkap muncul pengingat di dashboard.
- **Statistik admin**: menu Statistik data menampilkan jumlah mahasiswa, dosen, dan judul per prodi, mahasiswa per angkatan, serta judul per bidang.
- **Halaman galat**: buka `index.html?galat=404` (juga 400, 401, 403, 500) untuk menunjukkan halaman error.

## Kalau ada masalah saat demo

- Tampilan aneh atau tombol tidak sesuai naskah: tekan **Ctrl+F5**.
- Data sudah terpakai dari latihan sebelumnya: halaman login → **Akun demo** → **Reset data demo**, lalu ulang dari Bagian 1.
- Jalur Dosen lengkap dan Prodi lengkap memakai hasil Bagian 1–6, jadi jangan dijalankan sebelum cerita Alya selesai.
