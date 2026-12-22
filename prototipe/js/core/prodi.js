/* Aturan peran Prodi: plotting P1, ACC judul, plotting P2 + ACC plotting, SK, perubahan judul,
   data prodi, arsip manual, pengajuan tidak aktif. Cabang mengikuti halaman 3, 6, 7, 9, 10, 13 flowchart. */
(function (C) {
  'use strict';
  const T = C.trace, S = C.STAGE;

  const own = (state, session, subId, stages) => {
    const u = C.need(state, session, 'prodi');
    const sub = C.sub(state, subId);
    if (sub.prodiId !== u.prodiId) C.fail('prodi', 'Pengajuan bukan milik prodi Anda.');
    if (stages && !stages.includes(sub.stage)) C.fail('state', 'Pengajuan tidak berada di tahap ini.');
    return { u, sub };
  };
  const queue = (stage) => (state, session) => {
    const u = C.need(state, session, 'prodi');
    return state.subs.filter((s) => s.prodiId === u.prodiId && s.stage === stage);
  };
  C.queueProdiP1 = queue(S.BIDANG);
  C.queueFinal = queue(S.ACC_PRODI);
  C.queuePlot = queue(S.PLOT_P2);
  C.queueSK = queue(S.SK);

  /** Beri tahu mahasiswa satu kali bahwa plotting tertunda karena dosen penuh. */
  const delayed = (state, sub, which) => {
    if (sub.delayNotified === which) return;
    sub.delayNotified = which;
    C.notify(state, sub.mhsId, 'Plotting ' + which + ' tertunda: semua dosen bidang penuh.');
  };

  /** S_DOSEN_AVAIL */
  C.openP1 = function (state, session, subId) {
    const { sub } = own(state, session, subId, [S.BIDANG]);
    const cands = C.dosenCandidates(state, sub.bidangId);
    if (!cands.length) { T('S_DOSEN_AVAIL|Tidak'); delayed(state, sub, 'P1'); return { status: 'nodosen' }; }
    T('S_DOSEN_AVAIL|Ya');
    return { status: 'ok', candidates: cands };
  };

  /** S_P1_QUOTA */
  C.setP1 = function (state, session, subId, dosenId) {
    const { sub } = own(state, session, subId, [S.BIDANG]);
    if (!dosenId || !C.dosenCandidates(state, sub.bidangId).includes(dosenId)) { T('S_P1_QUOTA|Tidak'); C.fail('dosenfull', 'Kuota dosen ini sudah penuh atau dosen bukan bidang ini.'); }
    T('S_P1_QUOTA|Ya');
    sub.p1 = dosenId; sub.stage = S.P1; sub.delayNotified = false;
    C.touch(sub, 'P1 ditetapkan: ' + C.name(state, dosenId) + '.');
    C.notify(state, sub.mhsId, 'Pembimbing 1 Anda: ' + C.name(state, dosenId) + '. Diskusikan judul lalu ajukan.');
    C.notify(state, dosenId, 'Anda ditetapkan sebagai P1 untuk ' + C.name(state, sub.mhsId) + '.');
    return sub;
  };

  C.prodiRevise = function (state, session, subId, note) {
    const { sub } = own(state, session, subId, [S.ACC_PRODI]);
    sub.note = C.requireText(note, 'Catatan revisi');
    sub.revisionBy = 'Prodi'; sub.stage = S.REVISI;
    C.touch(sub, 'Prodi meminta revisi: ' + sub.note);
    C.notify(state, [sub.mhsId, sub.p1], 'Prodi meminta revisi judul ' + C.name(state, sub.mhsId) + '.');
    return sub;
  };

  C.prodiReject = function (state, session, subId, reason) {
    const { sub } = own(state, session, subId, [S.ACC_PRODI]);
    sub.note = C.requireText(reason, 'Alasan penolakan');
    sub.stage = S.DITOLAK;
    C.upsertTitle(state, sub, 'ditolak');
    C.touch(sub, 'Judul ditolak prodi: ' + sub.note);
    C.notify(state, [sub.mhsId, sub.p1], 'Judul ' + C.name(state, sub.mhsId) + ' ditolak prodi. Kuota dikembalikan.');
    C.notifyWaitlist(state, sub.prodiId);
    return sub;
  };

  C.prodiApprove = function (state, session, subId) {
    const { sub } = own(state, session, subId, [S.ACC_PRODI]);
    sub.stage = S.PLOT_P2; sub.prodiApprovedTitle = sub.judul;
    C.upsertTitle(state, sub, 'disetujui');
    C.touch(sub, 'Judul disetujui prodi. Menunggu penetapan P2.');
    C.notify(state, [sub.mhsId, sub.p1], 'Judul ' + C.name(state, sub.mhsId) + ' disetujui prodi.');
    return sub;
  };

  /** S_DOSEN2_AVAIL: calon P2 selain P1 yang kuotanya ada. */
  C.openPlot = function (state, session, subId) {
    const { sub } = own(state, session, subId, [S.PLOT_P2]);
    const cands = C.dosenCandidates(state, sub.bidangId, [sub.p1]);
    if (!cands.length) { T('S_DOSEN2_AVAIL|Tidak'); delayed(state, sub, 'P2'); return { status: 'nodosen' }; }
    T('S_DOSEN2_AVAIL|Ya');
    return { status: 'ok', candidates: cands, replace: C.dosenCandidates(state, sub.bidangId, [sub.p1]) };
  };

  /** Batalkan usulan perubahan judul yang masih menunggu untuk pengajuan itu dan beri tahu dosen pengusulnya. */
  const cancelChanges = (state, sub, note) => state.changes
    .filter((c) => c.subId === sub.id && c.status === 'menunggu')
    .forEach((c) => { c.status = 'dibatalkan'; c.note = note; C.notify(state, c.dosenId, 'Usulan perubahan judul ' + C.name(state, sub.mhsId) + ' dibatalkan: ' + note); });

  /** S_FIX_QUOTA: ganti P1; P1 baru wajib ACC judul sebelum plotting dilanjutkan. */
  C.replaceP1 = function (state, session, subId, dosenId) {
    const { sub } = own(state, session, subId, [S.PLOT_P2]);
    if (!dosenId || !C.dosenCandidates(state, sub.bidangId, [sub.p1]).includes(dosenId)) { T('S_FIX_QUOTA|Tidak'); C.fail('dosenfull', 'Dosen pengganti tidak tersedia atau kuotanya penuh.'); }
    T('S_FIX_QUOTA|Ya');
    const old = sub.p1;
    sub.p1 = dosenId; sub.stage = S.ACC_P1;
    cancelChanges(state, sub, 'P1 diganti; usulan dari P1 lama dibatalkan.');
    C.touch(sub, 'P1 diganti dari ' + C.name(state, old) + ' ke ' + C.name(state, dosenId) + '. Menunggu ACC P1 baru.');
    C.notify(state, old, 'Anda tidak lagi menjadi P1 untuk ' + C.name(state, sub.mhsId) + '.');
    C.notify(state, dosenId, 'Anda P1 pengganti untuk ' + C.name(state, sub.mhsId) + '. Mohon periksa dan ACC judul.');
    return sub;
  };

  /** S_P2_OK */
  C.accPlotting = function (state, session, subId, p2) {
    const { sub } = own(state, session, subId, [S.PLOT_P2]);
    if (!p2 || p2 === sub.p1 || !C.dosenCandidates(state, sub.bidangId, [sub.p1]).includes(p2)) { T('S_P2_OK|Tidak'); C.fail('p2', 'P2 harus dosen lain yang kuotanya tersedia.'); }
    T('S_P2_OK|Ya');
    sub.p2 = p2; sub.stage = S.SK; sub.delayNotified = false;
    C.touch(sub, 'P2 ditetapkan: ' + C.name(state, p2) + '. Plotting P1 dan P2 di-ACC.');
    C.notify(state, [sub.mhsId, sub.p1, p2], 'Plotting pembimbing ' + C.name(state, sub.mhsId) + ' selesai. SK segera diterbitkan.');
    return sub;
  };

  const skData = (state, sub, versi, nomor) => ({ nomor, versi, judul: sub.judul, at: C.now() });

  C.publishSK = function (state, session, subId) {
    const { sub } = own(state, session, subId, [S.SK]);
    const p = C.prodi(state, sub.prodiId);
    state.skSeq[p.id] = (state.skSeq[p.id] || 0) + 1;
    const nomor = String(state.skSeq[p.id]).padStart(3, '0') + '/SK-PJ/' + p.code + '/' + new Date(C.now()).getFullYear();
    sub.sk.push(skData(state, sub, 1, nomor));
    sub.stage = S.TERBIT;
    C.touch(sub, 'SK versi 1 terbit: ' + nomor + '.');
    C.notify(state, [sub.mhsId, sub.p1, sub.p2], 'SK pembimbing ' + C.name(state, sub.mhsId) + ' terbit (' + nomor + ').');
    return sub;
  };

  C.queueChange = (state, session) => {
    const u = C.need(state, session, 'prodi');
    return state.changes.filter((c) => {
      const sub = C.sub(state, c.subId);
      return c.status === 'menunggu' && sub.prodiId === u.prodiId && [S.PLOT_P2, S.SK, S.TERBIT].includes(sub.stage);
    });
  };
  const ownChange = (state, session, changeId) => {
    const c = C.queueChange(state, session).find((x) => x.id === changeId);
    return c || C.fail('change', 'Usulan tidak ditemukan atau sudah diputuskan.');
  };

  C.rejectChange = function (state, session, changeId, note) {
    const c = ownChange(state, session, changeId);
    c.note = C.requireText(note, 'Alasan penolakan');
    c.status = 'ditolak';
    C.notify(state, c.dosenId, 'Usulan perubahan judul ditolak: ' + c.note);
    return c;
  };

  /** S_SK_EXISTS: SK baru (nomor tetap) bila sudah terbit, atau cukup ganti judul. */
  C.approveChange = function (state, session, changeId) {
    const c = ownChange(state, session, changeId);
    const sub = C.sub(state, c.subId);
    sub.revisions.push({ versi: sub.revisions.length + 1, judul: sub.judul, deskripsi: sub.deskripsi, note: 'Perubahan judul: ' + c.alasan, by: 'Dosen', at: C.now() });
    sub.judul = c.judulBaru; sub.prodiApprovedTitle = c.judulBaru; c.status = 'disetujui';
    C.upsertTitle(state, sub);
    if (sub.stage === S.TERBIT) {
      T('S_SK_EXISTS|Ya');
      const last = sub.sk[sub.sk.length - 1];
      sub.sk.push(skData(state, sub, last.versi + 1, last.nomor));
      C.touch(sub, 'Judul diubah. SK versi ' + (last.versi + 1) + ' terbit, nomor tetap.');
    } else {
      T('S_SK_EXISTS|Belum');
      C.touch(sub, 'Judul diubah. SK nanti memakai judul baru.');
    }
    C.notify(state, [sub.mhsId, sub.p1, sub.p2], 'Perubahan judul ' + C.name(state, sub.mhsId) + ' disetujui.');
    return sub;
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
