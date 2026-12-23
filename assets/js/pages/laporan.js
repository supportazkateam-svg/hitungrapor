(function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  const UI = window.KR_UI;
  let st = S.load();

  function slugifyName(name) {
    return String(name || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  function cleanTitleName(name) {
    return String(name || '')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, 80);
  }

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

  document.getElementById('printBtn').addEventListener('click', () => {
    const origTitle = document.title;
    const cleanName = cleanTitleName(st.profile.name);
    document.title = cleanName
      ? `Laporan Nilai Rapor - ${cleanName}`
      : 'Laporan Nilai Rapor Semester 1-5 - HitungRapor';
    const restore = () => {
      document.title = origTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    setTimeout(restore, 1500);
  });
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
    const slug = slugifyName(st.profile.name);
    aTag.download = slug ? `laporan-nilai-rapor-${slug}.csv` : 'laporan-nilai-rapor.csv';
    aTag.click();
    UI.toast('CSV berhasil diunduh');
  });

  document.getElementById('backupExportBtn').addEventListener('click', () => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      app: 'HitungRapor',
      version: 2,
      exportedAt: new Date().toISOString(),
      data: st
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const aTag = document.createElement('a');
    aTag.href = url;
    const slug = slugifyName(st.profile.name);
    aTag.download = slug ? `cadangan-hitungrapor-${slug}-${today}.txt` : `cadangan-hitungrapor-${today}.txt`;
    aTag.click();
    URL.revokeObjectURL(url);
    UI.toast('File cadangan (.txt) berhasil disimpan');
  });

  const backupInput = document.getElementById('backupImportInput');
  const backupDropZone = document.getElementById('backupDropZone');

  function handleBackupFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const candidate = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
        if (!candidate || !Array.isArray(candidate.subjects) || candidate.subjects.length === 0) {
          throw new Error('Format file cadangan tidak valid.');
        }
        const validLevels = ['SD', 'SMP', 'SMA'];
        const level = validLevels.includes(candidate.level) ? candidate.level : 'SMA';
        const sanitizedSubjects = candidate.subjects
          .filter(item => item && typeof item.name === 'string' && item.name.trim())
          .map((item, idx) => {
            const rawScores = Array.isArray(item.scores) ? item.scores : [];
            const scores = [0, 1, 2, 3, 4].map(i => {
              const v = rawScores[i];
              if (v === null || v === undefined || v === '') return null;
              const n = Number(v);
              return (Number.isFinite(n) && n >= 0 && n <= 100) ? Math.round(n * 10) / 10 : null;
            });
            const w = Number(item.weight);
            return {
              id: (typeof item.id === 'string' && item.id) ? item.id : `subj_imp_${idx + 1}_${Date.now()}`,
              name: item.name.trim(),
              category: ['Wajib', 'Peminatan', 'Pilihan', 'Muatan Lokal'].includes(item.category) ? item.category : 'Wajib',
              note: typeof item.note === 'string' ? item.note : '',
              weight: (Number.isFinite(w) && w >= 0.5 && w <= 5) ? Math.round(w * 10) / 10 : 1.0,
              scores
            };
          });
        if (sanitizedSubjects.length === 0) {
          throw new Error('Daftar mata pelajaran kosong.');
        }
        const p = (candidate.profile && typeof candidate.profile === 'object') ? candidate.profile : {};
        st = {
          level,
          weighted: Boolean(candidate.weighted),
          targetAverage: Number.isFinite(Number(candidate.targetAverage))
            ? Math.min(100, Math.max(0, Number(candidate.targetAverage)))
            : 90.0,
          simScope: candidate.simScope === 'next_only' ? 'next_only' : 'all_remaining',
          profile: {
            name: typeof p.name === 'string' ? p.name : '',
            school: typeof p.school === 'string' ? p.school : '',
            kelas: typeof p.kelas === 'string' ? p.kelas : '',
            targetCampus: typeof p.targetCampus === 'string' ? p.targetCampus : ''
          },
          subjects: sanitizedSubjects
        };
        S.save(st);
        UI.renderHeader('laporan', st, () => render());
        render();
        UI.toast(`Cadangan berhasil dipulihkan (${sanitizedSubjects.length} mapel)`);
      } catch (err) {
        UI.toast('Gagal impor: pastikan file adalah cadangan (.txt / .json) HitungRapor yang valid.', 'error');
      } finally {
        if (backupInput) backupInput.value = '';
      }
    };
    reader.onerror = () => {
      UI.toast('Gagal membaca file cadangan.', 'error');
      if (backupInput) backupInput.value = '';
    };
    reader.readAsText(file);
  }

  if (backupInput) {
    backupInput.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      handleBackupFile(file);
    });
  }

  if (backupDropZone && backupInput) {
    let dragDepth = 0;

    backupDropZone.addEventListener('click', () => backupInput.click());
    backupDropZone.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        backupInput.click();
      }
    });

    ['dragenter', 'dragover'].forEach(evtName => {
      backupDropZone.addEventListener(evtName, e => {
        e.preventDefault();
        e.stopPropagation();
        if (evtName === 'dragenter') dragDepth += 1;
        backupDropZone.classList.add('is-dragover');
      });
    });

    backupDropZone.addEventListener('dragleave', e => {
      e.preventDefault();
      e.stopPropagation();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) backupDropZone.classList.remove('is-dragover');
    });

    backupDropZone.addEventListener('drop', e => {
      e.preventDefault();
      e.stopPropagation();
      dragDepth = 0;
      backupDropZone.classList.remove('is-dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleBackupFile(file);
    });

    // Cegah browser membuka file mentah jika terlepas di luar kotak dropzone
    ['dragover', 'drop'].forEach(evtName => {
      window.addEventListener(evtName, e => {
        if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
          e.preventDefault();
        }
      });
    });
  }

  UI.renderHeader('laporan', st, () => render());
  render();
})();
