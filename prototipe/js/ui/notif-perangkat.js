/* Notifikasi perangkat (laptop/HP) lewat Notification API browser: pesan baru dan kabar pengajuan muncul di pusat
   notifikasi sistem saat tab aplikasi tidak sedang dilihat. Diaktifkan sendiri oleh pengguna di Pengaturan.
   Batas prototipe: tanpa server push, jadi hanya bekerja selama aplikasi masih terbuka di salah satu tab.
   Butuh konteks aman (https atau localhost). Bukan bagian flowchart. */
(function () {
  'use strict';
  const UI = window.UI;
  const PREF = 'judul-v3-notif-perangkat';
  const supported = 'Notification' in window && window.isSecureContext;
  let reg = null;   // service worker; wajib di Chrome Android untuk menampilkan notifikasi
  if (supported && 'serviceWorker' in navigator && !App.walk) {
    navigator.serviceWorker.register('sw.js').then((r) => { reg = r; }).catch(() => { reg = null; });
    // Notifikasi diketuk: service worker meminta tab ini membuka layar terkait.
    navigator.serviceWorker.addEventListener('message', (ev) => { if (ev.data && ev.data.type === 'buka' && App.session) App.go(ev.data.to, { with: ev.data.with }); });
  }

  const pref = () => { try { return localStorage.getItem(PREF) === '1'; } catch (e) { return false; } };
  /** Aktif bila didukung, diizinkan browser, dan dinyalakan pengguna. */
  UI.devNotifOn = () => supported && Notification.permission === 'granted' && pref();
  /** Keterangan di Pengaturan sesuai keadaan izin browser. */
  UI.devNotifHint = () => {
    if (!supported) return 'Browser ini tidak mendukung, atau halaman tidak dibuka lewat https/localhost.';
    if (Notification.permission === 'denied') return 'Diblokir browser. Izinkan lewat ikon gembok di bilah alamat, lalu nyalakan lagi.';
    return 'Pesan dan kabar pengajuan muncul di laptop/HP walau tab sedang tidak dilihat. Aplikasi harus tetap terbuka.';
  };

  /** Tampilkan notifikasi sistem bila tab tidak sedang dilihat. data: {to, with, tag}. */
  UI.deviceNotify = (title, body, data = {}) => {
    if (!UI.devNotifOn() || (document.visibilityState === 'visible' && document.hasFocus())) return;
    const opt = { body, icon: 'assets/ikon-192.png', badge: 'assets/ikon-192.png', tag: data.tag, data };
    if (reg) { reg.showNotification(title, opt); return; }
    try {
      const n = new Notification(title, opt);
      n.onclick = () => { window.focus(); n.close(); if (App.session && data.to) App.go(data.to, { with: data.with }); };
    } catch (e) { /* browser tanpa dukungan konstruktor (Android tanpa service worker): lewati */ }
  };

  // Saklar di Pengaturan: menyalakan meminta izin browser lebih dulu.
  document.addEventListener('change', (ev) => {
    if (ev.target.id !== 'f-notif') return;
    const box = ev.target;
    if (!box.checked) { localStorage.setItem(PREF, ''); return UI.toast('Notifikasi perangkat dimatikan.'); }
    if (!supported) { box.checked = false; return UI.toast(UI.devNotifHint(), 'err'); }
    Notification.requestPermission().then((p) => {
      if (p !== 'granted') { box.checked = false; localStorage.setItem(PREF, ''); App.render(); return UI.toast('Izin notifikasi tidak diberikan browser.', 'err'); }
      localStorage.setItem(PREF, '1'); UI.toast('Notifikasi perangkat aktif.');
      const opt = { body: 'Contoh: begini notifikasi Ruang Judul muncul di perangkat ini.', icon: 'assets/ikon-192.png' };
      if (reg) reg.showNotification('Notifikasi aktif', opt); else { try { new Notification('Notifikasi aktif', opt); } catch (e) { /* abaikan */ } }
    });
  });

  // Kabar pengajuan baru (state.notifs) dari tab lain diteruskan ke perangkat. Pesan chat ditangani pesan-live.js.
  const key = (n) => n.at + '|' + n.text;
  let known = null;   // { user, set }: kabar yang sudah diketahui untuk akun yang sedang masuk
  function checkNotifs() {
    if (!App.session || !App.state) { known = null; return; }
    const mine = App.state.notifs.filter((n) => n.to === App.session.userId && !n.read);
    if (!known || known.user !== App.session.userId) { known = { user: App.session.userId, set: new Set(mine.map(key)) }; return; }
    known = known.set ? known : { user: App.session.userId, set: new Set() };
    const fresh = mine.filter((n) => !known.set.has(key(n)));
    fresh.forEach((n) => known.set.add(key(n)));
    if (fresh.length) UI.deviceNotify('Ruang Judul' + (fresh.length > 1 ? ' · ' + fresh.length + ' kabar baru' : ''), fresh[fresh.length - 1].text, { to: window.NAV[App.session.role].home, tag: 'kabar' });
  }
  window.addEventListener('storage', () => setTimeout(checkNotifs, 0));
  window.addEventListener('load', () => setTimeout(checkNotifs, 0));
  // Pergantian akun (login, ganti peran): kabar lama jadi patokan, tidak dikirim ulang ke perangkat.
  const go = App.go;
  App.go = (screen, p, fromHistory) => { go(screen, p, fromHistory); checkNotifs(); };
})();
