/* Aturan login: kunci sementara, batas gagal, ganti sandi pertama, multi-peran, lupa sandi dengan kode verifikasi,
   bantuan sandi untuk admin, dan verifikasi email pribadi.
   Cabang mengikuti halaman 1 flowchart (LOGIN_ACT sampai ROLE). */
(function (C) {
  'use strict';
  const T = C.trace;

  const findUser = (state, ident) => {
    const k = C.norm(ident);
    return state.users.find((u) => C.norm(u.nomor) === k || C.norm(u.email) === k);
  };

  /** Coba masuk. Hasil: {step:'change'|'pick'|'role', userId, role?}. Gagal melempar CoreError. */
  C.login = function (state, ident, password) {
    const u = findUser(state, ident);
    if (u && u.lockedUntil > C.now()) { T('S_LOCKED|Ya'); C.fail('locked', 'Akun terkunci sementara. Coba lagi setelah masa kunci selesai.'); }
    T('S_LOCKED|Tidak');
    if (!u || !u.active || u.password !== password) {
      T('AUTH|Tidak');
      const counted = u && u.active;
      if (counted) u.failCount += 1;
      if (counted && u.failCount >= C.MAX_GAGAL) {
        T('S_FAIL_COUNT|Ya');
        u.lockedUntil = C.now() + C.LAMA_KUNCI;
        u.failCount = 0;
        C.fail('locked', 'Gagal ' + C.MAX_GAGAL + ' kali. Akun dikunci 15 menit.');
      }
      T('S_FAIL_COUNT|Tidak');
      C.fail('auth', 'Akun atau kata sandi salah, atau akun tidak aktif.');
    }
    T('AUTH|Ya');
    u.failCount = 0;
    if (u.mustChange) { T('S_FIRST|Ya'); return { step: 'change', userId: u.id }; }
    T('S_FIRST|Tidak');
    return C.afterAuth(state, u.id);
  };

  /** Setelah sandi beres: pilih peran bila lebih dari satu. */
  C.afterAuth = function (state, userId) {
    const u = C.user(state, userId);
    if (u.roles.length > 1) { T('S_MULTI|Ya'); return { step: 'pick', userId }; }
    T('S_MULTI|Tidak');
    return { step: 'role', userId, role: u.roles[0] };
  };

  C.changePassword = function (state, userId, pw1, pw2) {
    if (String(pw1 || '').length < C.MIN_SANDI) C.fail('pw', 'Kata sandi minimal ' + C.MIN_SANDI + ' karakter.');
    if (pw1 !== pw2) C.fail('pw', 'Konfirmasi kata sandi tidak sama.');
    const u = C.user(state, userId);
    if (pw1 === u.password) C.fail('pw', 'Gunakan kata sandi yang berbeda dari sebelumnya.');
    // sessionVer naik: sesi "Ingat saya" lama di perangkat lain otomatis tidak berlaku.
    Object.assign(u, { password: pw1, mustChange: false, failCount: 0, lockedUntil: 0, sessionVer: (u.sessionVer || 0) + 1 });
    return C.afterAuth(state, userId);
  };

  C.pickRole = function (state, userId, role) {
    const u = C.user(state, userId);
    if (!u.roles.includes(role)) C.fail('role', 'Peran tidak dimiliki akun ini.');
    return { step: 'role', userId, role };
  };

  /** Data sesi "Ingat saya" yang disimpan di perangkat: berlaku C.HARI_INGAT hari dan terikat versi sesi akun. */
  C.rememberToken = (state, session) => {
    const u = C.user(state, session.userId);
    return { userId: u.id, role: session.role, exp: C.now() + C.HARI_INGAT * C.HARI, ver: u.sessionVer || 0 };
  };
  /** S_REMEMBER: pulihkan sesi tersimpan bila belum lewat 30 hari, akun aktif, peran masih dimiliki, dan kata sandi
      tidak berubah sejak disimpan. Hasil: sesi baru atau null (pengguna harus login). */
  C.restoreSession = function (state, saved) {
    const u = saved && C.user(state, saved.userId);
    const ok = !!u && u.active && !u.mustChange && u.roles.includes(saved.role) && saved.exp > C.now() && (u.sessionVer || 0) === saved.ver;
    T(ok ? 'S_REMEMBER|Ya' : 'S_REMEMBER|Tidak');
    return ok ? { userId: u.id, role: saved.role, remember: true } : null;
  };

  /** Tandai cabang ROLE dan kembalikan id dashboard. */
  C.routeRole = function (role) {
    T('ROLE|' + C.ROLES[role]);
    return { mahasiswa: 'M_DASH', dosen: 'D_DASH', prodi: 'P_DASH', admin: 'A_DASH' }[role];
  };

  const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  /** Akun aktif yang cocok dengan email kampus atau email pribadi yang sudah diverifikasi. */
  const byEmail = (state, email) => {
    const k = C.norm(email);
    return state.users.find((x) => x.active && (C.norm(x.email) === k || (x.emailVerified && C.norm(x.emailPribadi) === k)));
  };
  /** Kode 6 digit per akun dan tujuan ('reset' atau 'email'); kode lama dengan tujuan sama diganti. */
  const newCode = (state, userId, purpose, email) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.codes = state.codes.filter((c) => !(c.userId === userId && c.purpose === purpose));
    state.codes.push({ userId, purpose, email, code, exp: C.now() + C.LAMA_KODE });
    return code;
  };
  const takeCode = (state, userId, purpose, code) => {
    const c = userId && state.codes.find((x) => x.userId === userId && x.purpose === purpose);
    if (!c || c.exp < C.now() || c.code !== String(code || '').trim()) return null;
    state.codes = state.codes.filter((x) => x !== c);
    return c;
  };

  /** S_RESET: kirim kode atur ulang bila email terdaftar, lalu catat untuk admin.
      Hasil: kode (pengganti email di prototipe) atau null. Pesan ke pengguna selalu sama agar tidak membocorkan akun. */
  C.forgot = function (state, email) {
    const u = byEmail(state, email);
    if (!u) return null;
    state.pwHelp = state.pwHelp.filter((h) => !(h.userId === u.id && h.kind === 'kode'));
    state.pwHelp.push({ id: C.nextId(state, 'h'), userId: u.id, ident: String(email).trim(), kind: 'kode', at: C.now() });
    return newCode(state, u.id, 'reset', String(email).trim());
  };

  /** S_CODE_OK: kode benar dan belum kedaluwarsa menghasilkan token sekali pakai untuk membuat sandi baru. */
  C.verifyResetCode = function (state, email, code) {
    const u = byEmail(state, email);
    if (!takeCode(state, u && u.id, 'reset', code)) { T('S_CODE_OK|Tidak'); C.fail('code', 'Kode salah atau sudah kedaluwarsa. Periksa email atau kirim ulang kode.'); }
    T('S_CODE_OK|Ya');
    const token = 'tok' + (++state.seq.tok) + '-' + Math.random().toString(36).slice(2, 8);
    state.tokens.push({ token, userId: u.id, exp: C.now() + C.LAMA_TOKEN });
    return token;
  };

  /** S_HELP: permintaan bantuan ke admin. Tetap dicatat walau email tidak dikenal, agar admin bisa menelusuri. */
  C.helpRequest = function (state, email) {
    const ident = String(email || '').trim();
    if (!ident) C.fail('email', 'Isi email akun dulu agar admin tahu akun mana.');
    const u = byEmail(state, ident);
    state.pwHelp.push({ id: C.nextId(state, 'h'), userId: u ? u.id : null, ident, kind: 'bantuan', at: C.now() });
  };

  C.resetPassword = function (state, token, pw1, pw2) {
    const t = state.tokens.find((x) => x.token === token);
    if (!t || t.exp < C.now()) C.fail('token', 'Waktu membuat kata sandi habis. Minta kode baru.');
    const res = C.changePassword(state, t.userId, pw1, pw2);
    state.tokens = state.tokens.filter((x) => x.token !== token);
    state.pwHelp = state.pwHelp.filter((h) => !(h.userId === t.userId && h.kind === 'kode'));
    return res;
  };

  /** Daftar untuk admin: permintaan kode yang belum selesai (24 jam), permintaan bantuan, dan akun terkunci. Terbaru di atas. */
  C.pwHelpList = function (state) {
    const fresh = state.pwHelp.filter((h) => h.kind === 'bantuan' || C.now() - h.at < C.HARI);
    const locked = state.users.filter((u) => u.lockedUntil > C.now()).map((u) => ({ id: 'lock-' + u.id, userId: u.id, ident: u.email, kind: 'kunci', at: u.lockedUntil - C.LAMA_KUNCI }));
    return fresh.concat(locked).sort((a, b) => b.at - a.at);
  };
  C.resolveHelp = function (state, session, id) {
    C.need(state, session, 'admin');
    state.pwHelp = state.pwHelp.filter((h) => h.id !== id);
  };

  /** Verifikasi email pribadi: kirim kode ke email baru; email baru dipakai setelah kodenya benar. */
  C.sendEmailCode = function (state, session, email) {
    const u = C.user(state, session && session.userId);
    if (!u || !u.active) C.fail('role', 'Sesi tidak berlaku.');
    const mail = String(email || '').trim();
    if (!EMAIL_RE.test(mail)) C.fail('email', 'Format email pribadi tidak valid.');
    if (C.norm(mail) === C.norm(u.email)) C.fail('email', 'Itu email kampus. Isi email pribadi yang lain.');
    if (state.users.some((x) => x.id !== u.id && (C.norm(x.email) === C.norm(mail) || (x.emailVerified && C.norm(x.emailPribadi) === C.norm(mail))))) C.fail('dup', 'Email sudah dipakai akun lain.');
    return newCode(state, u.id, 'email', mail);
  };
  C.verifyEmail = function (state, session, code) {
    const u = C.user(state, session && session.userId);
    const c = takeCode(state, u && u.id, 'email', code);
    if (!c) C.fail('code', 'Kode salah atau sudah kedaluwarsa. Kirim ulang kode.');
    Object.assign(u, { emailPribadi: c.email, emailVerified: true });
    return u;
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
