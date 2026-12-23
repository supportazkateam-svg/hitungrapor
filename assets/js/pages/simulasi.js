(function () {
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();
  let chart = null;

  const TKA_SUBJECTS = {
    SD: [
      { key: 'bind', label: 'Bahasa Indonesia' },
      { key: 'mtk', label: 'Matematika' }
    ],
    SMP: [
      { key: 'bind', label: 'Bahasa Indonesia' },
      { key: 'mtk', label: 'Matematika' }
    ],
    SMA: [
      { key: 'bind', label: 'Bahasa Indonesia' },
      { key: 'mtk', label: 'Matematika' },
      { key: 'bing', label: 'Bahasa Inggris' },
      { key: 'pil1', label: 'Mapel Pilihan 1' },
      { key: 'pil2', label: 'Mapel Pilihan 2' }
    ]
  };

  const TKA_ROLE_TEXT = {
    SD: 'Pada jenjang SD/MI (Kelas 6), TKA mengujikan Bahasa Indonesia & Matematika. Hasilnya dapat menjadi validator rapor pada SPMB jalur prestasi sesuai kebijakan daerah (contoh: Jatim 2026 memakai 60% Rapor + 40% TKA).',
    SMP: 'Pada jenjang SMP/MTs (Kelas 9), TKA mengujikan Bahasa Indonesia & Matematika. Hasilnya dapat menjadi validator rapor pada SPMB jalur prestasi sesuai kebijakan daerah (contoh: Jatim 2026 memakai 60% Rapor + 40% TKA).',
    SMA: 'Pada jenjang SMA/MA (Kelas 12), TKA 2026 memakai skala skor 200–800 (metode IRT, predikat Istimewa ≥ 725,00 per mapel) dan mengujikan 3 mapel wajib + 2 mapel pilihan. Fungsinya sebagai validator nilai rapor SNBP — skor 200–800 tidak dapat dikonversi langsung ke skala 0–100.'
  };

  function ensureTkaState() {
    if (!st.tka || typeof st.tka !== 'object') {
      st.tka = {
        scores: { SD: {}, SMP: {}, SMA: {} },
        weights: { SD: 40, SMP: 40, SMA: 0 }
      };
    }
    if (!st.tka.scores || typeof st.tka.scores !== 'object') {
      st.tka.scores = { SD: {}, SMP: {}, SMA: {} };
    }
    if (!st.tka.scores[st.level] || typeof st.tka.scores[st.level] !== 'object') {
      st.tka.scores[st.level] = {};
    }
    if (!st.tka.weights || typeof st.tka.weights !== 'object') {
      st.tka.weights = { SD: 40, SMP: 40, SMA: 0 };
    }
    if (!Number.isFinite(Number(st.tka.weights[st.level]))) {
      st.tka.weights[st.level] = st.level === 'SMA' ? 0 : 40;
    }
    return st.tka;
  }

  function getTkaScale(level = st.level) {
    if (level === 'SMA') {
      return { min: 200, max: 800, label: '200–800', isIRT: true, istimewa: 725 };
    }
    return { min: 0, max: 100, label: '0–100', isIRT: false, istimewa: 95 };
  }

  function getTkaWeight() {
    const tka = ensureTkaState();
    const w = Math.min(100, Math.max(0, Number(tka.weights[st.level]) || 0));
    return Math.round(w * 10) / 10;
  }

  const numAnimFrames = new Map();
  const numLastValues = new Map();
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateNumber(el, targetVal, formatter, duration = 260) {
    if (!el) return;
    if (numAnimFrames.has(el)) {
      cancelAnimationFrame(numAnimFrames.get(el));
      numAnimFrames.delete(el);
    }
    if (targetVal === null || targetVal === undefined || !Number.isFinite(targetVal)) {
      numLastValues.delete(el);
      el.textContent = '-';
      return;
    }
    const prevVal = numLastValues.get(el);
    if (prefersReducedMotion || prevVal === undefined || Math.abs(targetVal - prevVal) < 0.005) {
      numLastValues.set(el, targetVal);
      el.textContent = formatter(targetVal);
      return;
    }
    const startVal = prevVal;
    const startTime = performance.now();
    numLastValues.set(el, targetVal);

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      // ease-out cubic: cepat di awal, melambat halus di akhir
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (targetVal - startVal) * eased;
      el.textContent = formatter(current);
      if (progress < 1) {
        numAnimFrames.set(el, requestAnimationFrame(step));
      } else {
        el.textContent = formatter(targetVal);
        numAnimFrames.delete(el);
      }
    }
    numAnimFrames.set(el, requestAnimationFrame(step));
  }

  function renderTkaInputs() {
    const tka = ensureTkaState();
    const scale = getTkaScale();
    const list = TKA_SUBJECTS[st.level] || TKA_SUBJECTS.SMA;
    const grid = document.getElementById('tkaInputsGrid');
    const titleEl = document.getElementById('tkaScaleTitle');
    if (titleEl) {
      titleEl.textContent = scale.isIRT
        ? 'Input Skor TKA (200–800 · Skala IRT 2026)'
        : 'Input Nilai TKA (0–100)';
    }
    if (!grid) return;
    grid.innerHTML = list.map(item => {
      const rawVal = tka.scores[st.level][item.key];
      const inRange = typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal >= scale.min && rawVal <= scale.max;
      const shown = inRange ? rawVal : '';
      return `
        <div>
          <label for="tka_${item.key}" class="block text-xs font-bold text-slate-700 mb-1">${S.escHtml(item.label)}</label>
          <input id="tka_${item.key}" data-tkakey="${item.key}" type="number" min="${scale.min}" max="${scale.max}" step="0.01" placeholder="${scale.min}–${scale.max}" value="${shown}" class="tka-inp w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#0FA4B6]" />
        </div>
      `;
    }).join('');

    grid.querySelectorAll('.tka-inp').forEach(inp => {
      const updateScore = (e, showError) => {
        const key = e.target.dataset.tkakey;
        const raw = e.target.value.trim();
        const t = ensureTkaState();
        const sc = getTkaScale();
        if (raw === '') {
          e.target.classList.remove('invalid');
          delete t.scores[st.level][key];
          S.save(st);
          renderTkaSummary();
          return;
        }
        const n = Number(raw);
        if (!Number.isFinite(n) || n < sc.min || n > sc.max) {
          if (showError) {
            e.target.value = '';
            e.target.classList.remove('invalid');
            delete t.scores[st.level][key];
            S.save(st);
            renderTkaSummary();
            if (sc.isIRT && Number.isFinite(n) && n < sc.min) {
              UI.toast('Skor TKA SMA tidak boleh 0–199 (skala 200–800)', 'error');
            } else {
              UI.toast(`Skor TKA ${st.level} harus ${sc.label}`, 'error');
            }
          } else {
            e.target.classList.add('invalid');
          }
          return;
        }
        e.target.classList.remove('invalid');
        t.scores[st.level][key] = Math.round(n * 100) / 100;
        S.save(st);
        renderTkaSummary();
      };

      inp.addEventListener('input', e => updateScore(e, false));
      inp.addEventListener('change', e => updateScore(e, true));
    });
  }

  function renderTkaSummary(analyticsOverride) {
    const a = analyticsOverride || S.computeAnalytics(st);
    const tka = ensureTkaState();
    const scale = getTkaScale();
    const list = TKA_SUBJECTS[st.level] || TKA_SUBJECTS.SMA;
    const validScores = list
      .map(item => tka.scores[st.level][item.key])
      .filter(v => typeof v === 'number' && Number.isFinite(v) && v >= scale.min && v <= scale.max);
    const diffLabelEl = document.getElementById('tkaDiffLabel');
    if (diffLabelEl) {
      diffLabelEl.textContent = scale.isIRT ? 'Predikat TKA (per mapel)' : 'Selisih (TKA − Rapor)';
    }

    const tkaAvg = validScores.length > 0
      ? validScores.reduce((acc, v) => acc + v, 0) / validScores.length
      : null;
    const raporAvg = a.overallAvg;
    const tkaW = getTkaWeight();
    const raporW = 100 - tkaW;

    const lvlTag = document.getElementById('tkaLevelTag');
    const roleHint = document.getElementById('tkaRoleHint');
    if (lvlTag) lvlTag.textContent = st.level === 'SMA' ? 'SMA / MA · SNBP (5 Mapel)' : `${st.level === 'SD' ? 'SD / MI' : 'SMP / MTs'} · SPMB (2 Mapel)`;
    if (roleHint) roleHint.textContent = TKA_ROLE_TEXT[st.level] || TKA_ROLE_TEXT.SMA;

    const fmtPct = (v) => Number.isInteger(v) ? String(v) : v.toFixed(1);
    const slider = document.getElementById('tkaWeightSlider');
    const wLabel = document.getElementById('tkaWeightLabel');
    const raporWInp = document.getElementById('tkaRaporWeightInput');
    const tkaWInp = document.getElementById('tkaWeightInput');
    if (slider) slider.value = String(tkaW);
    if (raporWInp && document.activeElement !== raporWInp) raporWInp.value = fmtPct(raporW);
    if (tkaWInp && document.activeElement !== tkaWInp) tkaWInp.value = fmtPct(tkaW);
    if (wLabel) wLabel.textContent = tkaW === 0 ? '100% Rapor · Validator Murni' : `${fmtPct(raporW)}% Rapor · ${fmtPct(tkaW)}% TKA`;

    document.querySelectorAll('.tka-preset').forEach(btn => {
      const act = Math.abs(Number(btn.dataset.tkaw) - tkaW) < 0.01;
      btn.className = act
        ? 'tka-preset px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#0FA4B6] bg-[#0FA4B6] text-white transition'
        : 'tka-preset px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition';
    });

    const fmtSigned = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
    animateNumber(document.getElementById('tkaRaporAvg'), raporAvg, v => v.toFixed(2));
    animateNumber(document.getElementById('tkaAvgVal'), tkaAvg, v => v.toFixed(2));

    const diffEl = document.getElementById('tkaDiffVal');
    const badgeEl = document.getElementById('tkaStatusBadge');
    const msgEl = document.getElementById('tkaStatusMsg');
    const combEl = document.getElementById('tkaCombinedVal');
    const combFormula = document.getElementById('tkaCombinedFormula');

    if (tkaAvg === null) {
      animateNumber(diffEl, null, fmtSigned);
      badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-600';
      badgeEl.textContent = 'Menunggu Nilai TKA';
      msgEl.textContent = `Masukkan minimal 1 nilai TKA (${validScores.length}/${list.length} terisi) untuk memvalidasi konsistensi nilai rapor Anda.`;
      animateNumber(combEl, raporAvg, v => v.toFixed(2));
      combFormula.textContent = tkaW === 0
        ? 'Mode Validator Murni (tidak mengubah skor rapor).'
        : 'Menampilkan rata-rata rapor sampai nilai TKA diisi.';
      return;
    }

    if (raporAvg === null) {
      animateNumber(diffEl, null, fmtSigned);
      badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800';
      badgeEl.textContent = 'Isi Rapor Dulu';
      msgEl.textContent = `Rata-rata TKA Anda ${tkaAvg.toFixed(2)} (skala ${scale.label}, ${validScores.length}/${list.length} mapel terisi). Isi nilai rapor di halaman Nilai untuk melanjutkan simulasi.`;
      animateNumber(combEl, null, v => v.toFixed(2));
      combFormula.textContent = 'Membutuhkan rata-rata rapor untuk simulasi gabungan.';
      return;
    }

    if (scale.isIRT) {
      // Skala resmi TKA SMA 2026: 200–800 (IRT). Tidak boleh dikurangkan langsung dengan rapor 0–100.
      const allFilled = validScores.length === list.length;
      const allIstimewa = allFilled && validScores.every(v => v >= scale.istimewa);
      const istimewaCount = validScores.filter(v => v >= scale.istimewa).length;
      if (numAnimFrames.has(diffEl)) {
        cancelAnimationFrame(numAnimFrames.get(diffEl));
        numAnimFrames.delete(diffEl);
      }
      numLastValues.delete(diffEl);
      diffEl.textContent = allIstimewa ? 'Istimewa' : `${istimewaCount}/${validScores.length} ≥ 725`;

      if (allIstimewa) {
        badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800';
        badgeEl.textContent = 'Predikat Istimewa';
        msgEl.textContent = `Seluruh ${list.length} mapel TKA mencapai ≥ 725,00 (rata-rata ${tkaAvg.toFixed(2)} pada skala 200–800). Nilai rapor sangat tervalidasi.`;
      } else {
        badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-indigo-100 text-indigo-800';
        badgeEl.textContent = 'Validator Skala IRT';
        msgEl.textContent = `Rata-rata TKA SMA: ${tkaAvg.toFixed(2)} (skala 200–800, ${validScores.length}/${list.length} mapel terisi). Predikat Istimewa berlaku jika setiap mapel ≥ 725,00; kategori Baik/Memadai/Kurang resmi tercantum per mapel di SHTKA.`;
      }

      if (tkaW === 0) {
        animateNumber(combEl, raporAvg, v => v.toFixed(2));
        combFormula.textContent = 'Mode Validator Murni: skor tetap 100% dari rata-rata rapor (skala 200–800 tidak dicampur).';
      } else {
        // Normalisasi linier hanya untuk ilustrasi simulasi pribadi, bukan konversi resmi Kemendikdasmen.
        const tkaNorm = (tkaAvg - 200) / 6;
        const combined = (raporAvg * raporW + tkaNorm * tkaW) / 100;
        animateNumber(combEl, combined, v => v.toFixed(2));
        combFormula.textContent = `Estimasi simulasi: (${raporAvg.toFixed(2)} × ${fmtPct(raporW)}%) + (skala TKA ~${tkaNorm.toFixed(2)} × ${fmtPct(tkaW)}%) — bukan konversi resmi Kemendikdasmen.`;
      }
      return;
    }

    const diff = tkaAvg - raporAvg;
    animateNumber(diffEl, diff, fmtSigned);

    if (diff > 5) {
      badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800';
      badgeEl.textContent = 'Di Atas Ekspektasi Rapor';
      msgEl.textContent = `Capaian TKA (${tkaAvg.toFixed(2)}) lebih tinggi ${diff.toFixed(2)} poin dari rata-rata rapor (${raporAvg.toFixed(2)}). Nilai rapor sangat tervalidasi.`;
    } else if (diff >= -5) {
      badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-cyan-100 text-[#0A7E8E]';
      badgeEl.textContent = 'Selaras / Tervalidasi';
      msgEl.textContent = `Capaian TKA (${tkaAvg.toFixed(2)}) konsisten dengan rata-rata rapor (${raporAvg.toFixed(2)}) dengan selisih wajar ${diff >= 0 ? '+' : ''}${diff.toFixed(2)} poin.`;
    } else if (diff >= -10) {
      badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800';
      badgeEl.textContent = 'Perlu Evaluasi';
      msgEl.textContent = `Rata-rata TKA (${tkaAvg.toFixed(2)}) terpaut ${Math.abs(diff).toFixed(2)} poin di bawah rapor (${raporAvg.toFixed(2)}). Perkuat latihan soal penalaran pada mapel TKA.`;
    } else {
      badgeEl.className = 'inline-flex px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800';
      badgeEl.textContent = 'Kesenjangan Besar';
      msgEl.textContent = `Rata-rata TKA (${tkaAvg.toFixed(2)}) lebih rendah ${Math.abs(diff).toFixed(2)} poin dari rapor (${raporAvg.toFixed(2)}). Fokus tingkatkan penguasaan materi terstandar.`;
    }

    if (tkaW === 0) {
      animateNumber(combEl, raporAvg, v => v.toFixed(2));
      combFormula.textContent = 'Mode Validator Murni: skor tetap 100% dari rata-rata rapor (TKA hanya pembanding).';
    } else {
      const combined = (raporAvg * raporW + tkaAvg * tkaW) / 100;
      animateNumber(combEl, combined, v => v.toFixed(2));
      combFormula.textContent = `(${raporAvg.toFixed(2)} × ${fmtPct(raporW)}%) + (${tkaAvg.toFixed(2)} × ${fmtPct(tkaW)}%) = ${combined.toFixed(2)}`;
    }
  }

  function render() {
    const meta = S.getLevelMeta(st.level);
    const a = S.computeAnalytics(st);
    const sim = S.computeSimulation(st, a);

    document.getElementById('targetInput').value = st.targetAverage.toFixed(1);
    document.getElementById('targetSlider').value = Math.max(60, Math.min(100, st.targetAverage));
    document.getElementById('targetCampusLabel').textContent = meta.targetLabel;
    document.getElementById('targetCampusInput').placeholder = meta.targetPlaceholder;
    document.getElementById('targetCampusInput').value = st.profile.targetCampus;
    document.getElementById('simRangeHint').textContent = `Rentang Semester 1–5: ${meta.semRangeText}`;

    document.querySelectorAll('.scope-btn').forEach(btn => {
      const act = btn.dataset.scope === st.simScope;
      btn.className = act ? 'scope-btn p-3 rounded-xl border-2 border-[#0FA4B6] bg-cyan-50 text-[#0B4A6F] text-left' : 'scope-btn p-3 rounded-xl border-2 border-slate-200 bg-white text-slate-600 text-left';
    });

    document.getElementById('simCurrent').textContent = S.fmt(a.overallAvg);
    document.getElementById('simNeeded').textContent = S.fmt(sim.needed);
    document.getElementById('simMsg').textContent = sim.message;
    const badgeMap = {
      achieved: ['bg-emerald-600 text-white', 'Target Tercapai'],
      ok: ['bg-[#0FA4B6] text-white', 'Realistis & Terukur'],
      tight: ['bg-amber-500 text-white', 'Target Cukup Ketat'],
      impossible: ['bg-rose-600 text-white', 'Di Luar Batas 100']
    };
    const [bCls, bLbl] = badgeMap[sim.feasibility] || badgeMap.ok;
    const badge = document.getElementById('simBadge');
    badge.className = `inline-flex px-3 py-1 rounded-full text-xs font-extrabold uppercase ${bCls}`;
    badge.textContent = bLbl;

    chart = UI.renderChart('simChart', chart, st, a, sim);
    renderTkaInputs();
    renderTkaSummary(a);
    if (window.lucide) lucide.createIcons();
  }

  document.getElementById('targetSlider').addEventListener('input', e => { st.targetAverage = Number(e.target.value); S.save(st); render(); });
  document.getElementById('targetInput').addEventListener('change', e => { st.targetAverage = Math.min(100, Math.max(0, Number(e.target.value) || 0)); S.save(st); render(); });
  document.getElementById('targetCampusInput').addEventListener('input', e => { st.profile.targetCampus = e.target.value; S.save(st); });
  document.querySelectorAll('.scope-btn').forEach(btn => btn.addEventListener('click', () => { st.simScope = btn.dataset.scope; S.save(st); render(); }));

  function setTkaWeight(rawTkaW) {
    const n = Number(rawTkaW);
    if (!Number.isFinite(n)) return;
    const clamped = Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
    const tka = ensureTkaState();
    tka.weights[st.level] = clamped;
    S.save(st);
    renderTkaSummary();
  }

  const tkaSlider = document.getElementById('tkaWeightSlider');
  if (tkaSlider) {
    tkaSlider.addEventListener('input', e => setTkaWeight(e.target.value));
  }

  const tkaWInp = document.getElementById('tkaWeightInput');
  if (tkaWInp) {
    tkaWInp.addEventListener('input', e => {
      if (e.target.value.trim() === '') return;
      const n = Number(e.target.value);
      if (Number.isFinite(n) && n >= 0 && n <= 100) setTkaWeight(n);
    });
    tkaWInp.addEventListener('change', e => {
      const n = Number(e.target.value);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        UI.toast('Bobot TKA harus 0–100%', 'error');
        renderTkaSummary();
        return;
      }
      setTkaWeight(n);
    });
  }

  const tkaRaporWInp = document.getElementById('tkaRaporWeightInput');
  if (tkaRaporWInp) {
    tkaRaporWInp.addEventListener('input', e => {
      if (e.target.value.trim() === '') return;
      const n = Number(e.target.value);
      if (Number.isFinite(n) && n >= 0 && n <= 100) setTkaWeight(100 - n);
    });
    tkaRaporWInp.addEventListener('change', e => {
      const n = Number(e.target.value);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        UI.toast('Bobot Rapor harus 0–100%', 'error');
        renderTkaSummary();
        return;
      }
      setTkaWeight(100 - n);
    });
  }

  document.querySelectorAll('.tka-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const tka = ensureTkaState();
      tka.weights[st.level] = Number(btn.dataset.tkaw);
      S.save(st);
      renderTkaSummary();
    });
  });

  const tkaResetBtn = document.getElementById('tkaResetBtn');
  if (tkaResetBtn) {
    tkaResetBtn.addEventListener('click', () => {
      const tka = ensureTkaState();
      tka.scores[st.level] = {};
      S.save(st);
      renderTkaInputs();
      renderTkaSummary();
      UI.toast('Nilai TKA dikosongkan');
    });
  }

  UI.renderHeader('simulasi', st, () => render());
  render();
})();
