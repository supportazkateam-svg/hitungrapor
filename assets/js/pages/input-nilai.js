(function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();
  let catFilter = 'Semua';
  let query = '';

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
          <td class="py-2.5 px-3 text-center"><button data-del="${subj.id}" class="del-btn p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button></td>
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
        st.subjects = st.subjects.filter(x => x.id !== btn.dataset.del);
        S.save(st);
        render();
        UI.toast('Mata pelajaran dihapus');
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

  UI.renderHeader('input-nilai', st, () => { catFilter = 'Semua'; render(); });
  render();
})();
