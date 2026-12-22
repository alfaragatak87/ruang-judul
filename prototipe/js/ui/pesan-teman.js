/* Bagian pertemanan di daftar obrolan (khusus mahasiswa): permintaan masuk (terima/tolak) di atas daftar,
   dan di chip Kontak: tambah teman lewat NIM, hasil pencarian, serta permintaan yang sudah dikirim.
   Aturannya di core/teman.js. Kirim, batal, dan tolak selalu ditanya dulu. Bukan bagian flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, A = UI.acts;
  const sub = (st, u) => UI.h(u.nomor + ' · ' + UI.mhsInfo(st, u));
  const card = (st, u, actions, note) => `<li class="fr-row">${UI.avatarP(st, u, 44)}<div class="fr-body"><b>${UI.h(u.name)}</b><small>${note ? UI.h(note) + ' · ' : ''}${sub(st, u)}</small></div><div class="fr-act">${actions}</div></li>`;

  /** Permintaan masuk: tampil di semua chip agar tidak terlewat. */
  UI.friendIncoming = (st, s) => {
    if (s.role !== 'mahasiswa') return '';
    const { masuk } = C.friendRequests(st, s);
    if (!masuk.length) return '';
    return `<p class="eyebrow">Permintaan pertemanan</p><ul class="fr-list">${masuk.map(({ req, user }) => card(st, user,
      UI.btn('Tolak', 'friendAnswer', { cls: 'small ghost', data: { id: req.id }, confirm: 'Yakin tolak permintaan dari ' + user.name + '?' })
      + UI.btn('Terima', 'friendAnswer', { cls: 'small primary', data: { id: req.id, ok: '1' } }), 'Ingin berteman')).join('')}</ul>`;
  };

  /** Chip Kontak (mahasiswa): kotak NIM, hasil cari, permintaan terkirim. */
  UI.friendAdd = (st, s) => {
    if (s.role !== 'mahasiswa') return '';
    const found = App._friendFind;
    const { terkirim } = C.friendRequests(st, s);
    let result = '';
    if (found) {
      const r = C.findStudent(st, s, found);
      const act = {
        baru: UI.btn('Kirim permintaan', 'friendSend', { cls: 'small primary', data: { to: r.user.id }, confirm: 'Yakin kirim permintaan pertemanan ke ' + r.user.name + '?' }),
        terkirim: UI.btn('Batalkan', 'friendCancel', { cls: 'small ghost', data: { to: r.user.id }, confirm: 'Yakin batalkan permintaan ke ' + r.user.name + '?' }),
        masuk: UI.btn('Terima', 'friendAnswer', { cls: 'small primary', data: { id: r.req && r.req.id, ok: '1' } }),
        teman: UI.btn('Kirim pesan', 'go', { cls: 'small primary', data: { to: 'PESAN_CHAT', with: r.user.id } }),
      }[r.status];
      const note = { baru: '', terkirim: 'Menunggu persetujuan', masuk: 'Meminta berteman dengan Anda', teman: 'Sudah berteman' }[r.status];
      result = `<ul class="fr-list">${card(st, r.user, act, note)}</ul>`;
    }
    return `<div class="fr-add"><label class="field"><span>Tambah teman lewat NIM</span><div class="fr-find">
        ${UI.input('f-nim', found || '', 'text', 'inputmode="numeric" autocomplete="off" placeholder="Contoh: 2401"')}${UI.btn('Cari', 'friendFind', { cls: 'small' })}</div>
        <small>Mahasiswa semua prodi. Pesan bisa dikirim setelah permintaan diterima.</small></label>${result}</div>
      ${terkirim.length ? `<p class="eyebrow">Permintaan terkirim</p><ul class="fr-list">${terkirim.map(({ user }) => card(st, user,
        UI.btn('Batalkan', 'friendCancel', { cls: 'small ghost', data: { to: user.id }, confirm: 'Yakin batalkan permintaan ke ' + user.name + '?' }), 'Menunggu')).join('')}</ul>` : ''}`;
  };

  const redraw = () => App.render();
  A.friendFind = () => {
    const nim = UI.val('f-nim').trim();
    C.findStudent(App.state, App.session, nim);   // galat (NIM tidak ada / NIM sendiri) tampil sebagai toast
    App._friendFind = nim; redraw();
  };
  A.friendSend = (d) => { C.friendRequest(App.state, App.session, d.to); App.save(); UI.toast('Permintaan pertemanan terkirim.'); redraw(); };
  A.friendCancel = (d) => { C.friendRemove(App.state, App.session, d.to); App.save(); UI.toast('Permintaan dibatalkan.'); redraw(); };
  A.friendAnswer = (d) => {
    const f = C.friendRespond(App.state, App.session, d.id, !!d.ok); App.save();
    if (!f) { UI.toast('Permintaan ditolak.'); return redraw(); }
    UI.toast('Sekarang kalian berteman.'); App.go('PESAN_CHAT', { with: f.from });
  };
  /** Info kontak (ketuk kepala obrolan): foto, nama, data kampus, status aktif; teman mahasiswa bisa dihapus. */
  A.chatInfo = (d) => {
    const st = App.state, u = C.user(st, d.with), me = App.session;
    const rows = [['Nomor induk', u.nomor], ['Peran', u.roles.map((r) => C.ROLES[r]).join(' · ')], ['Prodi', u.prodiId ? C.prodi(st, u.prodiId).name : 'Semua prodi']];
    if (u.roles.includes('mahasiswa')) rows.push(['Kelas', u.kelas || '-'], ['Semester', C.semester(u) ? String(C.semester(u)) : '-'], ['Angkatan', u.angkatan ? String(u.angkatan) : '-']);
    rows.push(['Email kampus', u.email]);
    const pres = UI.presenceText(st, u.id);
    const friend = me.role === 'mahasiswa' && u.roles.includes('mahasiswa') && C.isFriend(st, me.userId, u.id);
    const items = [{ label: 'Tutup', act: 'close', cls: 'ghost' }];
    if (friend) items.push({ label: 'Hapus teman', act: 'friendUnfriend', data: { to: u.id }, cls: 'danger' });
    UI.modal(null, u.name, items);
    // Urutan: foto, nama (judul dialog), status aktif, lalu data kampus.
    const q = document.getElementById('modal-q'); q.classList.add('ci-name');
    q.insertAdjacentHTML('beforebegin', `<div class="ci-head">${UI.avatarP(st, u, 72)}</div>`);
    q.insertAdjacentHTML('afterend', `<p class="ci-pres">${UI.h(pres || UI.mhsInfo(st, u))}</p>${UI.kv(rows.map(([k, v]) => [k, UI.h(v)]))}`);
  };
  A.friendUnfriend = (d) => UI.modal(null, 'Hapus dari teman? Riwayat pesan tetap ada, tapi kalian tidak bisa saling mengirim pesan sampai berteman lagi.', [
    { label: 'Batal', act: 'close', cls: 'ghost' }, { label: 'Hapus', act: 'friendUnfriendYes', data: d, cls: 'danger', text: 'Ya, hapus teman' }]);
  A.friendUnfriendYes = (d) => { C.friendRemove(App.state, App.session, d.to); App.save(); UI.closeModal(); UI.toast('Teman dihapus.'); App.go('PESAN'); };
  // Enter di kotak NIM langsung mencari.
  document.addEventListener('keydown', (ev) => { if (ev.target.id === 'f-nim' && ev.key === 'Enter') { ev.preventDefault(); App.run(() => A.friendFind()); } });
})();
