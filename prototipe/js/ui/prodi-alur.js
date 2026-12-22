/* Layar Prodi untuk alur pengajuan: plotting P1, ACC judul, plotting P2 + ACC plotting, terbitkan SK.
   Halaman 3, 6, 7 flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;
  const back = (to) => ({ label: 'Kembali', act: 'go', data: { to }, cls: 'ghost' });

  const dosenRadios = (st, ids, name) => ids.map((id) => `<label class="radio"><input type="radio" name="${name}" value="${id}"><span>${UI.h(C.name(st, id))}</span><em>sisa ${C.dosenLeft(st, id)}</em></label>`).join('');

  // Plotting P1
  S.P_QUEUE_P1 = (st, s) => ({ title: 'Plotting P1', body: `${UI.queueList(C.queueProdiP1(st, s), st, 'P_QP1_ACT', 'pOpenP1')}${UI.choices('P_QP1_ACT', [back('P_DASH')])}` });
  A.pOpenP1 = (d) => {
    const r = C.openP1(App.state, ses(), d.sub);
    App.save();
    if (r.status === 'nodosen') return UI.toast('Semua dosen bidang ini penuh. Tambah kuota dosen atau dosen bidang.', 'warn');
    App.go('P_P1', { sub: d.sub });
  };
  S.P_P1 = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    return {
      title: 'Tetapkan Pembimbing 1',
      body: `${UI.kv([['Mahasiswa', UI.h(C.name(st, sub.mhsId))], ['Bidang', UI.h(C.bidang(st, sub.bidangId).name)]])}
        <div class="radios">${dosenRadios(st, st.dosen.filter((d) => d.bidangIds.includes(sub.bidangId)).map((d) => d.userId), 'p1')}</div>
        <p class="q">Yakin tetapkan P1?</p>${UI.choices('P_P1_CONF', [{ label: 'Tidak', act: 'go', data: { to: 'P_QUEUE_P1' }, cls: 'ghost' }, { label: 'Ya', act: 'pSetP1', data: { sub: sub.id }, cls: 'primary', text: 'Ya, tetapkan' }])}`,
    };
  };
  A.pSetP1 = (d) => {
    try { C.setP1(App.state, ses(), d.sub, UI.checked('p1')[0]); } catch (e) { App.save(); throw e; }
    UI.toast('P1 ditetapkan. Mahasiswa dan dosen diberi tahu.'); App.go('P_QUEUE_P1');
  };

  // ACC judul
  S.P_QUEUE_FINAL = (st, s) => ({ title: 'ACC judul', body: `${UI.queueList(C.queueFinal(st, s), st, 'P_QFINAL_ACT', 'pOpenFinal')}${UI.choices('P_QFINAL_ACT', [back('P_DASH')])}` });
  A.pOpenFinal = (d) => App.go('P_FINAL', { sub: d.sub });
  S.P_FINAL = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    return {
      title: 'Periksa judul (prodi)',
      body: `${UI.subDetail(st, sub)}${UI.note('Periksa kesesuaian judul dengan scope bidang.', 'info')}${UI.jaccard(C.similarity(st, sub.prodiId, sub.judul, sub.id, false))}
        ${UI.choices('P_FINAL_DEC', [back('P_QUEUE_FINAL'), { label: 'Perlu revisi', act: 'go', data: { to: 'P_FNOTE', sub: sub.id }, cls: 'ghost' },
          { label: 'Tolak, di luar scope', act: 'go', data: { to: 'P_REASON', sub: sub.id }, cls: 'danger' }, { label: 'ACC judul', act: 'pAcc', data: { sub: sub.id }, cls: 'primary' }])}`,
    };
  };
  const noteScreen = (title, label, node, q, act) => (st, s, p) => ({
    title, body: `${UI.field(label, UI.area('f-note', '', 4))}<p class="q">${q}</p>${UI.choices(node, [{ label: 'Tidak', act: 'go', data: { to: 'P_FINAL', sub: p.sub }, cls: 'ghost' }, { label: 'Ya', act, data: { sub: p.sub }, cls: 'primary', text: 'Ya' }])}`,
  });
  S.P_FNOTE = noteScreen('Catatan revisi', 'Bagian yang harus diperbaiki', 'P_FCONF_REV', 'Yakin minta revisi?', 'pRevYa');
  S.P_REASON = noteScreen('Alasan penolakan', 'Alasan judul di luar scope', 'P_FCONF_REJ', 'Yakin tolak judul? Kuota bidang dan P1 dikembalikan.', 'pTolakYa');
  A.pRevYa = (d) => { C.prodiRevise(App.state, ses(), d.sub, UI.val('f-note')); UI.toast('Revisi diminta.'); App.go('P_QUEUE_FINAL'); };
  A.pTolakYa = (d) => { C.prodiReject(App.state, ses(), d.sub, UI.val('f-note')); UI.toast('Judul ditolak. Kuota dikembalikan.'); App.go('P_QUEUE_FINAL'); };
  A.pAcc = (d) => UI.modal('P_FCONF_ACC', 'Yakin ACC judul ini?', [{ label: 'Tidak', act: 'go', data: { to: 'P_FINAL', sub: d.sub }, cls: 'ghost' }, { label: 'Ya', act: 'pAccYa', data: { sub: d.sub }, cls: 'primary' }]);
  A.pAccYa = (d) => { C.prodiApprove(App.state, ses(), d.sub); UI.toast('Judul disetujui. Tetapkan P2.'); A.pOpenPlot(d, true); };

  // Plotting P2
  S.P_QUEUE_PLOT = (st, s) => ({ title: 'Plotting P2', body: `${UI.queueList(C.queuePlot(st, s), st, 'P_QPLOT_ACT', 'pOpenPlot')}${UI.choices('P_QPLOT_ACT', [back('P_DASH')])}` });
  A.pOpenPlot = (d) => {
    const r = C.openPlot(App.state, ses(), d.sub);
    App.save();
    if (r.status === 'nodosen') { UI.toast('Tidak ada calon P2 yang tersedia. Tambah kuota dosen atau dosen bidang.', 'warn'); return App.go('P_QUEUE_PLOT'); }
    App.go('P_PLOT', { sub: d.sub });
  };
  S.P_PLOT = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    return {
      title: 'Tetapkan P2 dan ACC plotting',
      body: `${UI.subDetail(st, sub)}<p><b>Pilih Pembimbing 2</b> (harus berbeda dari P1):</p>
        <div class="radios">${dosenRadios(st, st.dosen.filter((d) => d.bidangIds.includes(sub.bidangId) && d.userId !== sub.p1).map((d) => d.userId), 'p2')}</div>
        <p class="q">Plotting sesuai pembagian bidang?</p>
        ${UI.choices('P_PLOT_DEC', [back('P_QUEUE_PLOT'), { label: 'Perlu ganti P1', act: 'go', data: { to: 'P_FIX', sub: sub.id }, cls: 'ghost' }, { label: 'Ya', act: 'pPlotYa', data: { sub: sub.id }, cls: 'primary', text: 'Ya, plotting sesuai' }])}`,
    };
  };
  A.pPlotYa = (d) => {
    App._p2 = UI.checked('p2')[0];
    UI.modal('P_CONF_PLOT', 'Yakin ACC plotting P1 dan P2?', [{ label: 'Tidak', act: 'go', data: { to: 'P_PLOT', sub: d.sub }, cls: 'ghost' }, { label: 'Ya', act: 'pPlotSave', data: { sub: d.sub }, cls: 'primary' }]);
  };
  A.pPlotSave = (d) => {
    try { C.accPlotting(App.state, ses(), d.sub, App._p2); } catch (e) { App.save(); App.go('P_PLOT', { sub: d.sub }); throw e; }
    UI.toast('Plotting di-ACC. Terbitkan SK.'); App.go('P_SK', { sub: d.sub });
  };
  S.P_FIX = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    return {
      title: 'Ganti Pembimbing 1',
      body: `${UI.kv([['P1 sekarang', UI.h(C.name(st, sub.p1))]])}${UI.note('P1 pengganti wajib memberi ACC judul sebelum plotting dilanjutkan.', 'info')}
        <div class="radios">${dosenRadios(st, st.dosen.filter((d) => d.bidangIds.includes(sub.bidangId) && d.userId !== sub.p1).map((d) => d.userId), 'fix')}</div>
        ${UI.btn('Simpan P1 pengganti', 'pFix', { cls: 'primary', data: { sub: sub.id }, confirm: 'Yakin ganti Pembimbing 1? P1 baru wajib memberi ACC ulang.' })}`,
    };
  };
  A.pFix = (d) => {
    try { C.replaceP1(App.state, ses(), d.sub, UI.checked('fix')[0]); } catch (e) { App.save(); App.go('P_PLOT', { sub: d.sub }); throw e; }
    UI.toast('P1 diganti. Plotting ditunda sampai P1 baru memberi ACC.'); App.go('P_QUEUE_PLOT');
  };

  // SK
  S.P_SK = (st, s) => {
    const list = C.queueSK(st, s);
    return {
      title: 'SK menunggu terbit',
      body: `${list.map((x) => UI.card('Draf SK otomatis', `${UI.kv([['Nama', UI.h(C.name(st, x.mhsId))], ['NIM', UI.h(C.user(st, x.mhsId).nomor)], ['Judul', UI.h(x.judul)], ['P1', UI.h(C.name(st, x.p1))], ['P2', UI.h(C.name(st, x.p2))]])}
        <p class="q">Terbitkan SK sekarang?</p>${UI.choices('P_SK_DEC', [{ label: 'Ya', act: 'pSk', data: { sub: x.id }, cls: 'primary', text: 'Ya, terbitkan' }])}`)).join('') || UI.empty('Tidak ada SK yang menunggu.')}
        ${UI.choices('P_SK_DEC', [{ label: 'Nanti', act: 'go', data: { to: 'P_DASH' }, cls: 'ghost' }])}`,
    };
  };
  A.pSk = (d) => { const sub = C.publishSK(App.state, ses(), d.sub); UI.toast('SK terbit: ' + sub.sk[0].nomor); App.go('P_DASH'); };
})();
