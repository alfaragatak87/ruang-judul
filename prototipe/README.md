# Ruang Judul v3 — prototipe pendaftaran judul skripsi

Prototipe HTML + JavaScript yang mengikuti `../flowchart-revisi-observasi.mmd` (hasil observasi dosen, 17–20 Des 2026).
Empat peran: Mahasiswa, Dosen Pembimbing, Prodi, Admin (super user). Semua data fiktif dan disimpan di browser (localStorage).

## Cara membuka
1. Paling mudah: buka `index.html` di Chrome atau Edge.
2. Kalau browser memblokir file lokal, jalankan server kecil dari folder `UTS`, lalu buka `http://127.0.0.1:3918/prototipe/`:

```powershell
python -m http.server 3918 --bind 127.0.0.1
```

Akun uji ada di kartu **Akun demo** pada halaman masuk (klik untuk mengisi form), kata sandi semua `demo1234`. Contoh: Alya `2301` (mahasiswa baru), Dr. Ratna `0701` (Prodi + Dosen), Dina `0703` (dosen), `admin`.
Bayu `2305` wajib ganti sandi saat login pertama. Tombol **Reset data demo** mengembalikan data awal.

## Isi folder
| Folder/file | Isi |
|---|---|
| `index.html` | Halaman utama: sidebar + topbar (laptop); tab bar bawah + laci menu (tablet/HP) |
| `css/` | Gaya: `tokens.css` (palet teal, jarak 8 px), `layout.css`, `components.css`, `pages.css`. Efek glass di lapisan melayang, animasi 120 sampai 280 ms, bisa dimatikan di Pengaturan |
| `js/core/` | Aturan bisnis tanpa tampilan, bisa diuji di Node |
| `js/data/` | Data awal fiktif, 350 arsip judul, teks bantuan dan FAQ |
| `js/ui/` | Tampilan: komponen, menu, dashboard, layar per peran, profil, bantuan |
| `js/app.js` | Kerangka: state, sesi, navigasi (tombol Back browser ikut jalan) |
| `docs/arsitektur.md` | Peta kode dan cara menambah layar, untuk developer |
| `assets/` | SheetJS (Excel), jsPDF (PDF SK), font, foto, template impor |
| `tests/` | Tes otomatis dan cek cakupan cabang flowchart |

## Pengujian
```powershell
node tests/core.test.js
```
```powershell
node tests/cek-cakupan.js
```
Uji antarmuka: buka `index.html?walk=1` (memakai data terpisah). Skrip `tests/ui-walk.js` menekan setiap tombol keputusan dan
memeriksa layar tujuan. Hasil terakhir: 30 tes core lulus, 18 skenario UI lulus, **185 dari 185 cabang flowchart dilalui**.

## Batasan simulasi
- Kata sandi disimpan apa adanya di browser (aplikasi asli wajib hash di server).
- Email lupa sandi tidak benar-benar dikirim; tautan ditampilkan di layar.
- Notifikasi hanya di dalam aplikasi. PDF SK bertanda "SIMULASI AKADEMIK — BUKAN DOKUMEN RESMI".
- Foto profil dipotong persegi 256 px dan disimpan di localStorage browser ini saja.
- Template impor statis di `assets/templates`; daftar pilihan prodi/bidang di dalamnya tidak ikut berubah bila data diubah.
