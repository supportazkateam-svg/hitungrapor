(function () {
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();
  let chart = null;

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
  }

  document.getElementById('targetSlider').addEventListener('input', e => { st.targetAverage = Number(e.target.value); S.save(st); render(); });
  document.getElementById('targetInput').addEventListener('change', e => { st.targetAverage = Math.min(100, Math.max(0, Number(e.target.value) || 0)); S.save(st); render(); });
  document.getElementById('targetCampusInput').addEventListener('input', e => { st.profile.targetCampus = e.target.value; S.save(st); });
  document.querySelectorAll('.scope-btn').forEach(btn => btn.addEventListener('click', () => { st.simScope = btn.dataset.scope; S.save(st); render(); }));

  UI.renderHeader('simulasi', st, () => render());
  render();
})();
