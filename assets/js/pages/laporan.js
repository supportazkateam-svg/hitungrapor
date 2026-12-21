(function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();

  function render() {
    const meta = S.getLevelMeta(st.level);
    const a = S.computeAnalytics(st);

    document.getElementById('targetLbl').textContent = meta.targetLabel;
    document.getElementById('inTarget').placeholder = meta.targetPlaceholder;
    document.getElementById('inName').value = st.profile.name;
    document.getElementById('inSchool').value = st.profile.school;
    document.getElementById('inClass').value = st.profile.kelas;
    document.getElementById('inTarget').value = st.profile.targetCampus;

    document.getElementById('repSub').textContent = `${C.LEVEL_LABELS[st.level]} (${meta.semRangeText}) · ${meta.program} · ${st.weighted ? 'Berbobot' : 'Biasa'}`;
    document.getElementById('repAvg').textContent = S.fmt(a.overallAvg);
    document.getElementById('repId').innerHTML = `
      <div><div class="text-slate-400">Nama</div><div class="font-bold">${S.escHtml(st.profile.name || '-')}</div></div>
      <div><div class="text-slate-400">Sekolah</div><div class="font-bold">${S.escHtml(st.profile.school || '-')}</div></div>
      <div><div class="text-slate-400">Kelas</div><div class="font-bold">${S.escHtml(st.profile.kelas || '-')}</div></div>
      <div><div class="text-slate-400">${meta.targetLabel}</div><div class="font-bold text-[#0A7E8E]">${S.escHtml(st.profile.targetCampus || '-')}</div></div>
    `;
    document.getElementById('repSemStrip').innerHTML = a.semStats.map((x, i) => `
      <div class="border border-slate-200 rounded-lg p-2 text-center">
        <div class="text-[10px] font-bold text-slate-500">Sem ${x.semester}</div>
        <div class="text-[9px] text-[#0A7E8E] font-semibold">${meta.semShortLabels[i]}</div>
        <div class="text-sm font-extrabold tabular-nums">${S.fmt(x.avg)}</div>
      </div>
    `).join('');
    document.getElementById('repBody').innerHTML = a.subjectStats.map(s => `
      <tr>
        <td class="border border-slate-200 py-1.5 px-2 font-semibold">${S.escHtml(s.name)}</td>
        <td class="border border-slate-200 py-1.5 px-1 text-center text-slate-500">${S.escHtml(s.category)}</td>
        ${s.scores.map(v => `<td class="border border-slate-200 py-1.5 px-1 text-center">${v ?? '-'}</td>`).join('')}
        <td class="border border-slate-200 py-1.5 px-2 text-center font-bold text-[#0B4A6F]">${S.fmt(s.avg)}</td>
      </tr>
    `).join('');
  }

  ['inName', 'inSchool', 'inClass', 'inTarget'].forEach(id => {
    const map = { inName: 'name', inSchool: 'school', inClass: 'kelas', inTarget: 'targetCampus' };
    document.getElementById(id).addEventListener('input', e => { st.profile[map[id]] = e.target.value; S.save(st); render(); });
  });

  document.getElementById('printBtn').addEventListener('click', () => window.print());
  document.getElementById('waBtn').addEventListener('click', () => {
    const meta = S.getLevelMeta(st.level);
    const a = S.computeAnalytics(st);
    const text = [
      `*Ringkasan Nilai Rapor — ${C.LEVEL_LABELS[st.level]} (${meta.program})*`,
      st.profile.name ? `Nama: ${st.profile.name}` : null,
      `${meta.targetLabel}: ${st.profile.targetCampus || '-'}`,
      `Cakupan: ${meta.semRangeText}`,
      `Rata-rata Total: ${S.fmt(a.overallAvg)}`,
      ...a.semStats.map((x, i) => `- Sem ${x.semester} (${meta.semShortLabels[i]}): ${S.fmt(x.avg)}`)
    ].filter(Boolean).join('\n');
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => UI.toast('Ringkasan disalin untuk WhatsApp!'));
  });
  document.getElementById('csvBtn').addEventListener('click', () => {
    const a = S.computeAnalytics(st);
    const rows = ['Mata Pelajaran,Kategori,Bobot,S1,S2,S3,S4,S5,Rata-rata', ...a.subjectStats.map(s =>
      `"${s.name.replace(/"/g, '""')}","${s.category}",${s.weight},${s.scores.map(v => v ?? '').join(',')},${s.avg ? s.avg.toFixed(2) : ''}`
    )];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const aTag = document.createElement('a');
    aTag.href = URL.createObjectURL(blob);
    aTag.download = 'laporan_nilai_rapor.csv';
    aTag.click();
    UI.toast('CSV berhasil diunduh');
  });

  UI.renderHeader('laporan', st, () => render());
  render();
})();
