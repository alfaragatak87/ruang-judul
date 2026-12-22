/* Sentuhan obrolan yang hidup seperti WhatsApp: "sedang mengetik…", notifikasi pesan masuk saat di layar lain,
   dan geser gelembung ke kanan untuk membalas (HP). Antar-tab lewat event storage (prototipe tanpa server).
   Bukan bagian flowchart; mati di uji UI otomatis (?walk) agar hasil uji tetap. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const TYPING_KEY = 'judul-v3-ketik';
  const TYPING_SEND_MS = 1500;   // kirim sinyal mengetik paling sering sekali per 1,5 detik
  const TYPING_SHOW_MS = 4000;   // label hilang bila tidak ada sinyal baru selama 4 detik
  const NOTIF_MS = 5000;
  const SWIPE_PX = 60;
  const off = () => !window.App || App.walk;

  // ---- Sedang mengetik ----
  let lastSent = 0;
  const signal = (to, typing) => { try { localStorage.setItem(TYPING_KEY, JSON.stringify({ from: App.session.userId, to, typing, at: Date.now() })); } catch (e) { /* abaikan */ } };
  document.addEventListener('input', (ev) => {
    if (off() || ev.target.id !== 'f-chat' || !App.session || Date.now() - lastSent < TYPING_SEND_MS) return;
    lastSent = Date.now(); signal(ev.target.closest('form').dataset.with, true);
  });
  UI.typingStop = () => { if (!off() && App.session && App.route.p.with) { lastSent = 0; signal(App.route.p.with, false); } };
  document.addEventListener('focusout', (ev) => { if (ev.target.id === 'f-chat') UI.typingStop(); });
  const typingTimers = {};
  /** Tampilkan "sedang mengetik…" di kepala obrolan (bila obrolan dengan pengirim terbuka) dan di barisnya di daftar. */
  function showTyping(t) {
    if (t.to !== App.session.userId) return;
    const head = App.route.screen === 'PESAN_CHAT' && App.route.p.with === t.from ? document.getElementById('chat-status') : null;
    const row = document.querySelector(`.chat-row[data-row="${t.from}"] .cr-msg`);
    clearTimeout(typingTimers[t.from]);
    const idle = () => [head, row].forEach((el) => { if (el && el._idle !== undefined) { el.innerHTML = el._idle; delete el._idle; el.classList.remove('typing'); } });
    if (!t.typing) return idle();
    [head, row].forEach((el) => { if (!el) return; if (el._idle === undefined) el._idle = el.innerHTML; el.textContent = 'sedang mengetik…'; el.classList.add('typing'); });
    typingTimers[t.from] = setTimeout(idle, TYPING_SHOW_MS);
  }

  // ---- Notifikasi pesan masuk ----
  let known = null;   // id pesan yang sudah diketahui tab ini
  const mine = () => App.state.messages.filter((m) => m.to === App.session.userId && !m.read && !m.deleted);
  function checkIncoming() {
    if (off() || !App.session || !App.state) return;
    const list = mine();
    if (!known) { known = new Set(list.map((m) => m.id)); return; }
    const fresh = list.filter((m) => !known.has(m.id));
    fresh.forEach((m) => known.add(m.id));
    const show = fresh.filter((m) => !(App.route.screen === 'PESAN_CHAT' && App.route.p.with === m.from));
    if (show.length) pop(show[show.length - 1], show.length);
    // Tab tidak sedang dilihat: teruskan juga ke notifikasi perangkat (bila diaktifkan di Pengaturan).
    if (fresh.length && UI.deviceNotify) {
      const m = fresh[fresh.length - 1], u = C.user(App.state, m.from);
      UI.deviceNotify(u.name + (fresh.length > 1 ? ' · ' + fresh.length + ' pesan baru' : ''), m.text || (m.meet ? 'Undangan pertemuan: ' + m.meet.title : m.file ? (m.file.kind === 'img' ? 'Foto' : 'Dokumen') : ''), { to: 'PESAN_CHAT', with: u.id, tag: 'pesan-' + u.id });
    }
  }
  function pop(m, n) {
    const u = C.user(App.state, m.from);
    document.querySelectorAll('.msg-pop').forEach((x) => x.remove());
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'msg-pop'; el.setAttribute('role', 'status');
    const text = m.text || (m.meet ? 'Undangan pertemuan: ' + m.meet.title : m.file ? (m.file.kind === 'img' ? 'Foto' : 'Dokumen') : '');
    el.innerHTML = `${UI.avatarP(App.state, u, 40)}<span><b>${UI.h(u.name)}${n > 1 ? ' · ' + n + ' pesan baru' : ''}</b><small>${UI.h(text.length > 70 ? text.slice(0, 70) + '…' : text)}</small></span>`;
    el.addEventListener('click', () => { el.remove(); App.go('PESAN_CHAT', { with: u.id }); });
    document.body.append(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, NOTIF_MS);
  }

  // Event storage: tab lain mengetik (kunci sendiri) atau mengubah data (pesan baru). Ditunda sejenak agar
  // App.state sudah dimuat ulang oleh pendengar di app.js.
  window.addEventListener('storage', (ev) => {
    if (off() || !App.session) return;
    if (ev.key === TYPING_KEY && ev.newValue) { try { showTyping(JSON.parse(ev.newValue)); } catch (e) { /* abaikan */ } return; }
    setTimeout(checkIncoming, 0);
  });
  // Pesan sendiri yang terkirim dari tab ini, atau pergantian akun, cukup memperbarui daftar yang diketahui.
  window.addEventListener('load', () => setTimeout(checkIncoming, 0));
  const go = App.go;
  App.go = (screen, p, fromHistory) => { go(screen, p, fromHistory); if (!App.session) known = null; else if (!known) checkIncoming(); };

  // ---- Geser untuk membalas (HP) ----
  let drag = null;
  document.addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('.bubble[data-mid]:not(.deleted)');
    if (b && ev.pointerType !== 'mouse') drag = { b, x: ev.clientX, y: ev.clientY, dx: 0 };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = Math.abs(ev.clientY - drag.y);
    if (dy > 24) { reset(); return; }   // gerakan menggulir, bukan menggeser
    drag.dx = Math.max(0, Math.min(dx, SWIPE_PX + 20));
    drag.b.style.transform = `translateX(${drag.dx}px)`; drag.b.classList.toggle('swipe-ok', drag.dx >= SWIPE_PX);
  });
  const reset = () => { if (drag) { drag.b.style.transform = ''; drag.b.classList.remove('swipe-ok'); } drag = null; };
  document.addEventListener('pointerup', () => { const d = drag; reset(); if (d && d.dx >= SWIPE_PX) App.run(() => UI.acts.chatReply({ mid: d.b.dataset.mid })); });
  document.addEventListener('pointercancel', reset);
})();
