window.KR_STATE = (function () {
  const C = window.KR_CONFIG;
  const DEFAULT_TARGETS = Object.values(C.LEVEL_META).map(m => m.defaultTarget);

  function getLevelMeta(level) {
    return C.LEVEL_META[level] || C.LEVEL_META.SMA;
  }

  function makeSubjectsForLevel(level) {
    return (C.OFFICIAL_SUBJECTS[level] || []).map((s, idx) => ({
      id: 'subj_' + level.toLowerCase() + '_' + (idx + 1),
      name: s.name,
      category: s.category,
      note: s.note || '',
      weight: s.weight,
      disabledSemesters: Array.isArray(s.disabledSemesters) ? s.disabledSemesters.slice() : [],
      scores: s.scores.slice()
    }));
  }

  function defaultState(level = 'SMA') {
    const meta = getLevelMeta(level);
    return {
      level,
      weighted: false,
      targetAverage: 92.0,
      simScope: 'all_remaining',
      profile: {
        name: '',
        school: '',
        kelas: '',
        targetCampus: meta.defaultTarget
      },
      subjects: makeSubjectsForLevel(level)
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(C.STORAGE_KEY);
      if (!raw) return defaultState('SMA');
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.subjects)) return defaultState('SMA');
      return Object.assign(defaultState(parsed.level || 'SMA'), parsed);
    } catch (e) {
      return defaultState('SMA');
    }
  }

  function save(st) {
    try {
      localStorage.setItem(C.STORAGE_KEY, JSON.stringify(st));
    } catch (e) {
      // Ignore storage quota / privacy errors
    }
  }

  function switchLevel(st, newLevel) {
    const meta = getLevelMeta(newLevel);
    const curTarget = (st.profile.targetCampus || '').trim();
    st.level = newLevel;
    if (!curTarget || DEFAULT_TARGETS.includes(curTarget)) {
      st.profile.targetCampus = meta.defaultTarget;
    }
    st.subjects = makeSubjectsForLevel(newLevel);
    save(st);
    return st;
  }

  function isSemesterDisabled(level, subj, semIndex) {
    if (subj && Array.isArray(subj.disabledSemesters) && subj.disabledSemesters.includes(semIndex)) {
      return true;
    }
    if (level === 'SD' && subj && typeof subj.name === 'string' && subj.name.trim().toLowerCase() === 'koding dan kecerdasan artifisial') {
      return semIndex === 0 || semIndex === 1;
    }
    return false;
  }

  function isValidScore(v) {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
  }

  function computeAnalytics(st) {
    const semStats = [];
    for (let s = 0; s < 5; s++) {
      let weightedSum = 0;
      let totalWeight = 0;
      let count = 0;
      st.subjects.forEach(subj => {
        if (isSemesterDisabled(st.level, subj, s)) return;
        const val = subj.scores[s];
        if (isValidScore(val)) {
          const w = st.weighted ? Math.max(0.1, Number(subj.weight) || 1) : 1;
          weightedSum += val * w;
          totalWeight += w;
          count += 1;
        }
      });
      semStats.push({
        semester: s + 1,
        avg: totalWeight > 0 ? weightedSum / totalWeight : null,
        count
      });
    }

    const filled = semStats.filter(x => x.avg !== null);
    const remaining = semStats.filter(x => x.avg === null);
    const overallAvg = filled.length > 0
      ? filled.reduce((a, b) => a + b.avg, 0) / filled.length
      : null;

    const bestSem = filled.length > 0 ? filled.reduce((a, b) => (b.avg > a.avg ? b : a)) : null;
    const lowestSem = filled.length > 0 ? filled.reduce((a, b) => (b.avg < a.avg ? b : a)) : null;

    let trendText = 'Belum Ada Data';
    let trendDir = 'flat';
    if (filled.length >= 2) {
      const diff = filled[filled.length - 1].avg - filled[filled.length - 2].avg;
      if (diff > 0.25) { trendText = `Naik +${diff.toFixed(2)}`; trendDir = 'up'; }
      else if (diff < -0.25) { trendText = `Turun ${diff.toFixed(2)}`; trendDir = 'down'; }
      else { trendText = 'Stabil'; trendDir = 'flat'; }
    } else if (filled.length === 1) {
      trendText = 'Semester Awal';
    }

    const subjectStats = st.subjects.map(subj => {
      const disabledSemesters = [0, 1, 2, 3, 4].filter(i => isSemesterDisabled(st.level, subj, i));
      const valid = subj.scores.filter((v, i) => !disabledSemesters.includes(i) && isValidScore(v));
      const avg = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
      return Object.assign({}, subj, { disabledSemesters, avg, filledCount: valid.length });
    });

    return { semStats, filled, remaining, overallAvg, bestSem, lowestSem, trendText, trendDir, subjectStats };
  }

  function computeSimulation(st, analytics) {
    const target = Math.min(100, Math.max(0, Number(st.targetAverage) || 0));
    const { semStats, filled, remaining, overallAvg } = analytics;
    const filledSum = filled.reduce((a, b) => a + b.avg, 0);
    const projected = semStats.map(s => s.avg);
    let needed = null;
    let feasibility = 'ok';
    let message = '';

    if (filled.length === 0) {
      needed = target;
      message = `Isi minimal satu semester untuk proyeksi akurat. Untuk mencapai target ${target.toFixed(2)}, Anda bisa membidik rata-rata tersebut sejak Semester 1.`;
    } else if (remaining.length === 0) {
      const gap = target - overallAvg;
      if (gap <= 0) {
        feasibility = 'achieved';
        message = `Semua 5 semester sudah terisi dan rata-rata akhir Anda (${overallAvg.toFixed(2)}) melampaui target ${target.toFixed(2)}.`;
      } else {
        feasibility = 'impossible';
        message = `Semua 5 semester sudah terisi. Rata-rata akhir Anda ${overallAvg.toFixed(2)} (kurang ${gap.toFixed(2)} poin dari target ${target.toFixed(2)}).`;
      }
    } else {
      const activeCount = st.simScope === 'next_only' ? 1 : remaining.length;
      needed = (target * (filled.length + activeCount) - filledSum) / activeCount;
      const maxPossible = (filledSum + 100 * remaining.length) / 5;

      if (needed <= 0) {
        feasibility = 'achieved';
        needed = 0;
        message = `Target sudah aman! Pertahankan konsistensi di atas ${target.toFixed(2)}.`;
      } else if (needed > 100) {
        feasibility = 'impossible';
        message = `Target membutuhkan rata-rata ${needed.toFixed(2)} (di atas 100). Nilai akhir maksimal jika mendapat 100 penuh di sisa semester adalah ${maxPossible.toFixed(2)}.`;
      } else if (needed >= 95) {
        feasibility = 'tight';
        message = `Target cukup ketat! Dibutuhkan rata-rata minimal ${needed.toFixed(2)} pada ${activeCount === 1 ? 'semester berikutnya' : `${activeCount} semester tersisa`}.`;
      } else {
        feasibility = 'ok';
        message = `Target realistis! Pertahankan rata-rata minimal ${needed.toFixed(2)} pada ${activeCount === 1 ? 'semester berikutnya' : `${activeCount} semester tersisa`}.`;
      }

      const clamped = Math.min(100, Math.max(0, needed));
      for (let i = 0; i < activeCount; i++) {
        projected[remaining[i].semester - 1] = clamped;
      }
    }

    const gap = overallAvg !== null ? target - overallAvg : null;
    return { target, needed, feasibility, message, projected, gap, remainingCount: remaining.length };
  }

  function fmt(num) {
    return (num === null || num === undefined || !Number.isFinite(num)) ? '-' : num.toFixed(2);
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return {
    getLevelMeta,
    makeSubjectsForLevel,
    defaultState,
    load,
    save,
    switchLevel,
    isSemesterDisabled,
    isValidScore,
    computeAnalytics,
    computeSimulation,
    fmt,
    escHtml
  };
})();
