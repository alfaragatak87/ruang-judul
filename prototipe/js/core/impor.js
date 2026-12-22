/* Aturan impor Excel oleh Admin: cek format kolom, cek tiap baris, simpan baris valid dalam satu transaksi.
   Baris berupa array nilai sesuai urutan kolom template. Cabang halaman 12 flowchart. */
(function (C) {
  'use strict';
  const T = C.trace;
  C.TEMPLATES = {
    bidang: { label: 'Prodi, bidang, kuota', file: 'template-bidang.xlsx', cols: ['Prodi', 'Bidang', 'Kuota'] },
    arsip: { label: 'Arsip judul lama', file: 'template-arsip.xlsx', cols: ['Judul', 'Tahun', 'Prodi', 'Bidang'] },
    dosen: { label: 'Dosen per bidang dan kuota', file: 'template-dosen.xlsx', cols: ['Nomor induk dosen', 'Prodi', 'Bidang', 'Kuota bimbingan'] },
    akun: { label: 'Akun mahasiswa dan dosen', file: 'template-akun.xlsx', cols: ['Nomor induk', 'Nama lengkap', 'Email', 'Prodi', 'Peran'] },
  };
  const str = (v) => String(v === undefined || v === null ? '' : v).trim();
  const int = (v) => (/^\d+$/.test(str(v)) ? parseInt(str(v), 10) : NaN);
  const prodiByName = (state, n) => state.prodi.find((p) => C.norm(p.name) === C.norm(n));
  const bidangIn = (state, prodiId, n) => state.bidang.find((b) => b.prodiId === prodiId && C.norm(b.name) === C.norm(n));
  const roleKey = (label) => Object.keys(C.ROLES).find((k) => C.norm(C.ROLES[k]) === C.norm(label));

  /** S_IMP_FORMAT: baris pertama harus sama persis dengan kolom template. */
  C.checkFormat = function (type, header) {
    const cols = C.TEMPLATES[type].cols;
    const ok = Array.isArray(header) && cols.length === header.filter((h) => str(h)).length && cols.every((c, i) => str(header[i]) === c);
    T(ok ? 'S_IMP_FORMAT|Ya' : 'S_IMP_FORMAT|Tidak');
    return ok;
  };

  const CHECK = {
    bidang(state, r, seen) {
      const e = []; const [prodi, bidang, kuota] = r.map(str);
      if (!prodi) e.push('Prodi kosong'); if (!bidang) e.push('Bidang kosong');
      const q = int(kuota); if (!(q >= 1 && q <= 500)) e.push('Kuota harus 1-500');
      const p = prodiByName(state, prodi); const b = p && bidangIn(state, p.id, bidang);
      if (b && q < C.bidangUsed(state, b.id)) e.push('Kuota kurang dari terpakai (' + C.bidangUsed(state, b.id) + ')');
      const key = C.norm(prodi) + '|' + C.norm(bidang);
      if (seen.has(key)) e.push('Duplikat di file'); seen.add(key);
      return e;
    },
    arsip(state, r, seen) {
      const e = []; const [judul, tahun, prodi, bidang] = r.map(str);
      if (!judul) e.push('Judul kosong');
      const y = int(tahun); if (!(y >= 2000 && y <= C.thisYear())) e.push('Tahun harus 2000-' + C.thisYear());
      const p = prodiByName(state, prodi); if (!p) e.push('Prodi tidak dikenal');
      if (p && !bidangIn(state, p.id, bidang)) e.push('Bidang bukan milik prodi');
      const key = (p ? p.id : prodi) + '|' + C.norm(judul);
      if (p && state.titles.some((t) => t.prodiId === p.id && C.norm(t.judul) === C.norm(judul))) e.push('Duplikat dengan database');
      else if (seen.has(key)) e.push('Duplikat di file');
      seen.add(key);
      return e;
    },
    dosen(state, r, seen) {
      const e = []; const [nomor, prodi, bidang, kuota] = r.map(str);
      const u = state.users.find((x) => C.norm(x.nomor) === C.norm(nomor));
      if (!u || !u.roles.includes('dosen')) e.push('Akun dosen tidak ditemukan');
      const p = prodiByName(state, prodi); if (!p) e.push('Prodi tidak dikenal');
      if (u && p && u.prodiId !== p.id) e.push('Dosen bukan anggota prodi ini');
      if (p && !bidangIn(state, p.id, bidang)) e.push('Bidang bukan milik prodi');
      const q = int(kuota); if (!(q >= 1 && q <= 50)) e.push('Kuota harus 1-50');
      if (u && q < C.dosenUsed(state, u.id)) e.push('Kuota kurang dari terpakai');
      const prev = seen.get(C.norm(nomor));
      if (prev && prev !== q) e.push('Kuota beda dengan baris lain dosen ini');
      seen.set(C.norm(nomor), q);
      return e;
    },
    akun(state, r, seen) {
      const e = []; const [nomor, nama, email, prodi, peran] = r.map(str);
      if (!nomor) e.push('Nomor induk kosong'); if (!nama) e.push('Nama kosong');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) e.push('Email tidak valid');
      const role = roleKey(peran); if (!role) e.push('Peran tidak dikenal');
      if (role !== 'admin' && !prodiByName(state, prodi)) e.push('Prodi tidak dikenal');
      if (state.users.some((u) => C.norm(u.nomor) === C.norm(nomor))) e.push('Nomor induk sudah terdaftar');
      if (state.users.some((u) => C.norm(u.email) === C.norm(email))) e.push('Email sudah terdaftar');
      const prev = seen.get(C.norm(nomor));
      if (prev && (prev.email !== C.norm(email) || prev.roles.includes(role))) e.push('Baris dobel atau email beda untuk nomor sama');
      if (!prev) seen.set(C.norm(nomor), { email: C.norm(email), roles: [role] }); else prev.roles.push(role);
      return e;
    },
  };

  /** Periksa semua baris (S_IMP_CHECK). Baris kosong dilewati. */
  C.checkRows = function (state, type, rows) {
    const seen = type === 'dosen' || type === 'akun' ? new Map() : new Set();
    return rows.filter((r) => r.some((v) => str(v))).map((r, i) => ({ no: i + 1, data: r.map(str), errors: CHECK[type](state, r, seen) }));
  };

  /** S_IMP_ANY */
  C.anyValid = function (checked) {
    const ok = checked.some((r) => !r.errors.length);
    T(ok ? 'S_IMP_ANY|Ya' : 'S_IMP_ANY|Tidak');
    return ok;
  };

  const APPLY = {
    bidang(st, [prodi, bidang, kuota]) {
      let p = prodiByName(st, prodi);
      if (!p) { p = { id: C.nextId(st, 'p'), name: prodi, code: prodi.slice(0, 3).toUpperCase(), threshold: 70, inactiveDays: 30 }; st.prodi.push(p); }
      const b = bidangIn(st, p.id, bidang);
      if (b) { if (int(kuota) > b.quota) C.notifyWaitlist(st, p.id); b.quota = int(kuota); }
      else { st.bidang.push({ id: C.nextId(st, 'b'), prodiId: p.id, name: bidang, quota: int(kuota) }); C.notifyWaitlist(st, p.id); }
    },
    arsip(st, [judul, tahun, prodi, bidang]) {
      const p = prodiByName(st, prodi);
      st.titles.push({ id: C.nextId(st, 't'), prodiId: p.id, bidangId: bidangIn(st, p.id, bidang).id, judul, tahun: int(tahun), status: 'arsip', subId: null });
    },
    dosen(st, [nomor, prodi, bidang, kuota], done) {
      const u = st.users.find((x) => C.norm(x.nomor) === C.norm(nomor));
      const p = prodiByName(st, prodi); const b = bidangIn(st, p.id, bidang);
      let d = C.dosen(st, u.id);
      if (!d) { d = { userId: u.id, prodiId: p.id, bidangIds: [], quota: int(kuota) }; st.dosen.push(d); }
      if (!done.has(u.id)) { d.bidangIds = []; done.add(u.id); }   // isi file menggantikan bidang lama dosen itu
      if (!d.bidangIds.includes(b.id)) d.bidangIds.push(b.id);
      d.prodiId = p.id; d.quota = int(kuota);
    },
    akun(st, [nomor, nama, email, prodi, peran], done, temps) {
      const role = roleKey(peran);
      let u = st.users.find((x) => C.norm(x.nomor) === C.norm(nomor));
      if (u) { if (!u.roles.includes(role)) u.roles.push(role); return; }
      const temp = 'Tmp-' + Math.random().toString(36).slice(2, 8);
      const p = prodiByName(st, prodi);
      u = { id: C.nextId(st, 'u'), nomor, name: nama, email, prodiId: p ? p.id : null, roles: [role], password: temp, mustChange: true, active: true, failCount: 0, lockedUntil: 0 };
      st.users.push(u);
      temps.push({ nomor, temp });
    },
  };

  /** S_IMP_SAVE: semua baris valid diterapkan pada salinan; bila ada yang gagal, tidak ada yang disimpan. */
  C.saveImport = function (state, session, type, checked) {
    C.need(state, session, 'admin');
    const valid = checked.filter((r) => !r.errors.length);
    const draft = C.clone(state);
    const done = new Set(); const temps = [];
    valid.forEach((r) => APPLY[type](draft, r.data, done, temps));
    Object.keys(state).forEach((k) => { state[k] = draft[k]; });
    state.imports.push({ at: C.now(), type, saved: valid.length, skipped: checked.length - valid.length });
    return { saved: valid.length, skipped: checked.length - valid.length, temps };
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
