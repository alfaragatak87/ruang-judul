<div align="center">

<img src="prototipe/assets/ikon-192.png" width="88" alt="Logo Ruang Judul">

# Ruang Judul

**Dari pilih bidang sampai SK pembimbing, dalam satu alur.**

Prototipe aplikasi pendaftaran judul skripsi untuk empat peran: mahasiswa, dosen pembimbing, prodi, dan admin.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Tanpa framework](https://img.shields.io/badge/framework-tidak%20ada-058d97?style=flat-square)
![Tes core](https://img.shields.io/badge/tes%20core-56%20lulus-2E9E77?style=flat-square)
![Cakupan flowchart](https://img.shields.io/badge/cakupan%20flowchart-195%2F195-2E9E77?style=flat-square)
![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-058d97?style=flat-square)

<img src="screenshots/mahasiswa.png" alt="Dashboard mahasiswa: kartu status dengan 7 tahap pengajuan" width="900">

</div>

---

## Tentang proyek

Ruang Judul adalah proyek mata kuliah **Manajemen Proyek Teknologi Informasi** (Kelompok 3, ITB Widya Gama Lumajang).
Alurnya disusun dari observasi proses pengajuan judul di kampus, lalu dituangkan ke flowchart
([`flowchart-revisi-observasi.mmd`](flowchart-revisi-observasi.mmd)). Setiap tombol keputusan di aplikasi
memakai label yang sama persis dengan cabang di flowchart, dan tes otomatis memastikan **semua 195 cabang** benar-benar bisa dilalui.

> Ini prototipe: berjalan sepenuhnya di browser, data fiktif, tersimpan di `localStorage`. Belum ada server, jadi email dan notifikasi push hanya disimulasikan.

## Alur pengajuan

```mermaid
flowchart LR
    A([Mahasiswa pilih bidang]) --> B[Prodi tetapkan<br/>Pembimbing 1]
    B --> C[Mahasiswa kirim judul<br/>+ cek kemiripan Jaccard]
    C --> D{ACC P1?<br/>checklist + catatan}
    D -- revisi --> C
    D -- setuju --> E{ACC judul<br/>oleh prodi}
    E -- revisi --> C
    E -- tolak --> X([Kuota bidang dilepas])
    E -- setuju --> F[Prodi tetapkan P2<br/>+ ACC plotting]
    F --> G([SK pembimbing terbit])
```

## Tampilan

<table>
  <tr>
    <td width="50%"><img src="screenshots/login.png" alt="Halaman masuk"><br><sub><b>Masuk</b>: nomor induk atau email kampus, Ingat saya 30 hari, lupa sandi dengan kode 6 digit</sub></td>
    <td width="50%"><img src="screenshots/pesan.png" alt="Obrolan dua panel dengan undangan pertemuan"><br><sub><b>Pesan</b>: dua panel, kontak utama tersemat, undangan pertemuan, centang dibaca, reaksi</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/prodi.png" alt="Dashboard prodi"><br><sub><b>Prodi</b>: antrean plotting dan ACC, kuota bidang, periode pengajuan, rekap respons dosen</sub></td>
    <td><img src="screenshots/admin.png" alt="Dashboard admin"><br><sub><b>Admin</b>: kelola akun, data prodi dan bidang, impor Excel, statistik</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/dosen.png" alt="Dashboard dosen"><br><sub><b>Dosen pembimbing</b>: judul menunggu ACC, kuota bimbingan, mahasiswa bimbingan</sub></td>
    <td align="center"><img src="screenshots/hp-mahasiswa.png" alt="Tampilan HP" width="240"> <img src="screenshots/hp-login.png" alt="Masuk di HP" width="240"><br><sub><b>HP</b>: tata letak ringkas, tab bar bawah, menu terkunci bergembok</sub></td>
  </tr>
</table>

## Fitur

<table>
<tr><th>Peran</th><th>Yang bisa dilakukan</th></tr>
<tr><td><b>Mahasiswa</b></td><td>
Pilih bidang (baca deskripsi, wajib yakin, tidak bisa dibatalkan) · ajukan judul dengan cek kemiripan Jaccard ·
pantau status dan riwayat · revisi · unduh SK PDF · chat dengan pembimbing, prodi, dan teman lewat NIM
</td></tr>
<tr><td><b>Dosen pembimbing</b></td><td>
ACC judul dengan checklist 3 poin dan catatan wajib · minta revisi · usul perubahan judul · daftar bimbingan · atur pertemuan
</td></tr>
<tr><td><b>Prodi</b></td><td>
Plotting P1 dan P2 · ACC judul sesuai scope bidang · terbitkan SK · periode pengajuan · kuota dan ambang Jaccard ·
pengajuan tidak aktif · arsip judul lama · rekap respons dosen
</td></tr>
<tr><td><b>Admin</b></td><td>
Kelola akun (kartu, cari, saring, reset sandi, nonaktifkan) · bantuan lupa sandi · prodi, bidang, kuota · dosen dan kuota bimbingan ·
impor Excel 4 jenis data · pantau semua proses · statistik data
</td></tr>
</table>

<details>
<summary><b>Fitur pendukung</b></summary>

- **Keamanan akun**: kunci 15 menit setelah 5 kali salah, wajib ganti sandi saat login pertama, lupa sandi dengan kode 6 digit (kirim ulang 30 detik), verifikasi email pribadi, Ingat saya 30 hari yang otomatis batal bila sandi diganti atau akun dinonaktifkan.
- **Pesan ala aplikasi chat**: edit 15 menit, hapus untuk semua, balas dan geser untuk balas, reaksi, sedang mengetik, lampiran foto dan PDF/Word, sematkan, undangan pertemuan, notifikasi di dalam aplikasi dan di perangkat.
- **Ramah pengguna**: dialog "Yakin …?" di setiap simpan, batal, dan hapus · tip "?" di tiap layar · halaman Bantuan dan FAQ · halaman galat 400/401/403/404/500 · animasi memuat · mode kurangi animasi.
- **Responsif**: laptop (sidebar), tablet, dan HP (tab bar bawah, lembar dialog dari bawah), diperiksa dengan audit jarak otomatis di 375, 768, dan 1366 px.

</details>

## Coba sekarang

```powershell
git clone https://github.com/alfaragatak87/ruang-judul.git
cd ruang-judul
python -m http.server 3918 --bind 127.0.0.1
```

Buka <http://127.0.0.1:3918/prototipe/>, lalu pilih akun di kartu **Akun demo** (kata sandi semua akun `demo1234`).

| Akun | Peran | Cocok untuk mencoba |
|---|---|---|
| `2301` Alya | Mahasiswa | Alur dari nol: pilih bidang |
| `2303` Dimas | Mahasiswa | Judul sedang diperiksa P1 |
| `2304` Sari | Mahasiswa | SK sudah terbit |
| `0702` Bima, `0703` Dina | Dosen pembimbing | ACC judul dengan checklist |
| `0701` Dr. Ratna | Prodi + dosen | Ganti peran, plotting, SK |
| `admin` | Admin | Kelola akun, impor Excel |
| `2305` Bayu | Mahasiswa | Wajib ganti sandi saat login pertama |

Tombol **Reset data demo** di halaman masuk mengembalikan semua data ke awal.

## Pengujian

```powershell
node prototipe/tests/core.test.js     # 56 tes aturan bisnis
node prototipe/tests/cek-cakupan.js   # setiap cabang flowchart harus dilalui
```

Uji antarmuka otomatis berjalan di browser: buka `http://127.0.0.1:3918/prototipe/index.html?walk=1`
(20 skenario yang menekan tombol seperti pengguna). Audit jarak tampilan ada di `prototipe/tests/audit-jarak.js`.

## Struktur

```text
.
├── prototipe/                 aplikasi
│   ├── js/core/               aturan bisnis tanpa DOM, bisa diuji di Node
│   ├── js/ui/                 layar dan komponen
│   ├── js/data/               data awal fiktif, 350 arsip judul, teks bantuan
│   ├── css/                   token warna dan jarak, tata letak, komponen
│   ├── tests/                 tes core, uji UI, cek cakupan, audit jarak
│   └── docs/                  arsitektur dan catatan keputusan
├── flowchart-revisi-observasi.mmd   alur resmi (Mermaid)
├── flowchart-revisi-viewer.html     viewer flowchart per halaman
├── tools/viewer/              generator viewer dari .mmd
├── naskah-demo.md             naskah demo presentasi 4 peran
└── template-*.xlsx            template impor Excel
```

Panduan untuk developer: [`prototipe/docs/arsitektur.md`](prototipe/docs/arsitektur.md).

## Lisensi

Kode proyek ini memakai [lisensi MIT](LICENSE): bebas dipakai, diubah, dan dibagikan selama pemberitahuan hak cipta tetap disertakan.

### Pustaka pihak ketiga

[SheetJS](https://sheetjs.com) (Apache-2.0), [jsPDF](https://github.com/parallax/jsPDF) (MIT), [Mermaid](https://mermaid.js.org) (MIT),
Plus Jakarta Sans dan Bricolage Grotesque (SIL OFL). Teks lisensinya ada di `prototipe/assets/` dan `tools/viewer/vendor/`.

<div align="center"><sub>Kelompok 3 · Manajemen Proyek Teknologi Informasi · ITB Widya Gama Lumajang · 2026</sub></div>
