/* Aturan peran Mahasiswa: pilih bidang (tidak bisa dibatalkan sendiri), ajukan judul, cek Jaccard, revisi, status.
   Pilih bidang dan kirim judul baru hanya saat periode pengajuan prodi dibuka. Cabang halaman 2, 4, dan 8 flowchart. */
(function (C) {
  'use strict';
  const T = C.trace, S = C.STAGE;

  /** Buka menu Pilih bidang: S_PERIODE lalu S_HAS_BIDANG. Hasil: {status:'closed'|'has'|'allfull'|'ok', options, periode}. */
  C.startBidang = function (state, session) {
    const u = C.need(state, session, 'mahasiswa');
    const per = C.periodeOf(state, u.prodiId);
    if (!per.open) { T('S_PERIODE|Tidak'); return { status: 'closed', periode: per }; }
    T('S_PERIODE|Ya');
    if (C.activeSub(state, u.id)) { T('S_HAS_BIDANG|Ya'); return { status: 'has' }; }
    T('S_HAS_BIDANG|Tidak');
    return C.anyQuota(state, u);
  };

  /** S_ANY_QUOTA: bila semua bidang penuh, mahasiswa masuk daftar tunggu dan prodi diberi tahu. */
  C.anyQuota = function (state, u) {
    const options = state.bidang.filter((b) => b.prodiId === u.prodiId)
      .map((b) => ({ id: b.id, name: b.name, quota: b.quota, left: C.bidangLeft(state, b.id) }));
    if (!options.some((o) => o.left > 0)) {
      T('S_ANY_QUOTA|Tidak');
      if (!state.waitlist.includes(u.id)) {
        state.waitlist.push(u.id);
        C.notifyProdi(state, u.prodiId, u.name + ' belum mendapat bidang karena semua kuota penuh.');
      }
      return { status: 'allfull' };
    }
    T('S_ANY_QUOTA|Ya');
    return { status: 'ok', options };
  };

  /** Konfirmasi bidang. Hasil: {status:'justfull'} lalu UI cek ulang S_ANY_QUOTA, atau {status:'saved', sub}. */
  C.confirmBidang = function (state, session, bidangId) {
    const u = C.need(state, session, 'mahasiswa');
    if (C.activeSub(state, u.id)) C.fail('has', 'Sudah ada pengajuan aktif.');
    if (!C.periodeOf(state, u.prodiId).open) C.fail('periode', 'Periode pengajuan sudah ditutup.');
    const b = C.bidang(state, bidangId);
    if (!b || b.prodiId !== u.prodiId) C.fail('bidang', 'Bidang tidak tersedia untuk prodi Anda.');
    if (C.bidangLeft(state, bidangId) <= 0) { T('S_BIDANG|Tidak'); return { status: 'justfull' }; }
    T('S_BIDANG|Ya');
    const id = C.nextId(state, 's');
    const sub = {
      id, mhsId: u.id, prodiId: u.prodiId, bidangId, stage: S.BIDANG, p1: null, p2: null, judul: '', deskripsi: '',
      draft: null, note: '', revisionBy: '', revisions: [], history: [], sk: [], prodiApprovedTitle: null,
      createdAt: C.now(), updatedAt: C.now(), delayNotified: false,
    };
    C.touch(sub, 'Bidang ' + b.name + ' dipilih. Menunggu plotting P1.');
    state.subs.push(sub);
    state.waitlist = state.waitlist.filter((x) => x !== u.id);
    C.notifyProdi(state, u.prodiId, u.name + ' masuk antrean plotting P1 (' + b.name + ').');
    return { status: 'saved', sub };
  };

  // Pengecekan tanpa jejak dipakai ulang saat menyimpan, agar gerbang S_CAN_SUBMIT hanya tercatat saat menu dibuka.
  const submittable = (state, session) => {
    const sub = C.activeSub(state, C.need(state, session, 'mahasiswa').id);
    return !!sub && sub.stage === S.P1 ? sub : null;
  };

  /** S_CAN_SUBMIT: P1 sudah ada dan judul belum dikirim. */
  C.canSubmit = function (state, session) {
    const sub = submittable(state, session);
    T(sub ? 'S_CAN_SUBMIT|Ya' : 'S_CAN_SUBMIT|Tidak');
    return sub;
  };

  /** Buka form judul: S_CAN_SUBMIT lalu S_PERIODE_JUDUL. Hasil: {status:'cannot'|'closed'|'ok', sub, periode}. */
  C.startJudul = function (state, session) {
    const sub = C.canSubmit(state, session);
    if (!sub) return { status: 'cannot' };
    const per = C.periodeOf(state, sub.prodiId);
    if (!per.open) { T('S_PERIODE_JUDUL|Tidak'); return { status: 'closed', periode: per, sub }; }
    T('S_PERIODE_JUDUL|Ya');
    return { status: 'ok', sub };
  };

  /** Hitung Jaccard terhadap judul prodi yang sama (arsip, diproses, disetujui), kecuali judul pengajuan sendiri. */
  C.similarity = function (state, prodiId, judul, excludeSubId, traceLimit) {
    const p = C.prodi(state, prodiId);
    const list = state.titles
      .filter((t) => t.prodiId === prodiId && ['arsip', 'diproses', 'disetujui'].includes(t.status) && (!excludeSubId || t.subId !== excludeSubId))
      .map((t) => ({ judul: t.judul, status: t.status, score: C.jaccard(judul, t.judul) }))
      .sort((a, b) => b.score - a.score);
    const score = list.length ? list[0].score : 0;
    const warn = score >= p.threshold;
    if (traceLimit) T(warn ? 'S_JLIMIT|Ya' : 'S_JLIMIT|Tidak');
    return { score, warn, threshold: p.threshold, top: list.slice(0, 5) };
  };

  C.checkJudul = function (state, session, judul) {
    const u = C.need(state, session, 'mahasiswa');
    const sub = C.activeSub(state, u.id);
    C.requireText(judul, 'Judul');
    return C.similarity(state, u.prodiId, judul, sub && sub.id, true);
  };

  C.saveDraft = function (state, session, data) {
    const sub = submittable(state, session) || C.fail('submit', 'Belum bisa mengajukan judul.');
    sub.draft = { judul: data.judul || '', deskripsi: data.deskripsi || '', file: data.file || null };
    C.touch(sub, 'Draf judul disimpan.');
    return sub;
  };

  const upsertTitle = (state, sub, status) => {
    let t = state.titles.find((x) => x.subId === sub.id);
    if (!t) { t = { id: C.nextId(state, 't'), prodiId: sub.prodiId, bidangId: sub.bidangId, tahun: new Date(C.now()).getFullYear(), subId: sub.id }; state.titles.push(t); }
    t.judul = sub.judul;
    if (status) t.status = status;
  };
  C.upsertTitle = upsertTitle;

  C.submitJudul = function (state, session, data) {
    const sub = submittable(state, session) || C.fail('submit', 'Belum bisa mengajukan judul.');
    if (!C.periodeOf(state, sub.prodiId).open) C.fail('periode', 'Periode pengajuan sudah ditutup.');
    sub.judul = C.requireText(data.judul, 'Judul');
    sub.deskripsi = C.requireText(data.deskripsi, 'Deskripsi');
    sub.file = data.file || (sub.draft && sub.draft.file) || null;
    sub.draft = null;
    sub.stage = S.ACC_P1;
    upsertTitle(state, sub, 'diproses');
    C.touch(sub, 'Judul dikirim. Menunggu ACC P1.');
    C.notify(state, sub.p1, 'Judul baru menunggu ACC Anda: ' + sub.judul);
    return sub;
  };

  C.reviseJudul = function (state, session, data) {
    const u = C.need(state, session, 'mahasiswa');
    const sub = C.activeSub(state, u.id);
    if (!sub || sub.stage !== S.REVISI) C.fail('revisi', 'Tidak ada pengajuan yang perlu direvisi.');
    const judul = C.requireText(data.judul, 'Judul');
    sub.revisions.push({ versi: sub.revisions.length + 1, judul: sub.judul, deskripsi: sub.deskripsi, note: sub.note, by: sub.revisionBy, at: C.now() });
    sub.judul = judul;
    sub.deskripsi = C.requireText(data.deskripsi, 'Deskripsi');
    sub.stage = S.ACC_P1;
    sub.note = '';
    upsertTitle(state, sub, 'diproses');
    C.touch(sub, 'Revisi dikirim. Menunggu ACC P1 lagi.');
    C.notify(state, sub.p1, 'Revisi judul menunggu ACC Anda: ' + sub.judul);
    return sub;
  };

  /** M_STATE: label cabang status sesuai flowchart, ditandai di pelacak. */
  C.statusOf = function (state, session) {
    const u = C.need(state, session, 'mahasiswa');
    const sub = C.activeSub(state, u.id) || C.lastSub(state, u.id);
    let label;
    if (!sub || sub.stage === S.P1) label = 'Belum pilih bidang atau masih draf';
    else if ([S.BIDANG, S.ACC_P1, S.ACC_PRODI].includes(sub.stage)) label = 'Menunggu plotting atau ACC';
    else if (sub.stage === S.REVISI) label = 'Perlu revisi';
    else if (C.TERMINAL.includes(sub.stage)) label = 'Ditolak atau dibatalkan';
    else if ([S.PLOT_P2, S.SK].includes(sub.stage)) label = 'Judul disetujui, SK diproses';
    else label = 'SK terbit';
    T('M_STATE|' + label);
    return { label, sub };
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
