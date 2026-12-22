/* Tes otomatis aturan bisnis (Node, tanpa pustaka). Jalankan: node tests/core.test.js
   Setiap tes menjalankan cabang flowchart; pelacak Core.traces disimpan ke tests/trace-core.json. */
'use strict';
const fs = require('fs');
const path = require('path');
global.window = global;
for (const f of ['data/arsip', 'core/base', 'data/seed', 'core/auth', 'core/mhs', 'core/dosen', 'core/prodi', 'core/master', 'core/impor', 'core/pesan', 'core/teman', 'core/temu']) {
  require(path.join(__dirname, '..', 'js', f + '.js'));
}
const C = global.Core;
let clock = Date.now();
C.now = () => clock;

let pass = 0; const fails = [];
function test(name, fn) {
  try { fn(); pass++; } catch (e) { fails.push(name + ' -> ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' | ')); }
}
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'beda') + ': ' + JSON.stringify(a) + ' != ' + JSON.stringify(b)); };
const ok = (v, m) => { if (!v) throw new Error(m || 'harus benar'); };
const throws = (fn, code) => { try { fn(); } catch (e) { if (code && e.code !== code) throw new Error('kode ' + e.code + ' != ' + code); return; } throw new Error('harus gagal'); };
const as = (id, role) => ({ userId: id, role });
const fresh = () => C.seed();
const ACC = { checks: [true, true, true], note: 'Judul jelas dan sesuai bidang.' };
const M = (id) => as(id, 'mahasiswa'), D = (id) => as(id, 'dosen'), P = (id) => as(id, 'prodi'), A = as('u1', 'admin');

/** Jalankan satu pengajuan dari awal sampai tahap tertentu. Alya (u10) di RPL, P1 Dina (u4). */
function sampai(st, tahap) {
  C.confirmBidang(st, M('u10'), 'b1');
  const sub = C.activeSub(st, 'u10');
  if (tahap === 'bidang') return sub;
  C.setP1(st, P('u2'), sub.id, 'u4'); if (tahap === 'p1') return sub;
  C.submitJudul(st, M('u10'), { judul: 'Aplikasi Penjadwalan Praktikum Berbasis Web', deskripsi: 'Penjadwalan lab.' }); if (tahap === 'acc_p1') return sub;
  C.p1Approve(st, D('u4'), sub.id, ACC); if (tahap === 'acc_prodi') return sub;
  C.prodiApprove(st, P('u2'), sub.id); if (tahap === 'plot_p2') return sub;
  C.accPlotting(st, P('u2'), sub.id, 'u3'); if (tahap === 'sk') return sub;
  C.publishSK(st, P('u2'), sub.id); return sub;
}

// Login
test('login berhasil satu peran', () => { const st = fresh(); const r = C.login(st, '2301', 'demo1234'); eq(r.step, 'role'); eq(C.routeRole(r.role), 'M_DASH'); });
test('login multi peran', () => { const st = fresh(); const r = C.login(st, 'ratna@kampus.test', 'demo1234'); eq(r.step, 'pick'); eq(C.pickRole(st, 'u2', 'dosen').role, 'dosen'); C.routeRole('dosen'); C.routeRole('prodi'); C.routeRole('admin'); });
test('login pertama wajib ganti sandi', () => { const st = fresh(); eq(C.login(st, '2305', 'demo1234').step, 'change'); throws(() => C.changePassword(st, 'u14', 'pendek', 'pendek'), 'pw'); eq(C.changePassword(st, 'u14', 'sandiBaru99', 'sandiBaru99').step, 'role'); eq(C.login(st, '2305', 'sandiBaru99').step, 'role'); });
test('login gagal lalu terkunci setelah 5 kali, lalu buka lagi', () => {
  const st = fresh();
  for (let i = 0; i < 4; i++) throws(() => C.login(st, '2301', 'salah'), 'auth');
  throws(() => C.login(st, '2301', 'salah'), 'locked');
  throws(() => C.login(st, '2301', 'demo1234'), 'locked');
  clock += C.LAMA_KUNCI + 1000; eq(C.login(st, '2301', 'demo1234').step, 'role');
});
test('akun nonaktif ditolak', () => { const st = fresh(); C.user(st, 'u10').active = false; throws(() => C.login(st, '2301', 'demo1234'), 'auth'); });
test('lupa sandi: kode verifikasi, kirim ulang, salah, kedaluwarsa, lalu atur ulang', () => {
  const st = fresh(); eq(C.forgot(st, 'tidakada@x.test'), null);
  const k1 = C.forgot(st, 'alya@kampus.test'); ok(/^\d{6}$/.test(k1));
  ok(C.pwHelpList(st).some((h) => h.userId === 'u10' && h.kind === 'kode'), 'tercatat untuk admin');
  const k2 = C.forgot(st, 'alya@kampus.test'); eq(st.codes.filter((c) => c.userId === 'u10').length, 1, 'kirim ulang mengganti kode lama');
  throws(() => C.verifyResetCode(st, 'alya@kampus.test', k2 === '000000' ? '111111' : '000000'), 'code');
  clock += C.LAMA_KODE + 1000; throws(() => C.verifyResetCode(st, 'alya@kampus.test', k2), 'code');
  const k3 = C.forgot(st, 'alya@kampus.test'); const tok = C.verifyResetCode(st, 'alya@kampus.test', k3);
  throws(() => C.verifyResetCode(st, 'alya@kampus.test', k3), 'code');
  C.resetPassword(st, tok, 'sandiBaru99', 'sandiBaru99'); eq(C.login(st, '2301', 'sandiBaru99').step, 'role');
  ok(!C.pwHelpList(st).some((h) => h.userId === 'u10' && h.kind === 'kode'), 'selesai dihapus dari daftar admin');
  throws(() => C.resetPassword(st, tok, 'abcdefgh1', 'abcdefgh1'), 'token');
});
test('lupa sandi: hubungi admin, admin reset dan tandai selesai', () => {
  const st = fresh(); throws(() => C.helpRequest(st, ''), 'email');
  C.helpRequest(st, 'tidakada@x.test'); C.helpRequest(st, 'dimas@kampus.test');
  const list = C.pwHelpList(st); ok(list.some((h) => h.userId === null && h.ident === 'tidakada@x.test')); ok(list.some((h) => h.userId === 'u12'));
  const u = C.user(st, 'u12'); const A = { userId: 'u1', role: 'admin' };
  C.saveUser(st, A, { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, resetPassword: true }, 'u12');
  ok(!C.pwHelpList(st).some((h) => h.userId === 'u12'), 'reset admin menutup permintaan');
  const anon = C.pwHelpList(st).find((h) => h.userId === null); C.resolveHelp(st, A, anon.id); ok(!C.pwHelpList(st).some((h) => h.id === anon.id));
  throws(() => C.resolveHelp(st, { userId: 'u10', role: 'mahasiswa' }, 'h1'), 'role');
  for (let i = 0; i < C.MAX_GAGAL; i++) { try { C.login(st, '2302', 'salah'); } catch (e) { /* gagal disengaja */ } }
  ok(C.pwHelpList(st).some((h) => h.kind === 'kunci' && h.userId === 'u11'), 'akun terkunci tampil');
});
test('email pribadi wajib diverifikasi dengan kode dan bisa dipakai untuk lupa sandi', () => {
  const st = fresh(); const M10 = { userId: 'u10', role: 'mahasiswa' };
  throws(() => C.sendEmailCode(st, M10, 'salah'), 'email'); throws(() => C.sendEmailCode(st, M10, 'alya@kampus.test'), 'email');
  throws(() => C.sendEmailCode(st, M10, 'rina@kampus.test'), 'dup');
  const k = C.sendEmailCode(st, M10, 'alya@mail.test'); throws(() => C.verifyEmail(st, M10, '12'), 'code');
  eq(C.forgot(st, 'alya@mail.test'), null, 'belum terverifikasi belum bisa dipakai');
  C.verifyEmail(st, M10, k); const u = C.user(st, 'u10'); eq(u.emailPribadi, 'alya@mail.test'); ok(u.emailVerified);
  ok(C.forgot(st, 'alya@mail.test'), 'email pribadi terverifikasi bisa minta kode');
  C.saveContact(st, M10, { hp: '081234567890', hapusEmail: true }); eq(u.emailPribadi, ''); ok(!u.emailVerified);
});

