/* Layar Pesan: daftar percakapan + kontak, dan ruang obrolan. Dibuka dari ikon pesan di sebelah lonceng.
   Aturan siapa boleh menghubungi siapa dan status aktif ada di core/pesan.js. Bukan bagian flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, S = UI.screens, A = UI.acts;
  const I = (n, s) => window.ICON(n, s);

  /** Avatar dengan titik status aktif bila penglihat boleh melihatnya. */
  UI.avatarP = (st, u, size = 40) => {
    const p = App.session && C.presence(st, App.session.userId, u.id);
    return `<span class="av-wrap">${window.AVATAR(u, size)}${p ? `<i class="pres${p.online ? ' on' : ''}" title="${p.online ? 'Aktif sekarang' : 'Tidak aktif'}"></i>` : ''}</span>`;
  };
  /** Teks status: "Aktif sekarang", "Aktif 3 jam lalu", atau kosong bila tidak boleh dilihat. */
  UI.presenceText = (st, userId) => {
    const p = App.session && C.presence(st, App.session.userId, userId);
    if (!p) return '';
    return p.online ? 'Aktif sekarang' : p.lastSeen ? 'Aktif ' + UI.ago(p.lastSeen) : 'Belum pernah aktif';
  };
  const time = (ms) => {
    const d = new Date(ms), now = new Date(C.now());
    return d.toDateString() === now.toDateString() ? d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  /** Layar Pesan: di laptop dua panel (daftar kiri + panel kosong kanan); di HP hanya daftar. Daftar di pesan-daftar.js. */
  S.PESAN = (st, s) => {
    App._edit = null; App._reply = null; App._unreadMark = null;   // mode edit/balas hanya berlaku di obrolan yang sedang dibuka
    return { title: 'Pesan', wide: true, body: `<div class="chat-shell is-list">${UI.chatListPane(st, s, null)}${UI.chatEmptyPane(st, s)}</div>` };
  };

  const GROUP_MS = 5 * 60 * 1000;   // pesan berturut-turut dari orang yang sama dalam 5 menit digabung (tanpa ekor)
  /** Centang ala WhatsApp: ✓ terkirim, ✓✓ abu-abu sampai (penerima sempat aktif), ✓✓ biru dibaca. */
  UI.ticks = (st, m) => {
    const to = C.user(st, m.to);
    const state = m.read ? 'read' : to && to.lastSeen >= m.at ? 'got' : 'sent';
    const label = { read: 'Dibaca', got: 'Diterima', sent: 'Terkirim' }[state];
    return `<span class="ticks ${state}" role="img" aria-label="${label}" title="${label}">${I('tick', 14)}${state === 'sent' ? '' : I('tick', 14)}</span>`;
  };
  /** Kutipan pesan yang dibalas; diklik melompat ke pesan aslinya. */
  UI.quote = (st, m, meId) => {
    if (!m) return `<span class="b-quote gone"><b>Pesan</b><span>Pesan tidak tersedia</span></span>`;
    const who = m.from === meId ? 'Anda' : UI.firstName(C.user(st, m.from));
    const text = m.deleted ? 'Pesan ini dihapus' : m.text || (m.file ? (m.file.kind === 'img' ? 'Foto' : 'Dokumen: ' + m.file.name) : '');
    return `<button type="button" class="b-quote" data-act="chatJump" data-mid="${m.id}"><b>${UI.h(who)}</b><span>${UI.h(text)}</span></button>`;
  };
  /** Reaksi di bawah gelembung: emoji unik + jumlah; nama pemberi reaksi di title. */
  const reacts = (st, m) => {
    const r = Object.entries(m.reactions || {});
    if (!r.length) return '';
    const names = r.map(([uid, e]) => e + ' ' + (uid === App.session.userId ? 'Anda' : UI.firstName(C.user(st, uid)))).join(', ');
    return `<span class="b-react" title="${UI.h(names)}">${[...new Set(r.map(([, e]) => e))].join('')}${r.length > 1 ? `<b>${r.length}</b>` : ''}</span>`;
  };

  S.PESAN_CHAT = (st, s, p) => {
    const other = C.user(st, p.with);
    if (!C.canChat(st, C.user(st, s.userId), other)) C.fail('chat', 'Kontak ini tidak bisa dihubungi.');
    const t = C.thread(st, s.userId, other.id);
    const unread = t.filter((m) => m.to === s.userId && !m.read);
    // Pembatas "belum dibaca" dihitung sebelum ditandai dibaca, lalu dipertahankan selama obrolan ini terbuka.
    if (unread.length) { App._unreadMark = { with: other.id, id: unread[0].id, n: unread.length }; C.readThread(st, s, other.id); App.save(); }
    const mark = App._unreadMark && App._unreadMark.with === other.id ? App._unreadMark : null;
    let day = '';
    const bubbles = t.map((m, i) => {
      const d = new Date(m.at).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
      const newDay = d !== day;
      const sep = newDay ? `<li class="chat-day"><span>${UI.h((day = d))}</span></li>` : '';
      const prev = t[i - 1];
      const cont = !newDay && prev && prev.from === m.from && m.at - prev.at < GROUP_MS && !(mark && mark.id === m.id);
      const mine = m.from === s.userId;
      const div = mark && mark.id === m.id ? `<li class="chat-unread" id="chat-unread"><span>${mark.n} pesan belum dibaca</span></li>` : '';
      const quote = m.replyTo && !m.deleted ? UI.quote(st, t.find((x) => x.id === m.replyTo), s.userId) : '';
      return `${sep}${div}<li class="bubble ${mine ? 'me' : 'them'}${cont ? ' cont' : ''}${m.deleted ? ' deleted' : ''}${m.meet && !m.deleted ? ' meet-b' : ''}" data-mid="${m.id}" id="msg-${m.id}">${quote}${m.meet && !m.deleted ? UI.meetCard(st, m, s.userId) : UI.bubbleBody(m)}
        <small class="b-meta">${m.editedAt ? 'diedit · ' : ''}${time(m.at)}${mine && !m.deleted ? UI.ticks(st, m) : ''}</small>${reacts(st, m)}
        ${m.deleted ? '' : `<button type="button" class="b-more" data-act="chatMenu" data-mid="${m.id}" aria-label="Pilihan pesan">${I('more', 16)}</button>`}</li>`;
    }).join('');
    const status = UI.presenceText(st, other.id);
    const reply = App._reply && App._reply.with === other.id ? t.find((x) => x.id === App._reply.id) : null;
    return {
      title: 'Pesan', back: 'PESAN', wide: true,
      body: `<div class="chat-shell is-chat">${UI.chatListPane(st, s, other.id)}<section class="chat">
        <header class="chat-head"><button type="button" class="ch-who" data-act="chatInfo" data-with="${other.id}" aria-label="Info kontak ${UI.h(other.name)}">${UI.avatarP(st, other, 44)}<span><b>${UI.h(other.name)}</b><small id="chat-status">${UI.h(status)}</small><small class="ch-info">${UI.h(UI.mhsInfo(st, other))}</small></span></button></header>
        ${UI.meetBar(st, s.userId, other.id)}
        <ol class="chat-log" id="chat-log" aria-live="polite">${bubbles || `<li class="chat-empty">Belum ada pesan. Mulai percakapan dengan ${UI.h(UI.firstName(other))}.</li>`}</ol>
        <button type="button" class="chat-down" id="chat-down" data-act="chatDown" aria-label="Ke pesan terbaru" hidden>${I('chevron', 20)}</button>
        ${App._edit ? `<div class="chat-editing">${I('pen', 16)}<span>Mengedit pesan</span><button type="button" class="btn link" data-act="chatEditCancel">Batal</button></div>` : ''}
        ${reply ? `<div class="chat-replying">${UI.quote(st, reply, s.userId)}<button type="button" class="icon-btn" data-act="chatReplyCancel" aria-label="Batal membalas">${I('x', 18)}</button></div>` : ''}
        <form class="chat-input" data-with="${other.id}" onsubmit="return false">
          <label class="icon-btn attach" aria-label="Lampirkan foto atau dokumen" title="Foto, PDF, atau Word (maks 1 MB)">${I('clip', 20)}<input type="file" id="f-lamp" accept="image/jpeg,image/png,image/webp,.pdf,.doc,.docx" hidden></label>
          <button type="button" class="icon-btn" data-act="meetNew" data-with="${other.id}" aria-label="Atur pertemuan" title="Atur pertemuan">${I('calendar', 20)}</button>
          <textarea id="f-chat" rows="1" maxlength="${C.MAX_PESAN}" placeholder="Tulis pesan" aria-label="Tulis pesan">${UI.h(App._edit ? App._edit.text : App._chatDraft && App._chatDraft.to === other.id ? App._chatDraft.text : '')}</textarea>
          <button type="button" class="btn primary send" data-act="chatSend" data-with="${other.id}" aria-label="${App._edit ? 'Simpan perubahan' : 'Kirim pesan'}">${I(App._edit ? 'tick' : 'send', 20)}</button></form></section></div>`,
    };
  };
  A.chatSend = (d) => {
    if (App._edit) { C.editMessage(App.state, App.session, App._edit.id, UI.val('f-chat')); App._edit = null; }
    else C.sendMessage(App.state, App.session, d.with, UI.val('f-chat'), null, App._reply && App._reply.with === d.with ? App._reply.id : null);
    App._chatDraft = null; App._reply = null; App._unreadMark = null; App.save(); App.go('PESAN_CHAT', { with: d.with }, true);
    if (UI.typingStop) UI.typingStop();
    const el = document.getElementById('f-chat'); if (el) el.focus();
  };
  // Enter mengirim, Shift+Enter baris baru; draf disimpan agar tidak hilang saat layar digambar ulang oleh tab lain.
  document.addEventListener('keydown', (ev) => {
    if (ev.target.id !== 'f-chat' || ev.key !== 'Enter' || ev.shiftKey) return;
    ev.preventDefault(); App.run(() => A.chatSend({ with: ev.target.closest('form').dataset.with }));
  });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'f-chat') App._chatDraft = { to: ev.target.closest('form').dataset.with, text: ev.target.value }; });
  /** Setelah ruang obrolan digambar: tinggikan kotak ketik sesuai isi, lalu gulir ke pembatas belum dibaca atau ke pesan terbaru. */
  UI.afterChat = () => {
    const log = document.getElementById('chat-log'); if (!log) return;
    grow(document.getElementById('f-chat'));
    const mark = document.getElementById('chat-unread');
    log.scrollTop = mark ? mark.offsetTop - log.offsetTop - 8 : log.scrollHeight;
    downBtn(log);
  };
  /** Kotak ketik ikut membesar sampai 5 baris (max-height di CSS), seperti WhatsApp. */
  const grow = (el) => { if (!el) return; el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };
  document.addEventListener('input', (ev) => { if (ev.target.id === 'f-chat') grow(ev.target); });
  /** Tombol ↓ muncul bila pengguna menggulir jauh dari pesan terbaru. */
  const downBtn = (log) => { const b = document.getElementById('chat-down'); if (b) b.hidden = log.scrollHeight - log.scrollTop - log.clientHeight < 160; };
  document.addEventListener('scroll', (ev) => { if (ev.target.id === 'chat-log') downBtn(ev.target); }, true);
  A.chatDown = () => { const log = document.getElementById('chat-log'); if (log) log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' }); };
  A.chatJump = (d) => {
    const el = document.getElementById('msg-' + d.mid); if (!el) return UI.toast('Pesan asli sudah tidak ada.', 'info');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  };
  A.chatReplyCancel = () => { App._reply = null; App.go('PESAN_CHAT', { with: App.route.p.with }, true); };
})();
