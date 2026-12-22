/* Atur pertemuan dari obrolan: form undangan (topik, tanggal, jam, tatap muka/online, tempat/tautan),
   kartu undangan di gelembung dengan Terima/Tolak/Batalkan, dan bilah tersemat pertemuan terdekat di atas obrolan.
   Aturannya di core/temu.js. Kirim, tolak, dan batal ditanya dulu. Bukan bagian flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, A = UI.acts;
  const I = (n, s) => window.ICON(n, s);
  const STATUS_TAG = { menunggu: ['info', 'Menunggu jawaban'], diterima: ['ok', 'Diterima'], ditolak: ['err', 'Ditolak'], dibatalkan: ['', 'Dibatalkan'] };
  UI.meetWhen = (ms) => new Date(ms).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /** Isi gelembung undangan. Tombol sesuai peran: penerima (Terima/Tolak), pengirim atau peserta (Batalkan). */
  UI.meetCard = (st, m, meId) => {
    const t = m.meet, past = t.at <= C.now();
    const [tone, label] = past && t.status !== 'dibatalkan' && t.status !== 'ditolak' ? ['', t.status === 'diterima' ? 'Selesai' : 'Kedaluwarsa'] : STATUS_TAG[t.status];
    const place = t.mode === 'online' ? `<a href="${UI.h(t.place)}" target="_blank" rel="noopener">${UI.h(t.place)}</a>` : UI.h(t.place);
    let act = '';
    if (!past && t.status === 'menunggu' && m.to === meId) act = UI.btn('Tolak', 'meetAnswer', { cls: 'small ghost', data: { mid: m.id }, confirm: 'Yakin tolak pertemuan ini?' }) + UI.btn('Terima', 'meetAnswer', { cls: 'small primary', data: { mid: m.id, ok: '1' } });
    else if (!past && ((t.status === 'menunggu' && m.from === meId) || t.status === 'diterima')) act = UI.btn('Batalkan', 'meetCancel', { cls: 'small ghost', data: { mid: m.id }, confirm: 'Yakin batalkan pertemuan ini? Lawan bicara akan diberi tahu.' });
    return `<div class="meet"><p class="meet-head">${I('calendar', 18)}<span>Undangan pertemuan</span><em class="tag ${tone}">${label}</em></p>
      <p class="meet-title">${UI.h(t.title)}</p>
      <p class="meet-row">${I('clock', 15)}${UI.h(UI.meetWhen(t.at))}</p>
      <p class="meet-row">${I(t.mode === 'online' ? 'send' : 'home', 15)}<span>${UI.h(C.MEET_MODES[t.mode])} · ${place}</span></p>
      ${act ? `<div class="meet-act">${act}</div>` : ''}</div>`;
  };

  /** Bilah tersemat di atas obrolan: pertemuan diterima yang paling dekat. */
  UI.meetBar = (st, a, b) => {
    const m = C.upcomingMeetings(st, a, b)[0];
    if (!m) return '';
    return `<button type="button" class="chat-pinbar" data-act="chatJump" data-mid="${m.id}">${I('pin', 16)}<span data-ringkas><b>${UI.h(m.meet.title)}</b> · ${UI.h(UI.meetWhen(m.meet.at))}</span></button>`;
  };

  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  /** Form undangan di lembar dialog; bawaan besok pukul 10.00 tatap muka. */
  A.meetNew = (d) => {
    App._meetTo = d.with;
    const besok = new Date(C.now() + C.HARI);
    UI.modal(null, 'Atur pertemuan', [{ label: 'Batal', act: 'close', cls: 'ghost' }, { label: 'Kirim', act: 'meetSend', cls: 'primary', text: 'Kirim undangan' }]);
    document.getElementById('modal-q').insertAdjacentHTML('afterend', `<div class="meet-form">
      ${UI.field('Topik', UI.input('f-meet-title', '', 'text', 'maxlength="80" placeholder="Bimbingan bab 1"'))}
      <div class="meet-2">${UI.field('Tanggal', UI.input('f-meet-date', ymd(besok), 'date', 'min="' + ymd(new Date(C.now())) + '"'))}${UI.field('Jam', UI.input('f-meet-time', '10:00', 'time'))}</div>
      ${UI.field('Cara bertemu', UI.select('f-meet-mode', Object.entries(C.MEET_MODES), 'tatap'))}
      ${UI.field('Tempat atau tautan', UI.input('f-meet-place', '', 'text', 'placeholder="Ruang dosen lt. 2, atau https://..."'), 'Online: tempel tautan rapat (Zoom, Meet, Teams).')}</div>`);
    document.querySelector('.sheet').classList.add('sheet-form');
  };
  // Konfirmasi tidak bisa memakai data-confirm di dalam dialog (dialog konfirmasi menggantikan form), jadi isian
  // diperiksa dan disimpan dulu, baru ditanya "Yakin kirim?".
  A.meetSend = () => {
    const data = { title: UI.val('f-meet-title'), date: UI.val('f-meet-date'), time: UI.val('f-meet-time'), mode: UI.val('f-meet-mode'), place: UI.val('f-meet-place') };
    const trial = JSON.parse(JSON.stringify(App.state));
    C.proposeMeeting(trial, App.session, App._meetTo, data);   // galat isian tampil sebagai toast, form tetap terbuka
    App._meetDraft = data;
    UI.modal(null, 'Yakin kirim undangan "' + data.title.trim() + '" pada ' + UI.meetWhen(new Date(data.date + 'T' + data.time).getTime()) + '?', [
      { label: 'Ubah', act: 'meetNewAgain', cls: 'ghost', text: 'Ubah lagi' }, { label: 'Ya', act: 'meetSendYes', cls: 'primary', text: 'Ya, kirim' }]);
  };
  A.meetSendYes = () => {
    C.proposeMeeting(App.state, App.session, App._meetTo, App._meetDraft); App._meetDraft = null;
    App.save(); UI.closeModal(); UI.toast('Undangan pertemuan terkirim.'); App.go('PESAN_CHAT', { with: App._meetTo }, true);
  };
  /** Kembali ke form dengan isian sebelumnya. */
  A.meetNewAgain = () => {
    const d = App._meetDraft; A.meetNew({ with: App._meetTo });
    [['f-meet-title', d.title], ['f-meet-date', d.date], ['f-meet-time', d.time], ['f-meet-mode', d.mode], ['f-meet-place', d.place]].forEach(([id, v]) => { document.getElementById(id).value = v; });
  };
  A.meetAnswer = (d) => { C.answerMeeting(App.state, App.session, d.mid, !!d.ok); App.save(); UI.toast(d.ok ? 'Pertemuan diterima.' : 'Pertemuan ditolak.'); App.render(); };
  A.meetCancel = (d) => { C.cancelMeeting(App.state, App.session, d.mid); App.save(); UI.toast('Pertemuan dibatalkan.'); App.render(); };
})();