// Mahasiswa: bidang
test('pilih bidang tersimpan', () => { const st = fresh(); eq(C.startBidang(st, M('u10')).status, 'ok'); eq(C.confirmBidang(st, M('u10'), 'b1').status, 'saved'); eq(C.startBidang(st, M('u10')).status, 'has'); });
test('bidang baru saja penuh', () => { const st = fresh(); eq(C.confirmBidang(st, M('u10'), 'b4').status, 'justfull'); });
test('semua bidang penuh masuk daftar tunggu dan dapat notifikasi saat kuota naik', () => {
  const st = fresh(); st.bidang.filter((b) => b.prodiId === 'p1').forEach((b) => { b.quota = C.bidangUsed(st, b.id); });
  eq(C.startBidang(st, M('u10')).status, 'allfull'); ok(st.waitlist.includes('u10'));
  ok(st.notifs.some((n) => n.to === 'u2'));
  C.saveMaster(st, P('u2'), { threshold: 70, inactiveDays: 30, bidang: { b1: 5 } });
  ok(st.notifs.some((n) => n.to === 'u10' && /Kuota bidang bertambah/.test(n.text)));
});
test('mahasiswa tidak bisa membatalkan bidang sendiri', () => {
  const st = fresh(); sampai(st, 'bidang'); eq(typeof C.cancelBidang, 'undefined'); eq(typeof C.canCancel, 'undefined');
  eq(C.startBidang(st, M('u10')).status, 'has');
});

// Mahasiswa: judul
test('ajukan judul hanya setelah P1', () => {
  const st = fresh(); eq(C.canSubmit(st, M('u10')), null);
  sampai(st, 'p1'); ok(C.canSubmit(st, M('u10')));
  C.saveDraft(st, M('u10'), { judul: 'Draf', deskripsi: '' }); eq(C.activeSub(st, 'u10').draft.judul, 'Draf');
  throws(() => C.submitJudul(st, M('u10'), { judul: '', deskripsi: 'x' }), 'empty');
  C.submitJudul(st, M('u10'), { judul: 'Judul A', deskripsi: 'D' }); eq(C.activeSub(st, 'u10').stage, 'acc_p1');
  ok(st.titles.some((t) => t.judul === 'Judul A' && t.status === 'diproses'));
});
test('Jaccard per prodi: peringatan dan tanpa peringatan', () => {
  const st = fresh(); sampai(st, 'p1');
  const a = C.checkJudul(st, M('u10'), 'Sistem Informasi Penjualan Berbasis Web pada Toko Bangunan'); ok(a.warn); eq(a.score, 100);
  const b = C.checkJudul(st, M('u10'), 'Game Edukasi Huruf Anak'); ok(!b.warn);
  const c = C.checkJudul(st, M('u15'), 'Pengaruh Pemahaman Perpajakan terhadap Kepatuhan Wajib Pajak UMKM'); ok(c.score < 70, 'prodi lain tidak dibandingkan');
});

