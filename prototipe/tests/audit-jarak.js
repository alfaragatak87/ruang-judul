/* Audit jarak dan tata letak di browser. Jalankan dari console halaman (data demo boleh di-reset sesudahnya):
     const s = document.createElement('script'); s.src = 'tests/audit-jarak.js'; document.body.append(s);
     await AUDIT.run();   // hasil: daftar masalah per layar untuk lebar jendela saat ini
   Menjelajah layar hanya lewat tombol pindah halaman (go, *Open, mBidang, mAjukan), jadi data pengajuan tidak berubah. */
(function () {
  'use strict';
  const MIN_GAP = 8;        // jarak minimum antar blok/tombol
  const MIN_INSET = 12;     // jarak minimum isi ke tepi kartu
  const MIN_TAP = 40;       // ukuran sentuh minimum di HP (tombol "?" punya area sentuh tambahan; tautan teks dikecualikan)
  const USERS = [['u10', 'mahasiswa'], ['u11', 'mahasiswa'], ['u12', 'mahasiswa'], ['u13', 'mahasiswa'], ['u3', 'dosen'], ['u2', 'prodi'], ['u1', 'admin']];
  const SAFE = (act) => act === 'go' || /Open/.test(act) || act === 'mBidang' || act === 'mAjukan' || act === 'dAcc';

  const vis = (e) => { if (e.closest('details:not([open])') && !e.closest('summary') && !e.matches('details')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const name = (e) => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ' "' + (e.textContent || '').trim().slice(0, 28) + '"');

  /** Periksa layar yang sedang tampil. Output: array teks masalah. */
  function check() {
    const out = []; const scr = document.getElementById('screen'); const sr = scr.getBoundingClientRect();
    const mobile = innerWidth <= 900;
    const inScroll = (e) => e.closest('.tbl, .demo-grid, .sb-nav, .cs-list, .chat-log');
    // 1. Meluber keluar area layar
    scr.querySelectorAll('*').forEach((e) => { if (!vis(e) || inScroll(e)) return; const r = e.getBoundingClientRect(); if (r.right > sr.right + 1 || r.left < sr.left - 1) out.push('meluber: ' + name(e)); });
    // 2. Jarak vertikal antar blok bersebelahan
    const parents = [scr, ...scr.querySelectorAll('.card, .glass-card, .grid-2 > div, .settings, .faq-wrap, .faq-group, .login-form, .set-form')];
    parents.forEach((p) => {
      const kids = [...p.children].filter((k) => vis(k) && getComputedStyle(k).position !== 'absolute' && (k.matches('.btn, label') || !['inline', 'inline-flex', 'inline-block'].includes(getComputedStyle(k).display)));
      for (let i = 1; i < kids.length; i++) {
        const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect();
        if (b.top < a.top + a.height / 2) continue;           // berdampingan, bukan bertumpuk
        const gap = Math.round(b.top - a.bottom);
        if (gap < MIN_GAP) out.push('jarak ' + gap + 'px: ' + name(kids[i - 1]) + ' -> ' + name(kids[i]));
      }
    });
    // 3. Jarak horizontal antar tombol satu baris
    scr.querySelectorAll('.choices, .row, .photo-actions, .card-head, .demo-foot, .menu, .stats').forEach((row) => {
      const kids = [...row.children].filter((k) => vis(k) && getComputedStyle(k).position !== 'absolute');
      for (let i = 1; i < kids.length; i++) {
        const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect();
        if (Math.abs(a.top - b.top) > 4) continue;
        const gap = Math.round(Math.min(Math.abs(b.left - a.right), Math.abs(a.left - b.right)));
        if (gap < MIN_GAP) out.push('rapat ' + gap + 'px: ' + name(kids[i - 1]) + ' | ' + name(kids[i]));
      }
    });
    // 4. Isi terlalu dekat tepi kartu
    scr.querySelectorAll('.card, .glass-card, .stat, .list li, .faq, .tile').forEach((c) => {
      if (c.matches('details:not([open])')) return;   // isi FAQ tertutup tidak tampil
      const cr = c.getBoundingClientRect();
      [...c.children].filter((k) => vis(k) && getComputedStyle(k).position !== 'absolute' && !k.matches('.tbl')).forEach((k) => {
        const r = k.getBoundingClientRect(); const ins = Math.round(Math.min(r.left - cr.left, cr.right - r.right, r.top - cr.top));
        if (ins < MIN_INSET && !k.matches('summary, details')) out.push('tepi ' + ins + 'px: ' + name(k) + ' di ' + name(c));
      });
    });
    // 5. Target sentuh kecil di HP
    if (mobile) document.querySelectorAll('#screen button, #screen input, #screen select, #screen label.radio, #topbar button, #tabbar button').forEach((e) => {
      if (!vis(e) || e.matches('.tip, .btn.link, input[type=radio], input[type=checkbox], .switch input, .demo-acc') || e.closest('.tbl')) return;
      if (e.closest('.file-btn')) e = e.closest('.file-btn');
      const r = e.getBoundingClientRect(); if (r.height < MIN_TAP || r.width < MIN_TAP) out.push('target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + name(e));
    });
    // 5b. Hiasan ::before/::after (posisi absolut, di tengah wadah) yang lebih tinggi dari wadahnya dan menutupi elemen tetangga
    scr.querySelectorAll('*').forEach((e) => {
      if (!vis(e) || getComputedStyle(e).overflow !== 'visible') return;
      const r = e.getBoundingClientRect();
      ['::before', '::after'].forEach((pe) => {
        const cs = getComputedStyle(e, pe);
        if (cs.content === 'none' || cs.position !== 'absolute') return;
        const invisible = /rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor) && cs.borderStyle === 'none' && cs.boxShadow === 'none';
        if (invisible) return;   // area sentuh tambahan yang tak terlihat (misalnya tombol "?"), bukan hiasan
        const over = (parseFloat(cs.height) - r.height) / 2; if (!(over > 2)) return;
        const prev = e.previousElementSibling, next = e.nextElementSibling;
        if ((prev && vis(prev) && prev.getBoundingClientRect().bottom > r.top - over) || (next && vis(next) && next.getBoundingClientRect().top < r.bottom + over)) out.push('hiasan menutupi tetangga: ' + name(e) + pe);
      });
    });
    // 6. Teks terpotong
    scr.querySelectorAll('h1, h2, h3, b, span, button, td, th, label').forEach((e) => {
      if (!vis(e) || inScroll(e) || !e.textContent.trim() || e.closest('[data-ringkas]') || e.getBoundingClientRect().width <= 1) return;   // data-ringkas: sengaja dipotong (pratinjau); lebar 1px: teks khusus pembaca layar
      const cs = getComputedStyle(e); if (cs.overflow === 'visible' && cs.textOverflow !== 'ellipsis') return;
      if (e.scrollWidth > e.clientWidth + 1) out.push('terpotong: ' + name(e));
    });
    // 7. Konten terakhir tertutup tab bar
    const tab = document.getElementById('tabbar');
    if (mobile && vis(tab)) {
      const main = document.querySelector('.main'); main.style.scrollBehavior = 'auto'; main.scrollTop = main.scrollHeight;
      // Isi wadah yang menggulir sendiri (daftar obrolan, log chat) tidak dihitung; wadahnya sendiri tetap diperiksa.
      const last = [...scr.querySelectorAll('*')].filter((e) => vis(e) && !inScroll(e)).reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0);
      if (last > tab.getBoundingClientRect().top - MIN_GAP) out.push('tertutup tab bar: bawah konten ' + Math.round(last) + ' > ' + Math.round(tab.getBoundingClientRect().top));
      main.scrollTop = 0; main.style.scrollBehavior = '';
    }
    return [...new Set(out)];
  }

  const settle = () => new Promise((r) => setTimeout(r, 30));
  /** Jelajahi semua layar yang bisa dicapai per pengguna, jalankan check() di tiap layar. */
  async function run() {
    document.body.classList.add('calm');           // matikan animasi agar posisi akhir yang diukur
    const report = {};
    for (const [uid, role] of USERS) {
      App.setSession({ userId: uid, role }); App.go(window.NAV[role].home);
      const seen = new Set(); const queue = [{ screen: App.route.screen, p: {} }];
      while (queue.length && seen.size < 60) {
        const r = queue.shift(); const key = r.screen + JSON.stringify(r.p); if (seen.has(key)) continue; seen.add(key);
        App.go(r.screen, r.p); await settle();
        const found = check(); if (found.length) report[role + ' ' + r.screen] = found;
        const btns = [...document.querySelectorAll('#screen [data-act], #sidebar [data-act]')].filter((b) => SAFE(b.dataset.act) && !b.disabled);
        for (let i = 0; i < btns.length; i++) {
          App.go(r.screen, r.p); const b = [...document.querySelectorAll('#screen [data-act], #sidebar [data-act]')].filter((x) => SAFE(x.dataset.act) && !x.disabled)[i];
          if (!b) continue; b.click(); UI.closeModal();
          const n = { screen: App.route.screen, p: JSON.parse(JSON.stringify(App.route.p || {})) };
          if (!['LOGIN', 'FINISH', 'ROLE_PICK'].includes(n.screen)) queue.push(n);
        }
      }
      report['_layar ' + role + '/' + uid] = seen.size;
    }
    // Keadaan layar yang tidak tercapai lewat tombol "go": form akun, verifikasi email pribadi.
    const EXTRA = [['u1', 'admin', 'A_USERS', { form: 1 }], ['u1', 'admin', 'A_USERS', { form: 1, edit: 'u10' }], ['u10', 'mahasiswa', 'PROFIL', { email: 1 }],
      ['u10', 'mahasiswa', 'PROFIL', { email: 1, emailTo: 'alya@mail.test', kode: '123456' }], ['u10', 'mahasiswa', 'PROFIL', { kontak: 1 }]];
    for (const [uid, role, sc, p] of EXTRA) {
      App.setSession({ userId: uid, role }); App.go(sc, p); await settle();
      const found = check(); if (found.length) report['extra ' + sc + JSON.stringify(p)] = found;
    }
    // Layar autentikasi (tanpa sesi): login, lupa sandi (email dan kode), ganti sandi, pilih peran, selesai, galat.
    const AUTH_SCREENS = [['LOGIN', {}], ['FORGOT', {}], ['FORGOT', { email: 'nadia@kampus.test', code: '123456', msg: 'Kode salah atau sudah kedaluwarsa.' }], ['CHANGE_PW', { userId: 'u14' }], ['ROLE_PICK', { userId: 'u2' }], ['FINISH', {}], ['ERROR', { code: 404 }], ['ERROR', { code: 401 }]];
    App.session = null; sessionStorage.clear();
    for (const [sc, p] of AUTH_SCREENS) {
      App.pending = p.userId || null; App.go(sc, p); await settle();
      const found = check(); if (found.length) report['auth ' + sc + (p.code || p.email ? JSON.stringify(p) : '')] = found;
    }
    App.pending = null; report._layar_auth = AUTH_SCREENS.length;
    document.body.classList.remove('calm');
    return { lebar: innerWidth, report };
  }
  window.AUDIT = { run, check };
})();
