/* Panel daftar obrolan (kiri di laptop, layar penuh di HP), mengikuti pola aplikasi chat desktop:
   kotak cari, chip saring (Semua, Belum dibaca, Disematkan, Kontak), baris dengan centang/draf/mengetik,
   jam hijau dan angka bila belum dibaca, ikon sematan, grup Kontak utama (P1, P2, prodi / bimbingan) otomatis tersemat,
   menu baris (tekan lama / klik kanan / tombol ⌄).
   Panel kosong di kanan saat belum ada obrolan dipilih. Bukan bagian flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, A = UI.acts;
  const I = (n, s) => window.ICON(n, s);
  const FILTERS = [['semua', 'Semua'], ['baca', 'Belum dibaca'], ['sematan', 'Disematkan'], ['kontak', 'Kontak']];

  const time = (ms) => {
    const d = new Date(ms), now = new Date(C.now());
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const kemarin = new Date(now); kemarin.setDate(now.getDate() - 1);
    return d.toDateString() === kemarin.toDateString() ? 'Kemarin' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'numeric', year: '2-digit' });
  };
  /** Pratinjau isi pesan terakhir: draf, foto, dokumen, dihapus, atau teks; pesan sendiri diberi centang. */
  function preview(st, s, c) {
    const draft = App._chatDraft && App._chatDraft.to === c.user.id && App._chatDraft.text;
    if (draft) return `<span class="cr-draft">Draf:</span> ${UI.h(draft)}`;
    const m = c.last;
    if (!m) return c.main ? 'Ketuk untuk mulai obrolan' : UI.h(UI.mhsInfo(st, c.user));
    const body = m.deleted ? `${I('xcircle', 14)} Pesan ini dihapus` : m.meet ? `${I('calendar', 14)} Pertemuan: ${UI.h(m.meet.title)}` : m.file ? `${I(m.file.kind === 'img' ? 'camera' : 'file', 14)} ${UI.h(m.text || (m.file.kind === 'img' ? 'Foto' : m.file.name))}` : UI.h(m.text);
    return (m.from === s.userId && !m.deleted ? UI.ticks(st, m) + ' ' : '') + body;
  }
  const row = (st, s, c, active) => `<li><button type="button" class="chat-row${c.unread ? ' unread' : ''}${active === c.user.id ? ' active' : ''}" data-act="go" data-to="PESAN_CHAT" data-with="${c.user.id}" data-row="${c.user.id}">
    ${UI.avatarP(st, c.user, 46)}<span class="cr-body" data-ringkas><span class="cr-top"><b>${UI.h(c.user.name)}</b>${c.last ? `<small>${time(c.last.at)}</small>` : ''}</span>
    <span class="cr-bot">${c.main ? `<span class="cr-tag">${UI.h(c.main)}</span>` : ''}<span class="cr-msg">${preview(st, s, c)}</span>${c.pinned ? `<i class="cr-pin" aria-label="Disematkan">${I('pin', 15)}</i>` : ''}${c.unread ? `<b class="count">${c.unread}</b>` : ''}</span></span></button>
    <button type="button" class="cr-more" data-act="chatRowMenu" data-with="${c.user.id}" aria-label="Pilihan obrolan ${UI.h(c.user.name)}">${I('chevron', 16)}</button></li>`;

  /** Panel daftar. active = id lawan bicara yang sedang dibuka (disorot). */
  UI.chatListPane = (st, s, active) => {
    const f = App._chatFilter || 'semua', q = C.norm(App._chatQ || '');
    const all = C.conversations(st, s);
    const incoming = s.role === 'mahasiswa' ? C.friendRequests(st, s).masuk.length : 0;
    const counts = { baca: all.filter((c) => c.unread).length, sematan: all.filter((c) => c.pinned).length, kontak: incoming };
    const match = all.filter((c) => !q || C.norm(c.user.name + ' ' + c.user.nomor).includes(q));
    const chats = match.filter((c) => (c.last || c.pinned) && (f !== 'baca' || c.unread) && (f !== 'sematan' || c.pinned));
    const kontak = f === 'kontak' || (f === 'semua' && q) ? match.filter((c) => f === 'kontak' || !(c.last || c.pinned)) : [];
    const list = f === 'kontak' ? [] : chats;
    const group = (title, rows) => (rows.length ? `${title ? `<p class="eyebrow">${title}</p>` : ''}<ul>${rows.map((c) => row(st, s, c, active)).join('')}</ul>` : '');
    const empty = { semua: 'Belum ada obrolan. Pilih Kontak untuk mulai.', baca: 'Semua pesan sudah dibaca.', sematan: 'Belum ada obrolan yang disematkan. Tekan lama obrolan lalu pilih Sematkan.', kontak: 'Tidak ada kontak.' }[f];
    return `<aside class="chat-side" aria-label="Daftar obrolan">
      <div class="cs-head"><h2>Obrolan</h2><button type="button" class="icon-btn" data-act="chatFilter" data-f="kontak" aria-label="Mulai obrolan baru" title="Mulai obrolan baru">${I('plus', 20)}</button></div>
      <label class="search cs-search">${I('search', 18)}<input id="f-chat-q" type="search" value="${UI.h(App._chatQ || '')}" placeholder="Cari atau mulai obrolan baru" aria-label="Cari atau mulai obrolan baru"></label>
      <div class="cs-chips" role="tablist">${FILTERS.map(([k, label]) => `<button type="button" class="chip${f === k ? ' on' : ''}" role="tab" aria-selected="${f === k}" data-act="chatFilter" data-f="${k}">${label}${counts[k] ? ` <b>${counts[k]}</b>` : ''}</button>`).join('')}</div>
      <div class="cs-list">${UI.friendIncoming(st, s)}${f === 'kontak' ? UI.friendAdd(st, s) : ''}${group('Kontak utama', list.filter((c) => c.main))}${group(list.some((c) => c.main) ? 'Obrolan' : '', list.filter((c) => !c.main))}
        ${kontak.length ? `<p class="eyebrow">${f === 'kontak' ? 'Semua kontak' : 'Kontak'}</p><ul>${kontak.map((c) => row(st, s, c, active)).join('')}</ul>` : ''}
        ${list.length || kontak.length || f === 'kontak' ? '' : `<p class="cs-empty">${q ? 'Tidak ada kontak dengan nama itu.' : empty}</p>`}
        <p class="cs-note">${s.role === 'mahasiswa' ? 'Anda bisa mengirim pesan ke pembimbing, prodi, dan teman mahasiswa yang sudah menerima permintaan.' : 'Dosen, prodi, dan admin bisa saling mengirim pesan; mahasiswa dengan pembimbing, prodinya, dan teman mahasiswanya.'}</p></div></aside>`;
  };

  /** Panel kanan saat belum ada obrolan dipilih (laptop): ajakan memilih + kontak cepat. */
  UI.chatEmptyPane = (st, s) => {
    const quick = C.conversations(st, s).slice(0, 4);
    return `<section class="chat-blank"><div>${window.ILUS('baca', 140)}<h2>Obrolan Ruang Judul</h2><p>Pilih obrolan di kiri, atau mulai obrolan baru dengan kontak di bawah.</p>
      <div class="cb-quick">${quick.map((c) => `<button type="button" class="cb-item" data-act="go" data-to="PESAN_CHAT" data-with="${c.user.id}">${UI.avatarP(st, c.user, 44)}<span>${UI.h(UI.firstName(c.user).split(' ').slice(0, 2).join(' '))}</span></button>`).join('')}</div></div></section>`;
  };

  // Cari saat mengetik: gambar ulang layar yang sama, fokus dan posisi kursor dikembalikan.
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'f-chat-q') return;
    const pos = ev.target.selectionStart; App._chatQ = ev.target.value; App.render();
    const el = document.getElementById('f-chat-q'); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
  });
  A.chatFilter = (d) => { App._chatFilter = d.f; App.render(); if (d.f === 'kontak') { const el = document.getElementById('f-chat-q'); if (el) el.focus(); } };

  /** Menu baris: sematkan / lepas sematan, tandai sudah dibaca. */
  A.chatRowMenu = (d) => {
    const c = C.conversations(App.state, App.session).find((x) => x.user.id === d.with); if (!c) return;
    // Kontak utama selalu tersemat: tanpa pilihan sematkan.
    const items = [{ label: 'Batal', act: 'close', cls: 'ghost' }].concat(c.main ? [] : [{ label: c.pinned ? 'Lepas sematan' : 'Sematkan', act: 'chatPin', data: { with: c.user.id }, cls: 'ghost' }]);
    if (c.unread) items.push({ label: 'Tandai dibaca', act: 'chatMarkRead', data: { with: c.user.id }, cls: 'ghost', text: 'Tandai sudah dibaca' });
    UI.modal(null, c.user.name + (c.main ? ' · kontak utama (' + c.main + '), selalu tersemat' : ''), items);
  };
  A.chatPin = (d) => { const on = C.togglePin(App.state, App.session, d.with); App.save(); UI.closeModal(); UI.toast(on ? 'Obrolan disematkan.' : 'Sematan dilepas.'); App.render(); };
  A.chatMarkRead = (d) => { C.readThread(App.state, App.session, d.with); App.save(); UI.closeModal(); App.render(); };
  // Tekan lama (HP) atau klik kanan (laptop) pada baris membuka menu baris.
  let timer = null;
  document.addEventListener('pointerdown', (ev) => {
    const r = ev.target.closest('.chat-row[data-row]'); if (!r) return;
    timer = setTimeout(() => { timer = null; r.dataset.noclick = '1'; App.run(() => A.chatRowMenu({ with: r.dataset.row })); }, 500);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => document.addEventListener(t, () => { clearTimeout(timer); timer = null; }));
  document.addEventListener('click', (ev) => { const r = ev.target.closest('.chat-row[data-noclick]'); if (r) { delete r.dataset.noclick; ev.stopPropagation(); ev.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (ev) => { const r = ev.target.closest('.chat-row[data-row]'); if (!r) return; ev.preventDefault(); App.run(() => A.chatRowMenu({ with: r.dataset.row })); });
})();
