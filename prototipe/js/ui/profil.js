/* Halaman Pengaturan (semua peran): foto, data akun, keamanan, tampilan, bantuan, keluar.
   Pola pengaturan: dikelompokkan, nilai saat ini terlihat, aksi berbahaya paling bawah.
   Bukan bagian flowchart, jadi tombolnya tanpa data-edge. Foto disimpan sebagai dataURL 256 px di data pengguna. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, S = UI.screens, A = UI.acts;
  const FOTO_PX = 256;
  const MAX_MB = 5;
  const PREF = { calm: 'judul-v3-calm', mini: 'judul-v3-mini' };

  const row = (label, value) => `<div class="set-row"><span>${UI.h(label)}</span><b>${UI.h(value)}</b></div>`;
  const toggle = (id, label, hint, on) => `<label class="set-row" for="${id}"><span>${UI.h(label)}<small>${UI.h(hint)}</small></span>
    <span class="switch"><input type="checkbox" id="${id}" role="switch"${on ? ' checked' : ''}><i></i></span></label>`;
  const group = (title, body) => `<section class="set-group"><h3>${UI.h(title)}</h3><div class="set-list">${body}</div></section>`;

  /** Form kontak milik sendiri; simpan dan batal sama-sama meminta konfirmasi. */
  const kontakForm = (u) => `<div class="set-form">
      ${UI.field('Nomor HP', UI.input('f-hp', u.hp || '', 'tel', 'autocomplete="tel" inputmode="tel" placeholder="081234567890"'), 'Dipakai prodi atau pembimbing bila perlu menghubungi.')}
      <div class="choices">${UI.btn('Batal', 'go', { cls: 'ghost', data: { to: 'PROFIL' }, confirm: 'Yakin batal? Perubahan kontak tidak disimpan.' })}${UI.btn('Simpan', 'pfKontak', { cls: 'primary', confirm: 'Yakin simpan nomor HP?' })}</div></div>`;
  /** Email pribadi: kirim kode ke email baru, email baru dipakai setelah kode benar. Bisa dipakai untuk lupa sandi. */
  const emailForm = (u, p) => `<div class="set-form">${p.emailTo
    ? `<p class="set-hint">Kode 6 digit dikirim ke <b>${UI.h(p.emailTo)}</b>. Berlaku 10 menit.</p>
      ${UI.field('Kode verifikasi', UI.otp('f-kode'))}
      <div class="choices">${UI.resendBtn('pfEmailCode', { cls: 'ghost', data: { mail: p.emailTo } })}${UI.btn('Verifikasi', 'pfEmailVerify', { cls: 'primary otp-submit', disabled: true, confirm: 'Yakin pakai ' + p.emailTo + ' sebagai email pribadi?' })}</div>${UI.mailSim({ to: p.emailTo, subject: 'Kode verifikasi email pribadi: ' + p.kode, name: UI.firstName(u), code: p.kode,
      intro: 'Anda menautkan email ini ke akun Ruang Judul ' + u.nomor + '. Masukkan kode ini untuk memverifikasi:',
      outro: 'Bukan Anda yang meminta? Abaikan email ini; email ini tidak akan ditautkan.' })}`
    : `${UI.field('Email pribadi', UI.input('f-emailp', u.emailPribadi || '', 'email', 'autocomplete="email" placeholder="nama@gmail.com"'), 'Kami kirim kode verifikasi. Setelah terverifikasi, email ini bisa dipakai saat lupa kata sandi.')}
      <div class="choices">${u.emailPribadi ? UI.btn('Hapus email', 'pfEmailDel', { cls: 'ghost danger-text', confirm: 'Yakin hapus email pribadi?' }) : ''}${UI.btn('Batal', 'go', { cls: 'ghost', data: { to: 'PROFIL' } })}${UI.btn('Kirim kode', 'pfEmailCode', { cls: 'primary' })}</div>`}</div>`;

  S.PROFIL = (st, s, p) => {
    const u = C.user(st, s.userId);
    const prodi = u.prodiId ? C.prodi(st, u.prodiId).name : 'Semua prodi';
    const pwForm = p.pw ? `<div class="set-form">
        ${UI.field('Kata sandi baru', UI.pw('f-pw1', 'Minimal ' + C.MIN_SANDI + ' karakter', 'new-password'))}
        ${UI.field('Ulangi kata sandi baru', UI.pw('f-pw2', 'Ketik ulang kata sandi', 'new-password'))}
        <div class="choices">${UI.btn('Batal', 'go', { cls: 'ghost', data: { to: 'PROFIL' } })}${UI.btn('Simpan', 'pfPw', { cls: 'primary', confirm: 'Yakin ganti kata sandi?' })}</div></div>` : '';
    return {
      title: 'Pengaturan', back: window.NAV[s.role].home,
      body: `<div class="settings">
        <section class="glass-card set-head">${window.AVATAR(u, 80)}<div>
          <h2>${UI.h(u.name)}</h2><p>${UI.h(u.roles.map((r) => C.ROLES[r]).join(' · '))}</p>
          <div class="photo-actions"><label class="btn small file-btn">${window.ICON('camera', 16)} ${u.photo ? 'Ganti foto' : 'Unggah foto'}<input type="file" id="f-foto" accept="image/png,image/jpeg,image/webp"></label>
            ${u.photo ? UI.btn('Hapus foto', 'pfDelPhoto', { cls: 'small danger' }) : ''}${UI.tip('JPG, PNG, atau WebP maks ' + MAX_MB + ' MB. Dipotong persegi, disimpan di browser ini saja.')}</div></div></section>
        ${group('Data kampus', row('Nomor induk', u.nomor) + row('Nama', u.name) + row('Prodi', prodi) + (u.angkatan ? row('Angkatan', String(u.angkatan)) : '') + (u.kelas ? row('Kelas', u.kelas) : '') + (C.semester(u) ? row('Semester', String(C.semester(u))) : '') + row('Email kampus', u.email) + row('Peran aktif', C.ROLES[s.role])
          + `<p class="set-note">Data kampus diubah oleh admin. Ada yang salah? <button type="button" class="btn link" data-act="go" data-to="PESAN">Kirim pesan ke admin</button></p>`)}
        ${group('Kontak' + (C.profileIncomplete(u) ? ' (belum lengkap)' : ''), p.kontak ? kontakForm(u) : p.email ? emailForm(u, p)
          : `<button type="button" class="set-row" data-act="go" data-to="PROFIL" data-kontak="1"><span>Nomor HP<small>${UI.h(u.hp || 'Belum diisi')}</small></span>${window.ICON('chevron', 18)}</button>
            <button type="button" class="set-row" data-act="go" data-to="PROFIL" data-email="1"><span>Email pribadi<small>${u.emailPribadi ? UI.h(u.emailPribadi) + ' · terverifikasi' : 'Belum diisi · untuk lupa kata sandi'}</small></span>${window.ICON('chevron', 18)}</button>`)}
        ${group('Keamanan', `<button type="button" class="set-row" data-act="go" data-to="PROFIL" data-pw="1"${p.pw ? ' hidden' : ''}><span>Kata sandi<small>Ubah kata sandi akun</small></span>${window.ICON('chevron', 18)}</button>${pwForm}`)}
        ${group('Notifikasi', toggle('f-notif', 'Notifikasi perangkat', UI.devNotifHint ? UI.devNotifHint() : '', UI.devNotifOn ? UI.devNotifOn() : false))}
        ${group('Tampilan', toggle('f-calm', 'Kurangi animasi', 'Matikan efek gerak', document.body.classList.contains('calm'))
          + toggle('f-mini', 'Sidebar ringkas', 'Hanya ikon di laptop', document.body.classList.contains('nav-mini')))}
        ${group('Lainnya', `<button type="button" class="set-row" data-act="go" data-to="BANTUAN"><span>Bantuan<small>FAQ dan kontak</small></span>${window.ICON('chevron', 18)}</button>`)}
        ${UI.btn('Keluar', 'logout', { cls: 'danger logout-btn', confirm: 'Yakin keluar dari aplikasi?' })}
      </div>`,
    };
  };

  /** Simpan preferensi tampilan di browser dan terapkan langsung. */
  function setPref(key, cls, on) {
    document.body.classList.toggle(cls, on);
    try { localStorage.setItem(PREF[key], on ? '1' : ''); } catch (e) { /* penyimpanan penuh: tetap berlaku sampai muat ulang */ }
  }
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'f-calm') setPref('calm', 'calm', ev.target.checked);
    if (ev.target.id === 'f-mini') setPref('mini', 'nav-mini', ev.target.checked);
  });

  A.pfPw = () => {
    C.changePassword(App.state, App.session.userId, UI.val('f-pw1'), UI.val('f-pw2'));
    App.save(); UI.toast('Kata sandi diperbarui.'); App.go('PROFIL');
  };
  A.pfKontak = () => {
    C.saveContact(App.state, App.session, { hp: UI.val('f-hp') });
    App.save(); UI.toast('Nomor HP disimpan.'); App.go('PROFIL');
  };
  A.pfEmailCode = (d) => {
    const mail = d.mail || UI.val('f-emailp');
    const kode = C.sendEmailCode(App.state, App.session, mail);
    App._sentAt = Date.now(); App.save(); if (d.mail) UI.toast('Kode baru dikirim.');
    App.go('PROFIL', { email: 1, emailTo: mail.trim(), kode }, !!d.mail);
  };
  A.pfEmailVerify = () => { C.verifyEmail(App.state, App.session, UI.val('f-kode')); App.save(); UI.toast('Email pribadi terverifikasi.'); App.go('PROFIL'); };
  A.pfEmailDel = () => { C.saveContact(App.state, App.session, { hp: C.user(App.state, App.session.userId).hp, hapusEmail: true }); App.save(); UI.toast('Email pribadi dihapus.'); App.go('PROFIL'); };
  A.pfDelPhoto = () => UI.modal(null, 'Hapus foto profil? Avatar kembali ke inisial nama.', [
    { label: 'Batal', act: 'close', cls: 'ghost' }, { label: 'Hapus', act: 'pfDelYes', cls: 'danger', text: 'Hapus foto' }]);
  A.pfDelYes = () => { delete C.user(App.state, App.session.userId).photo; App.save(); UI.closeModal(); UI.toast('Foto profil dihapus.'); App.render(); };

  /** Potong tengah gambar jadi persegi FOTO_PX lalu simpan. Input: File dari <input type=file>. */
  function savePhoto(file) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return UI.toast('Format foto harus JPG, PNG, atau WebP.', 'err');
    if (file.size > MAX_MB * 1024 * 1024) return UI.toast('Ukuran foto maksimal ' + MAX_MB + ' MB.', 'err');
    const img = new Image();
    const stop = UI.busy('Menyiapkan foto…');
    img.onload = () => {
      stop();
      const side = Math.min(img.width, img.height);
      const cv = document.createElement('canvas'); cv.width = cv.height = FOTO_PX;
      cv.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, FOTO_PX, FOTO_PX);
      URL.revokeObjectURL(img.src);
      App._photo = cv.toDataURL('image/jpeg', 0.85);
      // Tanya dulu dengan pratinjau, foto baru disimpan setelah pengguna menjawab Ya.
      UI.modal(null, 'Pakai foto ini sebagai foto profil?', [{ label: 'Batal', act: 'pfPhotoNo', cls: 'ghost' }, { label: 'Simpan', act: 'pfPhotoYes', cls: 'primary', text: 'Ya, pakai foto ini' }]);
      document.querySelector('#modal .sheet').insertAdjacentHTML('afterbegin', `<img class="photo-preview" src="${App._photo}" alt="Pratinjau foto profil" width="120" height="120">`);
    };
    img.onerror = () => { stop(); UI.toast('Gambar tidak bisa dibaca. Coba file lain.', 'err'); };
    img.src = URL.createObjectURL(file);
  }
  A.pfPhotoYes = () => { C.user(App.state, App.session.userId).photo = App._photo; App._photo = null; App.save(); UI.closeModal(); UI.toast('Foto profil diperbarui.'); App.render(); };
  A.pfPhotoNo = () => { App._photo = null; UI.closeModal(); App.render(); };
  document.addEventListener('change', (ev) => { if (ev.target.id === 'f-foto' && ev.target.files[0]) savePhoto(ev.target.files[0]); });
})();