// Dosen P1
test('P1 minta revisi, mahasiswa revisi, kembali ke P1', () => {
  const st = fresh(); const sub = sampai(st, 'acc_p1');
  throws(() => C.p1Revise(st, D('u4'), sub.id, ''), 'empty');
  C.p1Revise(st, D('u4'), sub.id, 'Perjelas objek'); eq(sub.stage, 'revisi');
  C.reviseJudul(st, M('u10'), { judul: 'Judul revisi', deskripsi: 'D' }); eq(sub.stage, 'acc_p1'); eq(sub.revisions.length, 1);
  throws(() => C.p1Approve(st, D('u3'), sub.id, ACC), 'state');
  eq(C.p1Approve(st, D('u4'), sub.id, ACC).next, 'final');
});

// Prodi
test('plotting P1: dosen tersedia dan tidak tersedia', () => {
  const st = fresh(); const sub = sampai(st, 'bidang');
  eq(C.openP1(st, P('u2'), sub.id).status, 'ok');
  throws(() => C.setP1(st, P('u2'), sub.id, 'u5'), 'dosenfull');
  st.dosen.filter((d) => d.bidangIds.includes('b1')).forEach((d) => { d.quota = C.dosenUsed(st, d.userId); });
  eq(C.openP1(st, P('u2'), sub.id).status, 'nodosen'); ok(st.notifs.some((n) => n.to === 'u10' && /tertunda/.test(n.text)));
});
test('prodi revisi lalu tolak; kuota kembali', () => {
  const st = fresh(); const sub = sampai(st, 'acc_prodi');
  C.prodiRevise(st, P('u2'), sub.id, 'Sesuaikan scope'); eq(sub.stage, 'revisi');
  C.reviseJudul(st, M('u10'), { judul: 'Judul baru', deskripsi: 'D' }); C.p1Approve(st, D('u4'), sub.id, ACC);
  const before = C.bidangLeft(st, 'b1');
  C.prodiReject(st, P('u2'), sub.id, 'Di luar scope'); eq(sub.stage, 'ditolak'); eq(C.bidangLeft(st, 'b1'), before + 1);
  eq(C.statusOf(st, M('u10')).label, 'Ditolak atau dibatalkan');
});
test('ACC judul, P2 harus beda P1, SK terbit', () => {
  const st = fresh(); const sub = sampai(st, 'plot_p2');
  eq(C.openPlot(st, P('u2'), sub.id).status, 'ok');
  throws(() => C.accPlotting(st, P('u2'), sub.id, 'u4'), 'p2');
  C.accPlotting(st, P('u2'), sub.id, 'u3'); eq(sub.stage, 'sk');
  C.publishSK(st, P('u2'), sub.id); eq(sub.stage, 'terbit'); eq(sub.sk[0].nomor, '002/SK-PJ/INF/' + new Date(clock).getFullYear());
});
test('tidak ada calon P2', () => {
  const st = fresh(); const sub = sampai(st, 'plot_p2');
  st.dosen.forEach((d) => { if (d.userId !== 'u4') d.quota = C.dosenUsed(st, d.userId); });
  eq(C.openPlot(st, P('u2'), sub.id).status, 'nodosen');
});
test('ganti P1: P1 baru wajib ACC lalu langsung ke plotting P2', () => {
  const st = fresh(); const sub = sampai(st, 'plot_p2');
  throws(() => C.replaceP1(st, P('u2'), sub.id, 'u4'), 'dosenfull');
  C.replaceP1(st, P('u2'), sub.id, 'u3'); eq(sub.stage, 'acc_p1'); eq(sub.p1, 'u3');
  eq(C.p1Approve(st, D('u3'), sub.id, ACC).next, 'plot');
});
test('ganti P1 lalu P1 baru minta revisi: kembali ke prodi', () => {
  const st = fresh(); const sub = sampai(st, 'plot_p2');
  C.replaceP1(st, P('u2'), sub.id, 'u3'); C.p1Revise(st, D('u3'), sub.id, 'ubah');
  C.reviseJudul(st, M('u10'), { judul: 'Judul berubah', deskripsi: 'D' });
  eq(C.p1Approve(st, D('u3'), sub.id, ACC).next, 'final');
});

// Perubahan judul
test('perubahan judul sebelum SK dan sesudah SK', () => {
  const st = fresh(); const sub = sampai(st, 'plot_p2');
  ok(C.checkChange(st, D('u4'), sub.id, 'Aplikasi Penjadwalan Laboratorium').score >= 0);
  throws(() => C.proposeChange(st, D('u4'), sub.id, sub.judul, 'x'), 'same');
  let c = C.proposeChange(st, D('u4'), sub.id, 'Aplikasi Penjadwalan Laboratorium', 'Objek berubah');
  C.rejectChange(st, P('u2'), c.id, 'Belum perlu'); eq(c.status, 'ditolak');
  c = C.proposeChange(st, D('u4'), sub.id, 'Aplikasi Penjadwalan Laboratorium', 'Objek berubah');
  C.approveChange(st, P('u2'), c.id); eq(sub.judul, 'Aplikasi Penjadwalan Laboratorium'); eq(sub.sk.length, 0);
  C.accPlotting(st, P('u2'), sub.id, 'u3'); C.publishSK(st, P('u2'), sub.id);
  c = C.proposeChange(st, D('u3'), sub.id, 'Aplikasi Penjadwalan Lab Komputer', 'Lingkup');
  C.approveChange(st, P('u2'), c.id); eq(sub.sk.length, 2); eq(sub.sk[1].nomor, sub.sk[0].nomor); eq(sub.sk[1].versi, 2);
});

