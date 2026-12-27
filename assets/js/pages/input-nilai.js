(function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();
  let catFilter = 'Semua';
  let query = '';

  const SKIP_DELETE_WARN_KEY = 'hitungrapor_skip_delete_subject_warn_v1';

  function shouldSkipDeleteWarn() {
    try {
      return localStorage.getItem(SKIP_DELETE_WARN_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function setSkipDeleteWarn() {
    try {
      localStorage.setItem(SKIP_DELETE_WARN_KEY, '1');
    } catch (e) {
      // Ignore storage errors
    }
  }

  function deleteSubject(subjId) {
    const target = st.subjects.find(x => x.id === subjId);
    if (!target) return;
    st.subjects = st.subjects.filter(x => x.id !== subjId);
    S.save(st);
    render();
    UI.toast(`"${target.name}" dihapus`);
  }

  function openDeleteModal(subj) {
    const existing = document.getElementById('deleteSubjectModal');
    if (existing) existing.remove();

    const filledCount = subj.scores.filter((v, i) => !S.isSemesterDisabled(st.level, subj, i) && S.isValidScore(v)).length;
    const filledNotice = filledCount > 0
      ? ` Saat ini sudah ada <strong>${filledCount} nilai semester</strong> yang tersimpan pada mapel ini dan akan ikut terhapus.`
      : '';

    const backdrop = document.createElement('div');
    backdrop.id = 'deleteSubjectModal';
    backdrop.className = 'no-print fixed inset-0 z-[70] modal-backdrop flex items-center justify-center p-4';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'deleteSubjectTitle');

    backdrop.innerHTML = `
      <div class="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
        <div class="flex items-start gap-3">
          <div class="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <i data-lucide="alert-triangle" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0">
            <h2 id="deleteSubjectTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">Hapus Mata Pelajaran?</h2>
            <p class="text-xs font-semibold text-rose-600 mt-0.5">Konfirmasi penghapusan mapel</p>
          </div>
        </div>
        <p class="text-sm text-slate-600 leading-relaxed">
          Anda yakin ingin menghapus <strong class="text-slate-900">${S.escHtml(subj.name)}</strong> dari daftar mata pelajaran?${filledNotice} Perubahan ini langsung memengaruhi perhitungan rata-rata rapor.
        </p>
        <label class="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer select-none">
          <input type="checkbox" id="skipDeleteWarnCheck" class="w-4 h-4 rounded accent-[#0FA4B6] cursor-pointer" />
          <span class="text-xs sm:text-sm font-semibold text-slate-700">Jangan ingatkan saya lagi</span>
        </label>
        <div class="flex flex-col-reverse sm:flex-row gap-2 pt-1">
          <button id="cancelDeleteSubjBtn" type="button" class="flex-1 inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">
            Batal
          </button>
          <button id="confirmDeleteSubjBtn" type="button" class="flex-1 inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
            <span>Hapus Mapel</span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    if (window.lucide) lucide.createIcons();

    const closeModal = () => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
    };

    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    const cancelBtn = document.getElementById('cancelDeleteSubjBtn');
    const confirmBtn = document.getElementById('confirmDeleteSubjBtn');
    const skipCheck = document.getElementById('skipDeleteWarnCheck');

    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeModal);
      cancelBtn.focus();
    }
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (skipCheck && skipCheck.checked) setSkipDeleteWarn();
        closeModal();
        deleteSubject(subj.id);
      });
    }
  }

  function render() {
    const meta = S.getLevelMeta(st.level);
    const a = S.computeAnalytics(st);

    document.getElementById('guideText').innerHTML = `
      <strong>Petunjuk Semester 1–5:</strong> Untuk jenjang <strong>${C.LEVEL_LABELS[st.level]}</strong>, dihitung dari <strong class="text-[#0A7E8E]">${meta.semRangeText}</strong>.
      Mode Bobot ${meta.formulaText}.
    `;
    document.getElementById('weightToggle').checked = st.weighted;
    for (let i = 1; i <= 5; i++) {
      document.getElementById(`thSub${i}`).textContent = meta.semShortLabels[i - 1];
    }

    document.querySelectorAll('.cat-chip').forEach(btn => {
      const act = btn.dataset.cat === catFilter;
      btn.className = act ? 'cat-chip px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0FA4B6] text-white' : 'cat-chip px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200';
    });

    const q = query.trim().toLowerCase();
    const list = a.subjectStats.filter(s => (catFilter === 'Semua' || s.category === catFilter) && (!q || s.name.toLowerCase().includes(q)));

    document.getElementById('tableBody').innerHTML = list.map(subj => {
      const cls = C.CATEGORY_STYLES[subj.category] || 'bg-slate-100 text-slate-700 border-slate-200';
      return `
        <tr class="hover:bg-cyan-50/30">
          <td class="py-3 px-4">
            <div class="font-bold text-slate-900">${S.escHtml(subj.name)}</div>
            <div class="flex flex-wrap gap-1.5 mt-1">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-bold border ${cls}">${S.escHtml(subj.category)}</span>
              ${subj.note ? `<span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600">${S.escHtml(subj.note)}</span>` : ''}
            </div>
          </td>
          <td class="py-2.5 px-2 text-center">
            <input type="number" min="0.5" max="5" step="0.1" value="${Number(subj.weight).toFixed(1)}" data-id="${subj.id}" class="score-input w-14 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold weight-inp" />
          </td>
          ${subj.scores.map((v, i) => {
            const isDisabled = S.isSemesterDisabled(st.level, subj, i);
            if (isDisabled) {
              return `<td class="py-2.5 px-1.5 text-center"><span title="Tidak berlaku untuk semester ini" class="inline-flex items-center justify-center w-[62px] py-1.5 rounded-lg text-xs font-semibold text-slate-300 select-none">—</span></td>`;
            }
            return `
            <td class="py-2.5 px-1.5 text-center">
              <input type="number" min="0" max="100" step="0.1" placeholder="-" value="${v ?? ''}" data-id="${subj.id}" data-sem="${i}" class="score-input py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold score-inp" />
            </td>
            `;
          }).join('')}
          <td class="py-2.5 px-3 text-center"><span class="px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums bg-cyan-50 text-[#0A7E8E]">${S.fmt(subj.avg)}</span></td>
          <td class="py-2.5 px-3 text-center"><button type="button" data-del="${subj.id}" aria-label="Hapus ${S.escHtml(subj.name)}" title="Hapus mata pelajaran" class="del-btn p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button></td>
        </tr>
      `;
    }).join('');

    document.getElementById('tableFoot').innerHTML = `
      <td class="py-3.5 px-4" colspan="2">Rata-rata Semester ${st.weighted ? '(Berbobot)' : '(Biasa)'}</td>
      ${a.semStats.map(x => `<td class="py-3.5 px-2 text-center tabular-nums text-[#0B4A6F]">${S.fmt(x.avg)}</td>`).join('')}
      <td class="py-3.5 px-3 text-center tabular-nums text-base text-[#0A7E8E]">${S.fmt(a.overallAvg)}</td>
      <td></td>
    `;

    document.querySelectorAll('.score-inp').forEach(inp => {
      inp.addEventListener('change', e => {
        const s = st.subjects.find(x => x.id === e.target.dataset.id);
        const sem = Number(e.target.dataset.sem);
        const raw = e.target.value.trim();
        if (!s) return;
        if (raw === '') s.scores[sem] = null;
        else {
          const n = Number(raw);
          if (!Number.isFinite(n) || n < 0 || n > 100) { e.target.classList.add('invalid'); UI.toast('Nilai harus 0–100', 'error'); return; }
          s.scores[sem] = Math.round(n * 10) / 10;
        }
        S.save(st);
        render();
      });
    });

    document.querySelectorAll('.weight-inp').forEach(inp => {
      inp.addEventListener('change', e => {
        const s = st.subjects.find(x => x.id === e.target.dataset.id);
        const n = Number(e.target.value);
        if (!s || !Number.isFinite(n) || n < 0.5 || n > 5) { UI.toast('Bobot harus 0.5–5.0', 'error'); render(); return; }
        s.weight = Math.round(n * 10) / 10;
        S.save(st);
        render();
      });
    });

    document.querySelectorAll('.del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const subj = st.subjects.find(x => x.id === btn.dataset.del);
        if (!subj) return;
        if (shouldSkipDeleteWarn()) {
          deleteSubject(subj.id);
        } else {
          openDeleteModal(subj);
        }
      });
    });

    if (window.lucide) lucide.createIcons();
  }

  document.querySelectorAll('.cat-chip').forEach(btn => btn.addEventListener('click', () => { catFilter = btn.dataset.cat; render(); }));
  document.getElementById('searchBox').addEventListener('input', e => { query = e.target.value; render(); });
  document.getElementById('weightToggle').addEventListener('change', e => { st.weighted = e.target.checked; S.save(st); render(); });

  document.getElementById('addSubjForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('newSubjName').value.trim();
    if (!name) return;
    st.subjects.push({
      id: 'subj_' + Date.now(),
      name,
      category: document.getElementById('newSubjCat').value,
      note: 'Tambahan',
      weight: Math.min(5, Math.max(0.5, Number(document.getElementById('newSubjWeight').value) || 1)),
      scores: [null, null, null, null, null]
    });
    document.getElementById('newSubjName').value = '';
    S.save(st);
    render();
    UI.toast(`"${name}" ditambahkan`);
  });

  // =========================
  // FITUR PINDAI RAPOR (OCR LOKAL)
  // =========================
  function openOcrModal() {
    const OCR = window.KR_OCR;
    if (!OCR) {
      UI.toast('Modul OCR belum siap. Muat ulang halaman lalu coba lagi.', 'error');
      return;
    }
    const existing = document.getElementById('ocrScanModal');
    if (existing) existing.remove();

    const meta = S.getLevelMeta(st.level);
    let selectedFile = null;
    let previewUrl = null;
    let rotation = 0;
    let enhance = true;
    let targetSem = 0;
    let isScanning = false;
    let lastMode = '';
    let lastRawText = '';
    let draftRows = [];

    for (let i = 0; i < 5; i++) {
      const filled = st.subjects.filter(s => !S.isSemesterDisabled(st.level, s, i) && S.isValidScore(s.scores[i])).length;
      if (filled === 0) { targetSem = i; break; }
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'ocrScanModal';
    backdrop.className = 'no-print fixed inset-0 z-[75] modal-backdrop flex items-center justify-center p-3 sm:p-4';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'ocrModalTitle');

    backdrop.innerHTML = `
      <div class="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div class="flex items-start gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 text-[#0A7E8E] flex items-center justify-center shrink-0">
              <i data-lucide="scan-line" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <h2 id="ocrModalTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">Pindai Rapor Otomatis</h2>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <i data-lucide="shield-check" class="w-3 h-3"></i>
                  100% Lokal
                </span>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">Foto rapor atau PDF e-Rapor diproses langsung di perangkat Anda—tidak dikirim ke server.</p>
            </div>
          </div>
          <button id="ocrCloseX" type="button" aria-label="Tutup" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer shrink-0">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>

        <div id="ocrModalBody" class="p-5 overflow-y-auto flex-1 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label for="ocrSemSelect" class="block text-xs font-extrabold text-slate-800">Simpan hasil pindai ke Semester:</label>
              <p class="text-[11px] text-slate-500">Jenjang aktif: <strong>${S.escHtml(C.LEVEL_LABELS[st.level])}</strong></p>
            </div>
            <select id="ocrSemSelect" class="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0FA4B6]">
              ${meta.semShortLabels.map((lbl, i) => `<option value="${i}" ${i === targetSem ? 'selected' : ''}>Sem ${i + 1} (${S.escHtml(lbl)})</option>`).join('')}
            </select>
          </div>

          <div id="ocrUploadZone" class="rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#0FA4B6] bg-slate-50/70 p-5 text-center space-y-3 transition">
            <div class="w-12 h-12 mx-auto rounded-2xl bg-white border border-slate-200 text-[#0A7E8E] flex items-center justify-center shadow-sm">
              <i data-lucide="file-scan" class="w-6 h-6"></i>
            </div>
            <div>
              <p class="text-sm font-bold text-slate-800">Pilih Foto Rapor atau File PDF e-Rapor</p>
              <p class="text-xs text-slate-500 mt-0.5">Format: JPG, PNG, WebP, atau PDF e-Rapor (paling akurat &amp; cepat)</p>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <label class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-xs font-bold cursor-pointer transition shadow-sm">
                <i data-lucide="camera" class="w-4 h-4"></i>
                <span>Foto / Galeri</span>
                <input id="ocrImageInput" type="file" accept="image/*" class="hidden" />
              </label>
              <label class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition">
                <i data-lucide="file-text" class="w-4 h-4"></i>
                <span>Pilih PDF e-Rapor</span>
                <input id="ocrPdfInput" type="file" accept="application/pdf,.pdf" class="hidden" />
              </label>
            </div>
            <details class="text-left rounded-xl bg-white border border-slate-200 p-3 mt-2">
              <summary class="text-xs font-bold text-slate-600 cursor-pointer select-none">Tips agar hasil pindai akurat</summary>
              <ul class="mt-2 space-y-1 text-[11px] text-slate-600 list-disc pl-4">
                <li>Jika punya <strong>file PDF e-Rapor asli</strong> dari sekolah, pilih PDF—ekstraksi teksnya jauh lebih cepat dan akurat dibanding foto.</li>
                <li>Untuk foto kamera, pastikan pencahayaan terang, kertas rata, dan foto tegak lurus (gunakan tombol <strong>Putar 90°</strong> jika miring).</li>
                <li>Anda selalu dapat memeriksa dan mengedit angka yang terdeteksi sebelum menekan <strong>Terapkan Nilai</strong>.</li>
              </ul>
            </details>
          </div>

          <div id="ocrPreviewBox" class="hidden space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0">
                <p id="ocrFileName" class="text-xs font-bold text-slate-800 truncate"></p>
                <p class="text-[11px] text-slate-500">Pastikan posisi teks tegak lurus sebelum mulai memindai.</p>
              </div>
              <div class="flex items-center gap-1.5">
                <button id="ocrRotateBtn" type="button" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                  <i data-lucide="rotate-cw" class="w-3.5 h-3.5"></i>
                  <span>Putar 90°</span>
                </button>
                <button id="ocrChangeFileBtn" type="button" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
                  <span>Ganti File</span>
                </button>
              </div>
            </div>
            <div class="max-h-56 overflow-hidden rounded-xl bg-slate-900/5 border border-slate-200 flex items-center justify-center p-2">
              <img id="ocrPreviewImg" alt="Pratinjau rapor" class="max-h-52 object-contain rounded-lg transition-transform duration-200" />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input id="ocrEnhanceCheck" type="checkbox" checked class="w-4 h-4 rounded accent-[#0FA4B6]" />
                <span>Tingkatkan kontras foto (disarankan untuk foto kamera)</span>
              </label>
              <button id="ocrStartBtn" type="button" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer">
                <i data-lucide="sparkles" class="w-4 h-4"></i>
                <span>Mulai Pindai</span>
              </button>
            </div>
          </div>

          <div id="ocrProgressBox" class="hidden p-4 rounded-2xl bg-cyan-50/70 border border-cyan-200 space-y-2.5">
            <div class="flex items-center justify-between gap-2 text-xs font-bold text-[#0B4A6F]">
              <span id="ocrProgressMsg" class="inline-flex items-center gap-2">
                <i data-lucide="refresh-cw" class="w-4 h-4 animate-spin"></i>
                <span>Memindai rapor…</span>
              </span>
              <span id="ocrProgressPct" class="tabular-nums">0%</span>
            </div>
            <div class="w-full h-2 rounded-full bg-cyan-100 overflow-hidden">
              <div id="ocrProgressBar" class="h-full bg-[#0FA4B6] rounded-full transition-all duration-200" style="width: 5%"></div>
            </div>
            <p class="text-[11px] text-slate-600">Pemindaian pertama kali perlu mengunduh kamus Bahasa Indonesia (~10 MB) sekali saja, lalu disimpan di browser.</p>
          </div>

          <div id="ocrResultBox" class="hidden space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span id="ocrSummaryBadge" class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold bg-cyan-100 text-[#0A7E8E]"></span>
                <span id="ocrModeBadge" class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600"></span>
              </div>
              <button id="ocrRescanBtn" type="button" class="inline-flex items-center gap-1 text-xs font-bold text-[#0A7E8E] hover:underline cursor-pointer">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                <span>Pindai file lain</span>
              </button>
            </div>

            <label class="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-semibold text-amber-900 cursor-pointer select-none">
              <input id="ocrSkipFilledCheck" type="checkbox" class="w-4 h-4 rounded accent-[#0FA4B6]" />
              <span>Jangan timpa mapel yang sudah punya nilai di semester ini</span>
            </label>

            <div id="ocrRowsList" class="space-y-2"></div>

            <details id="ocrRawDetails" class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <summary class="text-xs font-bold text-slate-600 cursor-pointer select-none">Lihat / edit teks mentah hasil pindai (atau tempel teks e-Rapor)</summary>
              <div class="mt-2.5 space-y-2">
                <textarea id="ocrRawTextarea" rows="5" placeholder="Tempel teks daftar mapel &amp; nilai dari PDF e-Rapor di sini, lalu klik Baca Ulang Teks…" class="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-700 focus:outline-none focus:border-[#0FA4B6]"></textarea>
                <div class="flex justify-end">
                  <button id="ocrReparseBtn" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer">
                    <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
                    <span>Baca Ulang Teks</span>
                  </button>
                </div>
              </div>
            </details>
          </div>
        </div>

        <div class="px-5 py-3.5 border-t border-slate-100 bg-slate-50/80 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0">
          <button id="ocrPasteManualBtn" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 transition cursor-pointer">
            <i data-lucide="clipboard-paste" class="w-4 h-4"></i>
            <span>Tempel Teks Rapor</span>
          </button>
          <div class="flex flex-col-reverse sm:flex-row gap-2">
            <button id="ocrCancelBtn" type="button" class="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition cursor-pointer">
              Batal
            </button>
            <button id="ocrApplyBtn" type="button" disabled class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0FA4B6] hover:bg-[#0A7E8E] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold transition cursor-pointer">
              <i data-lucide="check-circle-2" class="w-4 h-4"></i>
              <span id="ocrApplyBtnText">Terapkan Nilai</span>
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    if (window.lucide) lucide.createIcons();

    const semSelect = document.getElementById('ocrSemSelect');
    const uploadZone = document.getElementById('ocrUploadZone');
    const imgInput = document.getElementById('ocrImageInput');
    const pdfInput = document.getElementById('ocrPdfInput');
    const previewBox = document.getElementById('ocrPreviewBox');
    const previewImg = document.getElementById('ocrPreviewImg');
    const fileNameEl = document.getElementById('ocrFileName');
    const rotateBtn = document.getElementById('ocrRotateBtn');
    const changeFileBtn = document.getElementById('ocrChangeFileBtn');
    const enhanceCheck = document.getElementById('ocrEnhanceCheck');
    const startBtn = document.getElementById('ocrStartBtn');
    const progressBox = document.getElementById('ocrProgressBox');
    const progressMsg = document.getElementById('ocrProgressMsg');
    const progressPct = document.getElementById('ocrProgressPct');
    const progressBar = document.getElementById('ocrProgressBar');
    const resultBox = document.getElementById('ocrResultBox');
    const summaryBadge = document.getElementById('ocrSummaryBadge');
    const modeBadge = document.getElementById('ocrModeBadge');
    const skipFilledCheck = document.getElementById('ocrSkipFilledCheck');
    const rowsList = document.getElementById('ocrRowsList');
    const rawDetails = document.getElementById('ocrRawDetails');
    const rawTextarea = document.getElementById('ocrRawTextarea');
    const reparseBtn = document.getElementById('ocrReparseBtn');
    const rescanBtn = document.getElementById('ocrRescanBtn');
    const pasteManualBtn = document.getElementById('ocrPasteManualBtn');
    const applyBtn = document.getElementById('ocrApplyBtn');
    const applyBtnText = document.getElementById('ocrApplyBtnText');

    const cleanupPreview = () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
    };

    const closeModal = () => {
      if (isScanning) return;
      cleanupPreview();
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
    };

    const onKey = (e) => {
      if (e.key === 'Escape' && !isScanning) closeModal();
    };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && !isScanning) closeModal();
    });
    document.getElementById('ocrCloseX').addEventListener('click', closeModal);
    document.getElementById('ocrCancelBtn').addEventListener('click', closeModal);

    function updateApplyButton() {
      const skipFilled = skipFilledCheck.checked;
      const validRows = draftRows.filter(r => {
        if (!r.included || !r.subjectId) return false;
        const n = Number(r.score);
        if (!Number.isFinite(n) || n < 0 || n > 100) return false;
        const subj = st.subjects.find(s => s.id === r.subjectId);
        if (!subj || S.isSemesterDisabled(st.level, subj, targetSem)) return false;
        if (skipFilled && S.isValidScore(subj.scores[targetSem])) return false;
        return true;
      });
      applyBtn.disabled = validRows.length === 0 || isScanning;
      applyBtnText.textContent = validRows.length > 0
        ? `Terapkan ${validRows.length} Nilai ke Sem ${targetSem + 1}`
        : 'Terapkan Nilai';
    }

    function renderDraftRows() {
      const activeSubjects = st.subjects.filter(s => !S.isSemesterDisabled(st.level, s, targetSem));
      summaryBadge.textContent = draftRows.length > 0
        ? `${draftRows.length} mapel terdeteksi`
        : 'Belum ada mapel cocok';
      const modeMap = {
        'pdf-text': 'Ekstraksi Teks PDF e-Rapor',
        'pdf-ocr': 'OCR PDF Hasil Scan',
        'image-ocr': 'OCR Foto Lokal',
        'manual-text': 'Parsing Teks Tempel'
      };
      modeBadge.textContent = modeMap[lastMode] || 'Lokal';

      if (!draftRows.length) {
        rowsList.innerHTML = `
          <div class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed space-y-1">
            <p class="font-bold">Belum ada pasangan Mata Pelajaran &amp; Nilai yang terbaca otomatis.</p>
            <p>Coba periksa rotasi foto, pencahayaan, atau buka bagian <strong>teks mentah hasil pindai</strong> di bawah untuk melihat/memperbaiki teks lalu tekan <strong>Baca Ulang Teks</strong>.</p>
          </div>
        `;
        rawDetails.open = true;
        updateApplyButton();
        return;
      }

      rowsList.innerHTML = draftRows.map((row) => {
        const currentSubj = st.subjects.find(s => s.id === row.subjectId);
        const oldVal = currentSubj && S.isValidScore(currentSubj.scores[targetSem]) ? currentSubj.scores[targetSem] : null;
        const confCls = row.confidence === 'high'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-amber-50 text-amber-800 border-amber-200';
        const confLabel = row.confidence === 'high' ? 'Akurat' : 'Cek Ulang';

        return `
          <div class="p-3 rounded-xl border border-slate-200 bg-white flex flex-wrap sm:flex-nowrap items-center gap-2.5" data-row-uid="${row.uid}">
            <input type="checkbox" class="ocr-row-check w-4 h-4 rounded accent-[#0FA4B6] shrink-0 cursor-pointer" data-uid="${row.uid}" ${row.included ? 'checked' : ''} />
            <div class="flex-1 min-w-[180px] space-y-1">
              <select class="ocr-row-subj w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800" data-uid="${row.uid}">
                ${activeSubjects.map(s => `<option value="${s.id}" ${s.id === row.subjectId ? 'selected' : ''}>${S.escHtml(s.name)}</option>`).join('')}
              </select>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${confCls}">${confLabel}</span>
                ${oldVal !== null ? `<span class="text-[10px] font-semibold text-amber-700">Nilai lama: ${oldVal}</span>` : ''}
                ${row.sourceLine ? `<span class="text-[10px] text-slate-400 truncate max-w-[230px]" title="${S.escHtml(row.sourceLine)}">“${S.escHtml(row.sourceLine)}”</span>` : ''}
              </div>
            </div>
            <input type="number" min="0" max="100" step="0.1" value="${row.score}" class="ocr-row-score w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-center text-sm font-extrabold tabular-nums text-[#0B4A6F]" data-uid="${row.uid}" />
          </div>
        `;
      }).join('');

      rowsList.querySelectorAll('.ocr-row-check').forEach(el => {
        el.addEventListener('change', e => {
          const r = draftRows.find(x => x.uid === e.target.dataset.uid);
          if (r) r.included = e.target.checked;
          updateApplyButton();
        });
      });
      rowsList.querySelectorAll('.ocr-row-subj').forEach(el => {
        el.addEventListener('change', e => {
          const r = draftRows.find(x => x.uid === e.target.dataset.uid);
          if (r) r.subjectId = e.target.value;
          renderDraftRows();
        });
      });
      rowsList.querySelectorAll('.ocr-row-score').forEach(el => {
        el.addEventListener('input', e => {
          const r = draftRows.find(x => x.uid === e.target.dataset.uid);
          if (!r) return;
          const n = Number(e.target.value);
          r.score = Number.isFinite(n) ? Math.round(n * 10) / 10 : '';
          e.target.classList.toggle('invalid', !Number.isFinite(n) || n < 0 || n > 100);
          updateApplyButton();
        });
      });

      updateApplyButton();
    }

    function parseAndShow(text, mode) {
      lastRawText = text || '';
      lastMode = mode || lastMode;
      rawTextarea.value = lastRawText;
      const parsed = OCR.parseReportText(lastRawText, st.subjects, st.level, targetSem);
      draftRows = parsed.map((item, idx) => ({
        uid: `ocr_${Date.now()}_${idx}`,
        included: true,
        subjectId: item.subjectId,
        score: item.score,
        confidence: item.confidence,
        sourceLine: item.sourceLine
      }));
      progressBox.classList.add('hidden');
      previewBox.classList.add('hidden');
      uploadZone.classList.add('hidden');
      resultBox.classList.remove('hidden');
      renderDraftRows();
      if (window.lucide) lucide.createIcons();
    }

    async function runScan(file) {
      if (!file || isScanning) return;
      isScanning = true;
      uploadZone.classList.add('hidden');
      previewBox.classList.add('hidden');
      resultBox.classList.add('hidden');
      progressBox.classList.remove('hidden');
      updateApplyButton();

      const setProg = (pct, msg) => {
        const clamped = Math.max(5, Math.min(100, Math.round(pct)));
        progressBar.style.width = `${clamped}%`;
        progressPct.textContent = `${clamped}%`;
        progressMsg.innerHTML = `<i data-lucide="refresh-cw" class="w-4 h-4 animate-spin"></i><span>${S.escHtml(msg)}</span>`;
        if (window.lucide) lucide.createIcons();
      };

      try {
        const res = await OCR.scanFile(file, { rotation, enhance }, setProg);
        setProg(100, 'Mencocokkan mata pelajaran…');
        isScanning = false;
        parseAndShow(res.text, res.mode);
      } catch (err) {
        isScanning = false;
        progressBox.classList.add('hidden');
        uploadZone.classList.remove('hidden');
        UI.toast(err && err.message ? err.message : 'Gagal memindai file rapor.', 'error');
        updateApplyButton();
      }
    }

    function handleSelectedFile(file) {
      if (!file) return;
      selectedFile = file;
      rotation = 0;
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (isPdf) {
        runScan(file);
        return;
      }
      cleanupPreview();
      previewUrl = URL.createObjectURL(file);
      previewImg.src = previewUrl;
      previewImg.style.transform = 'rotate(0deg)';
      fileNameEl.textContent = file.name || 'Foto Rapor';
      uploadZone.classList.add('hidden');
      resultBox.classList.add('hidden');
      previewBox.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    }

    function resetToUpload() {
      if (isScanning) return;
      selectedFile = null;
      draftRows = [];
      cleanupPreview();
      imgInput.value = '';
      pdfInput.value = '';
      previewBox.classList.add('hidden');
      progressBox.classList.add('hidden');
      resultBox.classList.add('hidden');
      uploadZone.classList.remove('hidden');
      updateApplyButton();
    }

    semSelect.addEventListener('change', (e) => {
      targetSem = Number(e.target.value) || 0;
      if (lastRawText && !resultBox.classList.contains('hidden')) {
        parseAndShow(lastRawText, lastMode);
      } else {
        updateApplyButton();
      }
    });

    imgInput.addEventListener('change', e => handleSelectedFile(e.target.files[0]));
    pdfInput.addEventListener('change', e => handleSelectedFile(e.target.files[0]));

    uploadZone.addEventListener('dragover', e => {
      e.preventDefault();
      uploadZone.classList.add('border-[#0FA4B6]', 'bg-cyan-50/50');
    });
    uploadZone.addEventListener('dragleave', () => {
      uploadZone.classList.remove('border-[#0FA4B6]', 'bg-cyan-50/50');
    });
    uploadZone.addEventListener('drop', e => {
      e.preventDefault();
      uploadZone.classList.remove('border-[#0FA4B6]', 'bg-cyan-50/50');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleSelectedFile(file);
    });

    rotateBtn.addEventListener('click', () => {
      rotation = (rotation + 90) % 360;
      previewImg.style.transform = `rotate(${rotation}deg)`;
    });
    enhanceCheck.addEventListener('change', e => { enhance = e.target.checked; });
    changeFileBtn.addEventListener('click', resetToUpload);
    rescanBtn.addEventListener('click', resetToUpload);
    startBtn.addEventListener('click', () => runScan(selectedFile));
    skipFilledCheck.addEventListener('change', updateApplyButton);

    reparseBtn.addEventListener('click', () => {
      parseAndShow(rawTextarea.value, lastMode || 'manual-text');
      UI.toast('Teks berhasil dibaca ulang');
    });

    pasteManualBtn.addEventListener('click', () => {
      uploadZone.classList.add('hidden');
      previewBox.classList.add('hidden');
      progressBox.classList.add('hidden');
      resultBox.classList.remove('hidden');
      lastMode = 'manual-text';
      rawDetails.open = true;
      renderDraftRows();
      rawTextarea.focus();
    });

    applyBtn.addEventListener('click', () => {
      const skipFilled = skipFilledCheck.checked;
      let applied = 0;
      for (const row of draftRows) {
        if (!row.included || !row.subjectId) continue;
        const n = Number(row.score);
        if (!Number.isFinite(n) || n < 0 || n > 100) continue;
        const subj = st.subjects.find(s => s.id === row.subjectId);
        if (!subj || S.isSemesterDisabled(st.level, subj, targetSem)) continue;
        if (skipFilled && S.isValidScore(subj.scores[targetSem])) continue;
        subj.scores[targetSem] = Math.round(n * 10) / 10;
        applied++;
      }
      if (applied > 0) {
        S.save(st);
        render();
        closeModal();
        UI.toast(`${applied} nilai berhasil diterapkan ke Sem ${targetSem + 1}`);
      } else {
        UI.toast('Tidak ada nilai yang diterapkan.', 'error');
      }
    });
  }

  const openOcrBtn = document.getElementById('openOcrBtn');
  if (openOcrBtn) {
    openOcrBtn.addEventListener('click', openOcrModal);
  }

  UI.renderHeader('input-nilai', st, () => { catFilter = 'Semua'; render(); });
  render();
})();
