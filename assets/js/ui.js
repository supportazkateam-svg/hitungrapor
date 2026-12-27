window.KR_UI = (function () {
  const C = window.KR_CONFIG;
  const S = window.KR_STATE;
  let toastTimer = null;
  let scrollBound = false;
  let swRegistration = null;
  const PRIVACY_NOTICE_KEY = 'hitungrapor_privacy_notice_seen_v1';
  const TKA_RELEASE_KEY = 'hitungrapor_tka_release_modal_seen_v1';
  const JUST_UPDATED_KEY = 'hitungrapor_just_updated_v1';

  const NAV_ITEMS = [
    { key: 'jenjang', label: 'Jenjang', href: '/jenjang', icon: 'school' },
    { key: 'ringkasan', label: 'Ringkasan', href: '/ringkasan', icon: 'layout-dashboard' },
    { key: 'input-nilai', label: 'Nilai', href: '/input-nilai', icon: 'book-open-check' },
    { key: 'simulasi', label: 'Simulasi', href: '/simulasi', icon: 'target' },
    { key: 'laporan', label: 'Laporan', href: '/laporan', icon: 'file-text' }
  ];

  function renderBottomNav(activePage) {
    let wrap = document.getElementById('floatingNavWrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'floatingNavWrap';
      wrap.className = 'no-print floating-nav-wrap';
      document.body.appendChild(wrap);
    }

    wrap.innerHTML = `
      <nav class="floating-nav" aria-label="Navigasi Utama">
        ${NAV_ITEMS.map(n => `
          <a href="${n.href}" class="floating-nav-item ${n.key === activePage ? 'is-active' : ''}" ${n.key === activePage ? 'aria-current="page"' : ''}>
            <i data-lucide="${n.icon}"></i>
            <span>${n.label}</span>
          </a>
        `).join('')}
      </nav>
    `;

    if (!scrollBound) {
      scrollBound = true;
      let lastY = window.scrollY;
      window.addEventListener('scroll', () => {
        const y = window.scrollY;
        const el = document.getElementById('floatingNavWrap');
        if (!el) return;
        if (y > 60 && y > lastY + 5) {
          el.classList.add('is-compact');
        } else if (y < lastY - 5 || y <= 40) {
          el.classList.remove('is-compact');
        }
        lastY = y;
      }, { passive: true });
    }
  }

  function compareVersions(a, b) {
    const pa = String(a || '0').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  async function applyAppUpdate(targetVersion) {
    try {
      sessionStorage.setItem(JUST_UPDATED_KEY, String(targetVersion || C.APP_VERSION || ''));
    } catch (e) {
      // Ignore storage errors
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = swRegistration || await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update().catch(() => {});
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch (e) {
      // Proceed to reload even if cache cleanup fails
    }
    window.location.reload();
  }

  function renderUpdateModal(state) {
    const existing = document.getElementById('appUpdateModal');
    if (existing) existing.remove();

    const localVer = C.APP_VERSION || '2.2.0';
    const backdrop = document.createElement('div');
    backdrop.id = 'appUpdateModal';
    backdrop.className = 'no-print fixed inset-0 z-[75] modal-backdrop flex items-center justify-center p-4 overflow-y-auto';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'appUpdateTitle');

    const renderHighlights = (items) => {
      if (!Array.isArray(items) || !items.length) return '';
      return `
        <ul class="space-y-1.5 text-xs sm:text-sm text-slate-600 list-disc pl-4">
          ${items.map(item => `<li>${S.escHtml(item)}</li>`).join('')}
        </ul>
      `;
    };

    let bodyHtml = '';
    if (state.status === 'loading') {
      bodyHtml = `
        <div class="flex items-center gap-3 shrink-0">
          <div class="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-200 text-[#0A7E8E] flex items-center justify-center shrink-0">
            <i data-lucide="refresh-cw" class="w-5 h-5 animate-spin"></i>
          </div>
          <div class="min-w-0">
            <h2 id="appUpdateTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">Memeriksa Versi Terbaru…</h2>
            <p class="text-xs text-slate-500 mt-0.5">Versi terpasang saat ini: v${S.escHtml(localVer)}</p>
          </div>
        </div>
        <p class="text-sm text-slate-600">Mohon tunggu sebentar selagi kami mengecek pembaruan dari server.</p>
      `;
    } else if (state.status === 'error') {
      bodyHtml = `
        <div class="flex items-start gap-3 shrink-0">
          <div class="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <i data-lucide="wifi-off" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0">
            <h2 id="appUpdateTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">Gagal Memeriksa Pembaruan</h2>
            <p class="text-xs text-slate-500 mt-0.5">Versi saat ini: v${S.escHtml(localVer)}</p>
          </div>
        </div>
        <p class="text-sm text-slate-600 leading-relaxed">Tidak dapat terhubung ke server untuk memeriksa versi terbaru. Pastikan koneksi internet aktif lalu coba lagi.</p>
        <div class="flex flex-col-reverse sm:flex-row gap-2 pt-1 shrink-0">
          <button id="closeUpdateModalBtn" type="button" class="flex-1 inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Tutup</button>
          <button id="retryUpdateCheckBtn" type="button" class="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">
            <i data-lucide="refresh-cw" class="w-4 h-4"></i>
            <span>Coba Lagi</span>
          </button>
        </div>
      `;
    } else {
      const remote = state.data || {};
      const remoteVer = remote.version || localVer;
      const hasUpdate = state.status === 'available';
      const prevList = Array.isArray(remote.previous) ? remote.previous : [];
      const prevHtml = prevList.length ? `
        <details class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <summary class="text-xs font-bold text-slate-600 cursor-pointer select-none">Riwayat pembaruan sebelumnya</summary>
          <div class="mt-2.5 space-y-3">
            ${prevList.map(p => `
              <div class="space-y-1">
                <div class="text-xs font-bold text-slate-800">v${S.escHtml(p.version)} ${p.releasedAt ? `· ${S.escHtml(p.releasedAt)}` : ''} — ${S.escHtml(p.title || '')}</div>
                ${renderHighlights(p.highlights)}
              </div>
            `).join('')}
          </div>
        </details>
      ` : '';

      bodyHtml = `
        <div class="flex items-start gap-3 shrink-0">
          <div class="w-11 h-11 rounded-xl ${hasUpdate ? 'bg-cyan-50 border-cyan-200 text-[#0A7E8E]' : 'bg-emerald-50 border-emerald-200 text-emerald-700'} border flex items-center justify-center shrink-0">
            <i data-lucide="${hasUpdate ? 'download-cloud' : 'check-circle-2'}" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${hasUpdate ? 'bg-cyan-100 text-[#0A7E8E] border-cyan-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200'} border mb-1">${hasUpdate ? 'Pembaruan Tersedia' : 'Sudah Terbaru'}</span>
            <h2 id="appUpdateTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">${hasUpdate ? `Versi Baru v${S.escHtml(remoteVer)} Tersedia!` : `HitungRapor Sudah Versi Terbaru (v${S.escHtml(localVer)})`}</h2>
            <p class="text-xs text-slate-500 mt-0.5">${hasUpdate ? `Terpasang: v${S.escHtml(localVer)} → Terbaru: v${S.escHtml(remoteVer)}` : ''}${remote.releasedAt ? `${hasUpdate ? ' · ' : ''}Rilis ${S.escHtml(remote.releasedAt)}` : ''}</p>
          </div>
        </div>
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 -mr-1 pr-1">
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div class="text-xs font-extrabold text-slate-800">${S.escHtml(remote.title || `Catatan Rilis v${remoteVer}`)}</div>
            ${renderHighlights(remote.highlights)}
          </div>
          ${prevHtml}
        </div>
        <div class="flex flex-col-reverse sm:flex-row gap-2 pt-1 shrink-0">
          ${hasUpdate ? `
            <button id="closeUpdateModalBtn" type="button" class="flex-1 inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Nanti Saja</button>
            <button id="applyUpdateBtn" type="button" class="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i>
              <span>Perbarui Sekarang</span>
            </button>
          ` : `
            <button id="applyUpdateBtn" type="button" class="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i>
              <span>Muat Ulang Paksa</span>
            </button>
            <button id="closeUpdateModalBtn" type="button" class="flex-1 inline-flex items-center justify-center bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">Tutup</button>
          `}
        </div>
      `;
    }

    backdrop.innerHTML = `<div class="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 flex flex-col gap-4 overflow-hidden" style="max-height: calc(100vh - 2rem); max-height: calc(100dvh - 2rem);">${bodyHtml}</div>`;
    document.body.appendChild(backdrop);
    if (window.lucide) lucide.createIcons();

    const closeModal = () => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && state.status !== 'loading') closeModal();
    };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && state.status !== 'loading') closeModal();
    });

    const closeBtn = document.getElementById('closeUpdateModalBtn');
    const retryBtn = document.getElementById('retryUpdateCheckBtn');
    const applyBtn = document.getElementById('applyUpdateBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (retryBtn) retryBtn.addEventListener('click', () => checkForAppUpdate());
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        applyBtn.disabled = true;
        applyBtn.innerHTML = '<i data-lucide="refresh-cw" class="w-4 h-4 animate-spin"></i><span>Memperbarui…</span>';
        if (window.lucide) lucide.createIcons();
        applyAppUpdate(state.data && state.data.version ? state.data.version : localVer);
      });
    }
  }

  async function checkForAppUpdate() {
    renderUpdateModal({ status: 'loading' });
    const localVer = C.APP_VERSION || '2.2.0';
    try {
      let hasWaitingSW = false;
      if ('serviceWorker' in navigator) {
        const reg = swRegistration || await navigator.serviceWorker.getRegistration();
        if (reg) {
          swRegistration = reg;
          await reg.update().catch(() => {});
          hasWaitingSW = Boolean(reg.waiting);
        }
      }
      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const isNewer = compareVersions(data.version, localVer) > 0;
      renderUpdateModal({
        status: (isNewer || hasWaitingSW) ? 'available' : 'up-to-date',
        data
      });
    } catch (e) {
      renderUpdateModal({ status: 'error' });
    }
  }

  function maybeShowJustUpdatedToast() {
    try {
      const updatedVer = sessionStorage.getItem(JUST_UPDATED_KEY);
      if (updatedVer) {
        sessionStorage.removeItem(JUST_UPDATED_KEY);
        toast(`Aplikasi diperbarui ke versi v${updatedVer}`);
      }
    } catch (e) {
      // Ignore storage errors
    }
  }

  function renderFooter() {
    if (document.getElementById('appFooter')) return;
    const footer = document.createElement('footer');
    footer.id = 'appFooter';
    footer.className = 'no-print max-w-7xl w-full mx-auto px-4 sm:px-6 pt-2 pb-4 text-center text-xs text-slate-400';
    footer.innerHTML = `
      <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        <span>&copy; 2026 HitungRapor</span>
        <span aria-hidden="true">&middot;</span>
        <span class="inline-flex items-center gap-1.5">
          <span>Dikembangkan oleh</span>
          <img src="/assets/azkateam-logo.png" alt="Logo AzkaTeam Education" class="w-4 h-4 rounded-sm object-contain bg-white inline-block" />
          <strong class="font-bold text-slate-600">AzkaTeam Education</strong>
        </span>
        <span aria-hidden="true">&middot;</span>
        <a href="/privasi" class="font-semibold text-slate-500 hover:text-[#0A7E8E] underline decoration-slate-300 underline-offset-2">Kebijakan Privasi</a>
        <span aria-hidden="true">&middot;</span>
        <button id="checkUpdateBtn" type="button" class="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-[#0A7E8E] underline decoration-slate-300 underline-offset-2 cursor-pointer">
          <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
          <span>Cek versi terbaru</span>
          <span class="text-[11px] font-bold text-slate-400">(v${S.escHtml(C.APP_VERSION || '2.2.0')})</span>
        </button>
      </div>
    `;
    const main = document.querySelector('main');
    if (main && main.parentNode) {
      main.parentNode.insertBefore(footer, main.nextSibling);
    } else {
      document.body.appendChild(footer);
    }
    const checkBtn = document.getElementById('checkUpdateBtn');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => checkForAppUpdate());
    }
  }

  function maybeShowPrivacyModal(activePage) {
    if (activePage === 'privasi') return;
    if (document.getElementById('privacyNoticeModal')) return;
    try {
      if (localStorage.getItem(PRIVACY_NOTICE_KEY) === '1') return;
    } catch (e) {
      return;
    }

    const markSeen = () => {
      try {
        localStorage.setItem(PRIVACY_NOTICE_KEY, '1');
      } catch (e) {
        // Ignore storage errors
      }
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'privacyNoticeModal';
    backdrop.className = 'no-print fixed inset-0 z-[70] modal-backdrop flex items-center justify-center p-4';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'privacyNoticeTitle');

    backdrop.innerHTML = `
      <div class="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
        <div class="flex items-start gap-3">
          <div class="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-200 text-[#0A7E8E] flex items-center justify-center shrink-0">
            <i data-lucide="shield-check" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0">
            <h2 id="privacyNoticeTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">Kebijakan Privasi Tersedia</h2>
            <p class="text-xs font-semibold text-[#0A7E8E] mt-0.5">Pemberitahuan pengunjung baru</p>
          </div>
        </div>
        <p class="text-sm text-slate-600 leading-relaxed">
          Selamat datang di <strong>HitungRapor</strong>. Halaman <strong>Kebijakan Privasi</strong> kini telah tersedia untuk menjelaskan bagaimana data nilai rapor Anda disimpan secara lokal di perangkat ini. Mohon baca secara lengkap sebelum melanjutkan.
        </p>
        <div class="flex flex-col sm:flex-row gap-2 pt-1">
          <a id="privacyReadBtn" href="/privasi" class="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">
            <span>Baca Kebijakan Privasi</span>
          </a>
          <button id="privacyAckBtn" type="button" class="flex-1 inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">
            Mengerti, Lanjutkan
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
      markSeen();
      backdrop.remove();
    };

    const readBtn = document.getElementById('privacyReadBtn');
    const ackBtn = document.getElementById('privacyAckBtn');
    if (readBtn) {
      readBtn.addEventListener('click', () => {
        markSeen();
      });
    }
    if (ackBtn) {
      ackBtn.addEventListener('click', closeModal);
    }

    const onKey = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        closeModal();
      }
    };
    document.addEventListener('keydown', onKey);
  }

  function maybeShowTkaReleaseModal(activePage) {
    if (activePage === 'privasi' || activePage === 'simulasi') return;
    if (document.getElementById('privacyNoticeModal')) return;
    if (document.getElementById('tkaReleaseModal')) return;
    try {
      if (localStorage.getItem(TKA_RELEASE_KEY) === '1') return;
    } catch (e) {
      return;
    }

    const markSeen = () => {
      try {
        localStorage.setItem(TKA_RELEASE_KEY, '1');
      } catch (e) {
        // Ignore storage errors
      }
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'tkaReleaseModal';
    backdrop.className = 'no-print fixed inset-0 z-[70] modal-backdrop flex items-center justify-center p-4';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'tkaReleaseTitle');

    backdrop.innerHTML = `
      <div class="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
        <div class="flex items-start gap-3">
          <div class="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
            <i data-lucide="sparkles" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-800 border border-amber-200 mb-1">Fitur Baru</span>
            <h2 id="tkaReleaseTitle" class="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">Simulasi Validasi &amp; Pembobotan TKA Sudah Rilis!</h2>
          </div>
        </div>
        <p class="text-sm text-slate-600 leading-relaxed">
          Kini Anda bisa membandingkan konsistensi nilai rapor dengan <strong>Tes Kemampuan Akademik (TKA)</strong> serta mengatur bobot Rapor &amp; TKA secara bebas (0–100%) sesuai juknis daerah masing-masing.
        </p>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
          Simulasi ini mengacu pada <strong>Permendikdasmen No. 9 Tahun 2025</strong>: TKA bersifat tidak wajib, bukan penentu kelulusan, dan berfungsi sebagai <strong>validator nilai rapor</strong> (SPMB SD/SMP sesuai juknis daerah, serta validator SNBP SMA).
        </div>
        <div class="flex flex-col sm:flex-row gap-2 pt-1">
          <a id="tkaTryBtn" href="/simulasi" class="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">
            <span>Coba Fitur TKA</span>
          </a>
          <button id="tkaCloseBtn" type="button" class="flex-1 inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">
            Nanti Saja
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
      markSeen();
      backdrop.remove();
    };

    const tryBtn = document.getElementById('tkaTryBtn');
    const closeBtn = document.getElementById('tkaCloseBtn');
    if (tryBtn) tryBtn.addEventListener('click', markSeen);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        closeModal();
      }
    };
    document.addEventListener('keydown', onKey);
  }

  function renderHeader(activePage, st, onLevelChange) {
    const meta = S.getLevelMeta(st.level);
    const header = document.getElementById('appHeader');
    if (header) {
      header.innerHTML = `
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <a href="/ringkasan" class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl hero-gradient flex items-center justify-center text-white shadow-sm shrink-0">
              <i data-lucide="graduation-cap" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">HitungRapor</span>
                <span class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">${S.escHtml(meta.badge)}</span>
              </div>
              <p class="hidden sm:block text-xs text-slate-500 truncate">${S.escHtml(meta.semRangeText)}</p>
            </div>
          </a>

          <div class="flex items-center gap-2 shrink-0">
            <button id="headerUpdateBtn" type="button" title="Cek versi terbaru" aria-label="Cek versi terbaru" class="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-[#0A7E8E] transition cursor-pointer">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i>
            </button>
            <div class="relative">
              <select id="globalLevelSelect" aria-label="Pilih jenjang" class="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold rounded-xl pl-3 pr-8 py-2 cursor-pointer focus:outline-none">
                <option value="SD" ${st.level === 'SD' ? 'selected' : ''}>SD / MI</option>
                <option value="SMP" ${st.level === 'SMP' ? 'selected' : ''}>SMP / MTs</option>
                <option value="SMA" ${st.level === 'SMA' ? 'selected' : ''}>SMA / MA</option>
              </select>
              <i data-lucide="chevron-down" class="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"></i>
            </div>
            <a href="/laporan" class="hidden sm:inline-flex items-center gap-1.5 bg-[#0FA4B6] hover:bg-[#0A7E8E] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl shadow-sm transition whitespace-nowrap">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>Ekspor PDF</span>
            </a>
          </div>
        </div>
      `;

      const headerUpd = document.getElementById('headerUpdateBtn');
      if (headerUpd) {
        headerUpd.addEventListener('click', () => checkForAppUpdate());
      }

      const sel = document.getElementById('globalLevelSelect');
      if (sel) {
        sel.addEventListener('change', e => {
          S.switchLevel(st, e.target.value);
          toast(`Jenjang diubah ke ${C.LEVEL_LABELS[st.level]} (${S.getLevelMeta(st.level).program})`);
          if (typeof onLevelChange === 'function') onLevelChange(st);
          renderHeader(activePage, st, onLevelChange);
        });
      }
    }

    renderFooter();
    renderBottomNav(activePage);
    maybeShowPrivacyModal(activePage);
    maybeShowTkaReleaseModal(activePage);
    maybeShowJustUpdatedToast();
    if (window.lucide) lucide.createIcons();
  }

  function toast(msg, type = 'success') {
    let el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'no-print fixed left-1/2 -translate-x-1/2 z-[60] hidden items-center gap-2 bg-slate-900 border border-transparent text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-2xl shadow-xl';
      el.style.bottom = 'calc(86px + env(safe-area-inset-bottom, 0px))';
      el.innerHTML = `<span id="appToastIconWrap" class="inline-flex shrink-0"></span><span id="appToastText"></span>`;
      document.body.appendChild(el);
    }
    const isError = type === 'error';
    el.setAttribute('role', isError ? 'alert' : 'status');
    el.classList.toggle('border-rose-500/40', isError);
    el.classList.toggle('border-transparent', !isError);
    const iconWrap = document.getElementById('appToastIconWrap');
    if (iconWrap) {
      iconWrap.innerHTML = isError
        ? '<i data-lucide="x-circle" class="w-4 h-4 text-rose-400"></i>'
        : '<i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400"></i>';
    }
    document.getElementById('appToastText').textContent = msg;
    el.classList.remove('hidden');
    el.classList.add('flex');
    if (window.lucide) lucide.createIcons();
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }, isError ? 3000 : 2400);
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

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        swRegistration = reg;
      }).catch(() => {
        // Ignore registration errors silently on restricted browsers
      });
    }, { once: true });
  }

  registerServiceWorker();

  return { renderHeader, toast, renderChart, checkForAppUpdate };
})();