// Data prodi, arsip, tidak aktif
test('pengaturan prodi: kuota kurang dari terpakai ditolak', () => {
  const st = fresh(); throws(() => C.saveMaster(st, P('u2'), { threshold: 70, inactiveDays: 30, bidang: { b4: 0 } }), 'quota');
  throws(() => C.saveMaster(st, P('u2'), { threshold: 70, inactiveDays: 30, dosen: { u5: 0 } }), 'quota');
  C.saveMaster(st, P('u2'), { threshold: 60, inactiveDays: 20, bidang: { b4: 2 }, dosen: { u5: 3 } }); eq(C.prodi(st, 'p1').threshold, 60);
});
test('arsip manual: duplikat ditolak', () => {
  const st = fresh(); throws(() => C.addArchive(st, P('u2'), { judul: 'sistem informasi penjualan berbasis web pada toko bangunan', tahun: 2020, bidangId: 'b1' }), 'dup');
  C.addArchive(st, P('u2'), { judul: 'Judul Arsip Baru Sekali', tahun: 2020, bidangId: 'b1' });
  C.addArchive(st, P('u6'), { judul: 'Judul Arsip Baru Sekali', tahun: 2020, bidangId: 'b5' });
});
test('pengajuan tidak aktif: pengingat dan lepas', () => {
  const st = fresh(); const list = C.inactiveList(st, P('u2')); eq(list.map((s) => s.id), ['s2']);
  eq(C.remind(st, P('u2'), 's2'), 'u3');
  C.release(st, P('u2'), 's2'); eq(C.sub(st, 's2').stage, 'dibatalkan');
});

// Admin
test('admin akun: tambah, dobel, reset', () => {
  const st = fresh(); const r = C.saveUser(st, A, { nomor: '2310', name: 'Uji', email: 'uji@kampus.test', prodiId: 'p1', roles: ['mahasiswa'] });
  ok(r.temp); eq(C.login(st, '2310', r.temp).step, 'change');
  throws(() => C.saveUser(st, A, { nomor: '2310', name: 'X', email: 'x@kampus.test', prodiId: 'p1', roles: ['mahasiswa'] }), 'dup');
});
test('admin bidang: valid, tidak valid, hapus', () => {
  const st = fresh(); const b = C.saveBidang(st, A, 'p1', { name: 'Data Science', quota: 3 });
  throws(() => C.saveBidang(st, A, 'p1', { name: 'data science', quota: 3 }), 'bidang');
  throws(() => C.saveBidang(st, A, 'p1', { name: 'Internet of Things', quota: 0 }, 'b4'), 'bidang');
  throws(() => C.deleteBidang(st, A, 'b1'), 'used');
  C.deleteBidang(st, A, b.id); ok(!C.bidang(st, b.id));
  C.addProdi(st, A, 'Teknik Sipil'); throws(() => C.addProdi(st, A, 'teknik sipil'), 'dup');
});
test('admin dosen: valid dan tidak valid', () => {
  const st = fresh(); throws(() => C.saveDosen(st, A, { userId: 'u10', prodiId: 'p1', bidangIds: ['b1'], quota: 2 }), 'dosen');
  throws(() => C.saveDosen(st, A, { userId: 'u3', prodiId: 'p1', bidangIds: ['b5'], quota: 2 }), 'dosen');
  C.saveDosen(st, A, { userId: 'u3', prodiId: 'p1', bidangIds: ['b1', 'b3'], quota: 4 }); eq(C.dosen(st, 'u3').quota, 4);
});

// Impor
test('impor: format salah', () => { ok(!C.checkFormat('arsip', ['Judul', 'Tahun'])); ok(C.checkFormat('arsip', ['Judul', 'Tahun', 'Prodi', 'Bidang'])); });
test('impor arsip: valid, dobel, salah; simpan baris valid', () => {
  const st = fresh(); const rows = C.checkRows(st, 'arsip', [
    ['Judul Impor Pertama', 2021, 'Informatika', 'Machine Learning'], ['Judul Impor Pertama', 2021, 'Informatika', 'Machine Learning'],
    ['X', 1990, 'Hukum', 'Pidana'], ['', '', '', ''],
  ]);
  eq(rows.length, 3); eq(rows.map((r) => r.errors.length > 0), [false, true, true]);
  ok(C.anyValid(rows)); const n = st.titles.length;
  eq(C.saveImport(st, A, 'arsip', rows).saved, 1); eq(st.titles.length, n + 1);
  ok(!C.anyValid(C.checkRows(st, 'arsip', [['X', 1990, 'Hukum', 'Pidana']])));
});
test('impor bidang, dosen, akun', () => {
  const st = fresh();
  C.saveImport(st, A, 'bidang', C.checkRows(st, 'bidang', [['Informatika', 'Data Science', 4], ['Hukum', 'Pidana', 5]]));
  ok(st.prodi.some((p) => p.name === 'Hukum')); ok(st.bidang.some((b) => b.name === 'Data Science'));
  const ak = C.saveImport(st, A, 'akun', C.checkRows(st, 'akun', [['0799', 'Dosen Baru', 'baru@kampus.test', 'Informatika', 'Dosen Pembimbing'], ['0799', 'Dosen Baru', 'baru@kampus.test', 'Informatika', 'Prodi']]));
  eq(ak.saved, 2); eq(ak.temps.length, 1); eq(st.users.find((u) => u.nomor === '0799').roles, ['dosen', 'prodi']);
  const rows = C.checkRows(st, 'dosen', [['0799', 'Informatika', 'Data Science', 3], ['0799', 'Informatika', 'Machine Learning', 4]]);
  ok(rows[1].errors.length > 0, 'kuota beda harus ditolak');
  C.saveImport(st, A, 'dosen', C.checkRows(st, 'dosen', [['0799', 'Informatika', 'Data Science', 3], ['0799', 'Informatika', 'Machine Learning', 3]]));
  eq(C.dosen(st, st.users.find((u) => u.nomor === '0799').id).bidangIds.length, 2);
});

