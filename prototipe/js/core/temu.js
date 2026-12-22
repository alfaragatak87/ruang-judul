/* Undangan pertemuan di obrolan (misalnya jadwal bimbingan): siapa pun di obrolan bisa mengajak,
   penerima menerima atau menolak, pengirim bisa membatalkan, dan yang sudah diterima bisa dibatalkan
   salah satu pihak. Disimpan sebagai pesan berjenis pertemuan: m.meet = {title, at, mode, place, status}.
   Bukan bagian flowchart pengajuan judul. */
(function (C) {
  'use strict';
  C.MEET_MODES = { tatap: 'Tatap muka', online: 'Online' };
  const STATUS = ['menunggu', 'diterima', 'ditolak', 'dibatalkan'];
  const me = (state, session) => {
    const u = session && C.user(state, session.userId);
    if (!u || !u.active || !u.roles.includes(session.role)) C.fail('role', 'Sesi tidak berlaku.');
    return u;
  };
  const meetMsg = (state, session, id) => {
    const u = me(state, session);
    const m = state.messages.find((x) => x.id === id && x.meet);
    if (!m || (m.from !== u.id && m.to !== u.id)) C.fail('temu', 'Undangan pertemuan tidak ditemukan.');
    return { u, m };
  };
  const when = (ms) => new Date(ms).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  /** Kirim undangan. data: {title, date: 'YYYY-MM-DD', time: 'HH:MM', mode: 'tatap'|'online', place}. Waktu wajib di masa depan. */
  C.proposeMeeting = (state, session, toId, data) => {
    const u = me(state, session);
    const to = C.user(state, toId);
    if (!C.canChat(state, u, to)) C.fail('chat', 'Anda tidak bisa mengirim undangan ke akun ini.');
    const title = C.requireText(data.title, 'Topik pertemuan');
    if (title.length > 80) C.fail('temu', 'Topik maksimal 80 karakter.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '') || !/^\d{2}:\d{2}$/.test(data.time || '')) C.fail('temu', 'Isi tanggal dan jam pertemuan.');
    const at = new Date(data.date + 'T' + data.time).getTime();
    if (!(at > C.now())) C.fail('temu', 'Waktu pertemuan harus setelah sekarang.');
    if (!C.MEET_MODES[data.mode]) C.fail('temu', 'Pilih tatap muka atau online.');
    const place = C.requireText(data.place, data.mode === 'online' ? 'Tautan pertemuan' : 'Tempat');
    if (data.mode === 'online' && !/^https?:\/\/\S+$/.test(place)) C.fail('temu', 'Tautan online harus diawali http:// atau https://');
    const m = { id: C.nextId(state, 'm'), from: u.id, to: to.id, text: '', at: C.now(), read: false, meet: { title, at, mode: data.mode, place, status: 'menunggu' } };
    state.messages.push(m);
    C.notify(state, to.id, u.name + ' mengajak pertemuan "' + title + '" pada ' + when(at) + '. Buka Pesan untuk menjawab.');
    return m;
  };

  /** Penerima menjawab undangan yang masih menunggu dan belum lewat waktunya. */
  C.answerMeeting = (state, session, id, accept) => {
    const { u, m } = meetMsg(state, session, id);
    if (m.to !== u.id) C.fail('temu', 'Hanya penerima undangan yang bisa menjawab.');
    if (m.meet.status !== 'menunggu') C.fail('temu', 'Undangan ini sudah dijawab atau dibatalkan.');
    if (m.meet.at <= C.now()) C.fail('temu', 'Waktu pertemuan sudah lewat.');
    m.meet.status = accept ? 'diterima' : 'ditolak';
    C.notify(state, m.from, u.name + (accept ? ' menerima' : ' menolak') + ' pertemuan "' + m.meet.title + '".');
    return m;
  };

  /** Batalkan: pengirim saat masih menunggu, atau salah satu pihak setelah diterima. */
  C.cancelMeeting = (state, session, id) => {
    const { u, m } = meetMsg(state, session, id);
    const ok = (m.meet.status === 'menunggu' && m.from === u.id) || m.meet.status === 'diterima';
    if (!ok || m.meet.at <= C.now()) C.fail('temu', 'Pertemuan ini tidak bisa dibatalkan.');
    m.meet.status = 'dibatalkan';
    C.notify(state, m.from === u.id ? m.to : m.from, u.name + ' membatalkan pertemuan "' + m.meet.title + '".');
    return m;
  };

  /** Pertemuan diterima yang belum lewat antara dua orang (atau semua milik a bila b kosong), terdekat dulu. */
  C.upcomingMeetings = (state, a, b) => state.messages.filter((m) => m.meet && m.meet.status === 'diterima' && m.meet.at > C.now()
    && (m.from === a || m.to === a) && (!b || m.from === b || m.to === b)).sort((x, y) => x.meet.at - y.meet.at);
  C.MEET_STATUS = STATUS;
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
