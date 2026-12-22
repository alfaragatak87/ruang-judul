# TODO

Belum ada pekerjaan tertunda.

Temuan audit bug 20 Des 2026 yang sudah dikerjakan (tes ada di `tests/core.test.js`):
- Akun nonaktif tidak lagi ikut terkunci saat sandinya benar.
- Ganti P1 membatalkan usulan perubahan judul yang masih menunggu; prodi hanya melihat usulan yang tahapnya masih sesuai.
- Layar Pilih bidang selalu menghitung sisa kuota terkini, termasuk saat dibuka lewat tombol Back.
- Sandi akun demo diisi langsung ke kolom, tidak tersimpan di riwayat browser.