// Status mahasiswa: semua cabang M_STATE
test('cabang status mahasiswa lengkap', () => {
  const st = fresh();
  eq(C.statusOf(st, M('u10')).label, 'Belum pilih bidang atau masih draf');
  eq(C.statusOf(st, M('u11')).label, 'Menunggu plotting atau ACC');
  eq(C.statusOf(st, M('u13')).label, 'SK terbit');
  const sub = sampai(st, 'acc_p1'); C.p1Revise(st, D('u4'), sub.id, 'x'); eq(C.statusOf(st, M('u10')).label, 'Perlu revisi');
  const st2 = fresh(); sampai(st2, 'plot_p2'); eq(C.statusOf(st2, M('u10')).label, 'Judul disetujui, SK diproses');
});

// Celah yang ditemukan saat audit bug
test('dosen nonaktif atau tanpa peran dosen bukan calon pembimbing', () => {
  const st = fresh(); C.user(st, 'u4').active = false; ok(!C.dosenCandidates(st, 'b1').includes('u4'));
  const st2 = fresh(); C.user(st2, 'u4').roles = ['prodi']; ok(!C.dosenCandidates(st2, 'b1').includes('u4'));
});
test('sesi akun yang dinonaktifkan ditolak', () => { const st = fresh(); C.user(st, 'u10').active = false; throws(() => C.startBidang(st, M('u10')), 'role'); });
test('admin tidak bisa mencabut peran admin atau menonaktifkan diri sendiri', () => {
  const st = fresh(); const u = C.user(st, 'u1');
  const base = { nomor: u.nomor, name: u.name, email: u.email, prodiId: 'p1' };
  throws(() => C.saveUser(st, A, Object.assign({ roles: ['prodi'] }, base), 'u1'), 'self');
  throws(() => C.saveUser(st, A, Object.assign({ roles: ['admin'], active: false }, base), 'u1'), 'self');
});
test('atur ulang sandi yang gagal tidak mencabut wajib ganti sandi', () => {
  const st = fresh(); const u = st.users.find((x) => x.mustChange);
  const tok = C.verifyResetCode(st, u.email, C.forgot(st, u.email)); throws(() => C.resetPassword(st, tok, 'pendek', 'pendek'), 'pw'); ok(u.mustChange);
});

test('akun nonaktif tidak ikut terkunci walau sandi benar berulang', () => {
  const st = fresh(); const u = C.user(st, 'u10'); u.active = false;
  for (let i = 0; i < C.MAX_GAGAL + 1; i++) throws(() => C.login(st, '2301', 'demo1234'), 'auth');
  eq(u.failCount, 0); eq(u.lockedUntil, 0);
});
test('ganti P1 membatalkan usulan perubahan judul yang menunggu', () => {
  const st = fresh(); const sub = sampai(st, 'plot_p2');
  const c = C.proposeChange(st, D('u4'), sub.id, 'Judul Pengganti Yang Benar Benar Baru', 'Fokus berubah');
  C.replaceP1(st, P('u2'), sub.id, 'u3');
  eq(c.status, 'dibatalkan'); eq(C.queueChange(st, P('u2')).length, 0);
  throws(() => C.approveChange(st, P('u2'), c.id), 'change');
});

// Periode pengajuan per prodi
const tutup = (st, prodiId) => { C.prodi(st, prodiId).periode = { nama: 'Uji', mulai: C.ymd(clock - 9 * C.HARI), selesai: C.ymd(clock - 2 * C.HARI) }; };
test('periode ditutup: pilih bidang ditolak', () => {
  const st = fresh(); const r = C.startBidang(st, M('u16')); eq(r.status, 'closed'); eq(r.periode.status, 'tutup');
  throws(() => C.confirmBidang(st, M('u16'), 'b9'), 'periode');
});
test('periode ditutup: kirim judul baru ditolak, revisi tetap jalan', () => {
  const st = fresh(); sampai(st, 'p1'); tutup(st, 'p1');
  eq(C.startJudul(st, M('u10')).status, 'closed');
  throws(() => C.submitJudul(st, M('u10'), { judul: 'A', deskripsi: 'B' }), 'periode');
  const st2 = fresh(); const sub = sampai(st2, 'acc_p1'); C.p1Revise(st2, D('u4'), sub.id, 'perbaiki'); tutup(st2, 'p1');
  C.reviseJudul(st2, M('u10'), { judul: 'Judul Revisi', deskripsi: 'D' }); eq(sub.stage, 'acc_p1');
});
test('status periode: belum dibuka, dibuka, belum diatur', () => {
  const st = fresh(); eq(C.periodeOf(st, 'p1').status, 'buka'); eq(C.periodeOf(st, 'p1').sisaHari, 10);
  C.prodi(st, 'p1').periode = { nama: 'Nanti', mulai: C.ymd(clock + 3 * C.HARI), selesai: C.ymd(clock + 20 * C.HARI) };
  eq(C.periodeOf(st, 'p1').status, 'belum'); eq(C.startJudul(st, M('u10')).status, 'cannot');
  delete C.prodi(st, 'p1').periode; eq(C.periodeOf(st, 'p1').status, 'kosong');
});
test('prodi mengatur periode dengan tanggal valid', () => {
  const st = fresh(); const base = { threshold: 70, inactiveDays: 30 };
  throws(() => C.saveMaster(st, P('u2'), Object.assign({ periode: { nama: 'X', mulai: '2027-02-10', selesai: '2027-02-01' } }, base)), 'quota');
  throws(() => C.saveMaster(st, P('u2'), Object.assign({ periode: { nama: '', mulai: '2027-02-01', selesai: '2027-02-10' } }, base)), 'quota');
  C.saveMaster(st, P('u2'), Object.assign({ periode: { nama: 'Genap 2026/2027', mulai: '2027-02-01', selesai: '2027-02-28' } }, base));
  eq(C.prodi(st, 'p1').periode.nama, 'Genap 2026/2027');
});

