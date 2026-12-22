# AGENTS.md — Ruang Judul v3

## Tujuan
Prototipe browser untuk proyek MPTI Kelompok 3: alur pendaftaran judul skripsi sesuai `../flowchart-revisi-observasi.mmd`.

## Struktur
- Peta lengkap dan cara menambah layar: `docs/arsitektur.md`.
- `js/core/*.js`: semua aturan bisnis. Tanpa DOM. Setiap cabang keputusan memanggil `Core.trace('NODE|label')` dengan label persis sama seperti flowchart.
- `js/ui/*.js`: tampilan. Tombol keputusan memakai `data-edge="NODE|label"` (lihat `UI.choices`, `js/ui/nav.js`).
- `js/data/*.js`: data awal, arsip judul, teks bantuan ("?" dan FAQ).
- `js/app.js`: state (localStorage `judul-v3`), sesi (sessionStorage), navigasi.

## Perintah
- Tes core: `node tests/core.test.js`
- Cakupan cabang: `node tests/cek-cakupan.js` (butuh `tests/trace-core.json` dan `tests/trace-ui.json`)
- Uji UI: buka `index.html?walk=1`, salin `window.__walk.traces` ke `tests/trace-ui.json`.

## Aturan kode
- Naikkan `?v=` di `index.html` setiap mengubah CSS/JS.
- File maksimal sekitar 300 baris; satu tugas per fungsi; tanpa pustaka dari internet.
- Kuota bidang dan dosen selalu dihitung dari pengajuan aktif, jangan disimpan sebagai angka terpisah.
- Bila flowchart berubah, ubah label di core/UI agar sama persis, lalu jalankan ketiga pengujian.

## Jangan diubah
- Label cabang (kunci `NODE|label`) tanpa mengubah flowchart.
- Folder lama `../FINAL/demo/` (prototipe UTS v2.4).
