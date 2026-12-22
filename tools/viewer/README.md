# Generator viewer flowchart

Membuat `UTS/flowchart-revisi-viewer.html` dari `UTS/flowchart-revisi-observasi.mmd`. Tidak butuh internet.

## Cara menjalankan

Buka PowerShell atau CMD di folder `UTS`, lalu:

```
node tools/viewer/buat.js
```

Butuh Node.js dan Microsoft Edge (bawaan Windows). Hasil yang benar diakhiri baris
`Selesai: flowchart-revisi-viewer.html | ... kotak, ... garis, 15 halaman`.

## Isi folder

| File | Fungsi |
|---|---|
| `buat.js` | Generator: baca .mmd, pecah per halaman, render SVG di Edge headless, tempel ke template, periksa hasil |
| `halaman.json` | Pemetaan kotak ke halaman viewer. **Kotak baru di .mmd wajib ditambahkan di sini**, kalau tidak generator berhenti dan menyebut id-nya |
| `ringkas.mmd` | Isi tab "0 Ringkasan" (penyederhanaan alur, ditulis manual) |
| `temuan.json` | Catatan revisi di panel kanan; label kotak diambil otomatis dari .mmd |
| `template.html` | Kerangka viewer (tab, geser/zoom, konektor, pencarian) |
| `vendor/mermaid.min.js` | Mermaid 11.12 (lisensi MIT, lihat `vendor/mermaid-LICENSE.txt`) |
| `_render.html`, `_sumber.json` | Hasil antara tiap kali generator jalan; boleh dihapus |

## Aturan konektor antarhalaman

- `OUT_X` (merah putus-putus): garis dari halaman ini ke kotak X di halaman lain. Klik untuk melompat.
- `IN_X` (biru putus-putus): garis berlabel atau notifikasi dari kotak X di halaman lain.
- `INTO_X` (biru putus-putus): garis tanpa label dari beberapa halaman yang kembali ke kotak X; klik untuk memilih asalnya.
- `DB_TITLES` digambar di setiap halaman yang memakainya (daftar `bersama` di `halaman.json`).
