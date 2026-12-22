/* Tombol "?" (tip singkat yang muncul saat diketuk) dan halaman Bantuan/FAQ per peran.
   Teks diambil dari data/bantuan.js. Tombol di sini bukan cabang flowchart, jadi tanpa data-edge. */
(function () {
  'use strict';
  const UI = window.UI, S = UI.screens, A = UI.acts, B = window.BANTUAN;

  /** HTML tombol "?" berisi teks tip. */
  UI.tip = (text) => text ? `<button type="button" class="tip" data-act="tip" data-tip="${UI.h(text)}" aria-label="Bantuan: ${UI.h(text)}" aria-expanded="false">?</button>` : '';
  UI.tipScreen = (screen) => UI.tip(B.layar[screen]);
  UI.tipAct = (node) => UI.tip(node && B.aksi[node]);

  const pop = () => document.getElementById('tip-pop');
  UI.closeTip = () => {
    const p = pop(); if (!p || p.hidden) return;
    p.hidden = true; document.querySelectorAll('.tip[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  };
  const GAP = 10, EDGE = 8;
  /** Tampilkan tip di kanan tombol, sejajar tengahnya. Bila kanan tidak muat (HP), pindah ke bawah atau atas. */
  A.tip = (d, el) => {
    const p = pop(); const open = !p.hidden && p.dataset.for === d.tip;
    UI.closeTip(); if (open) return;
    p.textContent = d.tip; p.dataset.for = d.tip; p.hidden = false; el.setAttribute('aria-expanded', 'true');
    const r = el.getBoundingClientRect(); const w = p.offsetWidth; const h = p.offsetHeight;
    const mid = r.top + r.height / 2;
    if (r.right + GAP + w <= innerWidth - EDGE) {
      const top = Math.max(EDGE, Math.min(mid - h / 2, innerHeight - h - EDGE));
      Object.assign(p.dataset, { side: 'right' }); p.style.left = r.right + GAP + 'px'; p.style.top = top + 'px';
      p.style.setProperty('--arrow', (mid - top) + 'px');
      return;
    }
    const below = r.bottom + GAP + h < innerHeight;
    const left = Math.max(EDGE, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - EDGE));
    Object.assign(p.dataset, { side: below ? 'bottom' : 'top' }); p.style.left = left + 'px';
    p.style.top = (below ? r.bottom + GAP : r.top - h - GAP) + 'px';
    p.style.setProperty('--arrow', (r.left + r.width / 2 - left) + 'px');
  };
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.tip, #tip-pop')) UI.closeTip(); }, true);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') UI.closeTip(); });
  window.addEventListener('scroll', UI.closeTip, true);

  // Halaman Bantuan
  const item = (f, role) => `<details class="faq" data-q="${UI.h((f.q + ' ' + f.a).toLowerCase())}"><summary>${UI.h(f.q)}</summary>
    <p>${UI.h(f.a)}</p>${f.buka && (f.r === role || f.r === 'semua') ? UI.btn('Buka', 'go', { cls: 'small', data: { to: f.buka } }) : ''}</details>`;

  S.BANTUAN = (st, s) => {
    const mine = B.faq.filter((f) => f.r === s.role);
    const umum = B.faq.filter((f) => f.r === 'semua');
    const topics = [...new Set(mine.map((f) => f.t))];
    return {
      title: 'Bantuan', back: window.NAV[s.role].home,
      body: `<div class="faq-wrap">
        <label class="search">${window.ICON('search', 18)}<input id="f-faq" type="search" placeholder="Cari, misal: kuota" aria-label="Cari bantuan" autocomplete="off"></label>
        ${topics.map((t) => `<section class="faq-group"><h3>${UI.h(t)}</h3>${mine.filter((f) => f.t === t).map((f) => item(f, s.role)).join('')}</section>`).join('')}
        <section class="faq-group"><h3>Akun</h3>${umum.map((f) => item(f, s.role)).join('')}</section>
        <p class="empty" id="faq-none" hidden>Tidak ditemukan. Coba kata lain.</p>
        ${s.role === 'admin' ? '' : '<section class="card contact"><h3>Masih bingung?</h3><p>Hubungi Admin: <b>admin@kampus.test</b></p></section>'}
      </div>`,
    };
  };
  /** Saring FAQ saat mengetik; grup kosong disembunyikan. */
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'f-faq') return;
    const q = ev.target.value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll('.faq').forEach((d) => { const ok = !q || d.dataset.q.includes(q); d.hidden = !ok; if (ok) shown++; if (q && ok) d.open = true; });
    document.querySelectorAll('.faq-group').forEach((g) => { g.hidden = !g.querySelector('.faq:not([hidden])'); });
    document.getElementById('faq-none').hidden = shown > 0;
  });
})();
