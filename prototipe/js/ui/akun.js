/* Layar Admin "Kelola akun" (flowchart A_USERS sampai S_SAVE_USERS): semua akun dalam kartu 3 kolom dengan cari dan saring,
   aksi per akun (ubah, nonaktifkan/aktifkan, reset kata sandi), dan kotak akun yang butuh bantuan kata sandi.
   Akun tidak dihapus permanen: riwayat pengajuan, pesan, dan SK tetap merujuk ke akun itu, jadi cukup dinonaktifkan. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;
  const HELP_TEXT = { kode: 'Minta kode atur ulang lewat email', bantuan: 'Minta bantuan admin', kunci: 'Terkunci 15 menit karena 5 kali salah sandi' };

  S.A_USERS = (st, s, p) => (p.form ? userForm(st, p) : {
    title: 'Kelola akun', back: 'A_DASH',
    body: `${helpCard(st)}
      <div class="list-head">${UI.filterBar('akun-list', 'Cari nama, NIM, atau email', [
        { key: 'prodi', label: 'Prodi', all: 'Semua prodi', options: st.prodi.map((x) => [x.id, x.name]) },
        { key: 'peran', label: 'Peran', all: 'Semua peran', options: Object.entries(C.ROLES) },
        { key: 'status', label: 'Status', all: 'Semua status', options: [['aktif', 'Aktif'], ['nonaktif', 'Nonaktif']] }], st.users.length)}
        ${UI.btn('Tambah akun', 'go', { edge: 'A_USERS_ACT|Tambah akun', cls: 'primary', data: { to: 'A_USERS', form: 1 } })}</div>
      <div class="acc-grid" id="akun-list">${st.users.map((u) => card(st, u)).join('')}</div>${UI.filterNone()}`,
  });

  /** Kartu satu akun. Tombol nonaktifkan disembunyikan untuk akun admin yang sedang dipakai. */
  function card(st, u) {
    const prodi = u.prodiId ? C.prodi(st, u.prodiId) : null;
    const q = [u.name, u.nomor, u.email, u.emailPribadi].join(' ').toLowerCase();
    const self = u.id === App.session.userId;
    return `<article class="acc-card${u.active ? '' : ' off'}" data-q="${UI.h(q)}" data-f-prodi="${u.prodiId || ''}" data-f-peran="${u.roles.join(' ')}" data-f-status="${u.active ? 'aktif' : 'nonaktif'}">
      <div class="acc-top">${UI.avatarP(st, u, 44)}<div><b>${UI.h(u.name)}</b><small>${UI.h(u.nomor)}${u.roles.includes('mahasiswa') ? ' · ' + UI.h(UI.mhsInfo(st, u)) : prodi ? ' · ' + UI.h(prodi.name) : ''}</small></div>
        <span class="tag ${u.active ? 'ok' : 'muted'}">${u.active ? 'Aktif' : 'Nonaktif'}</span></div>
      <p class="acc-mail">${UI.h(u.email)}</p>
      <div class="acc-roles">${u.roles.map((r) => `<span class="tag info">${UI.h(C.ROLES[r])}</span>`).join('')}</div>
      <div class="acc-act">${UI.btn('Ubah', 'go', { edge: 'A_USERS_ACT|Ubah', cls: 'small', data: { to: 'A_USERS', form: 1, edit: u.id } })}
        ${UI.btn('Reset sandi', 'aUserQuick', { edge: 'A_USERS_ACT|Reset kata sandi', cls: 'small ghost', data: { user: u.id, op: 'reset' } })}
        ${self ? '' : UI.btn(u.active ? 'Nonaktifkan' : 'Aktifkan', 'aUserQuick', { edge: 'A_USERS_ACT|Nonaktifkan atau aktifkan', cls: 'small ghost' + (u.active ? ' danger-text' : ''), data: { user: u.id, op: 'aktif' } })}</div></article>`;
  }

  /** Kotak "Butuh bantuan kata sandi": siapa, jenis permintaan, kapan; admin bisa reset atau menandai selesai. */
  function helpCard(st) {
    const list = C.pwHelpList(st);
    if (!list.length) return '';
    return `<section class="card help-card"><div class="card-head"><h3>Butuh bantuan kata sandi <span class="tag warn">${list.length}</span></h3></div>
      <ul class="feed">${list.map((h) => {
        const u = h.userId && C.user(st, h.userId);
        const reset = u ? UI.btn('Reset sandi', 'aUserQuick', { edge: 'A_USERS_ACT|Reset kata sandi', cls: 'small primary', data: { user: u.id, op: 'reset' } }) : '';
        const done = h.kind === 'kunci' ? '' : UI.btn('Selesai', 'aHelpDone', { cls: 'small ghost', data: { id: h.id }, confirm: 'Yakin tandai permintaan ini selesai?' });
        return `<li>${u ? UI.avatarP(st, u, 40) : `<span class="avatar-empty">${window.ICON('user', 18)}</span>`}<div><b>${UI.h(u ? u.name : 'Email tidak dikenal')}</b><span>${UI.h(HELP_TEXT[h.kind])}</span><small>${UI.h(h.ident)} · ${UI.ago(h.at)}</small></div><div class="row">${reset}${done}</div></li>`;
      }).join('')}</ul></section>`;
  }
  A.aHelpDone = (d) => { C.resolveHelp(App.state, ses(), d.id); App.save(); UI.toast('Permintaan ditandai selesai.'); App.render(); };

  /** Nonaktifkan/aktifkan atau reset sandi langsung dari kartu; selalu ditanya dulu (A_USERS_CONF). */
  A.aUserQuick = (d) => {
    const u = C.user(App.state, d.user);
    const q = d.op === 'reset' ? 'Yakin reset kata sandi ' + u.name + '? Kata sandi sementara dibuat dan wajib diganti saat login.'
      : (u.active ? 'Yakin nonaktifkan akun ' + u.name + '? Pemilik tidak bisa masuk sampai diaktifkan lagi.' : 'Yakin aktifkan lagi akun ' + u.name + '?');
    UI.modal('A_USERS_CONF', q, [{ label: 'Tidak', act: 'go', data: { to: 'A_USERS' }, cls: 'ghost' }, { label: 'Ya', act: 'aUserQuickYa', data: d, cls: d.op === 'reset' ? 'primary' : 'danger', text: 'Ya, lanjutkan' }]);
  };
  A.aUserQuickYa = (d) => {
    const u = C.user(App.state, d.user);
    const data = { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, active: d.op === 'aktif' ? !u.active : u.active, resetPassword: d.op === 'reset' };
    done(C.saveUser(App.state, ses(), data, u.id), d.op === 'aktif' ? (data.active ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.') : null);
  };

  /** Form tambah/ubah akun (A_USER_FORM). Batal dan simpan lewat A_USERS_CONF. */
  function userForm(st, p) {
    const u = p.edit ? C.user(st, p.edit) : null;
    const roleBox = Object.entries(C.ROLES).map(([k, v]) => `<label class="chk"><input type="checkbox" name="roles" value="${k}" ${u && u.roles.includes(k) ? 'checked' : ''}> ${UI.h(v)}</label>`).join('');
    return {
      title: u ? 'Ubah akun' : 'Tambah akun', back: 'A_USERS',
      body: `<section class="card"><div class="form-grid">${UI.field('Nomor induk', UI.input('f-nomor', u ? u.nomor : ''))}${UI.field('Nama', UI.input('f-nama', u ? u.name : ''))}
          ${UI.field('Email kampus', UI.input('f-email', u ? u.email : '', 'email'))}${UI.field('Prodi', UI.select('f-prodi', [['', 'Tanpa prodi (khusus Admin)']].concat(st.prodi.map((x) => [x.id, x.name])), u ? u.prodiId || '' : ''))}
          ${UI.field('Angkatan (khusus mahasiswa)', UI.input('f-angkatan', u && u.angkatan ? u.angkatan : '', 'number', 'min="2000" placeholder="2024"'), 'Semester dihitung otomatis dari angkatan.')}${UI.field('Kelas (khusus mahasiswa)', UI.input('f-kelas', u && u.kelas ? u.kelas : '', 'text', 'placeholder="A"'))}</div>
        <div class="field"><span>Peran (boleh lebih dari satu)</span><div class="chks">${roleBox}</div></div>
        <label class="chk"><input type="checkbox" id="f-aktif" ${!u || u.active ? 'checked' : ''}> Akun aktif</label>
        ${u ? '' : UI.note('Akun baru mendapat kata sandi sementara yang wajib diganti saat login pertama.', 'info')}
        <p class="q">Simpan perubahan?</p>${UI.choices('A_USERS_CONF', [{ label: 'Tidak', act: 'go', data: { to: 'A_USERS' }, cls: 'ghost', confirm: 'Yakin batal? Isian yang belum disimpan akan hilang.' }, { label: 'Ya', act: 'aUserSave', data: { edit: p.edit || '' }, cls: 'primary', text: 'Ya, simpan' }])}</section>`,
    };
  }
  A.aUserSave = (d) => {
    const r = C.saveUser(App.state, ses(), { nomor: UI.val('f-nomor'), name: UI.val('f-nama'), email: UI.val('f-email'), prodiId: UI.val('f-prodi'),
      roles: UI.checked('roles'), active: document.getElementById('f-aktif').checked, angkatan: UI.val('f-angkatan'), kelas: UI.val('f-kelas') }, d.edit || null);
    done(r, 'Akun disimpan.');
  };
  /** Kembali ke daftar; kata sandi sementara ditampilkan di dialog (bukan toast 3 detik) agar sempat dicatat admin. */
  function done(r, msg) {
    App.save(); App.go('A_USERS');
    if (!r.temp) return UI.toast(msg || 'Akun disimpan.');
    UI.modal(null, 'Kata sandi sementara ' + r.user.name + ' (' + r.user.nomor + '): ' + r.temp + '. Berikan ke pemilik akun; wajib diganti saat login.',
      [{ label: 'Selesai', act: 'close', cls: 'primary' }]);
  }
})();
