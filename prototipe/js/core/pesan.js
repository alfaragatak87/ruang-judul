/* Pesan antar akun dan status aktif (fitur pendukung, di luar flowchart seperti Pengaturan dan Bantuan).
   Pesan: staf (dosen, prodi, admin) bebas saling kirim; mahasiswa hanya dengan pembimbingnya (P1/P2 pengajuan aktif)
   dan prodinya. Status aktif hanya terlihat oleh kontak yang relevan. Prototipe tanpa server: status aktif =
   waktu aktivitas terakhir yang tersimpan di browser, jadi terlihat nyata bila dua tab dibuka dengan akun berbeda. */
(function (C) {
  'use strict';
  C.ONLINE_MS = 5 * 60 * 1000;   // dianggap aktif bila ada aktivitas 5 menit terakhir
  C.MAX_PESAN = 1000;
  C.EDIT_MS = 15 * 60 * 1000;          // pesan sendiri bisa diedit 15 menit (seperti WhatsApp)
  C.HAPUS_SEMUA_MS = 60 * 60 * 60 * 1000;   // hapus untuk semua sampai 60 jam
  C.MAX_DOK = 1024 * 1024;             // dokumen maks 1 MB (prototipe menyimpan di browser)
  C.MAX_FOTO = 600 * 1024;             // foto sesudah dikecilkan, dalam karakter dataURL
  C.REAKSI = ['👍', '❤️', '😂', '😮', '🙏'];   // pilihan reaksi seperti WhatsApp
  C.DOK_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

  const isStaff = (u) => u.roles.some((r) => r !== 'mahasiswa');
  const isMhs = (u) => !isStaff(u);
  const pembimbingOf = (state, m) => { const s = C.activeSub(state, m.id); return s ? [s.p1, s.p2].filter(Boolean) : []; };
  const bimbinganOf = (state, dosenId, mhsId) => pembimbingOf(state, C.user(state, mhsId)).includes(dosenId);

  /** Boleh saling kirim pesan? */
  C.canChat = (state, a, b) => {
    if (!a || !b || a.id === b.id || !a.active || !b.active) return false;
    if (isStaff(a) && isStaff(b)) return true;
    if (isMhs(a) && isMhs(b)) return !!C.isFriend && C.isFriend(state, a.id, b.id);   // sesama mahasiswa: harus sudah berteman (core/teman.js)
    const [m, s] = isMhs(a) ? [a, b] : [b, a];
    return pembimbingOf(state, m).includes(s.id) || (s.roles.includes('prodi') && s.prodiId === m.prodiId);
  };

  /** Boleh melihat status aktif target? Admin semua; mahasiswa: pembimbing, prodinya, dan teman;
      dosen: mahasiswa bimbingan dan semua staf; prodi: semua staf dan mahasiswa prodinya. */
  C.canSeeStatus = (state, viewer, target) => {
    if (!viewer || !target || viewer.id === target.id) return false;
    if (viewer.roles.includes('admin')) return true;
    if (isMhs(viewer)) return pembimbingOf(state, viewer).includes(target.id) || (target.roles.includes('prodi') && target.prodiId === viewer.prodiId) || (!!C.isFriend && C.isFriend(state, viewer.id, target.id));
    if (isStaff(target)) return true;
    return (viewer.roles.includes('dosen') && bimbinganOf(state, viewer.id, target.id)) || (viewer.roles.includes('prodi') && target.prodiId === viewer.prodiId);
  };

  /** Status aktif target menurut penglihat. Hasil null bila tidak boleh dilihat, atau {online, lastSeen}. */
  C.presence = (state, viewerId, targetId) => {
    const t = C.user(state, targetId);
    if (!C.canSeeStatus(state, C.user(state, viewerId), t)) return null;
    return { online: !!t.lastSeen && C.now() - t.lastSeen < C.ONLINE_MS, lastSeen: t.lastSeen || 0 };
  };
  /** Catat aktivitas pengguna. Hasil true bila nilai berubah (agar pemanggil tahu perlu menyimpan). */
  C.seen = (state, userId) => {
    const u = C.user(state, userId);
    if (!u || (u.lastSeen && C.now() - u.lastSeen < 60 * 1000)) return false;
    u.lastSeen = C.now();
    return true;
  };

  const me = (state, session) => {
    const u = session && C.user(state, session.userId);
    if (!u || !u.active || !u.roles.includes(session.role)) C.fail('role', 'Sesi tidak berlaku.');
    return u;
  };
  /** Percakapan a dengan b dilihat oleh a (pesan yang a hapus "untuk saya" tidak ikut). */
  C.thread = (state, a, b) => state.messages.filter((m) => ((m.from === a && m.to === b) || (m.from === b && m.to === a)) && !(m.hiddenFor || []).includes(a)).sort((x, y) => x.at - y.at);
  C.unreadMessages = (state, userId) => state.messages.filter((m) => m.to === userId && !m.read).length;

  /** Kontak utama: otomatis tersemat dan tidak bisa dilepas. Mahasiswa: P1, P2, prodi (Kaprodi) prodinya.
      Dosen (sesi dosen): prodi prodinya dan mahasiswa bimbingan. Hasil: [{id, label}] berurutan. */
  C.mainContacts = (state, session) => {
    const u = me(state, session);
    // Satu orang bisa punya dua peran (misalnya P2 sekaligus akun Prodi): digabung jadi satu kontak, label disambung.
    const merge = (arr) => arr.reduce((out, m) => { const o = out.find((x) => x.id === m.id); if (o) o.label += ' · ' + m.label; else out.push(Object.assign({}, m)); return out; }, []);
    const prodiOf = (pid) => C.prodiUsers(state, pid).filter((id) => id !== u.id).map((id) => ({ id, label: 'Prodi' }));
    if (session.role === 'mahasiswa') {
      const sub = C.activeSub(state, u.id);
      return merge([sub && sub.p1 && { id: sub.p1, label: 'Pembimbing 1' }, sub && sub.p2 && { id: sub.p2, label: 'Pembimbing 2' }].filter(Boolean).concat(prodiOf(u.prodiId)));
    }
    if (session.role === 'dosen') {
      const bim = state.subs.filter((x) => C.isActive(x) && (x.p1 === u.id || x.p2 === u.id)).map((x) => ({ id: x.mhsId, label: x.p1 === u.id ? 'Bimbingan P1' : 'Bimbingan P2' }));
      return merge(prodiOf(u.prodiId).concat(bim));
    }
    return [];
  };

  /** Daftar kontak yang boleh dihubungi: kontak utama paling atas, lalu yang disematkan, lalu percakapan terbaru.
      Hasil: [{user, last, unread, pinned, main}]; main = label kontak utama atau null. */
  C.conversations = (state, session) => {
    const u = me(state, session);
    const pins = u.pinnedChats || [];
    const main = C.mainContacts(state, session).filter((m) => C.canChat(state, u, C.user(state, m.id)));
    const mainIdx = (id) => main.findIndex((m) => m.id === id);
    const rank = (c) => (c.main ? mainIdx(c.user.id) : c.pinned ? main.length + pins.indexOf(c.user.id) : main.length + pins.length);
    return state.users.filter((x) => C.canChat(state, u, x)).map((x) => {
      const t = C.thread(state, u.id, x.id);
      const m = main.find((k) => k.id === x.id);
      return { user: x, last: t[t.length - 1] || null, unread: t.filter((z) => z.to === u.id && !z.read).length, pinned: !!m || pins.includes(x.id), main: m ? m.label : null };
    }).sort((p, q) => rank(p) - rank(q) || ((q.last || {}).at || 0) - ((p.last || {}).at || 0) || p.user.name.localeCompare(q.user.name));
  };
  C.MAX_PIN = 3;   // seperti WhatsApp: paling banyak 3 obrolan disematkan
  /** Sematkan atau lepas sematan obrolan. Hasil: true bila sekarang disematkan. */
  C.togglePin = (state, session, otherId) => {
    const u = me(state, session);
    if (!C.canChat(state, u, C.user(state, otherId))) C.fail('chat', 'Kontak ini tidak bisa dihubungi.');
    if (C.mainContacts(state, session).some((m) => m.id === otherId)) C.fail('pin', 'Kontak utama selalu tersemat dan tidak bisa dilepas.');
    const pins = (u.pinnedChats || []).filter((id) => id !== otherId);
    if (pins.length === (u.pinnedChats || []).length) {
      if (pins.length >= C.MAX_PIN) C.fail('pin', 'Paling banyak ' + C.MAX_PIN + ' obrolan disematkan. Lepas salah satu dulu.');
      pins.unshift(otherId);
    }
    u.pinnedChats = pins;
    return pins.includes(otherId);
  };

  /** Lampiran: {kind:'img'|'doc', name, type, size, data(dataURL)}. Foto sudah dikecilkan di UI; dokumen PDF/Word maks 1 MB. */
  const checkFile = (f) => {
    if (!f) return null;
    if (f.kind === 'img') { if (!/^data:image\/(jpeg|png|webp)/.test(f.data || '') || f.data.length > C.MAX_FOTO) C.fail('file', 'Foto tidak valid atau terlalu besar.'); }
    else if (f.kind === 'doc') { if (!C.DOK_TYPES.includes(f.type) || !(f.size <= C.MAX_DOK)) C.fail('file', 'Dokumen harus PDF atau Word, maksimal 1 MB.'); }
    else C.fail('file', 'Jenis lampiran tidak didukung.');
    return { kind: f.kind, name: String(f.name || 'lampiran').slice(0, 120), type: f.type, size: f.size || 0, data: f.data };
  };

  /** replyTo: id pesan di obrolan yang sama yang dibalas (opsional, seperti "Balas" di WhatsApp). */
  C.sendMessage = (state, session, toId, text, file, replyTo) => {
    const u = me(state, session);
    const to = C.user(state, toId);
    if (!C.canChat(state, u, to)) C.fail('chat', 'Anda tidak bisa mengirim pesan ke akun ini.');
    const lamp = checkFile(file);
    const isi = lamp ? String(text || '').trim() : C.requireText(text, 'Pesan');
    if (isi.length > C.MAX_PESAN) C.fail('chat', 'Pesan maksimal ' + C.MAX_PESAN + ' karakter.');
    const m = { id: C.nextId(state, 'm'), from: u.id, to: to.id, text: isi, at: C.now(), read: false };
    if (lamp) m.file = lamp;
    if (replyTo) {
      const r = state.messages.find((x) => x.id === replyTo);
      const sameThread = r && ((r.from === u.id && r.to === to.id) || (r.from === to.id && r.to === u.id));
      if (!sameThread || r.deleted) C.fail('chat', 'Pesan yang dibalas tidak ditemukan atau sudah dihapus.');
      m.replyTo = r.id;
    }
    state.messages.push(m);
    return m;
  };
  const own = (state, session, id) => {
    const u = me(state, session);
    const m = state.messages.find((x) => x.id === id) || C.fail('chat', 'Pesan tidak ditemukan.');
    if (m.from !== u.id && m.to !== u.id) C.fail('chat', 'Pesan tidak ditemukan.');
    return { u, m };
  };
  C.canEdit = (m, userId) => m.from === userId && !m.deleted && !!m.text && C.now() - m.at <= C.EDIT_MS;
  C.canDeleteAll = (m, userId) => m.from === userId && !m.deleted && C.now() - m.at <= C.HAPUS_SEMUA_MS;
  /** Edit pesan sendiri dalam 15 menit; diberi tanda "diedit". */
  C.editMessage = (state, session, id, text) => {
    const { u, m } = own(state, session, id);
    if (!C.canEdit(m, u.id)) C.fail('chat', 'Pesan hanya bisa diedit 15 menit setelah dikirim.');
    const isi = C.requireText(text, 'Pesan');
    if (isi.length > C.MAX_PESAN) C.fail('chat', 'Pesan maksimal ' + C.MAX_PESAN + ' karakter.');
    m.text = isi; m.editedAt = C.now();
    return m;
  };
  /** Hapus untuk saya (hanya hilang di sisi sendiri) atau untuk semua (pesan sendiri, jadi "Pesan ini dihapus"). */
  C.deleteMessage = (state, session, id, forAll) => {
    const { u, m } = own(state, session, id);
    if (!forAll) { m.hiddenFor = [...new Set((m.hiddenFor || []).concat(u.id))]; return m; }
    if (!C.canDeleteAll(m, u.id)) C.fail('chat', 'Hanya pesan sendiri yang belum lewat 60 jam yang bisa dihapus untuk semua.');
    Object.assign(m, { deleted: true, text: '', file: null, editedAt: null, reactions: {} });
    return m;
  };

  /** Reaksi satu per orang: emoji sama menghapus reaksi, emoji lain menggantinya. */
  C.react = (state, session, id, emoji) => {
    const { u, m } = own(state, session, id);
    if (m.deleted) C.fail('chat', 'Pesan yang dihapus tidak bisa diberi reaksi.');
    if (!C.REAKSI.includes(emoji)) C.fail('chat', 'Reaksi tidak tersedia.');
    m.reactions = Object.assign({}, m.reactions);
    if (m.reactions[u.id] === emoji) delete m.reactions[u.id]; else m.reactions[u.id] = emoji;
    return m;
  };

  /** Tandai pesan dari lawan bicara sebagai sudah dibaca. */
  C.readThread = (state, session, otherId) => {
    const u = me(state, session);
    state.messages.forEach((m) => { if (m.from === otherId && m.to === u.id) m.read = true; });
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
