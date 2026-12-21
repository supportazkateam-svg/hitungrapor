# Kalkulator Rapor Pro (Multi-Page)

Struktur folder terpisah agar mudah di-debug dan dikembangkan:

- `index.html` — Redirect otomatis ke `/ringkasan/`
- `jenjang/index.html` — Halaman pilih jenjang (`SD / MI`, `SMP / MTs`, `SMA / MA`)
- `ringkasan/index.html` — Dashboard analitik, grafik tren, KPI, prioritas peningkatan
- `input-nilai/index.html` — Tabel edit nilai inline, filter kategori, bobot, tambah mapel
- `simulasi/index.html` — Simulasi target nilai (What-If)
- `laporan/index.html` — Identitas siswa, pratinjau cetak PDF, salin WhatsApp, unduh CSV
- `assets/css/styles.css` — Style global & print CSS
- `assets/js/config.js` — Konfigurasi jenjang (`SPMB` / `SNBP`), rentang semester 1–5, dan daftar mapel resmi
- `assets/js/state.js` — Penyimpanan `localStorage` & logika perhitungan
- `assets/js/ui.js` — Komponen header/navigasi bersama, toast, dan Chart.js
- `assets/js/pages/*.js` — Script khusus masing-masing halaman

## Cara Menjalankan
Buka lewat server lokal agar routing antar folder rapi:
```bash
python3 -m http.server 8080
```
Lalu buka `http://localhost:8080`.
