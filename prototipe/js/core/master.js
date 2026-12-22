/* Aturan data master: pengaturan prodi, arsip manual, pengajuan tidak aktif (Prodi),
   serta akun, prodi, bidang, dosen (Admin). Cabang halaman 10, 11, 13, 14 flowchart. */
(function (C) {
  'use strict';
  const T = C.trace, S = C.STAGE;
  const toInt = (v) => (/^\d+$/.test(String(v).trim()) ? parseInt(v, 10) : NaN);

  // Prodi: pengaturan prodi sendiri
  /** S_PKUOTA_OK: kuota tidak boleh kurang dari yang terpakai; ambang, batas hari, dan tanggal periode harus valid. */
  C.saveMaster = function (state, session, data) {
    const u = C.need(state, session, 'prodi');
    const errs = [];
    const thr = toInt(data.threshold), days = toInt(data.inactiveDays);
    if (!(thr >= 1 && thr <= 100)) errs.push('Ambang Jaccard harus 1 sampai 100.');
    if (!(days >= 1 && days <= 365)) errs.push('Batas hari tidak aktif harus 1 sampai 365.');
    Object.entries(data.bidang || {}).forEach(([id, q]) => {
      const b = C.bidang(state, id); const n = toInt(q);
      if (!b || b.prodiId !== u.prodiId) errs.push('Bidang tidak dikenal.');
      else if (!(n >= 1) || n < C.bidangUsed(state, id)) errs.push(b.name + ': kuota minimal ' + Math.max(1, C.bidangUsed(state, id)) + '.');
    });
    Object.entries(data.dosen || {}).forEach(([id, q]) => {
      const d = C.dosen(state, id); const n = toInt(q);
      if (!d || d.prodiId !== u.prodiId) errs.push('Dosen tidak dikenal.');
      else if (!(n >= 1) || n < C.dosenUsed(state, id)) errs.push(C.name(state, id) + ': kuota minimal ' + Math.max(1, C.dosenUsed(state, id)) + '.');
    });
    const per = data.periode;
    if (per) {
      if (!String(per.nama || '').trim()) errs.push('Nama periode wajib diisi.');
      const a = C.parseDay(per.mulai), b = C.parseDay(per.selesai);
      if (isNaN(a) || isNaN(b)) errs.push('Tanggal buka dan tutup periode wajib diisi.');
      else if (a > b) errs.push('Tanggal tutup periode harus sama atau setelah tanggal buka.');
    }
    if (errs.length) { T('S_PKUOTA_OK|Tidak'); C.fail('quota', errs.join(' ')); }
    T('S_PKUOTA_OK|Ya');
    const p = C.prodi(state, u.prodiId);
    p.threshold = thr; p.inactiveDays = days;
    if (per) p.periode = { nama: String(per.nama).trim(), mulai: per.mulai, selesai: per.selesai };
    let naik = false;
    Object.entries(data.bidang || {}).forEach(([id, q]) => { const b = C.bidang(state, id); if (toInt(q) > b.quota) naik = true; b.quota = toInt(q); });
    Object.entries(data.dosen || {}).forEach(([id, q]) => { C.dosen(state, id).quota = toInt(q); });
    if (naik) C.notifyWaitlist(state, u.prodiId);
    return p;
  };

  /** S_ARCH_DUP: arsip manual, duplikat dicek dalam prodi yang sama. */
  C.addArchive = function (state, session, data) {
    const u = C.need(state, session, 'prodi');
    const judul = C.requireText(data.judul, 'Judul');
    const tahun = toInt(data.tahun);
    const max = C.thisYear();
    if (!(tahun >= 2000 && tahun <= max)) C.fail('tahun', 'Tahun harus 2000 sampai ' + max + '.');
    const b = C.bidang(state, data.bidangId);
    if (!b || b.prodiId !== u.prodiId) C.fail('bidang', 'Pilih bidang prodi Anda.');
    if (state.titles.some((t) => t.prodiId === u.prodiId && C.norm(t.judul) === C.norm(judul))) { T('S_ARCH_DUP|Ya'); C.fail('dup', 'Judul sudah ada di database.'); }
    T('S_ARCH_DUP|Tidak');
    const t = { id: C.nextId(state, 't'), prodiId: u.prodiId, bidangId: b.id, judul, tahun, status: 'arsip', subId: null };
    state.titles.push(t);
    return t;
  };

  // Prodi: pengajuan tidak aktif
  const SEPI = [S.BIDANG, S.P1, S.ACC_P1, S.REVISI];
  C.inactiveList = (state, session) => {
    const u = C.need(state, session, 'prodi');
    const p = C.prodi(state, u.prodiId);
    return state.subs.filter((s) => s.prodiId === u.prodiId && SEPI.includes(s.stage) && C.now() - s.updatedAt > p.inactiveDays * C.HARI);
  };
  C.remind = function (state, session, subId) {
    const sub = C.inactiveList(state, session).find((s) => s.id === subId) || C.fail('state', 'Pengajuan tidak termasuk daftar tidak aktif.');
    const target = sub.stage === S.ACC_P1 ? sub.p1 : sub.mhsId;
    C.notify(state, target, 'Pengingat dari prodi: pengajuan ' + C.name(state, sub.mhsId) + ' belum ada kemajuan.');
    return target;
  };
  C.release = function (state, session, subId) {
    const sub = C.inactiveList(state, session).find((s) => s.id === subId) || C.fail('state', 'Pengajuan tidak termasuk daftar tidak aktif.');
    sub.stage = S.DIBATALKAN; sub.note = 'Dibatalkan prodi karena tidak ada kemajuan.';
    const t = state.titles.find((x) => x.subId === sub.id);
    if (t) t.status = 'dibatalkan';
    C.touch(sub, 'Dibatalkan prodi. Kuota bidang dan pembimbing dilepas.');
    C.notify(state, [sub.mhsId, sub.p1, sub.p2], 'Pengajuan ' + C.name(state, sub.mhsId) + ' dibatalkan prodi.');
    C.notifyWaitlist(state, sub.prodiId);
    return sub;
  };

  // Pengguna: data kontak (data kampus seperti NIM, nama, prodi, angkatan hanya diubah admin)
  C.HP_RE = /^(\+62|0)8\d{7,11}$/;
  /** Simpan nomor HP dan email pribadi milik sendiri. Kosong boleh (belum dilengkapi). */
  C.saveContact = function (state, session, data) {
    const u = C.user(state, session && session.userId);
    if (!u || !u.active || !u.roles.includes(session.role)) C.fail('role', 'Sesi tidak berlaku.');
    const hp = String(data.hp || '').replace(/[\s-]/g, '');
    if (hp && !C.HP_RE.test(hp)) C.fail('hp', 'Nomor HP tidak valid. Contoh: 081234567890.');
    // Email pribadi hanya berubah lewat kode verifikasi (C.sendEmailCode + C.verifyEmail); di sini hanya bisa dihapus.
    if (data.hapusEmail) Object.assign(u, { emailPribadi: '', emailVerified: false });
    u.hp = hp;
    return u;
  };
  /** Profil belum lengkap bila nomor HP kosong (dipakai pengingat "Lengkapi profil"). */
  C.profileIncomplete = (u) => !u.hp;

  // Admin: akun
  const tempPw = () => 'Tmp-' + Math.random().toString(36).slice(2, 8);
  C.saveUser = function (state, session, data, editId) {
    C.need(state, session, 'admin');
    const nomor = C.requireText(data.nomor, 'Nomor induk');
    const name = C.requireText(data.name, 'Nama');
    const email = C.requireText(data.email, 'Email');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) C.fail('email', 'Format email tidak valid.');
    const roles = (data.roles || []).filter((r) => C.ROLES[r]);
    if (!roles.length) C.fail('roles', 'Pilih minimal satu peran.');
    const onlyAdmin = roles.length === 1 && roles[0] === 'admin';
    if (!onlyAdmin && !C.prodi(state, data.prodiId)) C.fail('prodi', 'Pilih prodi.');
    const clash = state.users.find((u) => u.id !== editId && (C.norm(u.nomor) === C.norm(nomor) || C.norm(u.email) === C.norm(email)));
    if (clash) C.fail('dup', 'Nomor induk atau email sudah dipakai.');
    if (editId && editId === session.userId && (!roles.includes('admin') || data.active === false)) C.fail('self', 'Anda tidak bisa mencabut peran Admin atau menonaktifkan akun sendiri.');
    let u = editId && C.user(state, editId);
    let temp = null;
    if (!u) { u = { id: C.nextId(state, 'u'), failCount: 0, lockedUntil: 0, active: true }; state.users.push(u); data.resetPassword = true; }
    const angkatan = data.angkatan === undefined || data.angkatan === '' ? (u.angkatan || null) : toInt(data.angkatan);
    if (angkatan !== null && !(angkatan >= 2000 && angkatan <= C.thisYear())) C.fail('angkatan', 'Angkatan harus 2000 sampai ' + C.thisYear() + '.');
    const kelas = data.kelas === undefined ? (u.kelas || null) : String(data.kelas || '').trim().toUpperCase() || null;
    if (kelas && !/^[A-Z0-9-]{1,10}$/.test(kelas)) C.fail('kelas', 'Kelas berisi huruf, angka, atau tanda hubung, maksimal 10 karakter. Contoh: A atau TI-5A.');
    if (u.active && data.active === false) u.sessionVer = (u.sessionVer || 0) + 1;   // nonaktif: cabut sesi Ingat saya
    Object.assign(u, { nomor, name, email, roles, prodiId: onlyAdmin ? null : data.prodiId, active: data.active !== false, angkatan: roles.includes('mahasiswa') ? angkatan : null, kelas: roles.includes('mahasiswa') ? kelas : null });
    if (data.resetPassword) {
      temp = tempPw(); Object.assign(u, { password: temp, mustChange: true, failCount: 0, lockedUntil: 0, sessionVer: (u.sessionVer || 0) + 1 });
      state.pwHelp = state.pwHelp.filter((h) => h.userId !== u.id);
    }
    return { user: u, temp };
  };

  // Admin: prodi dan bidang
  C.addProdi = function (state, session, name) {
    C.need(state, session, 'admin');
    const n = C.requireText(name, 'Nama prodi');
    if (state.prodi.some((p) => C.norm(p.name) === C.norm(n))) C.fail('dup', 'Prodi sudah ada.');
    const p = { id: C.nextId(state, 'p'), name: n, code: n.slice(0, 3).toUpperCase(), threshold: 70, inactiveDays: 30 };
    state.prodi.push(p);
    return p;
  };

  /** S_BIDANG_VALID */
  C.saveBidang = function (state, session, prodiId, data, editId) {
    C.need(state, session, 'admin');
    const name = String(data.name || '').trim();
    const quota = toInt(data.quota);
    const used = editId ? C.bidangUsed(state, editId) : 0;
    const dup = state.bidang.some((b) => b.prodiId === prodiId && b.id !== editId && C.norm(b.name) === C.norm(name));
    if (!name || dup || !(quota >= 1) || quota < used || !C.prodi(state, prodiId)) {
      T('S_BIDANG_VALID|Tidak');
      C.fail('bidang', !name ? 'Nama bidang wajib diisi.' : dup ? 'Nama bidang sudah dipakai di prodi ini.' : 'Kuota minimal ' + Math.max(1, used) + '.');
    }
    T('S_BIDANG_VALID|Ya');
    let b = editId && C.bidang(state, editId);
    const naik = b ? quota > b.quota : true;
    if (!b) { b = { id: C.nextId(state, 'b'), prodiId }; state.bidang.push(b); }
    Object.assign(b, { name, quota, desc: String(data.desc || '').trim() });
    if (naik) C.notifyWaitlist(state, prodiId);
    return b;
  };

  /** S_BIDANG_USED: bidang yang sudah dipakai tidak boleh dihapus. */
  C.bidangInUse = function (state, bidangId) {
    const used = state.subs.some((s) => s.bidangId === bidangId) || state.titles.some((t) => t.bidangId === bidangId);
    T(used ? 'S_BIDANG_USED|Ya' : 'S_BIDANG_USED|Tidak');
    return used;
  };
  C.deleteBidang = function (state, session, bidangId) {
    C.need(state, session, 'admin');
    if (C.bidangInUse(state, bidangId)) C.fail('used', 'Bidang sudah dipakai, tidak bisa dihapus.');
    state.bidang = state.bidang.filter((b) => b.id !== bidangId);
    state.dosen.forEach((d) => { d.bidangIds = d.bidangIds.filter((x) => x !== bidangId); });
  };

  /** S_DOSEN_VALID */
  C.saveDosen = function (state, session, data) {
    C.need(state, session, 'admin');
    const u = C.user(state, data.userId);
    const quota = toInt(data.quota);
    const ids = data.bidangIds || [];
    const okBidang = ids.length > 0 && ids.every((id) => (C.bidang(state, id) || {}).prodiId === data.prodiId);
    const used = u ? C.dosenUsed(state, u.id) : 0;
    if (!u || !u.roles.includes('dosen') || u.prodiId !== data.prodiId || !okBidang || !(quota >= 1) || quota < used) {
      T('S_DOSEN_VALID|Tidak');
      C.fail('dosen', !u || !u.roles.includes('dosen') ? 'Akun harus berperan Dosen Pembimbing di prodi ini.' : !okBidang ? 'Pilih minimal satu bidang milik prodi ini.' : 'Kuota minimal ' + Math.max(1, used) + '.');
    }
    T('S_DOSEN_VALID|Ya');
    let d = C.dosen(state, u.id);
    if (!d) { d = { userId: u.id }; state.dosen.push(d); }
    Object.assign(d, { prodiId: data.prodiId, bidangIds: ids.slice(), quota });
    state.subs.filter((s) => s.prodiId === data.prodiId && s.stage === S.BIDANG).length &&
      C.notifyProdi(state, data.prodiId, 'Data dosen diperbarui. Plotting yang tertunda bisa dilanjutkan.');
    return d;
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