// Dosen tidak asal ACC: checklist dan catatan wajib, rekap respons untuk prodi
test('ACC P1 wajib checklist lengkap dan catatan', () => {
  const st = fresh(); const sub = sampai(st, 'acc_p1');
  throws(() => C.p1Approve(st, D('u4'), sub.id, { checks: [true, false, true], note: 'ok' }), 'checks');
  throws(() => C.p1Approve(st, D('u4'), sub.id, { checks: [true, true, true], note: ' ' }), 'empty');
  C.p1Approve(st, D('u4'), sub.id, ACC); eq(sub.accNote, ACC.note); ok(st.notifs.some((n) => n.to === 'u10' && n.text.includes(ACC.note)));
});
test('rekap respons dosen: jumlah, rata-rata hari, antrean terlama', () => {
  const st = fresh(); const r = C.reviewStats(st, 'p1');
  const arif = r.find((x) => x.userId === 'u5'); eq(arif.n, 1); eq(arif.avgDays, 2);
  const bima = r.find((x) => x.userId === 'u3'); eq(bima.waiting, 1); eq(bima.oldestDays, 40);
  const sub = sampai(st, 'acc_p1'); clock += 3 * C.HARI; C.p1Revise(st, D('u4'), sub.id, 'perbaiki'); clock -= 3 * C.HARI;
  eq(C.reviewStats(st, 'p1').find((x) => x.userId === 'u4').avgDays, 3);
});

// Pesan dan status aktif
test('pesan: staf bebas, mahasiswa hanya ke pembimbing dan prodinya', () => {
  const st = fresh(); const U = (id) => C.user(st, id);
  ok(C.canChat(st, U('u3'), U('u4'))); ok(C.canChat(st, U('u4'), U('u1'))); ok(C.canChat(st, U('u7'), U('u2')));
  ok(!C.canChat(st, U('u10'), U('u11'))); ok(!C.canChat(st, U('u10'), U('u4'))); ok(C.canChat(st, U('u10'), U('u2'))); ok(!C.canChat(st, U('u10'), U('u6')));
  sampai(st, 'p1'); ok(C.canChat(st, U('u10'), U('u4'))); ok(!C.canChat(st, U('u10'), U('u1')));
  throws(() => C.sendMessage(st, M('u10'), 'u11', 'halo'), 'chat');
  const m = C.sendMessage(st, M('u10'), 'u4', 'Bu, kapan bisa bimbingan?'); eq(C.unreadMessages(st, 'u4'), 1);
  C.readThread(st, D('u4'), 'u10'); ok(m.read); throws(() => C.sendMessage(st, D('u4'), 'u10', '   '), 'empty');
});
test('status aktif hanya terlihat oleh kontak yang relevan', () => {
  const st = fresh();
  eq(C.presence(st, 'u10', 'u3'), null); ok(C.presence(st, 'u10', 'u2'));
  ok(C.presence(st, 'u1', 'u10')); ok(C.presence(st, 'u3', 'u12')); eq(C.presence(st, 'u4', 'u12'), null); ok(C.presence(st, 'u4', 'u1'));
  ok(C.presence(st, 'u3', 'u4').online); eq(C.presence(st, 'u1', 'u10').online, false);
  sampai(st, 'p1'); ok(C.presence(st, 'u10', 'u4').online);
});

test('pesan: edit 15 menit, hapus untuk saya dan untuk semua', () => {
  const st = fresh(); const m = C.sendMessage(st, D('u3'), 'u4', 'Halo Bu, salah ketk');
  C.editMessage(st, D('u3'), m.id, 'Halo Bu, salah ketik'); ok(m.editedAt); eq(m.text, 'Halo Bu, salah ketik');
  throws(() => C.editMessage(st, D('u4'), m.id, 'bukan milik saya'), 'chat');
  clock += 16 * 60 * 1000; throws(() => C.editMessage(st, D('u3'), m.id, 'telat'), 'chat');
  C.deleteMessage(st, D('u4'), m.id, false); ok(!C.thread(st, 'u4', 'u3').some((x) => x.id === m.id)); ok(C.thread(st, 'u3', 'u4').some((x) => x.id === m.id));
  throws(() => C.deleteMessage(st, D('u4'), m.id, true), 'chat');
  C.deleteMessage(st, D('u3'), m.id, true); ok(m.deleted); eq(m.text, ''); clock -= 16 * 60 * 1000;
});
test('pesan: lampiran foto dan dokumen dibatasi', () => {
  const st = fresh();
  const foto = C.sendMessage(st, D('u3'), 'u4', '', { kind: 'img', name: 'a.jpg', type: 'image/jpeg', size: 10, data: 'data:image/jpeg;base64,AAAA' }); eq(foto.file.kind, 'img');
  C.sendMessage(st, D('u3'), 'u4', 'Draf', { kind: 'doc', name: 'p.pdf', type: 'application/pdf', size: 2000, data: 'data:application/pdf;base64,AA' });
  throws(() => C.sendMessage(st, D('u3'), 'u4', '', { kind: 'doc', name: 'a.zip', type: 'application/zip', size: 10, data: 'x' }), 'file');
  throws(() => C.sendMessage(st, D('u3'), 'u4', '', { kind: 'doc', name: 'b.pdf', type: 'application/pdf', size: 2 * 1024 * 1024, data: 'x' }), 'file');
});
test('profil: kontak diisi sendiri, data kampus dari admin', () => {
  const st = fresh(); const u = C.user(st, 'u10'); eq(u.angkatan, 2023); ok(C.profileIncomplete(u));
  throws(() => C.saveContact(st, M('u10'), { hp: '12345' }), 'hp');
  C.saveContact(st, M('u10'), { hp: '0812-3456-7890', emailPribadi: 'tanpa-verifikasi@mail.test' }); eq(u.hp, '081234567890'); ok(!C.profileIncomplete(u));
  eq(u.emailPribadi, '', 'email pribadi tidak bisa diisi tanpa kode');
  throws(() => C.saveUser(st, A, { nomor: '2301', name: 'Alya Putri', email: 'alya@kampus.test', prodiId: 'p1', roles: ['mahasiswa'], angkatan: '1990' }, 'u10'), 'angkatan');
});

