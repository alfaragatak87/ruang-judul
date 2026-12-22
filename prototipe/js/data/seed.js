/* Data awal (seed) prototipe: prodi, bidang, akun uji, dosen, contoh pengajuan, dan 350 arsip judul.
   Semua data fiktif. Kata sandi akun uji: demo1234 (hanya simulasi, aplikasi asli wajib hash). */
(function (C) {
  'use strict';
  const PW = 'demo1234';
  // [id, prodi, nama, kuota, deskripsi singkat untuk membantu mahasiswa memilih]
  const BIDANG = [
    ['b1', 'p1', 'Rekayasa Perangkat Lunak', 5, 'Membangun aplikasi web atau mobile: analisis kebutuhan, perancangan, dan pengujian.'],
    ['b2', 'p1', 'Machine Learning', 3, 'Model prediksi dan klasifikasi dari data, misalnya pengolahan citra, teks, atau rekomendasi.'],
    ['b3', 'p1', 'Jaringan Komputer', 3, 'Kinerja, keamanan, dan pengelolaan jaringan komputer.'],
    ['b4', 'p1', 'Internet of Things', 1, 'Sensor dan mikrokontroler yang terhubung internet untuk pemantauan atau otomasi.'],
    ['b5', 'p2', 'Manajemen Pemasaran', 4, 'Perilaku konsumen, strategi promosi, dan pemasaran digital.'],
    ['b6', 'p2', 'Manajemen Keuangan', 4, 'Kinerja keuangan, investasi, dan struktur modal perusahaan.'],
    ['b7', 'p2', 'Manajemen SDM', 4, 'Kinerja, motivasi, dan pengembangan karyawan.'],
    ['b8', 'p2', 'Manajemen Operasional', 4, 'Rantai pasok, persediaan, dan mutu produksi.'],
    ['b9', 'p3', 'Akuntansi Keuangan', 3, 'Laporan keuangan dan penerapan standar akuntansi.'],
    ['b10', 'p3', 'Perpajakan', 3, 'Kepatuhan dan perencanaan pajak.'],
    ['b11', 'p3', 'Auditing', 3, 'Pemeriksaan laporan keuangan dan pengendalian internal.'],
    ['b12', 'p3', 'Sistem Informasi Akuntansi', 3, 'Sistem dan teknologi pendukung proses akuntansi.'],
    ['b13', 'p3', 'Akuntansi Sektor Publik', 3, 'Keuangan pemerintah daerah dan lembaga nirlaba.'],
  ];
  // [id, nomor induk, nama, email, prodi, peran, wajib ganti sandi]
  const USERS = [
    ['u1', 'admin', 'Admin Sistem', 'admin@kampus.test', null, ['admin'], false],
    ['u2', '0701', 'Dr. Ratna Pratiwi, M.Kom.', 'ratna@kampus.test', 'p1', ['prodi', 'dosen'], false],
    ['u3', '0702', 'Dr. Bima Santoso, M.Kom.', 'bima@kampus.test', 'p1', ['dosen'], false],
    ['u4', '0703', 'Dina Puspita, M.Kom.', 'dina@kampus.test', 'p1', ['dosen'], false],
    ['u5', '0704', 'Arif Wicaksono, M.Kom.', 'arif@kampus.test', 'p1', ['dosen'], false],
    ['u6', '0801', 'Prodi Manajemen', 'prodi.mnj@kampus.test', 'p2', ['prodi'], false],
    ['u7', '0802', 'Hesti Lestari, M.M.', 'hesti@kampus.test', 'p2', ['dosen'], false],
    ['u8', '0901', 'Prodi Akuntansi', 'prodi.akt@kampus.test', 'p3', ['prodi'], false],
    ['u9', '0902', 'Yoga Pratama, M.Ak.', 'yoga@kampus.test', 'p3', ['dosen'], false],
    ['u10', '2301', 'Alya Putri', 'alya@kampus.test', 'p1', ['mahasiswa'], false],
    ['u11', '2302', 'Rina Marlina', 'rina@kampus.test', 'p1', ['mahasiswa'], false],
    ['u12', '2303', 'Dimas Saputra', 'dimas@kampus.test', 'p1', ['mahasiswa'], false],
    ['u13', '2304', 'Sari Wulandari', 'sari@kampus.test', 'p1', ['mahasiswa'], false],
    ['u14', '2305', 'Bayu Nugroho', 'bayu@kampus.test', 'p1', ['mahasiswa'], true],
    ['u15', '2401', 'Nadia Rahma', 'nadia@kampus.test', 'p2', ['mahasiswa'], false],
    ['u16', '2501', 'Fajar Hidayat', 'fajar@kampus.test', 'p3', ['mahasiswa'], false],
  ];
  // [userId, prodi, bidang, kuota bimbingan]
  const DOSEN = [
    ['u2', 'p1', ['b2'], 2], ['u3', 'p1', ['b1', 'b2'], 3], ['u4', 'p1', ['b1'], 2], ['u5', 'p1', ['b3', 'b4'], 2],
    ['u7', 'p2', ['b5', 'b6', 'b7', 'b8'], 4], ['u9', 'p3', ['b9', 'b10', 'b11', 'b12', 'b13'], 4],
  ];
  const PRODI_ID = { Informatika: 'p1', Manajemen: 'p2', Akuntansi: 'p3' };

  function sub(id, mhsId, prodiId, bidangId, stage, extra, ageDays) {
    const t = C.now() - ageDays * C.HARI;
    return Object.assign({
      id, mhsId, prodiId, bidangId, stage, p1: null, p2: null, judul: '', deskripsi: '', draft: null,
      note: '', revisionBy: '', revisions: [], history: [{ at: t, text: 'Bidang dipilih.' }], sk: [],
      prodiApprovedTitle: null, createdAt: t, updatedAt: t, delayNotified: false,
    }, extra);
  }

  /** Periode contoh: Informatika dan Manajemen sedang dibuka (tutup 9 hari lagi), Akuntansi sudah ditutup. */
  const periodeAwal = (prodiId) => {
    const y = C.thisYear(), at = (d) => C.ymd(C.now() + d * C.HARI);
    return prodiId === 'p3' ? { nama: 'Genap ' + (y - 1) + '/' + y, mulai: at(-60), selesai: at(-20) }
      : { nama: 'Ganjil ' + y + '/' + (y + 1), mulai: at(-10), selesai: at(9) };
  };

  /** Buat state awal baru. Dipanggil saat pertama kali atau saat reset data demo. */
  C.seed = function () {
    const state = {
      // Penghitung ID dimulai di atas ID data awal agar tidak bentrok.
      schema: C.SCHEMA, seq: { s: 100, t: 1000, c: 0, tok: 0, b: 100, p: 100, u: 100, m: 100 },
      prodi: [['p1', 'Informatika', 'INF'], ['p2', 'Manajemen', 'MNJ'], ['p3', 'Akuntansi', 'AKT']]
        .map(([id, name, code]) => ({ id, name, code, threshold: 70, inactiveDays: 30, periode: periodeAwal(id) })),
      bidang: BIDANG.map(([id, prodiId, name, quota, desc]) => ({ id, prodiId, name, quota, desc })),
      users: USERS.map(([id, nomor, name, email, prodiId, roles, must]) => ({
        id, nomor, name, email, prodiId, roles, password: PW, mustChange: must, active: true, failCount: 0, lockedUntil: 0,
        // Angkatan mahasiswa dari dua digit awal NIM (data kampus); kontak dilengkapi pengguna sendiri.
        angkatan: roles.includes('mahasiswa') ? 2000 + Number(nomor.slice(0, 2)) : null, kelas: roles.includes('mahasiswa') ? (Number(nomor.slice(-1)) % 2 ? 'A' : 'B') : null, hp: '', emailPribadi: '', emailVerified: false,
      })),
      dosen: DOSEN.map(([userId, prodiId, bidangIds, quota]) => ({ userId, prodiId, bidangIds, quota })),
      subs: [], titles: [], changes: [], notifs: [], waitlist: [], tokens: [], codes: [], pwHelp: [], imports: [], skSeq: {}, reviews: [], messages: [],
    };
    const bidangByName = (prodiId, name) => state.bidang.find((b) => b.prodiId === prodiId && b.name === name);
    (window.ARSIP_AWAL || []).forEach(([judul, tahun, prodiName, bidangName], i) => {
      const prodiId = PRODI_ID[prodiName];
      const b = bidangByName(prodiId, bidangName);
      if (b) state.titles.push({ id: 't' + (i + 1), prodiId, bidangId: b.id, judul, tahun, status: 'arsip', subId: null });
    });
    // Contoh pengajuan agar setiap antrean punya isi saat demo.
    state.subs.push(sub('s1', 'u11', 'p1', 'b1', C.STAGE.BIDANG, {}, 2));
    state.subs.push(sub('s2', 'u12', 'p1', 'b1', C.STAGE.ACC_P1, {
      p1: 'u3', judul: 'Sistem Informasi Inventaris Laboratorium Berbasis Android',
      deskripsi: 'Pencatatan alat laboratorium dan peminjamannya oleh mahasiswa.',
    }, 40));
    state.subs.push(sub('s3', 'u13', 'p1', 'b4', C.STAGE.TERBIT, {
      p1: 'u5', p2: 'u2', judul: 'Sistem Monitoring Suhu Ruang Server Berbasis IoT Menggunakan ESP32',
      deskripsi: 'Pemantauan suhu ruang server dengan notifikasi ke ponsel.',
      prodiApprovedTitle: 'Sistem Monitoring Suhu Ruang Server Berbasis IoT Menggunakan ESP32',
      sk: [{ nomor: '001/SK-PJ/INF/2026', versi: 1, judul: 'Sistem Monitoring Suhu Ruang Server Berbasis IoT Menggunakan ESP32', at: C.now() - 5 * C.HARI }],
    }, 5));
    state.skSeq.p1 = 1;
    // Contoh permintaan bantuan kata sandi agar kotak bantuan di Kelola akun punya isi saat demo.
    state.pwHelp.push({ id: 'h1', userId: 'u11', ident: 'rina@kampus.test', kind: 'bantuan', at: C.now() - 2 * 60 * 60 * 1000 });
    // Riwayat keputusan P1 untuk rekap respons dosen (judul Sari diputus Arif dalam 2 hari).
    state.reviews.push({ dosenId: 'u5', subId: 's3', result: 'acc', from: C.now() - 20 * C.HARI, at: C.now() - 18 * C.HARI });
    // Aktivitas terakhir (status aktif) dan contoh percakapan; semua fiktif.
    const ago = (min) => C.now() - min * 60 * 1000;
    Object.entries({ u1: 1, u2: 180, u3: 1, u4: 2, u10: 1440, u12: 4320 }).forEach(([id, min]) => { state.users.find((u) => u.id === id).lastSeen = ago(min); });
    state.messages.push(
      { id: 'm1', from: 'u3', to: 'u4', text: 'Bu Dina, judul Dimas tentang inventaris lab cukup mirip arsip 2023. Boleh minta pendapat?', at: ago(50), read: true },
      { id: 'm2', from: 'u4', to: 'u3', text: 'Boleh, Pak. Nanti sore saya lihat skor kemiripannya.', at: ago(45), read: false },
      { id: 'm3', from: 'u1', to: 'u2', text: 'Bu Ratna, periode Ganjil sudah dibuka. Kuota bidang IoT sudah penuh.', at: ago(1440), read: false },
    );
    state.titles.push({ id: 't901', prodiId: 'p1', bidangId: 'b1', judul: state.subs[1].judul, tahun: 2026, status: 'diproses', subId: 's2' });
    state.titles.push({ id: 't902', prodiId: 'p1', bidangId: 'b4', judul: state.subs[2].judul, tahun: 2026, status: 'disetujui', subId: 's3' });
    return state;
  };
})(typeof window !== 'undefined' ? window.Core : globalThis.Core);
