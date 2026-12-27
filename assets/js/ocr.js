window.KR_OCR = (function () {
  const S = window.KR_STATE;

  const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const PDFJS_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
  const PDFJS_WORKER_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

  const scriptPromises = {};

  function loadScriptOnce(src) {
    if (scriptPromises[src]) return scriptPromises[src];
    scriptPromises[src] = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing && existing.dataset.loaded === '1') {
        resolve();
        return;
      }
      const el = document.createElement('script');
      el.src = src;
      el.async = true;
      el.onload = () => {
        el.dataset.loaded = '1';
        resolve();
      };
      el.onerror = () => {
        delete scriptPromises[src];
        reject(new Error('Gagal memuat modul pemindai. Pastikan koneksi internet aktif saat pemindaian pertama.'));
      };
      document.head.appendChild(el);
    });
    return scriptPromises[src];
  }

  // Kamus alias mapel Kurikulum Merdeka & K13 (urut dari yang lebih spesifik)
  const SUBJECT_ALIASES = [
    { key: 'matematika tingkat lanjut', aliases: ['matematika tingkat lanjut', 'matematika lanjut', 'matematika peminatan', 'mtk lanjut', 'mtk peminatan', 'mat lanjut'] },
    { key: 'bahasa indonesia tingkat lanjut', aliases: ['bahasa indonesia tingkat lanjut', 'bahasa indonesia lanjut', 'b indonesia lanjut', 'b. indonesia lanjut'] },
    { key: 'bahasa inggris tingkat lanjut', aliases: ['bahasa inggris tingkat lanjut', 'bahasa inggris lanjut', 'b inggris lanjut', 'b. inggris lanjut'] },
    { key: 'ilmu pengetahuan alam dan sosial (ipas)', aliases: ['ilmu pengetahuan alam dan sosial', 'pengetahuan alam dan sosial', 'alam dan sosial', 'ipas'] },
    { key: 'ilmu pengetahuan alam (ipa: fisika, kimia, biologi)', aliases: ['ilmu pengetahuan alam', 'ipa terpadu', 'ipa fisika kimia biologi', 'ipa'] },
    { key: 'ilmu pengetahuan sosial (ips: sosiologi, ekonomi, sejarah, geografi)', aliases: ['ilmu pengetahuan sosial', 'ips terpadu', 'ips sosiologi ekonomi', 'ips'] },
    { key: 'ilmu pengetahuan alam (ipa)', aliases: ['ilmu pengetahuan alam', 'ipa terpadu', 'ipa'] },
    { key: 'ilmu pengetahuan sosial (ips)', aliases: ['ilmu pengetahuan sosial', 'ips terpadu', 'ips'] },
    { key: 'pendidikan agama dan budi pekerti', aliases: ['pendidikan agama dan budi pekerti', 'pendidikan agama islam', 'pendidikan agama kristen', 'pendidikan agama katolik', 'pendidikan agama hindu', 'pendidikan agama buddha', 'pendidikan agama khonghucu', 'pendidikan agama', 'agama dan budi pekerti', 'agama islam', 'pabp', 'pai'] },
    { key: 'pendidikan pancasila', aliases: ['pendidikan pancasila dan kewarganegaraan', 'pendidikan pancasila', 'pancasila dan kewarganegaraan', 'pancasila', 'ppkn', 'pkn'] },
    { key: 'bahasa indonesia', aliases: ['bahasa indonesia', 'b indonesia', 'b. indonesia', 'bhs indonesia', 'bhs. indonesia', 'bindo', 'b.indo'] },
    { key: 'matematika', aliases: ['matematika wajib', 'matematika umum', 'matematika', 'mtk'] },
    { key: 'bahasa inggris', aliases: ['bahasa inggris', 'b inggris', 'b. inggris', 'bhs inggris', 'bhs. inggris', 'bing', 'b.ing'] },
    { key: 'pendidikan jasmani, olahraga, dan kesehatan (pjok)', aliases: ['pendidikan jasmani olahraga dan kesehatan', 'pendidikan jasmani', 'jasmani olahraga', 'penjasorkes', 'penjas', 'pjok'] },
    { key: 'seni, budaya, dan prakarya (musik/rupa/teater/tari/prakarya)', aliases: ['seni budaya dan prakarya', 'seni budaya', 'seni dan budaya', 'seni rupa', 'seni musik', 'seni tari', 'seni teater', 'sbdp', 'sbk'] },
    { key: 'seni dan budaya (musik/rupa/teater/tari)', aliases: ['seni dan budaya', 'seni budaya', 'seni rupa', 'seni musik', 'seni tari', 'seni teater', 'sbdp', 'sbk'] },
    { key: 'koding dan kecerdasan artifisial', aliases: ['koding dan kecerdasan artifisial', 'kecerdasan artifisial', 'koding', 'coding', 'kka'] },
    { key: 'informatika (kelas 10)', aliases: ['informatika', 'teknologi informasi', 'tik'] },
    { key: 'informatika', aliases: ['informatika', 'teknologi informasi', 'tik'] },
    { key: 'sejarah', aliases: ['sejarah indonesia', 'sejarah wajib', 'sejarah'] },
    { key: 'biologi', aliases: ['biologi'] },
    { key: 'fisika', aliases: ['fisika'] },
    { key: 'kimia', aliases: ['kimia'] },
    { key: 'sosiologi', aliases: ['sosiologi'] },
    { key: 'ekonomi', aliases: ['ekonomi'] },
    { key: 'geografi', aliases: ['geografi'] },
    { key: 'antropologi', aliases: ['antropologi'] },
    { key: 'prakarya dan kewirausahaan', aliases: ['prakarya dan kewirausahaan', 'prakarya', 'kewirausahaan', 'pkwu'] },
    { key: 'bahasa asing lainnya (jepang/jerman/prancis/arab/mandarin/korea)', aliases: ['bahasa jepang', 'bahasa jerman', 'bahasa prancis', 'bahasa perancis', 'bahasa arab', 'bahasa mandarin', 'bahasa korea', 'bahasa asing'] },
    { key: 'muatan lokal', aliases: ['muatan lokal', 'mulok', 'bahasa jawa', 'basa jawa', 'b jawa', 'b. jawa', 'bahasa sunda', 'bahasa bali', 'bahasa madura', 'bahasa daerah', 'baca tulis quran', 'btq', 'tahfidz'] }
  ];

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[|[\]{}()*_~`"']/g, ' ')
      .replace(/[^\p{L}\p{N}.,\s-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length;
    const bl = b.length;
    if (!al) return bl;
    if (!bl) return al;
    if (Math.abs(al - bl) > 4) return 99;
    const dp = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) dp[j] = j;
    for (let i = 1; i <= al; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= bl; j++) {
        const temp = dp[j];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
        prev = temp;
      }
    }
    return dp[bl];
  }

  function getAliasesForSubject(subj) {
    const normName = normalizeText(subj.name);
    const out = new Set([normName]);
    // Versi tanpa teks dalam kurung, misal "Ilmu Pengetahuan Alam (IPA)" -> "ilmu pengetahuan alam"
    const noParen = normalizeText(String(subj.name || '').replace(/\([^)]*\)/g, ' '));
    if (noParen.length >= 3) out.add(noParen);

    for (const entry of SUBJECT_ALIASES) {
      if (normName === normalizeText(entry.key)) {
        entry.aliases.forEach(a => out.add(normalizeText(a)));
      }
    }
    return Array.from(out).filter(a => a.length >= 3).sort((a, b) => b.length - a.length);
  }

  function isWordBoundaryMatch(haystack, needle) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s|[.,:])`, 'i');
    return re.test(haystack);
  }

  function scoreLineAgainstAlias(normLine, alias) {
    if (!alias || !normLine) return 0;
    if (isWordBoundaryMatch(normLine, alias)) {
      return 1.0 + Math.min(0.25, alias.length / 100);
    }
    // Fuzzy token matching untuk typo OCR seperti "Matemafika" / "Bahasa lndonesia"
    const aliasTokens = alias.split(' ').filter(t => t.length >= 3);
    const lineTokens = normLine.split(' ').filter(t => t.length >= 3);
    if (!aliasTokens.length || !lineTokens.length) return 0;

    let matched = 0;
    for (const at of aliasTokens) {
      let bestDist = 99;
      for (const lt of lineTokens) {
        const d = levenshtein(at, lt);
        if (d < bestDist) bestDist = d;
      }
      const maxAllowed = at.length >= 7 ? 2 : (at.length >= 5 ? 1 : 0);
      if (bestDist <= maxAllowed) matched++;
    }
    const ratio = matched / aliasTokens.length;
    if (ratio >= 0.85 && aliasTokens.length >= 2) return 0.82 + Math.min(0.1, alias.length / 200);
    if (ratio === 1 && aliasTokens.length === 1 && aliasTokens[0].length >= 6) return 0.84;
    return 0;
  }

  function extractCandidateScores(rawLine, matchedAlias) {
    // Hapus nomor urut di awal baris (misal "1.", "12 ", "3)")
    let cleaned = String(rawLine || '').replace(/^\s*\d{1,2}\s*[.)|:-]?\s+/, '');
    // Hapus kata kelas / semester + angkanya agar tidak terbaca sebagai nilai
    cleaned = cleaned.replace(/\b(?:kelas|kls|semester|sem|smt|fase|bab|kd|tp|no|jp|sks)\s*[:.]?\s*\d{1,2}\b/gi, ' ');
    // Hapus tahun ajaran (2024/2025, 2025, dll.) dan NIS/NISN
    cleaned = cleaned.replace(/\b20\d{2}(?:\s*[/\-]\s*20\d{2})?\b/g, ' ');
    cleaned = cleaned.replace(/\b\d{5,}\b/g, ' ');

    // Jika alias ketemu di baris, utamakan teks SETELAH nama mapel
    let searchZone = cleaned;
    if (matchedAlias) {
      const idx = normalizeText(cleaned).indexOf(matchedAlias);
      if (idx >= 0) {
        const after = cleaned.slice(Math.max(0, idx + Math.min(matchedAlias.length, cleaned.length)));
        if (/\d/.test(after)) searchZone = after;
      }
    }

    const matches = [];
    const re = /\b(\d{2,3}(?:[.,]\d{1,2})?)\b/g;
    let m;
    while ((m = re.exec(searchZone)) !== null) {
      const num = parseFloat(m[1].replace(',', '.'));
      if (Number.isFinite(num) && num >= 0 && num <= 100) {
        matches.push(Math.round(num * 10) / 10);
      }
    }
    return matches;
  }

  function pickBestScore(candidates) {
    if (!candidates.length) return null;
    // Prioritaskan nilai rapor realistis (40–100)
    const realistic = candidates.filter(n => n >= 40 && n <= 100);
    const pool = realistic.length ? realistic : candidates;
    if (pool.length === 1) return { score: pool[0], ambiguous: false };
    // Jika ada 2 angka (sering: KKM + Nilai Akhir, misal 75 dan 89), ambil nilai kedua jika angka pertama seperti KKM (65/70/75/78/80)
    const firstLooksLikeKkm = pool[0] >= 60 && pool[0] <= 80 && Number.isInteger(pool[0]);
    if (pool.length >= 2 && firstLooksLikeKkm && pool[1] >= 40 && pool[1] <= 100) {
      return { score: pool[1], ambiguous: true };
    }
    // Default Kurikulum Merdeka: kolom Nilai Akhir berada tepat setelah nama mapel (angka pertama)
    return { score: pool[0], ambiguous: pool.length > 1 };
  }

  /**
   * Mem-parsing teks mentah (dari PDF.js atau Tesseract.js) menjadi daftar { subjectId, subjectName, score, confidence, sourceLine }
   */
  function parseReportText(rawText, subjects, level, semesterIdx) {
    const lines = String(rawText || '')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length >= 3);

    // Siapkan kandidat mapel yang aktif di semester tersebut
    const activeSubjects = (subjects || []).filter(subj => !S.isSemesterDisabled(level, subj, semesterIdx));
    const subjectIndex = activeSubjects.map(subj => {
      // Penyesuaian SMA: Kelas 10 (sem 0-1) lebih condong ke mapel Kelas 10, Kelas 11-12 (sem 2-4) ke mapel Pilihan
      let semBonus = 0;
      const note = String(subj.note || '').toLowerCase();
      if (level === 'SMA') {
        if (semesterIdx <= 1 && note.includes('kelas 10')) semBonus = 0.08;
        if (semesterIdx >= 2 && note.includes('kelas 11')) semBonus = 0.08;
        if (semesterIdx >= 2 && note.includes('khusus kelas 10')) semBonus = -0.15;
      }
      return {
        subj,
        aliases: getAliasesForSubject(subj),
        semBonus
      };
    });

    const foundBySubjId = new Map();

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Cek baris tunggal dan gabungan 2 baris (untuk nama mapel yang terpotong 2 baris di tabel)
      const combinedLine = i + 1 < lines.length ? `${line} ${lines[i + 1]}` : line;
      const variants = [
        { text: line, isMerged: false },
        ...(combinedLine !== line ? [{ text: combinedLine, isMerged: true }] : [])
      ];

      let bestMatch = null;
      for (const variant of variants) {
        const norm = normalizeText(variant.text);
        if (!norm) continue;

        for (const item of subjectIndex) {
          for (const alias of item.aliases) {
            const baseScore = scoreLineAgainstAlias(norm, alias);
            if (baseScore <= 0) continue;
            const totalMatchScore = baseScore + item.semBonus - (variant.isMerged ? 0.04 : 0);
            const candidates = extractCandidateScores(variant.text, alias);
            if (!candidates.length) continue;

            const picked = pickBestScore(candidates);
            if (!picked) continue;

            if (!bestMatch || totalMatchScore > bestMatch.matchScore) {
              bestMatch = {
                subj: item.subj,
                alias,
                matchScore: totalMatchScore,
                score: picked.score,
                ambiguous: picked.ambiguous,
                sourceLine: variant.text.slice(0, 120),
                isMerged: variant.isMerged
              };
            }
          }
        }
        // Jika baris tunggal sudah sangat yakin, tidak perlu pakai gabungan 2 baris
        if (bestMatch && !variant.isMerged) break;
      }

      if (bestMatch) {
        const prev = foundBySubjId.get(bestMatch.subj.id);
        if (!prev || bestMatch.matchScore > prev.matchScore) {
          const confidence = (bestMatch.matchScore >= 1.0 && !bestMatch.ambiguous && bestMatch.score >= 50)
            ? 'high'
            : (bestMatch.matchScore >= 0.85 ? 'medium' : 'low');
          foundBySubjId.set(bestMatch.subj.id, {
            subjectId: bestMatch.subj.id,
            subjectName: bestMatch.subj.name,
            score: bestMatch.score,
            confidence,
            matchScore: bestMatch.matchScore,
            sourceLine: bestMatch.sourceLine
          });
        }
      }
    }

    // Urutkan sesuai urutan mapel di tabel Input Nilai
    const orderMap = new Map(activeSubjects.map((s, idx) => [s.id, idx]));
    return Array.from(foundBySubjId.values()).sort((a, b) => (orderMap.get(a.subjectId) ?? 999) - (orderMap.get(b.subjectId) ?? 999));
  }

  /**
   * Pra-pemrosesan gambar (rotasi, scaling optimal, grayscale + auto-contrast) agar Tesseract lebih akurat
   */
  function preprocessImageToCanvas(img, options = {}) {
    const rotation = ((options.rotation || 0) % 360 + 360) % 360;
    const enhance = options.enhance !== false;

    const swap = rotation === 90 || rotation === 270;
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const rotW = swap ? srcH : srcW;
    const rotH = swap ? srcW : srcH;

    // Skala ideal 1600–2200px pada sisi terpanjang
    const maxDim = Math.max(rotW, rotH);
    let scale = 1;
    if (maxDim < 1400) scale = Math.min(2.2, 1600 / maxDim);
    else if (maxDim > 2200) scale = 2200 / maxDim;

    const dstW = Math.max(1, Math.round(rotW * scale));
    const dstH = Math.max(1, Math.round(rotH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dstW, dstH);

    ctx.save();
    ctx.translate(dstW / 2, dstH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    const drawW = Math.round(srcW * scale);
    const drawH = Math.round(srcH * scale);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    if (enhance) {
      const imgData = ctx.getImageData(0, 0, dstW, dstH);
      const data = imgData.data;
      const hist = new Uint32Array(256);
      const totalPixels = dstW * dstH;

      // Grayscale + bangun histogram
      for (let i = 0; i < data.length; i += 4) {
        const g = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        data[i] = data[i + 1] = data[i + 2] = g;
        hist[g]++;
      }

      // Cari persentil 2% dan 98% untuk auto-stretch kontras
      const lowTarget = Math.floor(totalPixels * 0.02);
      const highTarget = Math.floor(totalPixels * 0.98);
      let acc = 0;
      let minG = 0;
      let maxG = 255;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= lowTarget) { minG = v; break; }
      }
      acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= highTarget) { maxG = v; break; }
      }
      const range = Math.max(20, maxG - minG);
      for (let i = 0; i < data.length; i += 4) {
        let v = ((data[i] - minG) * 255) / range;
        // Sedikit tingkatkan kontras teks gelap vs latar kertas
        v = (v - 128) * 1.18 + 128;
        v = v < 0 ? 0 : (v > 255 ? 255 : Math.round(v));
        data[i] = data[i + 1] = data[i + 2] = v;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    return canvas;
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Gagal membaca file gambar. Pastikan format JPG/PNG/WebP valid.'));
      };
      img.src = url;
    });
  }

  async function runTesseractOnCanvas(canvas, onProgress) {
    if (onProgress) onProgress(8, 'Memuat mesin OCR lokal (Tesseract.js)…');
    await loadScriptOnce(TESSERACT_CDN);
    if (!window.Tesseract) {
      throw new Error('Mesin OCR gagal diinisialisasi.');
    }

    const result = await window.Tesseract.recognize(canvas, 'ind+eng', {
      logger: (m) => {
        if (!onProgress || !m) return;
        if (m.status === 'loading tesseract core') onProgress(15, 'Memuat inti OCR…');
        else if (m.status === 'initializing tesseract') onProgress(25, 'Menyiapkan mesin OCR…');
        else if (m.status === 'loading language traineddata') {
          const pct = Math.round(25 + (m.progress || 0) * 30);
          onProgress(pct, 'Mengunduh kamus Bahasa Indonesia (hanya pertama kali)…');
        } else if (m.status === 'recognizing text') {
          const pct = Math.round(55 + (m.progress || 0) * 42);
          onProgress(pct, `Memindai teks rapor (${Math.round((m.progress || 0) * 100)}%)…`);
        }
      }
    });
    return (result && result.data && result.data.text) ? result.data.text : '';
  }

  async function extractPdfText(file, onProgress) {
    if (onProgress) onProgress(10, 'Memuat pembaca PDF lokal…');
    await loadScriptOnce(PDFJS_CDN);
    if (!window.pdfjsLib) {
      throw new Error('Modul pembaca PDF gagal dimuat.');
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;

    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const maxPages = Math.min(pdf.numPages, 6);
    const allLines = [];

    for (let p = 1; p <= maxPages; p++) {
      if (onProgress) onProgress(15 + Math.round((p / maxPages) * 35), `Membaca teks PDF halaman ${p}/${maxPages}…`);
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      // Kelompokkan item teks berdasarkan koordinat Y agar baris tabel rapor tetap utuh
      const rows = [];
      for (const item of tc.items) {
        const str = String(item.str || '').trim();
        if (!str) continue;
        const x = item.transform ? item.transform[4] : 0;
        const y = item.transform ? item.transform[5] : 0;
        let row = rows.find(r => Math.abs(r.y - y) <= 5.5);
        if (!row) {
          row = { y, cells: [] };
          rows.push(row);
        }
        row.cells.push({ x, str });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) {
        r.cells.sort((a, b) => a.x - b.x);
        allLines.push(r.cells.map(c => c.str).join(' '));
      }
    }

    const directText = allLines.join('\n').trim();
    // Jika PDF berisi teks digital (e-Rapor PDF), langsung kembalikan tanpa perlu OCR gambar!
    if (directText.replace(/\s+/g, '').length >= 40) {
      if (onProgress) onProgress(95, 'Teks e-Rapor PDF berhasil diekstrak!');
      return { text: directText, mode: 'pdf-text', pageCount: maxPages };
    }

    // Fallback: PDF hasil scan (berupa gambar) -> render halaman ke canvas lalu jalankan OCR
    const ocrTexts = [];
    const scanPages = Math.min(pdf.numPages, 3);
    for (let p = 1; p <= scanPages; p++) {
      if (onProgress) onProgress(30, `PDF berupa gambar — memindai halaman ${p}/${scanPages} dengan OCR…`);
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
      const pageText = await runTesseractOnCanvas(canvas, (pct, msg) => {
        if (onProgress) onProgress(pct, `Halaman ${p}/${scanPages}: ${msg}`);
      });
      ocrTexts.push(pageText);
    }
    return { text: ocrTexts.join('\n'), mode: 'pdf-ocr', pageCount: scanPages };
  }

  async function scanFile(file, options = {}, onProgress) {
    if (!file) throw new Error('Pilih file foto atau PDF rapor terlebih dahulu.');
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (isPdf) {
      return extractPdfText(file, onProgress);
    }
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|bmp)$/i.test(file.name || '')) {
      throw new Error('Format file belum didukung. Gunakan foto (JPG/PNG/WebP) atau file PDF e-Rapor.');
    }
    if (onProgress) onProgress(5, 'Menyiapkan dan mempertajam gambar rapor…');
    const img = await loadImageFromFile(file);
    const canvas = preprocessImageToCanvas(img, options);
    const text = await runTesseractOnCanvas(canvas, onProgress);
    return { text, mode: 'image-ocr', pageCount: 1 };
  }

  return {
    scanFile,
    parseReportText,
    preprocessImageToCanvas,
    normalizeText
  };
})();
