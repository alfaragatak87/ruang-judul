/* Pertemanan antar-mahasiswa (seperti menyimpan kontak di WA, tetapi pakai NIM dan harus disetujui):
   cari mahasiswa lewat NIM di semua prodi, kirim permintaan, penerima menerima atau menolak.
   Setelah diterima keduanya bisa saling mengirim pesan dan melihat status aktif (dipakai Core.canChat).
   Bukan bagian flowchart pengajuan judul. Data: state.friends = [{id, from, to, status, at}]. */
(function (C) {
  'use strict';
  const list = (state) => state.friends || (state.friends = []);   // data lama di browser belum punya friends
  const isMhs = (u) => !!u && u.roles.length === 1 && u.roles[0] === 'mahasiswa';
  const meMhs = (state, session) => {
    const u = session && C.user(state, session.userId);
    if (!u || !u.active || session.role !== 'mahasiswa') C.fail('role', 'Hanya mahasiswa yang bisa menambah teman.');
    return u;
  };
  const between = (state, a, b) => list(state).find((f) => (f.from === a && f.to === b) || (f.from === b && f.to === a));

  /** Sudah berteman (permintaan diterima)? */
  C.isFriend = (state, a, b) => { const f = between(state, a, b); return !!f && f.status === 'diterima'; };

  /** Cari mahasiswa aktif lewat NIM persis, di semua prodi. Hasil: {user, status: 'teman'|'terkirim'|'masuk'|'baru', req}. */
  C.findStudent = (state, session, nim) => {
    const me = meMhs(state, session);
    const k = C.norm(C.requireText(nim, 'NIM'));
    const u = state.users.find((x) => C.norm(x.nomor) === k && isMhs(x) && x.active);
    if (!u) C.fail('nim', 'Mahasiswa dengan NIM itu tidak ditemukan.');
    if (u.id === me.id) C.fail('nim', 'Itu NIM Anda sendiri.');
    const f = between(state, me.id, u.id);
    const status = !f ? 'baru' : f.status === 'diterima' ? 'teman' : f.from === me.id ? 'terkirim' : 'masuk';
    return { user: u, status, req: f || null };
  };

  /** Kirim permintaan. Bila orang itu sudah lebih dulu meminta, langsung jadi teman. */
  C.friendRequest = (state, session, toId) => {
    const me = meMhs(state, session);
    const to = C.user(state, toId);
    if (!isMhs(to) || !to.active || to.id === me.id) C.fail('nim', 'Mahasiswa tidak ditemukan.');
    const f = between(state, me.id, to.id);
    if (f && f.status === 'diterima') C.fail('teman', 'Kalian sudah berteman.');
    if (f && f.from === me.id) C.fail('teman', 'Permintaan sudah terkirim. Tunggu ' + to.name + ' menerima.');
    if (f) { f.status = 'diterima'; f.at = C.now(); C.notify(state, to.id, me.name + ' menerima permintaan pertemanan Anda. Sekarang kalian bisa mengirim pesan.'); return f; }
    const req = { id: C.nextId(state, 'f'), from: me.id, to: to.id, status: 'menunggu', at: C.now() };
    list(state).push(req);
    C.notify(state, to.id, me.name + ' (' + me.nomor + ') ingin berteman. Buka Pesan untuk menerima atau menolak.');
    return req;
  };

  /** Terima atau tolak permintaan yang ditujukan ke saya. Tolak = permintaan dihapus (pengirim tidak diberi tahu). */
  C.friendRespond = (state, session, reqId, accept) => {
    const me = meMhs(state, session);
    const f = list(state).find((x) => x.id === reqId && x.to === me.id && x.status === 'menunggu');
    if (!f) C.fail('teman', 'Permintaan tidak ditemukan atau sudah ditanggapi.');
    if (!accept) { state.friends = list(state).filter((x) => x !== f); return null; }
    f.status = 'diterima'; f.at = C.now();
    C.notify(state, f.from, me.name + ' menerima permintaan pertemanan Anda. Sekarang kalian bisa mengirim pesan.');
    return f;
  };

  /** Batalkan permintaan yang saya kirim, atau hapus teman. Riwayat pesan tetap tersimpan, tapi tidak bisa mengirim lagi. */
  C.friendRemove = (state, session, otherId) => {
    const me = meMhs(state, session);
    const f = between(state, me.id, otherId);
    if (!f || (f.status === 'menunggu' && f.from !== me.id)) C.fail('teman', 'Tidak ada pertemanan atau permintaan untuk dihapus.');
    state.friends = list(state).filter((x) => x !== f);
  };

  /** Permintaan untuk saya: {masuk: [{req, user}], terkirim: [{req, user}]}. */
  C.friendRequests = (state, session) => {
    const me = meMhs(state, session);
    const pick = (f, id) => ({ req: f, user: C.user(state, id) });
    const wait = list(state).filter((f) => f.status === 'menunggu');
    return { masuk: wait.filter((f) => f.to === me.id).map((f) => pick(f, f.from)), terkirim: wait.filter((f) => f.from === me.id).map((f) => pick(f, f.to)) };
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
