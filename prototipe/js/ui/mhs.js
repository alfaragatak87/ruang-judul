/* Layar Mahasiswa: pilih bidang (wajib yakin, tidak bisa dibatalkan), ajukan judul + Jaccard, status dan revisi.
   Halaman 2, 4, 8 flowchart. Dashboard mahasiswa ada di ui/dash.js. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;

  const closedMsg = (per) => per.status === 'belum' ? 'Periode pengajuan dibuka ' + UI.tgl(per.mulai) + '.'
    : per.status === 'kosong' ? 'Periode pengajuan belum dijadwalkan prodi.' : 'Periode pengajuan sudah ditutup.';

  // Pilih bidang
  A.mBidang = () => {
    const r = C.startBidang(App.state, ses());
    App.save();
    if (r.status === 'closed') { UI.toast(closedMsg(r.periode), 'info'); return App.go('M_DASH'); }
    if (r.status === 'has') { UI.toast('Anda sudah punya bidang atau pengajuan aktif. Pantau status yang sudah ada.', 'info'); return App.go('M_DASH'); }
    if (r.status === 'allfull') { UI.toast('Semua bidang penuh. Anda masuk daftar tunggu; prodi sudah diberi tahu.', 'warn'); return App.go('M_DASH'); }
    App.go('M_BIDANG');
  };
  /** Daftar bidang prodi mahasiswa dengan sisa kuota terkini (aman saat layar dibuka lagi lewat Back). */
  const bidangOptions = (st, u) => st.bidang.filter((b) => b.prodiId === u.prodiId).map((b) => ({ id: b.id, name: b.name, desc: b.desc, quota: b.quota, left: C.bidangLeft(st, b.id) }));
  S.M_BIDANG = (st, s) => {
    const u = C.user(st, s.userId);
    if (C.activeSub(st, u.id)) C.fail('has', 'Sudah ada pengajuan aktif.');
    return {
      title: 'Pilih bidang',
      body: `${UI.note('Baca deskripsi tiap bidang dengan teliti. Bidang yang sudah dipilih tidak bisa dibatalkan sendiri.', 'warn')}
        <div class="bidang-grid">${bidangOptions(st, u).map((o) => `<label class="bidang-card${o.left > 0 ? '' : ' off'}"><input type="radio" name="bidang" value="${o.id}"${o.left > 0 ? '' : ' disabled'}>
          <span class="bc-top"><span class="bc-check" aria-hidden="true">${window.ICON('tick', 14)}</span><b>${UI.h(o.name)}</b><span class="tag ${o.left > 0 ? 'ok' : 'err'}">${o.left > 0 ? 'Sisa ' + o.left : 'Penuh'}</span></span>
          <span class="bc-desc">${UI.h(o.desc || 'Belum ada deskripsi.')}</span>${UI.meter('Kuota terpakai', o.quota - o.left, o.quota)}</label>`).join('')}</div>
        <section class="card sure-card"><p class="q">Yakin bidang ini sesuai dengan minat Anda?</p>
          <label class="chk sure"><input type="checkbox" id="f-yakin"> Saya sudah membaca deskripsinya dan yakin. Saya paham bidang tidak bisa dibatalkan setelah dipilih.</label>
          ${UI.choices('M_BIDANG_CONF', [{ label: 'Batal', act: 'go', data: { to: 'M_DASH' }, cls: 'ghost' }, { label: 'Ya', act: 'mBidangYa', cls: 'primary', text: 'Ya, pilih bidang' }])}</section>`,
    };
  };
  A.mBidangYa = () => {
    const id = UI.checked('bidang')[0] || C.fail('empty', 'Pilih salah satu bidang.');
    if (!document.getElementById('f-yakin').checked) C.fail('yakin', 'Centang pernyataan yakin dulu. Bidang tidak bisa dibatalkan.');
    const r = C.confirmBidang(App.state, ses(), id);
    App.save();
    if (r.status === 'justfull') {
      UI.toast('Kuota bidang ini baru saja penuh, pilih bidang lain.', 'warn');
      const again = C.anyQuota(App.state, App.me());
      App.save();
      if (again.status === 'allfull') { UI.toast('Semua bidang penuh. Anda masuk daftar tunggu.', 'warn'); return App.go('M_DASH'); }
      return App.go('M_BIDANG');
    }
    UI.toast('Bidang tercatat. Menunggu prodi menetapkan P1.');
    App.go('M_STATUS');
  };
  // Ajukan judul
  A.mAjukan = () => {
    const r = C.startJudul(App.state, ses());
    if (r.status === 'cannot') { UI.toast('Syarat: pilih bidang dan tunggu prodi menetapkan P1.', 'info'); return App.go('M_DASH'); }
    if (r.status === 'closed') { UI.toast(closedMsg(r.periode) + ' Hubungi prodi untuk periode berikutnya.', 'info'); return App.go('M_DASH'); }
    const sub = r.sub;
    App.go('M_FORM', sub.draft ? { judul: sub.draft.judul, deskripsi: sub.draft.deskripsi, file: sub.draft.file } : {});
  };
  /** Nama file baru bila dipilih; bila tidak, pertahankan file yang dipilih sebelum layar digambar ulang (Cek kemiripan). */
  const form = () => ({ judul: UI.val('f-judul'), deskripsi: UI.val('f-desk'), file: (document.getElementById('f-file').files[0] || {}).name || App.route.p.file || null });
  S.M_FORM = (st, s, p) => {
    const sub = C.activeSub(st, s.userId);
    if (!sub || sub.stage !== C.STAGE.P1) C.fail('state', 'Judul sudah dikirim atau pengajuan tidak aktif.');
    return {
      title: 'Ajukan judul',
      body: `${UI.kv([['Bidang', UI.h(C.bidang(st, sub.bidangId).name)], ['Pembimbing 1', UI.h(C.name(st, sub.p1))]])}
        ${UI.note('Isi judul hasil diskusi dengan P1.', 'info')}
        ${UI.field('Judul', UI.area('f-judul', p.judul || '', 2))}
        ${UI.field('Deskripsi singkat', UI.area('f-desk', p.deskripsi || '', 3))}
        ${UI.field('Draf proposal (opsional)', '<input id="f-file" type="file" accept=".pdf,.doc,.docx">', p.file ? 'Terpilih: ' + p.file + '. Pilih lagi untuk mengganti.' : 'Prototipe hanya mencatat nama file.')}
        ${UI.jaccard(p.sim)}
        ${UI.choices('M_ACT', [{ label: 'Cek kemiripan', act: 'mCek', cls: 'ghost' }, { label: 'Simpan draf', act: 'mDraf', cls: 'ghost', confirm: 'Yakin simpan draf judul?' },
          { label: 'Batal', act: 'go', data: { to: 'M_DASH' }, cls: 'ghost', confirm: 'Yakin batal? Isian yang belum disimpan akan hilang.' }, { label: 'Kirim', act: 'mKirim', cls: 'primary' }])}`,
    };
  };
  A.mCek = () => { const f = form(); App.go('M_FORM', Object.assign(f, { sim: C.checkJudul(App.state, ses(), f.judul) })); };
  A.mDraf = () => { C.saveDraft(App.state, ses(), form()); UI.toast('Draf disimpan.'); App.go('M_DASH'); };
  A.mKirim = () => {
    App._form = form();
    UI.modal('M_CONFIRM', 'Yakin kirim pengajuan? Judul akan diperiksa P1.', [
      { label: 'Tidak', act: 'close', cls: 'ghost' }, { label: 'Ya', act: 'mKirimYa', cls: 'primary' }]);
  };
  A.mKirimYa = () => { C.submitJudul(App.state, ses(), App._form); UI.toast('Judul dikirim ke P1.'); App.go('M_STATUS'); };

  // Status: kartu status berilustrasi di atas; bagian bawah hanya yang perlu tindakan (revisi, unduh SK).
  const none = () => '';
  const VIEWS = {
    'Belum pilih bidang atau masih draf': none,
    'Menunggu plotting atau ACC': none,
    'Perlu revisi': (st, sub) => UI.card('Perbaiki judul', `${UI.field('Judul', UI.area('f-judul', sub.judul, 2))}${UI.field('Deskripsi', UI.area('f-desk', sub.deskripsi, 3))}
      <p class="q">Kirim revisi?</p>${UI.choices('M_REV_CONF', [{ label: 'Batal', act: 'go', data: { to: 'M_DASH' }, cls: 'ghost', confirm: 'Yakin batal? Isian yang belum disimpan akan hilang.' }, { label: 'Ya', act: 'mRevisi', cls: 'primary', text: 'Ya, kirim revisi' }])}`),
    'Ditolak atau dibatalkan': none,
    'Judul disetujui, SK diproses': none,
    // SK terbit = tahap terakhir: tanda Selesai di kepala kartu; SK terbaru disorot dan berkilau sekali saat layar dibuka.
    'SK terbit': (st, sub) => `<section class="card sk-card"><div class="card-head"><h3>SK pembimbing</h3><span class="tag ok done-tag">${window.ICON('check', 14)} Selesai</span></div>
      <p class="sk-done">Semua tahap pengajuan sudah selesai. Simpan SK terbaru untuk keperluan bimbingan.</p><ul class="sk">${sub.sk.slice().reverse().map((k) => `<li${k.versi === sub.sk.length ? ' class="latest"' : ''}><span>${window.ICON('file', 18)}<span><b>${UI.h(k.nomor)}</b><small>Versi ${k.versi}${k.versi < sub.sk.length ? ' (lama)' : ' · terbaru'} · ${UI.h(k.judul)}</small></span></span>${UI.btn('Unduh PDF', 'mPdf', { cls: 'small' + (k.versi === sub.sk.length ? ' primary' : ''), data: { sub: sub.id, i: k.versi - 1 } })}</li>`).join('')}</ul></section>`,
  };
  S.M_STATUS = (st, s) => {
    const { label, sub } = C.statusOf(st, s);
    const u = C.user(st, s.userId);
    const at = sub ? UI.TAHAP_IDX[sub.stage] : 0;
    const rincian = sub ? UI.card('Rincian pengajuan', UI.kv([['Status', `<span class="tag ${sub.stage === C.STAGE.TERBIT ? 'ok' : 'info'}">${UI.h(UI.stageText[sub.stage])}${sub.stage === C.STAGE.TERBIT ? ' · Selesai' : ''}</span> <small class="kv-sub">tahap ${Math.min(at, UI.TAHAP.length)} dari ${UI.TAHAP.length}</small>`],
      ['Bidang', UI.h(C.bidang(st, sub.bidangId).name)], ['Judul', UI.h(sub.judul || 'Belum diajukan')]]) + UI.people(st, sub))
      : UI.card('Rincian pengajuan', UI.empty('Belum ada pengajuan aktif. Mulai dari menu Pilih bidang.'));
    // Ringkasan tahap ada di dashboard; layar ini khusus rincian, riwayat, dan tindakan (revisi, unduh SK).
    return {
      title: 'Status pengajuan',
      body: `<div class="grid-2"><div><div data-branch="${UI.h(label)}">${VIEWS[label](st, sub)}</div>${rincian}</div>
          <div>${UI.card('Riwayat', sub ? UI.timeline(sub) : UI.empty('Riwayat muncul setelah Anda memilih bidang.'))}${UI.card('Notifikasi', UI.notifs(st, u.id, 6))}</div></div>`,
    };
  };
  A.mRevisi = () => { C.reviseJudul(App.state, ses(), { judul: UI.val('f-judul'), deskripsi: UI.val('f-desk') }); UI.toast('Revisi dikirim ke P1.'); App.go('M_STATUS'); };
  A.mPdf = (d) => window.SKPDF(App.state, C.sub(App.state, d.sub), Number(d.i));
})();
