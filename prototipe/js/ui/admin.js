/* Layar Admin: prodi/bidang/kuota, dosen dan kuota bimbingan, pantau proses, sesi uji. Halaman 1, 11, 14 flowchart.
   Kelola akun ada di akun.js. Tombol "Kembali" cabang flowchart ada di topbar (backEdge), bukan di bawah layar. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;

  // Prodi dan bidang
  S.A_PRODI = (st) => ({
    title: 'Pilih prodi',
    body: `<ul class="list">${st.prodi.map((p) => `<li><div><b>${UI.h(p.name)}</b><span>${st.bidang.filter((b) => b.prodiId === p.id).length} bidang</span></div>${UI.btn('Buka', 'go', { cls: 'small primary', data: { to: 'A_BIDANG_LIST', prodi: p.id } })}</li>`).join('')}</ul>
      ${UI.field('Tambah prodi baru', UI.input('f-prodi-baru'))}${UI.btn('Tambah prodi', 'aProdi', { cls: 'ghost', confirm: 'Yakin tambah prodi baru ini?' })}`,
  });
  A.aProdi = () => { const p = C.addProdi(App.state, ses(), UI.val('f-prodi-baru')); UI.toast('Prodi ditambahkan.'); App.go('A_BIDANG_LIST', { prodi: p.id }); };
  S.A_BIDANG_LIST = (st, s, p) => {
    const pr = C.prodi(st, p.prodi);
    const rows = st.bidang.filter((b) => b.prodiId === pr.id);
    return {
      title: 'Bidang ' + pr.name, back: 'A_DASH', backEdge: 'A_BIDANG_ACT|Kembali',
      body: `<table class="tbl"><tr><th>Bidang</th><th>Kuota</th><th>Terpakai</th><th>Sisa</th><th></th></tr>${rows.map((b) => `<tr><td>${UI.h(b.name)}</td><td>${b.quota}</td><td>${C.bidangUsed(st, b.id)}</td><td>${C.bidangLeft(st, b.id)}</td><td>${UI.btn('Ubah', 'go', { edge: 'A_BIDANG_ACT|Ubah nama atau kuota', cls: 'small', data: { to: 'A_BIDANG_FORM', prodi: pr.id, bidang: b.id } })}${UI.btn('Hapus', 'aDelBidang', { edge: 'A_BIDANG_ACT|Hapus bidang', cls: 'small danger', data: { prodi: pr.id, bidang: b.id } })}</td></tr>`).join('')}</table>
        ${UI.choices('A_BIDANG_ACT', [{ label: 'Tambah bidang', act: 'go', data: { to: 'A_BIDANG_FORM', prodi: pr.id }, cls: 'primary' }])}`,
    };
  };
  S.A_BIDANG_FORM = (st, s, p) => {
    const b = p.bidang ? C.bidang(st, p.bidang) : null;
    const mhs = st.users.filter((u) => u.prodiId === p.prodi && u.roles.includes('mahasiswa')).length;
    const dos = st.dosen.filter((d) => d.prodiId === p.prodi).length;
    return {
      title: b ? 'Ubah bidang' : 'Tambah bidang',
      body: `${UI.field('Nama bidang', UI.input('f-nama', b ? b.name : ''))}${UI.field('Deskripsi singkat', UI.area('f-desc', b ? b.desc || '' : '', 2), 'Ditampilkan ke mahasiswa saat memilih bidang.')}${UI.field('Kuota', UI.input('f-kuota', b ? b.quota : '', 'number', 'min="1"'), 'Saran: ' + mhs + ' mahasiswa ÷ ' + dos + ' dosen = ' + (dos ? Math.ceil(mhs / dos) : '-'))}
        ${UI.choices('A_FORM_ACT', [{ label: 'Batal', act: 'go', data: { to: 'A_BIDANG_LIST', prodi: p.prodi }, cls: 'ghost', confirm: 'Yakin batal? Isian yang belum disimpan akan hilang.' }, { label: 'Simpan', confirm: 'Yakin simpan data bidang?', act: 'aBidangSave', data: { prodi: p.prodi, bidang: p.bidang || '' }, cls: 'primary' }])}`,
    };
  };
  A.aBidangSave = (d) => { C.saveBidang(App.state, ses(), d.prodi, { name: UI.val('f-nama'), desc: UI.val('f-desc'), quota: UI.val('f-kuota') }, d.bidang || null); UI.toast('Bidang disimpan.'); App.go('A_BIDANG_LIST', { prodi: d.prodi }); };
  A.aDelBidang = (d) => {
    if (C.bidangInUse(App.state, d.bidang)) return UI.toast('Tidak bisa dihapus; ubah kuota menjadi sama dengan terpakai agar tertutup.', 'warn');
    UI.modal('A_DEL_CONF', 'Yakin hapus bidang ini?', [{ label: 'Tidak', act: 'go', data: { to: 'A_BIDANG_LIST', prodi: d.prodi }, cls: 'ghost' }, { label: 'Ya', act: 'aDelYa', data: d, cls: 'danger' }]);
  };
  A.aDelYa = (d) => { C.deleteBidang(App.state, ses(), d.bidang); UI.toast('Bidang dihapus.'); App.go('A_BIDANG_LIST', { prodi: d.prodi }); };

  // Dosen
  S.A_DOSEN_LIST = (st, s, p) => {
    const pid = p.prodi || st.prodi[0].id;
    const rows = st.users.filter((u) => u.roles.includes('dosen') && u.prodiId === pid);
    return {
      title: 'Dosen dan kuota bimbingan', back: 'A_DASH', backEdge: 'A_DOSEN_ACT|Kembali',
      body: `${UI.field('Prodi', UI.select('f-dosen-prodi', st.prodi.map((x) => [x.id, x.name]), pid), 'Daftar langsung berganti saat prodi dipilih.')}
        <table class="tbl"><tr><th>Dosen</th><th>Bidang</th><th>Kuota</th><th>Terpakai</th><th></th></tr>${rows.map((u) => { const d = C.dosen(st, u.id); return `<tr><td>${UI.h(u.name)}</td><td>${d ? d.bidangIds.map((x) => UI.h(C.bidang(st, x).name)).join(', ') : '-'}</td><td>${d ? d.quota : '-'}</td><td>${C.dosenUsed(st, u.id)}</td><td>${UI.btn('Atur', 'go', { edge: 'A_DOSEN_ACT|Atur dosen', cls: 'small', data: { to: 'A_DOSEN_FORM', prodi: pid, user: u.id } })}</td></tr>`; }).join('')}</table>`,
    };
  };
  // Ganti prodi langsung menampilkan dosen prodi itu (tanpa tombol Tampilkan); riwayat Back tidak bertambah.
  document.addEventListener('change', (ev) => { if (ev.target.id === 'f-dosen-prodi') App.go('A_DOSEN_LIST', { prodi: ev.target.value }, true); });
  S.A_DOSEN_FORM = (st, s, p) => {
    const d = C.dosen(st, p.user);
    return {
      title: 'Atur dosen',
      body: `${UI.kv([['Dosen', UI.h(C.name(st, p.user))], ['Prodi', UI.h(C.prodi(st, p.prodi).name)]])}
        <div class="field"><span>Bidang (boleh lebih dari satu)</span><div class="chks">${st.bidang.filter((b) => b.prodiId === p.prodi).map((b) => `<label class="chk"><input type="checkbox" name="bid" value="${b.id}" ${d && d.bidangIds.includes(b.id) ? 'checked' : ''}> ${UI.h(b.name)}</label>`).join('')}</div></div>
        ${UI.field('Kuota bimbingan', UI.input('f-kuota', d ? d.quota : '', 'number', 'min="1"'), 'Terpakai ' + C.dosenUsed(st, p.user))}
        ${UI.choices('A_DOSEN_FORM_ACT', [{ label: 'Batal', act: 'go', data: { to: 'A_DOSEN_LIST', prodi: p.prodi }, cls: 'ghost', confirm: 'Yakin batal? Isian yang belum disimpan akan hilang.' }, { label: 'Simpan', act: 'aDosenSave', data: p, cls: 'primary', confirm: 'Yakin simpan bidang dan kuota dosen ini?' }])}`,
    };
  };
  A.aDosenSave = (d) => { C.saveDosen(App.state, ses(), { userId: d.user, prodiId: d.prodi, bidangIds: UI.checked('bid'), quota: UI.val('f-kuota') }); UI.toast('Data dosen disimpan.'); App.go('A_DOSEN_LIST', { prodi: d.prodi }); };

  // Pantau dan sesi uji
  /** Semua pengajuan dengan saringan prodi, status, dan kotak cari (nama, judul, pembimbing). */
  S.A_MONITOR = (st) => {
    const rows = st.subs.slice().reverse();
    const stages = [...new Set(rows.map((x) => x.stage))];
    return {
      title: 'Semua pengajuan', back: 'A_DASH',
      body: `${UI.filterBar('mon-list', 'Cari nama, judul, atau pembimbing', [
        { key: 'prodi', label: 'Prodi', all: 'Semua prodi', options: st.prodi.map((x) => [x.id, x.name]) },
        { key: 'status', label: 'Status', all: 'Semua status', options: stages.map((k) => [k, UI.stageText[k]]) }], rows.length)}
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mahasiswa</th><th>Prodi</th><th>Status</th><th>Judul</th><th>P1 / P2</th></tr></thead><tbody id="mon-list">${rows.map((x) => {
          const q = [C.name(st, x.mhsId), x.judul, C.name(st, x.p1), C.name(st, x.p2)].join(' ').toLowerCase();
          return `<tr data-q="${UI.h(q)}" data-f-prodi="${x.prodiId}" data-f-status="${x.stage}"><td>${UI.h(C.name(st, x.mhsId))}</td><td>${UI.h(C.prodi(st, x.prodiId).code)}</td><td><span class="tag">${UI.h(UI.stageText[x.stage])}</span></td><td>${UI.h(x.judul || '-')}</td><td>${UI.h(C.name(st, x.p1))} / ${UI.h(C.name(st, x.p2))}</td></tr>`;
        }).join('')}</tbody></table></div>${UI.filterNone()}`,
    };
  };
  /** Akun uji dalam kartu 3 kolom; satu tombol per peran yang dimiliki akun. */
  S.A_SWITCH = (st) => ({
    title: 'Uji sebagai peran lain', back: 'A_DASH',
    body: `${UI.note('Sesi uji dibuka di jendela terpisah dengan penanda MODE UJI. Sesi admin di jendela ini tetap aktif.', 'info')}
      <div class="acc-grid">${st.users.filter((u) => !u.roles.includes('admin')).map((u) => `<article class="acc-card"><div class="acc-top">${UI.avatarP(st, u, 44)}<div><b>${UI.h(u.name)}</b><small>${UI.h(u.nomor)}${u.prodiId ? ' · ' + UI.h(C.prodi(st, u.prodiId).name) : ''}</small></div></div>
        <div class="acc-act">${u.roles.map((r) => UI.btn('Uji sebagai ' + C.ROLES[r], 'aUji', { cls: 'small', data: { user: u.id, role: r } })).join('')}</div></article>`).join('')}</div>`,
  });
  A.aUji = (d) => { App.issueUji(d.user, d.role); window.open(location.pathname + '?uji=' + encodeURIComponent(d.user) + '&peran=' + encodeURIComponent(d.role), '_blank'); UI.toast('Sesi uji dibuka di jendela baru.'); App.go('A_DASH'); };
})();
