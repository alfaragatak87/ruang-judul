/* Layar login, lupa sandi (email disimulasikan), ganti sandi, pilih peran, selesai sesi. Halaman 1 flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;

  /** Kartu tunggal untuk layar autentikasi selain login: logo, lalu isi (ilustrasi, judul, form). */
  const single = (body) => `<div class="auth-card"><div class="auth-brand"><span class="logo" aria-hidden="true">RJ</span><span>Ruang Judul<small>Pengajuan judul skripsi</small></span></div>${body}</div>`;
  UI.authCard = single;
  const head = (ilus, title, sub) => `<div class="auth-head">${window.ILUS(ilus, 132)}<h1>${UI.h(title)}</h1>${sub ? `<p class="sub">${UI.h(sub)}</p>` : ''}</div>`;

  /** Kolom kata sandi dengan tombol lihat/sembunyikan (dipakai juga di Pengaturan). */
  UI.pw = (id, placeholder = '', auto = 'current-password') => `<span class="pw-wrap">${UI.input(id, '', 'password', `autocomplete="${auto}" placeholder="${UI.h(placeholder)}"`)}<button type="button" class="pw-eye" data-act="togglePw" data-for="${id}" aria-label="Tampilkan kata sandi" aria-pressed="false">${window.ICON('eye', 18)}</button></span>`;
  A.togglePw = (d, el) => {
    const inp = document.getElementById(d.for); const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password'; el.setAttribute('aria-pressed', String(show));
    el.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); el.innerHTML = window.ICON(show ? 'eyeoff' : 'eye', 18);
  };

  /** Tepi melengkung antara panel putih dan panel form (gelombang organik). */
  const WAVE = '<svg class="login-wave" viewBox="0 0 100 800" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H34C100 120 18 260 62 400C100 540 26 660 70 800H0Z"/></svg>';

  S.LOGIN = (st, ses, p) => ({
    title: 'Masuk',
    body: `<div class="login">
      <section class="login-art">${WAVE}
        <div class="login-brand"><span class="logo" aria-hidden="true">RJ</span><span>Ruang Judul<small>Pengajuan judul skripsi</small></span></div>
        <div class="login-visual"><span class="bub b1"></span><span class="bub b2"></span><span class="bub b3"></span>
          <div class="login-blob"><img src="assets/gedung.jpg" alt="Gedung kampus" width="900" height="600" fetchpriority="high"></div></div>
        <h2>Dari pilih bidang sampai SK, dalam satu alur.</h2>
        <p class="login-foot">Prototipe MPTI Kelompok 3 · data simulasi</p>
      </section>
      <section class="login-form">
        <h1>Masuk</h1><p class="sub">Pakai nomor induk atau email kampus.</p>
        ${p.msg ? UI.note(p.msg, p.kind || 'err') : ''}
        ${UI.field('Nomor induk atau email', UI.input('f-id', p.nomor || '', 'text', 'autocomplete="username" placeholder="Contoh: 2301"'))}
        ${UI.field('Kata sandi', UI.pw('f-pw', 'Kata sandi Anda'))}
        <div class="login-row"><label class="chk remember"><input type="checkbox" id="f-ingat"> Ingat saya 30 hari</label>
          ${UI.btn('Lupa kata sandi?', 'go', { edge: 'LOGIN_ACT|Lupa kata sandi', cls: 'link', data: { to: 'FORGOT' } })}</div>
        <p class="login-hint">Jangan centang Ingat saya di komputer bersama (lab, warnet).</p>
        ${UI.btn('Masuk', 'login', { edge: 'LOGIN_ACT|Masuk', cls: 'primary pill' })}
        <details class="demo"><summary>Akun demo · sandi demo1234</summary>
          <div class="demo-grid">${st.users.filter((u) => u.active).map((u) => `<button type="button" class="demo-acc" data-act="demoLogin" data-nomor="${UI.h(u.nomor)}">${window.AVATAR(u, 28)}<span><b>${UI.h(u.name)}</b><span>${UI.h(u.roles.map((r) => C.ROLES[r]).join(' + '))}</span></span></button>`).join('')}</div>
          <div class="demo-foot"><span>Klik akun untuk mengisi form.</span>${UI.btn('Reset data demo', 'resetDemo', { cls: 'small link', confirm: 'Yakin reset data demo? Semua perubahan kembali ke data awal.' })}</div></details>
      </section></div>`,
  });
  A.login = () => {
    const st = App.state;
    try {
      const r = C.login(st, UI.val('f-id'), UI.val('f-pw'));
      App._remember = document.getElementById('f-ingat').checked;
      App.save();
      App.pending = r.userId;
      if (r.step === 'change') return App.go('CHANGE_PW', { userId: r.userId });
      if (r.step === 'pick') return App.go('ROLE_PICK', { userId: r.userId });
      App.enter(r.userId, r.role);
    } catch (e) {
      App.save();
      if (!(e instanceof C.CoreError)) throw e;
      App.go('LOGIN', { nomor: UI.val('f-id'), msg: e.message });
    }
  };

  /** Lupa sandi dua langkah: isi email → masukkan kode 6 digit (kirim ulang, hubungi admin, verifikasi). */
  S.FORGOT = (st, ses, p) => ({
    title: 'Lupa kata sandi', back: 'LOGIN',
    body: single(p.email ? codeStep(p)
      : `${head('tutup', 'Lupa kata sandi?', 'Masukkan email kampus atau email pribadi yang sudah diverifikasi. Kami kirim kode 6 digit.')}${p.msg ? UI.note(p.msg, 'err') : ''}
        ${UI.field('Email', UI.input('f-email', '', 'email', 'autocomplete="email" placeholder="nama@kampus.test"'))}
        <div class="choices plain">${UI.btn('Kirim kode', 'forgot', { cls: 'primary' })}${UI.btn('Kembali ke login', 'go', { cls: 'ghost', data: { to: 'LOGIN' } })}</div>`),
  });
  const codeStep = (p) => `${head('baca', 'Masukkan kode verifikasi', 'Bila ' + p.email + ' terdaftar, kode 6 digit sudah dikirim ke sana. Berlaku 10 menit.')}
    ${p.msg ? UI.note(p.msg, 'err') : ''}
    ${UI.field('Kode verifikasi', UI.otp('f-kode'))}
    ${UI.btn('Verifikasi', 'forgotVerify', { edge: 'FORGOT_ACT|Verifikasi', cls: 'primary block otp-submit', data: { email: p.email }, disabled: true })}
    <div class="code-help"><span>Kode tidak masuk?</span>${UI.resendBtn('forgotResend', { edge: 'FORGOT_ACT|Kirim ulang kode', cls: 'link', data: { email: p.email } })}
      ${UI.btn('Hubungi admin', 'forgotHelp', { edge: 'FORGOT_ACT|Hubungi admin', cls: 'link', data: { email: p.email }, confirm: 'Yakin kirim permintaan bantuan kata sandi ke admin?' })}</div>
    ${forgotMail(p)}`;
  /** Email simulasi berisi kode atur ulang; nama penerima diambil dari akun pemilik email. */
  const forgotMail = (p) => {
    if (!p.code) return UI.mailEmpty(p.email);
    const k = C.norm(p.email);
    const u = App.state.users.find((x) => C.norm(x.email) === k || (x.emailVerified && C.norm(x.emailPribadi) === k));
    return UI.mailSim({ to: p.email, subject: 'Kode atur ulang kata sandi: ' + p.code, name: u ? UI.firstName(u) : 'Pengguna', code: p.code,
      intro: 'Ada permintaan atur ulang kata sandi untuk akun ' + (u ? u.nomor : '') + '. Masukkan kode ini di aplikasi:',
      outro: 'Bukan Anda yang meminta? Abaikan email ini; kata sandi Anda tetap aman. Butuh bantuan, hubungi admin@kampus.test.' });
  };
  const sendCode = (email) => { const code = C.forgot(App.state, email); App._sentAt = Date.now(); App.save(); App.go('FORGOT', { email, code: code || '' }); };

  const RESEND_MS = 30 * 1000;   // jeda sebelum kode boleh dikirim ulang, mencegah email beruntun
  const waitLeft = () => (App.walk ? 0 : Math.ceil(((App._sentAt || 0) + RESEND_MS - Date.now()) / 1000));
  /** Tombol "Kirim ulang kode" yang nonaktif dan menghitung mundur sampai jeda lewat (dipakai juga di Pengaturan). */
  UI.resendBtn = (act, opt = {}) => {
    const left = waitLeft();
    return UI.btn('Kirim ulang kode', act, Object.assign({}, opt, { cls: (opt.cls || '') + ' resend', disabled: left > 0, text: left > 0 ? 'Kirim ulang dalam ' + left + ' dtk' : 'Kirim ulang kode' }));
  };
  setInterval(() => {
    const btns = document.querySelectorAll('.btn.resend[disabled]');
    if (!btns.length) return;
    const left = waitLeft();
    btns.forEach((b) => { b.disabled = left > 0; b.textContent = left > 0 ? 'Kirim ulang dalam ' + left + ' dtk' : 'Kirim ulang kode'; });
  }, 1000);
  A.forgot = () => {
    const email = UI.val('f-email').trim();
    if (!email) return App.go('FORGOT', { msg: 'Isi email dulu.' });
    sendCode(email);
  };
  A.forgotResend = (d) => { sendCode(d.email); UI.toast('Kode baru dikirim. Kode lama tidak berlaku lagi.'); };
  A.forgotVerify = (d) => {
    try {
      const token = C.verifyResetCode(App.state, d.email, UI.val('f-kode'));
      App.save(); App.go('CHANGE_PW', { token });
    } catch (e) {
      if (!(e instanceof C.CoreError)) throw e;
      App.go('FORGOT', Object.assign({}, App.route.p, { msg: e.message }), true);
    }
  };
  A.forgotHelp = (d) => { C.helpRequest(App.state, d.email); App.save(); App.go('LOGIN', { msg: 'Permintaan bantuan terkirim. Admin akan menghubungi lewat email kampus Anda.', kind: 'ok' }); };

  S.CHANGE_PW = (st, ses, p) => ({
    title: 'Buat kata sandi baru',
    body: `${head('tutup', 'Buat kata sandi baru', p.token ? 'Kode benar. Buat kata sandi baru untuk akun Anda.' : 'Login pertama atau kata sandi dari admin. Buat kata sandi pribadi agar akun aman.')}
      ${UI.field('Kata sandi baru', UI.pw('f-pw1', 'Minimal 8 karakter', 'new-password'), 'Gunakan campuran huruf dan angka.')}
      ${UI.field('Ulangi kata sandi', UI.pw('f-pw2', 'Ketik ulang kata sandi', 'new-password'))}
      ${UI.btn('Simpan kata sandi', 'changePw', { cls: 'primary block', data: { user: p.userId || '', token: p.token || '' }, confirm: 'Yakin simpan kata sandi baru?' })}`,
  });
  A.changePw = (d) => {
    if (!d.token && !App.authOk('CHANGE_PW', d)) return App.go('LOGIN');
    const r = d.token ? C.resetPassword(App.state, d.token, UI.val('f-pw1'), UI.val('f-pw2'))
      : C.changePassword(App.state, d.user, UI.val('f-pw1'), UI.val('f-pw2'));
    App.save();
    if (d.token) return App.go('LOGIN', { msg: 'Kata sandi diganti. Silakan masuk.', kind: 'ok' });
    if (r.step === 'pick') return App.go('ROLE_PICK', { userId: r.userId });
    App.enter(r.userId, r.role);
  };

  const ROLE_ICON = { admin: 'shield', prodi: 'settings', dosen: 'users', mahasiswa: 'user' };
  const ROLE_DESC = { admin: 'Kelola akun, data master, dan impor', prodi: 'Plotting, ACC judul, SK, dan kuota', dosen: 'ACC judul dan mahasiswa bimbingan', mahasiswa: 'Pilih bidang dan ajukan judul' };
  S.ROLE_PICK = (st, ses, p) => {
    const u = C.user(st, p.userId || (ses && ses.userId));
    return {
      title: 'Pilih peran',
      body: `<div class="auth-head">${window.AVATAR(u, 72)}<h1>Halo, ${UI.h(UI.firstName(u))}</h1><p class="sub">Akun Anda punya ${u.roles.length} peran. Masuk sebagai apa sekarang?</p></div>
        <div class="role-list">${u.roles.map((r) => `<button type="button" class="role-opt" data-act="pickRole" data-user="${u.id}" data-role="${r}"><span class="tile-ic">${window.ICON(ROLE_ICON[r])}</span><span><b>${UI.h(C.ROLES[r])}</b><small>${UI.h(ROLE_DESC[r])}</small></span>${window.ICON('arrow', 18)}</button>`).join('')}</div>`,
    };
  };
  A.pickRole = (d) => {
    if (!App.authOk('ROLE_PICK', { userId: d.user })) return App.go('LOGIN');
    const r = C.pickRole(App.state, d.user, d.role); App.enter(r.userId, r.role); };
  /** Menu "Ganti peran" dari dashboard dosen/prodi. */
  A.switchRole = () => App.go('ROLE_PICK', { userId: App.session.userId });

  S.FINISH = () => ({
    title: 'Sesi selesai',
    body: `${head('setuju', 'Sampai jumpa lagi', 'Anda sudah keluar dengan aman. Data tetap tersimpan di browser ini.')}${UI.btn('Masuk lagi', 'go', { cls: 'primary block', data: { to: 'LOGIN' } })}`,
  });
  A.logout = () => { App.session = null; App.pending = null; sessionStorage.clear(); App.go('FINISH'); };
})();
