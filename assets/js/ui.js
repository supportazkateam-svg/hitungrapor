window.KR_UI = (function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  let toastTimer = null;

  function renderHeader(activePage, st, onLevelChange) {
    const meta = S.getLevelMeta(st.level);
    const navItems = [
      { key: 'jenjang', label: 'Jenjang', href: '/jenjang', icon: 'school' },
      { key: 'ringkasan', label: 'Ringkasan', href: '/ringkasan', icon: 'layout-dashboard' },
      { key: 'input-nilai', label: 'Input Nilai', href: '/input-nilai', icon: 'book-open-check' },
      { key: 'simulasi', label: 'Simulasi', href: '/simulasi', icon: 'target' },
      { key: 'laporan', label: 'Laporan', href: '/laporan', icon: 'file-text' }
    ];

    const header = document.getElementById('appHeader');
    if (!header) return;

    header.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <a href="/ringkasan" class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl hero-gradient flex items-center justify-center text-white shadow-sm shrink-0">
            <i data-lucide="graduation-cap" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">Kalkulator Rapor Pro</span>
              <span class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">${S.escHtml(meta.badge)}</span>
            </div>
            <p class="hidden sm:block text-xs text-slate-500 truncate">${S.escHtml(meta.semRangeText)}</p>
          </div>
        </a>

        <nav class="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl" aria-label="Navigasi Utama">
          ${navItems.map(n => `
            <a href="${n.href}" class="nav-pill px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 whitespace-nowrap ${n.key === activePage ? 'nav-pill-active' : 'text-slate-600 hover:text-slate-900'}">
              <i data-lucide="${n.icon}" class="w-4 h-4"></i>
              ${n.label}
            </a>
          `).join('')}
        </nav>

        <div class="flex items-center gap-2 shrink-0">
          <div class="relative hidden sm:block">
            <select id="globalLevelSelect" aria-label="Pilih jenjang" class="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold rounded-xl pl-3 pr-8 py-2 cursor-pointer focus:outline-none">
              <option value="SD" ${st.level === 'SD' ? 'selected' : ''}>SD / MI</option>
              <option value="SMP" ${st.level === 'SMP' ? 'selected' : ''}>SMP / MTs</option>
              <option value="SMA" ${st.level === 'SMA' ? 'selected' : ''}>SMA / MA</option>
            </select>
            <i data-lucide="chevron-down" class="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"></i>
          </div>
          <a href="/laporan" class="inline-flex items-center gap-1.5 bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl shadow-sm transition whitespace-nowrap">
            <i data-lucide="download" class="w-4 h-4"></i>
            <span>Ekspor PDF</span>
          </a>
        </div>
      </div>

      <div class="lg:hidden border-t border-slate-100 bg-white px-3 py-2 flex items-center gap-1 overflow-x-auto">
        ${navItems.map(n => `
          <a href="${n.href}" class="nav-pill px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${n.key === activePage ? 'nav-pill-active' : 'text-slate-600'}">
            <i data-lucide="${n.icon}" class="w-3.5 h-3.5"></i>
            ${n.label}
          </a>
        `).join('')}
        <select id="globalLevelSelectMobile" aria-label="Jenjang" class="sm:hidden ml-auto bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold rounded-lg px-2 py-1.5 shrink-0">
          <option value="SD" ${st.level === 'SD' ? 'selected' : ''}>SD/MI</option>
          <option value="SMP" ${st.level === 'SMP' ? 'selected' : ''}>SMP/MTs</option>
          <option value="SMA" ${st.level === 'SMA' ? 'selected' : ''}>SMA/MA</option>
        </select>
      </div>
    `;

    ['globalLevelSelect', 'globalLevelSelectMobile'].forEach(id => {
      const sel = document.getElementById(id);
      if (sel) {
        sel.addEventListener('change', e => {
          S.switchLevel(st, e.target.value);
          toast(`Jenjang diubah ke ${C.LEVEL_LABELS[st.level]} (${S.getLevelMeta(st.level).program})`);
          if (typeof onLevelChange === 'function') onLevelChange(st);
          renderHeader(activePage, st, onLevelChange);
        });
      }
    });

    if (window.lucide) lucide.createIcons();
  }

  function toast(msg) {
    let el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] hidden items-center gap-2 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xl';
      el.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400"></i><span id="appToastText"></span>`;
      document.body.appendChild(el);
    }
    document.getElementById('appToastText').textContent = msg;
    el.classList.remove('hidden');
    el.classList.add('flex');
    if (window.lucide) lucide.createIcons();
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }, 2400);
  }

  function renderChart(canvasId, prevChart, st, analytics, sim) {
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === 'undefined') return null;
    if (prevChart) prevChart.destroy();

    const meta = S.getLevelMeta(st.level);
    const labels = meta.semShortLabels.map((lbl, i) => `S${i + 1} (${lbl})`);
    const actualData = analytics.semStats.map(s => s.avg !== null ? Number(s.avg.toFixed(2)) : null);
    const lastFilledIdx = analytics.filled.length > 0 ? analytics.filled[analytics.filled.length - 1].semester - 1 : -1;
    const projData = labels.map((_, i) => {
      if (analytics.semStats[i].avg === null && sim.projected[i] !== null) return Number(sim.projected[i].toFixed(2));
      if (i === lastFilledIdx && sim.remainingCount > 0) return Number(analytics.semStats[i].avg.toFixed(2));
      return null;
    });
    const targetData = labels.map(() => Number(sim.target.toFixed(2)));
    const allVals = [...actualData, ...projData, ...targetData].filter(v => v !== null);
    const minV = allVals.length ? Math.max(0, Math.floor(Math.min(...allVals) - 4)) : 70;
    const maxV = allVals.length ? Math.min(100, Math.ceil(Math.max(...allVals) + 2)) : 100;

    return new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Nilai Aktual', data: actualData, borderColor: '#0FA4B6', backgroundColor: 'rgba(15,164,182,0.12)', borderWidth: 3, pointBackgroundColor: '#fff', pointBorderColor: '#0FA4B6', pointBorderWidth: 3, pointRadius: 5, tension: 0.32, fill: true },
          { label: 'Proyeksi', data: projData, borderColor: '#6366F1', borderDash: [6, 5], borderWidth: 2.5, pointBackgroundColor: '#6366F1', pointBorderColor: '#fff', pointBorderWidth: 2, pointRadius: 5, tension: 0.25, fill: false, spanGaps: true },
          { label: 'Target', data: targetData, borderColor: '#F59E0B', borderDash: [4, 4], borderWidth: 2, pointRadius: 0, fill: false }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false } },
        scales: {
          y: { min: minV, max: maxV, grid: { color: '#E2E8F0' } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  return { renderHeader, toast, renderChart };
})();
