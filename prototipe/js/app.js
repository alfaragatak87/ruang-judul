/* Kerangka aplikasi: state (localStorage), sesi (sessionStorage), navigasi, sidebar + topbar, klik (data-act/data-edge).
   Layar didaftarkan file ui-*.js di UI.screens dan mengembalikan {title, body, back?, wide?}. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const params = new URLSearchParams(location.search);
  const KEY = params.has('walk') ? 'judul-v3-walk' : 'judul-v3';
  const AUTH = ['LOGIN', 'FORGOT', 'CHANGE_PW', 'ROLE_PICK', 'FINISH'];
  const App = window.App = { route: { screen: 'LOGIN', p: {} }, walk: params.has('walk') };
  const UJI_KEY = 'judul-v3-uji';
  const DEMO_PW = 'demo1234';   // sandi semua akun demo di data/seed.js
  const UJI_LAMA = 60 * 1000;   // tiket sesi uji berlaku 1 menit

  /** Tiket sesi uji ditulis admin (UI.acts.aUji) ke localStorage, dipakai sekali oleh jendela baru.
      Tanpa tiket yang cocok, ?uji= di URL diabaikan agar tidak bisa masuk sebagai siapa saja. */
  function takeUjiTicket(userId, role) {
    let t = null;
    try { t = JSON.parse(localStorage.getItem(UJI_KEY)); localStorage.removeItem(UJI_KEY); } catch (e) { return null; }
    const ok = t && t.user === userId && t.role === role && Date.now() - t.at < UJI_LAMA;
    return ok ? { userId, role, uji: true } : null;
  }
  App.issueUji = (userId, role) => { localStorage.setItem(UJI_KEY, JSON.stringify({ user: userId, role, at: Date.now() })); };

  App.load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.schema === C.SCHEMA) return s; } catch (e) { /* data rusak: mulai ulang */ }
    return C.seed();
  };
  /** Simpan state; hasil false bila penyimpanan browser penuh (misalnya lampiran terlalu banyak). */
  App.save = () => { try { localStorage.setItem(KEY, JSON.stringify(App.state)); return true; } catch (e) { UI.toast('Gagal menyimpan di browser (penyimpanan penuh?).', 'err'); return false; } };
  App.reset = () => { App.state = C.seed(); App.save(); UI.resetCelebrations(); App.logout(); UI.toast('Data demo dikembalikan ke awal.'); };

  App.session = null;
  try { App.session = JSON.parse(sessionStorage.getItem(KEY + '-sesi')); } catch (e) { App.session = null; }
  if (params.get('uji')) App.session = takeUjiTicket(params.get('uji'), params.get('peran')) || App.session;
  App.setSession = (s) => { App.session = s; sessionStorage.setItem(KEY + '-sesi', JSON.stringify(s)); };
  App.logout = () => { App.session = null; App.pending = null; sessionStorage.removeItem(KEY + '-sesi'); localStorage.removeItem(KEY + '-ingat'); App.go('LOGIN'); };
  /** Buka aplikasi (S_REMEMBER): pakai sesi "Ingat saya" di perangkat ini bila masih berlaku; bila tidak, hapus dan ke login. */
  App.restore = () => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY + '-ingat')); } catch (e) { saved = null; }
    const s = C.restoreSession(App.state, saved);
    if (!s) { localStorage.removeItem(KEY + '-ingat'); App.go('LOGIN'); return false; }
    App.setSession(s); App.go(C.routeRole(s.role));
    return true;
  };
  App.me = () => App.session && C.user(App.state, App.session.userId);

  /** Pindah layar dan catat ke riwayat browser agar tombol Back HP/browser kembali ke layar sebelumnya. */
  App.go = (screen, p = {}, fromHistory = false) => {
    p = Object.assign({}, p);
    if (!App.authOk(screen, p)) { screen = 'LOGIN'; p = {}; }
    App.route = { screen, p }; UI.closeModal(); UI.closeCelebrate(); App.closeMenus(); App.render();
    if (fromHistory) return;
    const depth = history.state ? (history.state.depth || 0) + 1 : 0;
    try { history[history.state ? 'pushState' : 'replaceState']({ screen: App.route.screen, p: App.route.p, depth }, ''); } catch (e) { /* data tidak bisa diserialisasi: lewati */ }
  };
  window.addEventListener('popstate', (ev) => {
    const r = ev.state;
    if (!r) return;
    const auth = AUTH.includes(r.screen);
    if (!auth && r.screen !== 'ERROR' && !(App.session && App.me())) return App.go('ERROR', { code: 401 }, true);
    if (auth && App.session && r.screen === 'LOGIN') return App.go(C.routeRole(App.session.role), {}, true);
    const owner = { M: 'mahasiswa', D: 'dosen', P: 'prodi', A: 'admin' }[r.screen[1] === '_' ? r.screen[0] : ''];
    if (owner && App.session && owner !== App.session.role) return App.go('ERROR', { code: 403, owner }, true);
    App.go(r.screen, r.p || {}, true);
  });
  /** Pilih peran dan ganti sandi tanpa token hanya untuk akun yang baru lolos login di tab ini,
      atau akun yang sedang masuk (Ganti peran). Mencegah tombol Back membuka akun orang lain setelah Keluar. */
  App.pending = null;
  App.authOk = (screen, p) => {
    if (screen !== 'ROLE_PICK' && !(screen === 'CHANGE_PW' && !p.token)) return true;
    const id = p.userId || p.user;
    return !!id && (id === App.pending || (!!App.session && App.session.userId === id));
  };
  /** Masuk dengan peran terpilih. Ingat saya diambil dari centang login (App._remember) atau dari sesi sebelumnya (ganti peran). */
  App.enter = (userId, role) => {
    const uji = !!(App.session && App.session.uji);
    const remember = !uji && (App._remember !== undefined ? App._remember : !!(App.session && App.session.remember));
    App.pending = null; delete App._remember;
    App.setSession({ userId, role, uji, remember });
    if (remember) localStorage.setItem(KEY + '-ingat', JSON.stringify(C.rememberToken(App.state, App.session))); else if (!uji) localStorage.removeItem(KEY + '-ingat');
    App.go(C.routeRole(role));
  };

  App.render = () => {
    const { screen, p } = App.route;
    const view = App.view(screen, p);
    if (!view) return;
    App.lastView = view;
    const auth = AUTH.includes(screen) || !App.session;
    document.body.classList.toggle('is-auth', auth);
    if (!auth) {
      document.getElementById('sidebar').innerHTML = window.renderSidebar(App.state, App.session, screen);
      App.renderTopbar(view, screen);
      document.getElementById('tabbar').innerHTML = window.renderTabbar(App.state, App.session, screen);
    }
    const el = document.getElementById('screen');
    el.dataset.screen = screen;
    el.className = 'screen' + (view.wide ? ' wide' : '');
    el.innerHTML = auth && ['CHANGE_PW', 'ROLE_PICK', 'FINISH', 'ERROR'].includes(App.route.screen) ? UI.authCard(view.body) : view.body;
    App.groupLoose(el);
    void el.offsetWidth; el.classList.add('enter');   // animasi masuk halaman
    document.querySelector('.main').scrollTop = 0;
    document.getElementById('ujibar').hidden = !(App.session && App.session.uji);
    document.title = view.title + ' · Ruang Judul';
    if (App.session && !App.session.uji && C.seen(App.state, App.session.userId)) App.save();
    if (screen === 'M_DASH' || screen === 'M_STATUS') UI.celebrateCheck(App.state, App.session);
    if (screen === 'PESAN_CHAT') UI.afterChat();
  };

  /** Susun layar. Bila datanya sudah tidak ada atau berubah tahap, kembali ke beranda peran. */
  /** Susun layar. Layar tidak dikenal → galat 404. Aturan bisnis menolak (layar basi lewat Back) → beranda + pesan.
      Data halaman hilang (TypeError) → galat 400. Kesalahan lain → galat 500, aplikasi tidak macet. */
  App.view = (screen, p) => {
    const fail = (code) => { App.route = { screen: 'ERROR', p: { code } }; return UI.screens.ERROR(App.state, App.session, { code }); };
    const fn = UI.screens[screen];
    if (!fn) return fail(404);
    try { return fn(App.state, App.session, p); } catch (e) {
      const home = App.session ? window.NAV[App.session.role].home : 'LOGIN';
      if (e instanceof C.CoreError && screen !== home) {
        UI.toast('Halaman itu sudah tidak berlaku. Kembali ke beranda.', 'info');
        App.go(home, {}, true);
        return null;
      }
      return fail(e instanceof TypeError ? 400 : 500);
    }
  };

  /** Bungkus deretan isian form yang lepas di tingkat atas layar ke dalam kartu, agar semua halaman punya wadah yang sama.
      Hanya deretan yang berisi isian (.field/.radios/.chks/.kv); tombol atau catatan saja dibiarkan. */
  const LOOSE = '.field, .q, .choices, .note, .radios, .chks, .kv, p, .btn, label, h3, .tip';
  App.groupLoose = (el) => {
    if (el.closest('body.is-auth')) return;
    let run = [];
    const flush = () => {
      if (run.some((k) => k.matches('.field, .radios, .chks, .kv'))) {
        const card = document.createElement('section'); card.className = 'card';
        run[0].before(card); run.forEach((k) => card.append(k));
      }
      run = [];
    };
    [...el.children].forEach((k) => { if (k.matches(LOOSE)) run.push(k); else flush(); });
    flush();
  };

  /** Topbar: ☰ (HP) atau ciutkan sidebar (laptop), tombol kembali di semua layar selain beranda, judul, pesan, notifikasi, profil. */
  App.renderTopbar = (view, screen) => {
    const st = App.state, u = App.me(), nav = window.NAV[App.session.role];
    const unread = st.notifs.filter((n) => n.to === u.id && !n.read).length;
    const chats = C.unreadMessages(st, u.id);
    const badge = (n) => (n ? `<b class="dot-count">${n > 9 ? '9+' : n}</b>` : '');
    // backEdge: layar yang "Kembali"-nya cabang flowchart; tombol topbar membawa kunci cabang dan menuju layar sesuai flowchart.
    const backAct = view.backEdge ? `data-act="go" data-edge="${UI.h(view.backEdge)}"` : 'data-act="back"';
    const back = screen !== nav.home ? `<button type="button" class="back" ${backAct} data-to="${view.back || nav.home}" aria-label="Kembali ke halaman sebelumnya">${window.ICON('back', 18)}<span>Kembali</span></button>` : '';
    document.getElementById('topbar').innerHTML = `
      <button type="button" class="icon-btn only-mobile" data-act="toggleNav" aria-label="Buka menu" aria-expanded="${document.body.classList.contains('nav-open')}">${window.ICON('menu')}</button>
      <button type="button" class="icon-btn only-desktop" data-act="collapseNav" aria-label="Ciutkan sidebar" aria-expanded="${!document.body.classList.contains('nav-mini')}">${window.ICON('sidebar')}</button>
      <div class="tb-title">${back}<p class="crumb">${UI.h(C.ROLES[App.session.role])}</p><h1>${UI.h(view.title)}</h1>${UI.tipScreen(screen)}</div>
      <div class="tb-actions">
        <button type="button" class="icon-btn${screen.startsWith('PESAN') ? ' on' : ''}" data-act="go" data-to="PESAN" aria-label="Pesan, ${chats} belum dibaca">${window.ICON('chat')}${badge(chats)}</button>
        <div class="pop-wrap"><button type="button" class="icon-btn" data-act="toggleNotif" aria-label="Notifikasi, ${unread} belum dibaca" aria-expanded="false">${window.ICON('bell')}${badge(unread)}</button>
          <div class="popover" id="pop-notif" hidden><p class="pop-title">Notifikasi</p>${UI.notifs(st, u.id, 8)}</div></div>
        <div class="pop-wrap"><button type="button" class="profile-btn" data-act="toggleProfile" aria-expanded="false">${window.AVATAR(u, 34)}<span class="pf-text"><b>${UI.h(u.name)}</b><small>${UI.h(u.nomor)}</small></span></button>
          <div class="popover menu-pop" id="pop-profile" hidden>
            <button type="button" class="pop-item" data-act="go" data-to="PROFIL">${window.ICON('settings', 18)} Pengaturan</button>
            <button type="button" class="pop-item" data-act="go" data-to="BANTUAN">${window.ICON('help', 18)} Bantuan</button>
            <button type="button" class="pop-item danger" data-act="logout" data-edge="${nav.node}|Keluar" data-confirm="Yakin keluar dari aplikasi?">${window.ICON('logout', 18)} Keluar</button></div></div>
      </div>`;
  };
  /** Kembali seperti tombol Back HP; bila tidak ada riwayat di tab ini, ke layar induk atau beranda. */
  UI.acts.back = (d) => { if (history.state && history.state.depth > 0) history.back(); else App.go(d.to); };

  /** Tab lain (akun lain) mengubah data: muat ulang. Layar pesan dan dashboard digambar ulang; layar berisi form tidak diganggu. */
  window.addEventListener('storage', (ev) => {
    if (ev.key !== KEY || !App.session) return;
    App.state = App.load();
    const s = App.route.screen;
    if (s.startsWith('PESAN') || s.endsWith('_DASH')) App.render(); else if (App.lastView) App.renderTopbar(App.lastView, s);
  });

  App.closeMenus = () => { document.querySelectorAll('.popover').forEach((p) => { p.hidden = true; }); document.body.classList.remove('nav-open'); if (UI.closeTip) UI.closeTip(); };
  const togglePop = (id) => { const p = document.getElementById(id); const open = p.hidden; App.closeMenus(); p.hidden = !open; return open; };
  UI.acts.toggleNotif = () => {
    if (togglePop('pop-notif')) { App.state.notifs.forEach((n) => { if (n.to === App.session.userId) n.read = true; }); App.save(); }
  };
  UI.acts.toggleProfile = () => togglePop('pop-profile');
  UI.acts.toggleNav = () => document.body.classList.toggle('nav-open');
  UI.acts.collapseNav = () => { document.body.classList.toggle('nav-mini'); try { localStorage.setItem('judul-v3-mini', document.body.classList.contains('nav-mini') ? '1' : ''); } catch (e) { /* abaikan */ } };

  /** Jalankan aksi; galat aturan bisnis tampil sebagai toast, bukan error. */
  App.run = (fn) => {
    try { const r = fn(); App.save(); return r; } catch (e) {
      if (e instanceof C.CoreError) { UI.toast(e.message, 'err'); return undefined; }
      throw e;
    }
  };

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act], [data-edge]');
    if (!el) { if (!ev.target.closest('.popover')) document.querySelectorAll('.popover').forEach((p) => { p.hidden = true; }); return; }
    if (el.disabled) return;
    // Tombol bertanda data-confirm: tanya "Yakin?" dulu; cabang flowchart baru dicatat setelah pengguna menjawab Ya.
    if (el.dataset.confirm && !el._confirmed) return App.askConfirm(el);
    if (el.dataset.edge) C.trace(el.dataset.edge);
    const act = el.dataset.act && UI.acts[el.dataset.act];
    if (act) App.run(() => act(el.dataset, el));
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (document.querySelector('.celebrate')) UI.closeCelebrate();
    else if (!document.getElementById('modal').hidden) UI.closeModal(); else App.closeMenus();
  });
  /** Dialog konfirmasi umum untuk tombol ber-data-confirm. Tombol Ya memakai warna bahaya bila tombol asal berbahaya. */
  App.askConfirm = (el) => {
    App._pending = el;
    const danger = el.classList.contains('danger') || /keluar|hapus|batal|tolak|lepas/i.test(el.dataset.confirm);
    UI.modal(null, el.dataset.confirm, [{ label: 'Tidak', act: 'close', cls: 'ghost', text: 'Tidak' }, { label: 'Ya', act: 'confirmYes', cls: danger ? 'danger' : 'primary', text: 'Ya, lanjutkan' }]);
  };
  UI.acts.confirmYes = () => {
    const el = App._pending; App._pending = null; UI.closeModal();
    if (!el || !el.isConnected) return;
    el._confirmed = true; el.click(); el._confirmed = false;
  };
  UI.acts.go = (d) => App.go(d.to, d);
  UI.acts.close = () => UI.closeModal();
  UI.acts.demoLogin = (d) => { if (App.session) { App.session = null; sessionStorage.removeItem(KEY + '-sesi'); } App.go('LOGIN', { nomor: d.nomor }); document.getElementById('f-pw').value = DEMO_PW; };
  UI.acts.resetDemo = () => App.reset();

  window.addEventListener('DOMContentLoaded', () => {
    try {
      if (localStorage.getItem('judul-v3-mini')) document.body.classList.add('nav-mini');
      if (localStorage.getItem('judul-v3-calm')) document.body.classList.add('calm');
    } catch (e) { /* abaikan */ }
    App.state = App.load();
    const galat = Number(params.get('galat'));   // demo halaman galat: index.html?galat=404
    if (UI.GALAT_CODES.includes(galat)) App.go('ERROR', { code: galat });
    else if (App.session && App.me()) App.go(C.routeRole(App.session.role)); else App.restore();
    if (params.has('walk')) { const s = document.createElement('script'); s.src = 'tests/ui-walk.js?t=' + Date.now(); document.body.appendChild(s); }
  });
})();
