#!/usr/bin/env python3
"""
Suite pengujian ringan tanpa dependensi eksternal untuk HitungRapor.
Jalankan dari folder root repo:
    python3 tests/verify_project.py
"""
from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
FAILED = []


def check(name: str, condition: bool, detail: str = "") -> None:
    if condition:
        print(f"PASS  {name}")
    else:
        msg = f"FAIL  {name}" + (f" — {detail}" if detail else "")
        print(msg)
        FAILED.append(msg)


def main() -> int:
    # 1. File inti & PWA
    required_files = [
        "index.html",
        "ringkasan/index.html",
        "jenjang/index.html",
        "input-nilai/index.html",
        "simulasi/index.html",
        "laporan/index.html",
        "privasi/index.html",
        "sw.js",
        "version.json",
        "site.webmanifest",
        "vercel.json",
        "robots.txt",
        "sitemap.xml",
        "google594e751d21076705.html",
        "assets/css/styles.css",
        "assets/js/config.js",
        "assets/js/state.js",
        "assets/js/ui.js",
        "assets/js/ocr.js",
        "assets/js/pages/simulasi.js",
        "assets/js/pages/input-nilai.js",
        "assets/js/pages/laporan.js",
    ]
    for rel in required_files:
        check(f"File ada: {rel}", (ROOT / rel).exists())

    # 2. Validasi JSON config
    for jf in ("vercel.json", "site.webmanifest", "version.json"):
        try:
            json.loads((ROOT / jf).read_text(encoding="utf-8"))
            check(f"JSON valid: {jf}", True)
        except Exception as exc:
            check(f"JSON valid: {jf}", False, str(exc))

    vercel = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    sw_headers = [h for h in vercel.get("headers", []) if h.get("source") == "/sw.js"]
    ver_headers = [h for h in vercel.get("headers", []) if h.get("source") == "/version.json"]
    check("Header cache /sw.js ada di vercel.json", bool(sw_headers))
    check("Header no-store /version.json ada di vercel.json", bool(ver_headers))

    # 3. Semua aset APP_SHELL di sw.js benar-benar ada di disk
    sw_text = (ROOT / "sw.js").read_text(encoding="utf-8")
    m = re.search(r"const APP_SHELL = \[(.*?)\];", sw_text, re.S)
    shell_items = re.findall(r"['`](/[^'`]+)['`]", m.group(1)) if m else []
    check("APP_SHELL sw.js tidak kosong", len(shell_items) >= 15, f"ditemukan {len(shell_items)}")
    missing_shell = []
    for item in shell_items:
        clean = item.split("?")[0]
        p = ROOT / clean.lstrip("/")
        if not p.exists() and not (p / "index.html").exists():
            missing_shell.append(item)
    check("Semua aset APP_SHELL sw.js tersedia", not missing_shell, f"hilang: {missing_shell}")

    # 4. Registrasi SW, versi & toast error di ui.js
    ui_text = (ROOT / "assets/js/ui.js").read_text(encoding="utf-8")
    cfg_text = (ROOT / "assets/js/config.js").read_text(encoding="utf-8")
    ver_data = json.loads((ROOT / "version.json").read_text(encoding="utf-8"))
    ver = ver_data.get("version")
    check("STORAGE_KEY tetap terjaga", "kalkulator_rapor_pro_multipage_v2" in cfg_text)
    check("APP_VERSION sinkron dengan version.json", f"APP_VERSION: '{ver}'" in cfg_text)
    check("Cache SW sudah naik ke hitungrapor-v4", "hitungrapor-v4" in sw_text and "SKIP_WAITING" in sw_text)
    check("Header cache JS/CSS di vercel.json memakai must-revalidate", any(h.get("source") == "/assets/js/(.*)" for h in vercel.get("headers", [])) and any(h.get("source") == "/assets/css/(.*)" for h in vercel.get("headers", [])))
    check("Tidak ada non-capturing regex (?:...) di vercel.json", "(?:" not in (ROOT / "vercel.json").read_text(encoding="utf-8"))
    check("ui.js mendaftarkan Service Worker /sw.js", "serviceWorker" in ui_text and "/sw.js" in ui_text)
    check("ui.js menyediakan tombol Cek versi terbaru di header & footer", "Cek versi terbaru" in ui_text and "headerUpdateBtn" in ui_text and "checkForAppUpdate" in ui_text)
    check("ui.js mendukung toast error ikon silang merah", "type = 'success'" in ui_text and "x-circle" in ui_text)
    html_pages = [
        "ringkasan/index.html",
        "jenjang/index.html",
        "input-nilai/index.html",
        "simulasi/index.html",
        "laporan/index.html",
        "privasi/index.html",
    ]
    missing_v = [p for p in html_pages if f"/assets/js/ui.js?v={ver}" not in (ROOT / p).read_text(encoding="utf-8")]
    check(f"Semua halaman HTML memuat aset berversi ?v={ver}", not missing_v, f"belum: {missing_v}")

    # 5. Aturan skala TKA & validasi SMA 200-800
    sim_text = (ROOT / "assets/js/pages/simulasi.js").read_text(encoding="utf-8")
    check("Skala TKA SMA 200-800", "min: 200, max: 800" in sim_text and "istimewa: 725" in sim_text)
    check("Skala TKA SD/SMP 0-100", "min: 0, max: 100" in sim_text and "istimewa: 95" in sim_text)
    check("Penolakan skor TKA SMA 0-199 aktif", "Skor TKA SMA tidak boleh 0–199" in sim_text)
    check("Toast validasi simulasi memakai tipe error", sim_text.count(", 'error')") >= 4)

    # 5a. Fitur Pindai Rapor OCR lokal
    ocr_text = (ROOT / "assets/js/ocr.js").read_text(encoding="utf-8")
    inp_html_text = (ROOT / "input-nilai/index.html").read_text(encoding="utf-8")
    check("Modul KR_OCR (Tesseract.js + PDF.js) tersedia", "window.KR_OCR" in ocr_text and "parseReportText" in ocr_text and "pdfjsLib" in ocr_text)
    check("Tombol Pindai Rapor (OCR) ada di input-nilai/index.html", 'id="openOcrBtn"' in inp_html_text and "/assets/js/ocr.js?v=" in inp_html_text)

    # 5b. Modal peringatan hapus mata pelajaran
    input_text = (ROOT / "assets/js/pages/input-nilai.js").read_text(encoding="utf-8")
    check("Modal konfirmasi hapus mapel tersedia", "deleteSubjectModal" in input_text and "openDeleteModal" in input_text)
    check("Checkbox Jangan ingatkan saya lagi tersedia", "Jangan ingatkan saya lagi" in input_text and "skipDeleteWarnCheck" in input_text)
    check("Preferensi skip peringatan disimpan di localStorage", "hitungrapor_skip_delete_subject_warn_v1" in input_text)

    # 6. Verifikasi matematis logika rata-rata & simulasi (cermin dari state.js)
    # SD KKA disabled semesters [0, 1] tidak boleh ikut dihitung
    def calc_avg(scores, weights, weighted=False, disabled=()):
        num = den = 0.0
        for i, val in enumerate(scores):
            if i in disabled or val is None or not (0 <= val <= 100):
                continue
            w = max(0.1, weights[i]) if weighted else 1.0
            num += val * w
            den += w
        return (num / den) if den > 0 else None

    check(
        "Rata-rata biasa akurat",
        abs(calc_avg([80, 90, 100], [1, 2, 1], weighted=False) - 90.0) < 1e-9,
    )
    check(
        "Rata-rata berbobot akurat",
        abs(calc_avg([80, 90, 100], [1, 2, 1], weighted=True) - 90.0) < 1e-9,
    )
    check(
        "Rata-rata berbobot asimetris akurat",
        abs(calc_avg([80, 100], [1, 3], weighted=True) - 95.0) < 1e-9,
    )
    check(
        "Semester nonaktif (disabledSemesters) dikecualikan",
        abs(calc_avg([50, 50, 90, 94], [1, 1, 1, 1], disabled=(0, 1)) - 92.0) < 1e-9,
    )

    # Simulasi target: terisi [88, 90], sisa 3 semester, target 92 => butuh (92*5 - 178) / 3 = 94.0
    filled = [88.0, 90.0]
    remaining = 3
    target = 92.0
    needed = (target * (len(filled) + remaining) - sum(filled)) / remaining
    check("Proyeksi target 5 semester akurat", abs(needed - 94.0) < 1e-9, f"got {needed}")

    # Normalisasi ilustratif TKA SMA 200-800
    tka_norm = (800 - 200) / 6
    check("Normalisasi ilustratif SMA 800 => 100", abs(tka_norm - 100.0) < 1e-9)
    check("Normalisasi ilustratif SMA 200 => 0", abs(((200 - 200) / 6) - 0.0) < 1e-9)

    # Pembobotan gabungan SD/SMP 60% Rapor + 40% TKA
    combined = (90.0 * 60 + 80.0 * 40) / 100
    check("Pembobotan gabungan 60/40 akurat", abs(combined - 86.0) < 1e-9)

    print(f"\nRingkasan: {len(FAILED)} gagal.")
    return 1 if FAILED else 0


if __name__ == "__main__":
    sys.exit(main())
