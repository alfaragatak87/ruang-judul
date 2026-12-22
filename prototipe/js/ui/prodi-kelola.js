/* Layar Prodi untuk mengelola: perubahan judul, pengaturan prodi, arsip judul manual, pengajuan tidak aktif.
   Halaman 9, 10, 13 flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;
  const back = (to) => ({ label: 'Kembali', act: 'go', data: { to }, cls: 'ghost' });

  // Perubahan judul
  S.P_QUEUE_CHANGE = (st, s) => {
    const list = C.queueChange(st, s);
    return {
      title: 'Usulan perubahan judul',
      body: `${list.length ? `<ul class="list">${list.map((c) => `<li><div><b>${UI.h(C.name(st, C.sub(st, c.subId).mhsId))}</b><span>${UI.h(c.judulBaru)}</span><small>dari ${UI.h(C.name(st, c.dosenId))}</small></div>${UI.btn('Buka', 'go', { edge: 'P_QCHANGE_ACT|Buka', cls: 'small primary', data: { to: 'P_CHANGE', change: c.id } })}</li>`).join('')}</ul>` : UI.empty('Tidak ada usulan.')}
        ${UI.choices('P_QCHANGE_ACT', [back('P_DASH')])}`,
    };
  };
  S.P_CHANGE = (st, s, p) => {
    const c = st.changes.find((x) => x.id === p.change);
    const sub = C.sub(st, c.subId);
    return {
      title: 'Periksa perubahan judul',
      body: `${UI.kv([['Mahasiswa', UI.h(C.name(st, sub.mhsId))], ['Bidang', UI.h(C.bidang(st, sub.bidangId).name)], ['Judul lama', UI.h(sub.judul)], ['Judul baru', `<b>${UI.h(c.judulBaru)}</b>`],
        ['Alasan', UI.h(c.alasan)], ['Skor Jaccard', c.score + '%'], ['SK', sub.stage === 'terbit' ? 'Sudah terbit (akan dibuat versi baru)' : 'Belum terbit']])}
        ${UI.choices('P_CHANGE_DEC', [back('P_QUEUE_CHANGE'), { label: 'Tidak', act: 'go', data: { to: 'P_CHANGE_NOTE', change: c.id }, cls: 'danger', text: 'Tolak usulan' },
          { label: 'Ya', act: 'pChAcc', data: { change: c.id }, cls: 'primary', text: 'Setujui perubahan' }])}`,
    };
  };
  S.P_CHANGE_NOTE = (st, s, p) => ({
    title: 'Alasan penolakan',
    body: `${UI.field('Alasan penolakan usulan', UI.area('f-note', '', 3))}<p class="q">Yakin tolak usulan?</p>
      ${UI.choices('P_CONF_CREJ', [{ label: 'Tidak', act: 'go', data: { to: 'P_CHANGE', change: p.change }, cls: 'ghost' }, { label: 'Ya', act: 'pChTolak', data: { change: p.change }, cls: 'danger', text: 'Ya, tolak' }])}`,
  });
  A.pChTolak = (d) => { C.rejectChange(App.state, ses(), d.change, UI.val('f-note')); UI.toast('Usulan ditolak. Judul dan SK lama tetap.'); App.go('P_QUEUE_CHANGE'); };
  A.pChAcc = (d) => UI.modal('P_CHANGE_CONF', 'Yakin setujui perubahan judul?', [{ label: 'Tidak', act: 'go', data: { to: 'P_CHANGE', change: d.change }, cls: 'ghost' }, { label: 'Ya', act: 'pChYa', data: { change: d.change }, cls: 'primary' }]);
  A.pChYa = (d) => {
    const sub = C.approveChange(App.state, ses(), d.change);
    UI.toast(sub.stage === 'terbit' ? 'Judul diubah. SK versi ' + sub.sk[sub.sk.length - 1].versi + ' terbit, nomor tetap.' : 'Judul diubah. SK nanti memakai judul baru.');
    App.go('P_QUEUE_CHANGE');
  };

  // Pengaturan prodi
  S.P_MASTER = (st, s) => {
    const u = C.user(st, s.userId); const p = C.prodi(st, u.prodiId);
    const bid = st.bidang.filter((b) => b.prodiId === p.id);
    const dos = st.dosen.filter((d) => d.prodiId === p.id);
    const per = p.periode || {};
    return {
      title: 'Data prodi ' + p.name,
      body: `${UI.card('Periode pengajuan', `${UI.field('Nama periode', UI.input('f-per-nama', per.nama || '', 'text', 'placeholder="Contoh: Ganjil 2026/2027"'))}
          <div class="grid-dates">${UI.field('Tanggal buka', UI.input('f-per-mulai', per.mulai || '', 'date'))}${UI.field('Tanggal tutup', UI.input('f-per-selesai', per.selesai || '', 'date'))}</div>
          ${UI.note('Di luar periode, mahasiswa tidak bisa memilih bidang atau mengirim judul baru. Revisi dan proses yang berjalan tetap lanjut.', 'info')}`)}
        ${UI.field('Ambang Jaccard (%)', UI.input('f-thr', p.threshold, 'number', 'min="1" max="100"'))}
        ${UI.field('Batas hari tidak aktif', UI.input('f-days', p.inactiveDays, 'number', 'min="1"'))}
        ${UI.card('Kuota bidang', bid.map((b) => UI.field(b.name + ' (terpakai ' + C.bidangUsed(st, b.id) + ')', UI.input('fb-' + b.id, b.quota, 'number', 'min="1" data-bidang="' + b.id + '"'))).join(''))}
        ${UI.card('Kuota bimbingan dosen', dos.map((d) => UI.field(C.name(st, d.userId) + ' · ' + d.bidangIds.map((x) => C.bidang(st, x).name).join(', ') + ' (terpakai ' + C.dosenUsed(st, d.userId) + ')', UI.input('fd-' + d.userId, d.quota, 'number', 'min="1" data-dosen="' + d.userId + '"'))).join('') + UI.note('Pembagian dosen ke bidang diatur Admin.', 'info'))}
        <p class="q">Simpan perubahan?</p>${UI.choices('P_MASTER_CONF', [{ label: 'Tidak', act: 'go', data: { to: 'P_DASH' }, cls: 'ghost' }, { label: 'Ya', act: 'pMaster', cls: 'primary', text: 'Ya, simpan' }])}`,
    };
  };
  A.pMaster = () => {
    const bidang = {}, dosen = {};
    document.querySelectorAll('[data-bidang]').forEach((el) => { bidang[el.dataset.bidang] = el.value; });
    document.querySelectorAll('[data-dosen]').forEach((el) => { dosen[el.dataset.dosen] = el.value; });
    const periode = { nama: UI.val('f-per-nama'), mulai: UI.val('f-per-mulai'), selesai: UI.val('f-per-selesai') };
    C.saveMaster(App.state, ses(), { threshold: UI.val('f-thr'), inactiveDays: UI.val('f-days'), bidang, dosen, periode });
    UI.toast('Data prodi disimpan.'); App.go('P_DASH');
  };

  // Arsip judul manual
  S.P_ARCHIVE = (st, s, p) => {
    const u = C.user(st, s.userId);
    const n = st.titles.filter((t) => t.prodiId === u.prodiId && t.status === 'arsip').length;
    return {
      title: 'Arsip judul lama',
      body: `${UI.note('Prodi otomatis: ' + C.prodi(st, u.prodiId).name + '. Arsip prodi ini: ' + n + ' judul.', 'info')}
        ${UI.field('Judul', UI.area('f-judul', p.judul || '', 2))}${UI.field('Tahun', UI.input('f-tahun', p.tahun || '', 'number'))}
        ${UI.field('Bidang', UI.select('f-bidang', st.bidang.filter((b) => b.prodiId === u.prodiId).map((b) => [b.id, b.name]), p.bidang))}
        ${UI.choices('P_ARCH_ACT', [{ label: 'Selesai / batal', act: 'go', data: { to: 'P_DASH' }, cls: 'ghost' }, { label: 'Simpan', act: 'pArsip', cls: 'primary', confirm: 'Yakin simpan judul arsip ini?' }])}`,
    };
  };
  A.pArsip = () => {
    C.addArchive(App.state, ses(), { judul: UI.val('f-judul'), tahun: UI.val('f-tahun'), bidangId: UI.val('f-bidang') });
    UI.toast('Arsip disimpan. Isi judul berikutnya atau pilih Selesai.'); App.go('P_ARCHIVE');
  };

  // Pengajuan tidak aktif
  S.P_INACTIVE = (st, s) => {
    const list = C.inactiveList(st, s);
    const p = C.prodi(st, C.user(st, s.userId).prodiId);
    return {
      title: 'Pengajuan tidak aktif',
      body: `${UI.note('Tanpa kemajuan lebih dari ' + p.inactiveDays + ' hari.', 'info')}
        ${list.length ? `<ul class="list">${list.map((x) => `<li><div><b>${UI.h(C.name(st, x.mhsId))}</b><span>${UI.h(UI.stageText[x.stage])}</span><small>terakhir ${UI.date(x.updatedAt)}</small></div><div class="row">${UI.btn('Kirim pengingat', 'pRemind', { edge: 'P_INACT_ACT|Kirim pengingat', cls: 'small', data: { sub: x.id }, confirm: 'Yakin kirim pengingat ke pengajuan ini?' })}${UI.btn('Lepas pengajuan', 'pRelease', { edge: 'P_INACT_ACT|Lepas pengajuan', cls: 'small danger', data: { sub: x.id } })}</div></li>`).join('')}</ul>` : UI.empty('Tidak ada pengajuan tidak aktif.')}
        ${UI.choices('P_INACT_ACT', [back('P_DASH')])}`,
    };
  };
  A.pRemind = (d) => { C.remind(App.state, ses(), d.sub); UI.toast('Pengingat terkirim.'); App.go('P_INACTIVE'); };
  A.pRelease = (d) => UI.modal('P_RELEASE_CONF', 'Yakin lepas pengajuan? Kuota bidang dan pembimbing dikembalikan.', [{ label: 'Tidak', act: 'go', data: { to: 'P_INACTIVE' }, cls: 'ghost' }, { label: 'Ya', act: 'pReleaseYa', data: { sub: d.sub }, cls: 'danger' }]);
  A.pReleaseYa = (d) => { C.release(App.state, ses(), d.sub); UI.toast('Pengajuan dilepas.'); App.go('P_INACTIVE'); };
})();
