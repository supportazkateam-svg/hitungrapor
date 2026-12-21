(function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();

  function render() {
    const grid = document.getElementById('levelsGrid');
    const info = {
      SD: { sub: 'Kelas 1–6 · Persiapan Masuk SMP', icon: 'backpack', bg: 'bg-emerald-100 text-emerald-700', pts: ['9 mapel wajib (IPAS & B. Inggris mulai Kelas 3)', '2 mapel pilihan (Koding & AI mulai Kelas 5)', 'Otomatis mode SPMB & Target SMP Favorit'] },
      SMP: { sub: 'Kelas 7–9 · Persiapan Masuk SMA', icon: 'book-marked', bg: 'bg-indigo-100 text-indigo-700', pts: ['11 mapel wajib (IPA, IPS, Informatika, dll.)', '1 mapel pilihan (Koding & AI)', 'Otomatis mode SPMB & Target SMA Favorit'] },
      SMA: { sub: 'Kelas 10–12 · Persiapan Masuk PTN', icon: 'graduation-cap', bg: 'bg-cyan-100 text-[#0A7E8E]', pts: ['9 mapel wajib Kls 10–12 + 3 khusus Kls 10', '14 mapel pilihan Kelas 11–12', 'Otomatis mode SNBP & Target PTN / Prodi Favorit'] }
    };

    grid.innerHTML = ['SD', 'SMP', 'SMA'].map(lvl => {
      const m = S.getLevelMeta(lvl);
      const d = info[lvl];
      const active = st.level === lvl;
      const count = C.OFFICIAL_SUBJECTS[lvl].length;
      return `
        <div class="card-elevated rounded-2xl p-6 flex flex-col justify-between ${active ? 'ring-2 ring-[#0FA4B6] border-[#0FA4B6]' : ''}">
          <div>
            <div class="flex items-start justify-between mb-4">
              <div class="w-12 h-12 rounded-2xl ${d.bg} flex items-center justify-center"><i data-lucide="${d.icon}" class="w-6 h-6"></i></div>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold ${active ? 'bg-[#0FA4B6] text-white' : 'bg-slate-100 text-slate-600'}">${active ? 'Aktif' : m.program}</span>
            </div>
            <h3 class="text-xl font-extrabold text-slate-900">${C.LEVEL_LABELS[lvl]}</h3>
            <p class="text-xs font-semibold text-slate-500 mt-0.5">${d.sub}</p>
            <div class="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
              <div class="flex justify-between"><span class="text-slate-500">Tujuan</span><span class="font-bold text-slate-800">${m.targetLabel}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Rentang Sem 1–5</span><span class="font-bold text-[#0A7E8E]">${m.semShortLabels[0]} – ${m.semShortLabels[4]}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Mapel Resmi</span><span class="font-bold tabular-nums">${count} mapel</span></div>
            </div>
            <ul class="mt-4 space-y-2 text-xs text-slate-600">
              ${d.pts.map(p => `<li class="flex items-start gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i><span>${p}</span></li>`).join('')}
            </ul>
          </div>
          <div class="mt-6 pt-4 border-t border-slate-100 flex gap-2">
            <button data-lvl="${lvl}" data-go="/ringkasan" class="pick-lvl flex-1 py-2.5 px-3 rounded-xl bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-xs font-bold transition">${active ? 'Buka Ringkasan' : 'Pilih Jenjang'}</button>
            <a href="/input-nilai" data-lvl="${lvl}" class="pick-lvl py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition">Input Nilai</a>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('.pick-lvl').forEach(el => {
      el.addEventListener('click', e => {
        const lvl = el.dataset.lvl;
        if (st.level !== lvl) S.switchLevel(st, lvl);
        if (el.tagName === 'BUTTON') window.location.href = el.dataset.go;
      });
    });

    if (window.lucide) lucide.createIcons();
  }

  UI.renderHeader('jenjang', st, () => render());
  render();
})();
