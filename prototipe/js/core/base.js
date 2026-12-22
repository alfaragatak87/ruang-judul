/* Dasar aturan bisnis: konstanta, galat, pelacak cabang flowchart, Jaccard, kuota, notifikasi.
   Tidak menyentuh DOM agar bisa diuji di Node. Semua fungsi core memakai objek state biasa. */
(function (C) {
  'use strict';

  // Tahap pengajuan. Tahap aktif menahan kuota bidang dan kuota dosen.
  C.STAGE = {
    BIDANG: 'bidang',        // bidang dipilih, menunggu plotting P1
    P1: 'p1',                // P1 ditetapkan, judul belum dikirim (boleh ada draf)
    ACC_P1: 'acc_p1',        // judul menunggu ACC P1
    REVISI: 'revisi',        // perlu revisi dari P1 atau prodi
    ACC_PRODI: 'acc_prodi',  // menunggu ACC judul prodi
    PLOT_P2: 'plot_p2',      // judul disetujui, menunggu P2 dan ACC plotting
    SK: 'sk',                // plotting di-ACC, menunggu SK diterbitkan
    TERBIT: 'terbit',        // SK terbit
    DITOLAK: 'ditolak',
    DIBATALKAN: 'dibatalkan',
  };
  C.TERMINAL = [C.STAGE.DITOLAK, C.STAGE.DIBATALKAN];
  C.SCHEMA = 8;   // naikkan bila bentuk data berubah; data lama di browser otomatis diganti data awal
  C.ROLES = { mahasiswa: 'Mahasiswa', dosen: 'Dosen Pembimbing', prodi: 'Prodi', admin: 'Admin' };
  C.MAX_GAGAL = 5;                 // gagal login berturut-turut sebelum dikunci
  C.LAMA_KUNCI = 15 * 60 * 1000;   // 15 menit
  C.LAMA_TOKEN = 30 * 60 * 1000;   // masa berlaku izin membuat sandi baru setelah kode benar
  C.LAMA_KODE = 10 * 60 * 1000;    // masa berlaku kode verifikasi email
  C.HARI_INGAT = 30;               // lama sesi "Ingat saya" di perangkat yang sama
  C.MIN_SANDI = 8;
  C.HARI = 24 * 60 * 60 * 1000;

  C.now = () => Date.now();
  C.thisYear = () => new Date(C.now()).getFullYear();
  /** Semester berjalan mahasiswa dari angkatan; tahun ajaran mulai Agustus (angkatan 2024 pada Desember 2026 = semester 5). */
  C.semester = (u) => {
    if (!u || !u.angkatan) return null;
    const d = new Date(C.now());
    const n = (d.getFullYear() - u.angkatan) * 2 + (d.getMonth() >= 7 ? 1 : 0);
    return n >= 1 ? n : null;
  };

  // Periode pengajuan per prodi. Tanggal disimpan 'YYYY-MM-DD' (waktu lokal); hari tutup ikut dihitung sampai 23.59.
  C.ymd = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  C.parseDay = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]).getTime() : NaN; };
  /** Keadaan periode prodi. status: kosong (belum diatur) | belum (belum dibuka) | buka | tutup.
      sisaHari = hari menuju buka (status belum) atau menuju tutup (status buka); progres 0..1 untuk bilah waktu. */
  C.periodeOf = (state, prodiId) => {
    const p = (state.prodi.find((x) => x.id === prodiId) || {}).periode;
    if (!p) return { status: 'kosong', open: false };
    const a = C.parseDay(p.mulai), b = C.parseDay(p.selesai) + C.HARI, now = C.now();
    const status = now < a ? 'belum' : now >= b ? 'tutup' : 'buka';
    return {
      status, open: status === 'buka', nama: p.nama, mulai: p.mulai, selesai: p.selesai,
      sisaHari: Math.ceil(((status === 'belum' ? a : b) - now) / C.HARI), progres: Math.min(1, Math.max(0, (now - a) / (b - a))),
    };
  };

  // Pelacak cabang: kunci "NODE|label" sama persis dengan flowchart-revisi-observasi.mmd.
  C.traces = new Set();
  C.trace = (key) => { C.traces.add(key); return key; };

  class CoreError extends Error {
    constructor(code, message) { super(message); this.code = code; }
  }
  C.CoreError = CoreError;
  C.fail = (code, message) => { throw new CoreError(code, message); };

  C.clone = (o) => JSON.parse(JSON.stringify(o));
  C.norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  C.nextId = (state, key) => {
    state.seq[key] = (state.seq[key] || 0) + 1;
    return key + state.seq[key];
  };

  /** Himpunan kata unik: huruf kecil, selain huruf/angka jadi spasi. */
  C.words = (s) => new Set(String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean));

  /** Skor Jaccard 0..100, dibulatkan seperti Math.round. */
  C.jaccard = (a, b) => {
    const x = C.words(a), y = C.words(b);
    const u = new Set([...x, ...y]);
    if (!u.size) return 0;
    return Math.round([...x].filter((w) => y.has(w)).length / u.size * 100);
  };

  // Pencarian data
  C.user = (state, id) => state.users.find((u) => u.id === id);
  C.prodi = (state, id) => state.prodi.find((p) => p.id === id);
  C.bidang = (state, id) => state.bidang.find((b) => b.id === id);
  C.dosen = (state, userId) => state.dosen.find((d) => d.userId === userId);
  C.sub = (state, id) => state.subs.find((s) => s.id === id) || C.fail('notfound', 'Pengajuan tidak ditemukan.');
  C.isActive = (sub) => !C.TERMINAL.includes(sub.stage);
  C.activeSub = (state, mhsId) => state.subs.find((s) => s.mhsId === mhsId && C.isActive(s));
  C.lastSub = (state, mhsId) => state.subs.filter((s) => s.mhsId === mhsId).sort((a, b) => b.createdAt - a.createdAt)[0];
  C.name = (state, userId) => (C.user(state, userId) || {}).name || '-';

  // Kuota (dihitung, bukan disimpan, agar tidak pernah selisih)
  C.bidangUsed = (state, bidangId) => state.subs.filter((s) => s.bidangId === bidangId && C.isActive(s)).length;
  C.bidangLeft = (state, bidangId) => C.bidang(state, bidangId).quota - C.bidangUsed(state, bidangId);
  C.dosenUsed = (state, userId) => state.subs.filter((s) => C.isActive(s) && (s.p1 === userId || s.p2 === userId)).length;
  C.dosenLeft = (state, userId) => {
    const d = C.dosen(state, userId);
    return d ? d.quota - C.dosenUsed(state, userId) : 0;
  };
  /** Akun dosen masih aktif dan masih berperan dosen (admin bisa menonaktifkan atau mencabut peran). */
  C.dosenOk = (state, userId) => { const u = C.user(state, userId); return !!u && u.active && u.roles.includes('dosen'); };
  /** Dosen di bidang itu yang aktif dan kuota bimbingannya masih ada, kecuali yang dikecualikan. */
  C.dosenCandidates = (state, bidangId, exclude = []) => state.dosen
    .filter((d) => d.bidangIds.includes(bidangId) && !exclude.includes(d.userId) && C.dosenOk(state, d.userId) && C.dosenLeft(state, d.userId) > 0)
    .map((d) => d.userId);

  // Riwayat, notifikasi, sesi
  C.touch = (sub, text) => {
    sub.updatedAt = C.now();
    if (text) sub.history.push({ at: sub.updatedAt, text });
  };
  C.notify = (state, userIds, text) => {
    [].concat(userIds).filter(Boolean).forEach((to) => state.notifs.push({ to, text, at: C.now(), read: false }));
  };
  C.prodiUsers = (state, prodiId) => state.users.filter((u) => u.roles.includes('prodi') && u.prodiId === prodiId).map((u) => u.id);
  C.notifyProdi = (state, prodiId, text) => C.notify(state, C.prodiUsers(state, prodiId), text);
  /** Beri tahu mahasiswa di daftar tunggu prodi itu bahwa kuota bertambah. */
  C.notifyWaitlist = (state, prodiId) => {
    const ids = state.waitlist.filter((id) => (C.user(state, id) || {}).prodiId === prodiId);
    C.notify(state, ids, 'Kuota bidang bertambah. Silakan pilih bidang lagi.');
  };
  /** Pastikan sesi berperan tertentu; mengembalikan user. */
  C.need = (state, session, role) => {
    const u = session && C.user(state, session.userId);
    if (!u || !u.active || session.role !== role || !u.roles.includes(role)) C.fail('role', 'Tindakan ini hanya untuk peran ' + C.ROLES[role] + '.');
    return u;
  };
  C.requireText = (v, label) => { if (!String(v || '').trim()) C.fail('empty', label + ' wajib diisi.'); return String(v).trim(); };
})(typeof window !== 'undefined' ? (window.Core = window.Core || {}) : (globalThis.Core = globalThis.Core || {}));
