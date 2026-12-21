(function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();
  let chart = null;

  function render() {
    const meta = S.getLevelMeta(st.level);
    const a = S.computeAnalytics(st);
    const sim = S.computeSimulation(st, a);

    document.getElementById('heroBadge').textContent = `${C.LEVEL_LABELS[st.level]} · Kurikulum Merdeka`;
    document.getElementById('heroMode').textContent = st.weighted ? 'Rata-rata Berbobot' : 'Rata-rata Biasa';
    document.getElementById('heroTitle').textContent = st.profile.name ? `Halo, ${st.profile.name}!` : 'Progres Rapor Semester 1–5';
    document.getElementById('heroTargetText').textContent = st.profile.targetCampus || meta.heroFallback;
    document.getElementById('heroSemRange').textContent = meta.semRangeText;
    document.getElementById('heroAvg').textContent = S.fmt(a.overallAvg);
    document.getElementById('heroTargetVal').textContent = S.fmt(sim.target);
    document.getElementById('heroTrend').textContent = a.trendText;

    document.getElementById('kpiBest').textContent = a.bestSem ? S.fmt(a.bestSem.avg) : '-';
    document.getElementById('kpiBestLbl').textContent = a.bestSem ? `Semester ${a.bestSem.semester} (${meta.semShortLabels[a.bestSem.semester - 1]})` : 'Belum ada data';
    document.getElementById('kpiLow').textContent = a.lowestSem ? S.fmt(a.lowestSem.avg) : '-';
    document.getElementById('kpiLowLbl').textContent = a.lowestSem ? `Semester ${a.lowestSem.semester} (${meta.semShortLabels[a.lowestSem.semester - 1]})` : 'Belum ada data';
    document.getElementById('kpiGap').textContent = sim.gap === null ? '-' : (sim.gap <= 0 ? 'Tercapai' : `-${sim.gap.toFixed(2)}`);
    document.getElementById('kpiSubj').textContent = String(st.subjects.length);
    document.getElementById('kpiFilled').textContent = `${a.filled.length} dari 5 semester terisi`;

    const ranked = a.subjectStats.filter(s => s.avg !== null).sort((x, y) => x.avg - y.avg).slice(0, 4);
    document.getElementById('priorityList').innerHTML = ranked.length
      ? ranked.map(s => `
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div class="flex justify-between gap-2 text-xs font-bold"><span class="truncate">${S.escHtml(s.name)}</span><span class="tabular-nums">${s.avg.toFixed(2)}</span></div>
            <div class="w-full h-1.5 bg-slate-200 rounded-full mt-1.5 overflow-hidden"><div class="h-full ${s.avg < 85 ? 'bg-rose-500' : 'bg-[#0FA4B6]'}" style="width:${Math.min(100, s.avg)}%"></div></div>
          </div>
        `).join('')
      : `<div class="text-xs text-slate-400 text-center py-6">Belum ada nilai terisi.</div>`;

    document.getElementById('semesterCards').innerHTML = a.semStats.map((x, i) => `
      <div class="rounded-xl p-4 border ${x.avg === null ? 'border-dashed border-slate-300 bg-slate-50' : 'border-slate-200 bg-white'}">
        <div class="flex justify-between items-start">
          <div><div class="text-xs font-bold text-slate-700">Semester ${x.semester}</div><div class="text-[10px] font-semibold text-[#0A7E8E]">${meta.semShortLabels[i]}</div></div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-[#0A7E8E]">${x.count} mapel</span>
        </div>
        <div class="text-2xl font-extrabold tabular-nums mt-2 ${x.avg === null ? 'text-slate-400' : 'text-slate-900'}">${S.fmt(x.avg)}</div>
      </div>
    `).join('');

    document.getElementById('weightToggle').checked = st.weighted;
    chart = UI.renderChart('trendChart', chart, st, a, sim);
    if (window.lucide) lucide.createIcons();
  }

  document.getElementById('weightToggle').addEventListener('change', e => {
    st.weighted = e.target.checked;
    S.save(st);
    render();
    UI.toast(st.weighted ? 'Mode Rata-rata Berbobot aktif' : 'Mode Rata-rata Biasa aktif');
  });

  UI.renderHeader('ringkasan', st, () => render());
  render();
})();
