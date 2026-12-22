/* Layar Dosen Pembimbing: antrean ACC P1, review, revisi, bimbingan, usul perubahan judul. Halaman 5 dan 9 flowchart.
   Juga berisi pembuat PDF SK (dipakai mahasiswa) dan detail pengajuan bersama. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;

  /** Ringkasan pengajuan untuk layar review dosen/prodi. */
  UI.subDetail = (st, sub) => UI.kv([
    ['Mahasiswa', UI.h(C.name(st, sub.mhsId) + ' (' + C.user(st, sub.mhsId).nomor + ')')], ['Bidang', UI.h(C.bidang(st, sub.bidangId).name)],
    ['Judul', `<b>${UI.h(sub.judul || '-')}</b>`], ['Deskripsi', UI.h(sub.deskripsi || '-')], ['Draf proposal', UI.h(sub.file || 'tidak ada')],
    ['P1', UI.h(C.name(st, sub.p1))], sub.p2 ? ['P2', UI.h(C.name(st, sub.p2))] : null,
    sub.revisions.length ? ['Versi sebelumnya', UI.h(sub.revisions.map((r) => 'v' + r.versi + ': ' + r.judul).join(' | '))] : null,
  ]);
  UI.queueList = (subs, st, node, act) => subs.length ? `<ul class="list">${subs.map((s) => `<li><div><b>${UI.h(C.name(st, s.mhsId))}</b><span>${UI.h(s.judul || C.bidang(st, s.bidangId).name)}</span><small>${UI.h(UI.stageText[s.stage])} · ${UI.date(s.updatedAt)}</small></div>${UI.btn('Buka', act, { edge: node + '|Buka', cls: 'small primary', data: { sub: s.id } })}</li>`).join('')}</ul>` : UI.empty('Antrean kosong.');

  S.D_QUEUE = (st, s) => ({
    title: 'Judul menunggu ACC saya',
    body: `${UI.queueList(C.queueP1(st, s), st, 'D_QUEUE_ACT', 'dOpen')}${UI.choices('D_QUEUE_ACT', [{ label: 'Kembali', act: 'go', data: { to: 'D_DASH' }, cls: 'ghost' }])}`,
  });
  A.dOpen = (d) => App.go('D_REVIEW', { sub: d.sub });

  S.D_REVIEW = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    return {
      title: 'Periksa judul',
      body: `${UI.subDetail(st, sub)}${UI.jaccard(C.similarity(st, sub.prodiId, sub.judul, sub.id, false))}
        ${UI.choices('D_DEC', [{ label: 'Kembali', act: 'go', data: { to: 'D_QUEUE' }, cls: 'ghost' }, { label: 'Minta revisi', act: 'go', data: { to: 'D_NOTE', sub: sub.id }, cls: 'ghost' },
          { label: 'Setujui judul', act: 'dAcc', data: { sub: sub.id }, cls: 'primary' }])}`,
    };
  };
  S.D_NOTE = (st, s, p) => ({
    title: 'Catatan revisi',
    body: `${UI.field('Bagian yang harus diperbaiki', UI.area('f-note', '', 4))}<p class="q">Yakin minta revisi?</p>
      ${UI.choices('D_CONF_REV', [{ label: 'Tidak', act: 'go', data: { to: 'D_REVIEW', sub: p.sub }, cls: 'ghost' }, { label: 'Ya', act: 'dRevYa', data: { sub: p.sub }, cls: 'primary', text: 'Ya, minta revisi' }])}`,
  });
  A.dRevYa = (d) => { C.p1Revise(App.state, ses(), d.sub, UI.val('f-note')); UI.toast('Revisi diminta. Mahasiswa diberi tahu.'); App.go('D_QUEUE'); };
  A.dAcc = (d) => App.go('D_ACC', { sub: d.sub });
  /** Form ACC: checklist pemeriksaan wajib dan catatan untuk mahasiswa, agar ACC tidak diberikan asal-asalan. */
  S.D_ACC = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    const sim = C.similarity(st, sub.prodiId, sub.judul, sub.id, false);
    return {
      title: 'Setujui judul', back: 'D_REVIEW',
      body: `${UI.card('Judul yang disetujui', `<p class="acc-title">${UI.h(sub.judul)}</p><p class="acc-meta">${UI.h(C.name(st, sub.mhsId))} · ${UI.h(C.bidang(st, sub.bidangId).name)} · kemiripan tertinggi ${sim.score}% (ambang ${sim.threshold}%)</p>`)}
        <section class="card"><h3>Checklist pemeriksaan</h3><p class="acc-hint">Semua poin wajib dicentang sebelum menyetujui.</p>
          <div class="chks col">${C.ACC_CHECKS.map((t, i) => `<label class="chk acc-chk"><input type="checkbox" name="acc" value="${i}"> ${UI.h(t)}</label>`).join('')}</div>
          ${UI.field('Catatan untuk mahasiswa', UI.area('f-accnote', '', 3), 'Wajib. Contoh: hal yang perlu dijaga saat menyusun proposal.')}
          <p class="q">Yakin setujui judul?</p>${UI.choices('D_CONF_ACC', [{ label: 'Tidak', act: 'go', data: { to: 'D_REVIEW', sub: sub.id }, cls: 'ghost' }, { label: 'Ya', act: 'dAccYa', data: { sub: sub.id }, cls: 'primary', text: 'Ya, setujui' }])}</section>`,
    };
  };
  A.dAccYa = (d) => {
    const checks = C.ACC_CHECKS.map((_, i) => !!document.querySelector(`input[name="acc"][value="${i}"]:checked`));
    const r = C.p1Approve(App.state, ses(), d.sub, { checks, note: UI.val('f-accnote') });
    UI.toast(r.next === 'plot' ? 'Judul di-ACC. Masuk antrean plotting P2 prodi.' : 'Judul di-ACC. Masuk antrean ACC judul prodi.');
    App.go('D_QUEUE');
  };

  S.D_LIST = (st, s) => ({
    title: 'Mahasiswa bimbingan',
    body: `${C.bimbingan(st, s).map((x) => UI.card(C.name(st, x.mhsId), UI.kv([['Peran saya', x.p1 === s.userId ? 'P1' : 'P2'], ['Judul', UI.h(x.judul || '-')], ['Status', UI.h(UI.stageText[x.stage])]]))).join('') || UI.empty('Belum ada mahasiswa bimbingan.')}
      ${UI.btn('Kembali ke dashboard', 'go', { cls: 'ghost', data: { to: 'D_DASH' } })}`,
  });

  // Usul perubahan judul
  S.D_CHANGE_LIST = (st, s) => {
    const list = C.changeCandidates(st, s);
    return {
      title: 'Usul perubahan judul',
      body: list.length ? `<p>Pilih mahasiswa bimbingan yang judulnya sudah disetujui prodi.</p><ul class="list">${list.map((x) => `<li><div><b>${UI.h(C.name(st, x.mhsId))}</b><span>${UI.h(x.judul)}</span></div>${UI.btn('Pilih', 'go', { cls: 'small primary', data: { to: 'D_CHANGE', sub: x.id } })}</li>`).join('')}</ul>`
        : UI.empty('Tidak ada mahasiswa yang bisa diusulkan.') + UI.btn('Kembali ke dashboard', 'go', { cls: 'ghost', data: { to: 'D_DASH' } }),
    };
  };
  S.D_CHANGE = (st, s, p) => {
    const sub = C.sub(st, p.sub);
    return {
      title: 'Judul baru',
      body: `${UI.kv([['Mahasiswa', UI.h(C.name(st, sub.mhsId))], ['Judul lama', UI.h(sub.judul)], ['Bidang', UI.h(C.bidang(st, sub.bidangId).name) + ' (tetap)']])}
        ${UI.field('Judul baru', UI.area('f-judul', p.judul || '', 2))}${UI.field('Alasan perubahan', UI.area('f-alasan', p.alasan || '', 3))}
        ${p.sim ? UI.jaccard(p.sim) : ''}
        ${UI.choices('D_CH_ACT', [{ label: 'Batal', act: 'go', data: { to: 'D_DASH' }, cls: 'ghost', confirm: 'Yakin batal? Isian yang belum disimpan akan hilang.' }, { label: 'Cek kemiripan', act: 'dChCek', data: { sub: sub.id }, cls: 'ghost' }, { label: 'Kirim', act: 'dChKirim', data: { sub: sub.id }, cls: 'primary' }])}`,
    };
  };
  const chForm = () => ({ judul: UI.val('f-judul'), alasan: UI.val('f-alasan') });
  A.dChCek = (d) => { const f = chForm(); App.go('D_CHANGE', Object.assign({ sub: d.sub, sim: C.checkChange(App.state, ses(), d.sub, f.judul) }, f)); };
  A.dChKirim = (d) => { App._form = chForm(); UI.modal('D_CHANGE_CONF', 'Kirim usulan perubahan judul ke prodi?', [{ label: 'Tidak', act: 'close', cls: 'ghost' }, { label: 'Ya', act: 'dChYa', data: { sub: d.sub }, cls: 'primary' }]); };
  A.dChYa = (d) => { C.proposeChange(App.state, ses(), d.sub, App._form.judul, App._form.alasan); UI.toast('Usulan dikirim ke prodi.'); App.go('D_DASH'); };

  /** PDF SK simulasi dengan jsPDF. */
  window.SKPDF = (st, sub, i) => {
    const k = sub.sk[i]; const doc = new window.jspdf.jsPDF();
    const line = (t, y, size = 11, bold) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.text(t, 20, y, { maxWidth: 170 }); };
    line('INSTITUT SIMULASI AKADEMIKA - PROGRAM STUDI ' + C.prodi(st, sub.prodiId).name.toUpperCase(), 20, 10, true);
    line('SURAT KEPUTUSAN PENETAPAN DOSEN PEMBIMBING SKRIPSI', 34, 13, true);
    line('Nomor: ' + k.nomor + '   Versi: ' + k.versi, 42);
    [['Nama mahasiswa', C.name(st, sub.mhsId)], ['NIM', C.user(st, sub.mhsId).nomor], ['Bidang', C.bidang(st, sub.bidangId).name], ['Judul', k.judul],
      ['Pembimbing 1', C.name(st, sub.p1)], ['Pembimbing 2', C.name(st, sub.p2)], ['Tanggal', new Date(k.at).toLocaleDateString('id-ID')]]
      .forEach(([a, b], n) => line(a + ' : ' + b, 58 + n * 10));
    line('SIMULASI AKADEMIK - BUKAN DOKUMEN RESMI', 140, 12, true);
    doc.save('SK-' + k.nomor.replace(/\//g, '-') + '-v' + k.versi + '.pdf');
  };
})();