test('Ingat saya 30 hari: pulih, kedaluwarsa, sandi berubah, nonaktif, peran dicabut', () => {
  const st = fresh(); const ses = { userId: 'u10', role: 'mahasiswa' };
  let tok = C.rememberToken(st, ses); eq(C.restoreSession(st, tok), { userId: 'u10', role: 'mahasiswa', remember: true });
  eq(C.restoreSession(st, null), null);
  clock += 31 * C.HARI; eq(C.restoreSession(st, tok), null, 'lewat 30 hari');
  tok = C.rememberToken(st, ses); C.changePassword(st, 'u10', 'sandiBaru99', 'sandiBaru99'); eq(C.restoreSession(st, tok), null, 'sandi diganti');
  const A = { userId: 'u1', role: 'admin' }; const u = C.user(st, 'u10');
  tok = C.rememberToken(st, ses);
  C.saveUser(st, A, { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, active: false }, 'u10'); eq(C.restoreSession(st, tok), null, 'nonaktif');
  C.saveUser(st, A, { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, active: true }, 'u10');
  tok = C.rememberToken(st, ses); eq(C.restoreSession(st, tok).userId, 'u10', 'aktif lagi, sesi baru berlaku');
  C.saveUser(st, A, { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, resetPassword: true }, 'u10'); eq(C.restoreSession(st, tok), null, 'reset admin');
  const t2 = C.rememberToken(st, { userId: 'u2', role: 'dosen' }); C.user(st, 'u2').roles = ['prodi']; eq(C.restoreSession(st, t2), null, 'peran dicabut');
});

test('teman: cari NIM semua prodi, minta, terima/tolak, lalu bisa chat', () => {
  const st = fresh(); const A = { userId: 'u10', role: 'mahasiswa' }, F = { userId: 'u16', role: 'mahasiswa' }, R = { userId: 'u11', role: 'mahasiswa' };
  throws(() => C.findStudent(st, { userId: 'u3', role: 'dosen' }, '2501'), 'role');
  throws(() => C.findStudent(st, A, '9999'), 'nim'); throws(() => C.findStudent(st, A, '2301'), 'nim'); throws(() => C.findStudent(st, A, '0701'), 'nim');
  eq(C.findStudent(st, A, '2501').status, 'baru', 'beda prodi tetap bisa ditemukan');
  ok(!C.canChat(st, C.user(st, 'u10'), C.user(st, 'u16')));
  const req = C.friendRequest(st, A, 'u16'); eq(C.findStudent(st, A, '2501').status, 'terkirim'); eq(C.findStudent(st, F, '2301').status, 'masuk');
  throws(() => C.friendRequest(st, A, 'u16'), 'teman'); ok(st.notifs.some((n) => n.to === 'u16' && /ingin berteman/.test(n.text)));
  eq(C.friendRequests(st, F).masuk.length, 1); throws(() => C.friendRespond(st, A, req.id, true), 'teman');
  C.friendRespond(st, F, req.id, true); ok(C.isFriend(st, 'u10', 'u16')); ok(C.canChat(st, C.user(st, 'u16'), C.user(st, 'u10')));
  ok(C.canSeeStatus(st, C.user(st, 'u10'), C.user(st, 'u16'))); C.sendMessage(st, A, 'u16', 'Halo Fajar');
  const r2 = C.friendRequest(st, R, 'u10'); C.friendRespond(st, A, r2.id, false); ok(!C.isFriend(st, 'u10', 'u11')); eq(C.friendRequests(st, A).masuk.length, 0);
  C.friendRequest(st, R, 'u10'); C.friendRequest(st, A, 'u11'); ok(C.isFriend(st, 'u10', 'u11'), 'saling meminta langsung berteman');
  C.friendRemove(st, A, 'u16'); ok(!C.canChat(st, C.user(st, 'u10'), C.user(st, 'u16')));
  C.user(st, 'u11').active = false; ok(!C.canChat(st, C.user(st, 'u10'), C.user(st, 'u11')), 'akun nonaktif');
});

test('info mahasiswa: semester dari angkatan, kelas dari admin', () => {
  const st = fresh(); const u = C.user(st, 'u15'); const A = { userId: 'u1', role: 'admin' };
  const d = new Date(C.now()); eq(C.semester(u), (d.getFullYear() - 2024) * 2 + (d.getMonth() >= 7 ? 1 : 0)); eq(C.semester(C.user(st, 'u3')), null);
  ok(['A', 'B'].includes(u.kelas));
  C.saveUser(st, A, { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, kelas: 'ti-5a' }, 'u15'); eq(u.kelas, 'TI-5A');
  throws(() => C.saveUser(st, A, { nomor: u.nomor, name: u.name, email: u.email, prodiId: u.prodiId, roles: u.roles, kelas: 'kelas pagi!' }, 'u15'), 'kelas');
  C.saveUser(st, A, { nomor: '0799', name: 'Dosen Baru', email: 'db@kampus.test', prodiId: 'p1', roles: ['dosen'], kelas: 'A' }); eq(st.users.find((x) => x.nomor === '0799').kelas, null, 'kelas hanya untuk mahasiswa');
});

