/* Aturan peran Dosen Pembimbing: ACC judul sebagai P1 (wajib checklist + catatan), daftar bimbingan, usul perubahan judul,
   dan catatan lama respons untuk rekap prodi. Cabang mengikuti halaman 5 dan 9 flowchart. */
(function (C) {
  'use strict';
  const T = C.trace, S = C.STAGE;

  C.queueP1 = (state, session) => {
    const u = C.need(state, session, 'dosen');
    return state.subs.filter((s) => s.stage === S.ACC_P1 && s.p1 === u.id);
  };

  const mine = (state, session, subId) => {
    const u = C.need(state, session, 'dosen');
    const sub = C.sub(state, subId);
    if (sub.stage !== S.ACC_P1 || sub.p1 !== u.id) C.fail('state', 'Pengajuan ini tidak sedang menunggu ACC Anda.');
    return { u, sub };
  };

  // Checklist wajib sebelum ACC, agar pemeriksaan judul tidak asal setuju.
  C.ACC_CHECKS = ['Saya sudah membaca judul dan deskripsi', 'Saya sudah melihat hasil cek kemiripan', 'Judul sesuai bidang dan layak diteliti'];

  /** Catat keputusan P1 beserta lamanya (dari judul masuk antrean sampai diputus) untuk rekap respons dosen. */
  const logReview = (state, sub, dosenId, result) => {
    state.reviews.push({ dosenId, subId: sub.id, result, from: sub.updatedAt, at: C.now() });
  };

  /** S_REV: P1 minta revisi dengan catatan wajib. */
  C.p1Revise = function (state, session, subId, note) {
    const { sub } = mine(state, session, subId);
    sub.note = C.requireText(note, 'Catatan revisi');
    logReview(state, sub, session.userId, 'revisi');
    sub.revisionBy = 'P1';
    sub.stage = S.REVISI;
    C.touch(sub, 'P1 meminta revisi: ' + sub.note);
    C.notify(state, sub.mhsId, 'P1 meminta revisi judul. Catatan: ' + sub.note);
    return sub;
  };

  /** ACC P1: semua poin checklist wajib dicentang dan catatan wajib diisi. data = {checks: [bool], note}.
      Lalu S_ALREADY_APP: P1 pengganti langsung ke plotting P2 bila judul sudah disetujui dan tidak berubah. */
  C.p1Approve = function (state, session, subId, data = {}) {
    const { sub } = mine(state, session, subId);
    if (C.ACC_CHECKS.some((_, i) => !(data.checks || [])[i])) C.fail('checks', 'Centang semua poin pemeriksaan sebelum menyetujui.');
    const note = C.requireText(data.note, 'Catatan untuk mahasiswa');
    logReview(state, sub, session.userId, 'acc');
    sub.accNote = note;
    C.notify(state, sub.mhsId, 'P1 menyetujui judul Anda. Catatan: ' + note);
    if (sub.prodiApprovedTitle && sub.prodiApprovedTitle === sub.judul) {
      T('S_ALREADY_APP|Ya, P1 pengganti');
      sub.stage = S.PLOT_P2;
      C.touch(sub, 'P1 pengganti memberi ACC: ' + note + ' Menunggu plotting P2.');
      C.notifyProdi(state, sub.prodiId, 'P1 pengganti sudah ACC judul ' + C.name(state, sub.mhsId) + '. Lanjutkan plotting P2.');
      return { sub, next: 'plot' };
    }
    T('S_ALREADY_APP|Tidak');
    sub.stage = S.ACC_PRODI;
    C.touch(sub, 'Judul di-ACC P1: ' + note + ' Menunggu ACC judul prodi.');
    C.notifyProdi(state, sub.prodiId, 'Judul ' + C.name(state, sub.mhsId) + ' menunggu ACC prodi.');
    return { sub, next: 'final' };
  };

  C.bimbingan = (state, session) => {
    const u = C.need(state, session, 'dosen');
    return state.subs.filter((s) => C.isActive(s) && (s.p1 === u.id || s.p2 === u.id));
  };

  const CHANGE_STAGES = [S.PLOT_P2, S.SK, S.TERBIT];
  /** Mahasiswa bimbingan yang judulnya sudah disetujui prodi dan belum punya usulan perubahan yang menunggu. */
  C.changeCandidates = (state, session) => C.bimbingan(state, session)
    .filter((s) => CHANGE_STAGES.includes(s.stage) && !state.changes.some((c) => c.subId === s.id && c.status === 'menunggu'));

  const candidate = (state, session, subId) => {
    const sub = C.changeCandidates(state, session).find((s) => s.id === subId);
    return sub || C.fail('change', 'Mahasiswa ini tidak bisa diusulkan perubahan judul.');
  };

  C.checkChange = function (state, session, subId, judul) {
    const sub = candidate(state, session, subId);
    C.requireText(judul, 'Judul baru');
    return C.similarity(state, sub.prodiId, judul, sub.id, false);
  };

  C.proposeChange = function (state, session, subId, judul, alasan) {
    const sub = candidate(state, session, subId);
    const baru = C.requireText(judul, 'Judul baru');
    if (C.norm(baru) === C.norm(sub.judul)) C.fail('same', 'Judul baru sama dengan judul lama.');
    const reason = C.requireText(alasan, 'Alasan');
    const sim = C.similarity(state, sub.prodiId, baru, sub.id, false);
    const change = { id: C.nextId(state, 'c'), subId, dosenId: session.userId, judulBaru: baru, alasan: reason, score: sim.score, status: 'menunggu', note: '', at: C.now() };
    state.changes.push(change);
    C.touch(sub, 'Dosen mengusulkan perubahan judul.');
    C.notifyProdi(state, sub.prodiId, 'Usulan perubahan judul untuk ' + C.name(state, sub.mhsId) + '.');
    return change;
  };

  /** Rekap respons dosen satu prodi: jumlah keputusan, rata-rata hari memutus, antrean yang sedang menunggu dan yang paling lama. */
  C.reviewStats = (state, prodiId) => state.dosen.filter((d) => d.prodiId === prodiId).map((d) => {
    const done = state.reviews.filter((r) => r.dosenId === d.userId);
    const wait = state.subs.filter((s) => s.stage === S.ACC_P1 && s.p1 === d.userId);
    const days = (ms) => ms / C.HARI;
    return {
      userId: d.userId, n: done.length,
      avgDays: done.length ? Math.round(done.reduce((a, r) => a + days(r.at - r.from), 0) / done.length * 10) / 10 : null,
      waiting: wait.length, oldestDays: wait.length ? Math.floor(Math.max(...wait.map((s) => days(C.now() - s.updatedAt)))) : 0,
    };
  });
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