test('kontak utama: P1, P2, prodi untuk mahasiswa; prodi dan bimbingan untuk dosen; tidak bisa dilepas', () => {
  const st = fresh(); const S13 = { userId: 'u13', role: 'mahasiswa' }, D5 = { userId: 'u5', role: 'dosen' };
  eq(C.mainContacts(st, S13).map((m) => m.label), ['Pembimbing 1', 'Pembimbing 2 · Prodi'], 'P2 sekaligus Prodi digabung');
  const conv = C.conversations(st, S13); eq(conv.slice(0, 2).map((c) => c.main), ['Pembimbing 1', 'Pembimbing 2 · Prodi']); ok(conv[0].pinned);
  throws(() => C.togglePin(st, S13, 'u5'), 'pin');
  eq(C.mainContacts(st, { userId: 'u10', role: 'mahasiswa' }).map((m) => m.label), ['Prodi'], 'belum ada pembimbing: hanya prodi');
  const d = C.mainContacts(st, D5); ok(d.some((m) => m.label === 'Prodi')); ok(d.some((m) => m.id === 'u13' && m.label === 'Bimbingan P1'));
  eq(C.mainContacts(st, { userId: 'u1', role: 'admin' }), []);
});

test('atur pertemuan: ajak, validasi, terima/tolak, batal, terdekat', () => {
  const st = fresh(); const M = { userId: 'u13', role: 'mahasiswa' }, D = { userId: 'u5', role: 'dosen' };
  const ymd = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const besok = ymd(clock + C.HARI), kemarin = ymd(clock - C.HARI);
  const ok1 = { title: 'Bimbingan bab 1', date: besok, time: '10:00', mode: 'tatap', place: 'Ruang dosen lt. 2' };
  throws(() => C.proposeMeeting(st, M, 'u5', Object.assign({}, ok1, { date: kemarin })), 'temu');
  throws(() => C.proposeMeeting(st, M, 'u5', Object.assign({}, ok1, { mode: 'online', place: 'zoom' })), 'temu');
  throws(() => C.proposeMeeting(st, M, 'u11', ok1), 'chat');
  const m = C.proposeMeeting(st, M, 'u5', ok1); eq(m.meet.status, 'menunggu'); ok(st.notifs.some((n) => n.to === 'u5' && /mengajak pertemuan/.test(n.text)));
  throws(() => C.answerMeeting(st, M, m.id, true), 'temu');
  C.answerMeeting(st, D, m.id, true); eq(m.meet.status, 'diterima'); eq(C.upcomingMeetings(st, 'u13', 'u5').length, 1);
  throws(() => C.answerMeeting(st, D, m.id, false), 'temu');
  C.cancelMeeting(st, D, m.id); eq(m.meet.status, 'dibatalkan'); eq(C.upcomingMeetings(st, 'u13').length, 0);
  const m2 = C.proposeMeeting(st, D, 'u13', Object.assign({}, ok1, { mode: 'online', place: 'https://meet.example/abc' }));
  throws(() => C.cancelMeeting(st, M, m2.id), 'temu'); C.answerMeeting(st, M, m2.id, false); eq(m2.meet.status, 'ditolak');
  ok(!C.canEdit(m2, 'u5'), 'undangan tidak bisa diedit seperti teks');
});

test('chat: sematkan obrolan paling banyak 3, tampil paling atas', () => {
  const st = fresh(); const P = { userId: 'u2', role: 'prodi' };
  ok(C.togglePin(st, P, 'u5')); eq(C.conversations(st, P)[0].user.id, 'u5');
  C.togglePin(st, P, 'u3'); C.togglePin(st, P, 'u4'); throws(() => C.togglePin(st, P, 'u6'), 'pin');
  eq(C.togglePin(st, P, 'u3'), false); ok(C.togglePin(st, P, 'u6'));
  throws(() => C.togglePin(st, { userId: 'u10', role: 'mahasiswa' }, 'u12'), 'chat');
});

test('chat: balas pesan dan reaksi seperti WhatsApp', () => {
  const st = fresh(); const D3 = { userId: 'u3', role: 'dosen' }, D4 = { userId: 'u4', role: 'dosen' };
  const a = C.sendMessage(st, D3, 'u4', 'Rapat jam 9?');
  const b = C.sendMessage(st, D4, 'u3', 'Siap', null, a.id); eq(b.replyTo, a.id);
  const other = C.sendMessage(st, { userId: 'u2', role: 'prodi' }, 'u5', 'Lain');
  throws(() => C.sendMessage(st, D4, 'u3', 'Salah', null, other.id), 'chat');
  C.react(st, D4, a.id, '👍'); eq(a.reactions.u4, '👍');
  C.react(st, D4, a.id, '❤️'); eq(a.reactions.u4, '❤️', 'reaksi diganti');
  C.react(st, D4, a.id, '❤️'); ok(!a.reactions.u4, 'reaksi sama menghapus');
  throws(() => C.react(st, D4, a.id, 'x'), 'chat');
  throws(() => C.react(st, { userId: 'u5', role: 'dosen' }, a.id, '👍'), 'chat');
  C.react(st, D3, b.id, '🙏'); C.deleteMessage(st, D4, b.id, true); eq(Object.keys(b.reactions).length, 0);
  throws(() => C.react(st, D3, b.id, '👍'), 'chat'); throws(() => C.sendMessage(st, D3, 'u4', 'Balas', null, b.id), 'chat');
});

fs.writeFileSync(path.join(__dirname, 'trace-core.json'), JSON.stringify([...C.traces].sort(), null, 1));
console.log('Lulus: ' + pass + ', gagal: ' + fails.length);
fails.forEach((f) => console.log('  GAGAL ' + f));
process.exitCode = fails.length ? 1 : 0;
