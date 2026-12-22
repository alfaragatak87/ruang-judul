/* Uji UI otomatis di browser: buka index.html?walk=1 (data terpisah dari demo). Menekan tombol keputusan
   (data-edge) seperti pengguna, lalu memeriksa layar tujuan sesuai flowchart. Hasil di window.__walk. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  let offset = 0; C.now = () => Date.now() + offset;
  const log = []; const fails = [];
  const st = () => App.state;
  const scr = () => App.route.screen;
  function expect(s, m) { if (scr() !== s) throw new Error((m || '') + ' layar ' + scr() + ' != ' + s); }
  function el(sel) { return document.querySelector('#modal:not([hidden]) ' + sel) || document.querySelector('#screen ' + sel); }
  /** Klik tombol keputusan berdasarkan kunci cabang; filter data-* bila ada beberapa. */
  function edge(key, filter) {
    const all = [...document.querySelectorAll('#modal:not([hidden]) [data-edge], #screen [data-edge], #topbar [data-edge], #sidebar [data-edge]')].filter((b) => b.dataset.edge === key);
    const b = all.find((x) => Object.entries(filter || {}).every(([k, v]) => x.dataset[k] === v));
    if (!b) throw new Error('Tombol tidak ada: ' + key + ' di ' + scr());
    b.click(); yes();
  }
  /** Jawab "Ya" pada dialog konfirmasi umum (tombol ber-data-confirm) seperti pengguna. */
  function yes() { const y = document.querySelector('#modal:not([hidden]) [data-act="confirmYes"]'); if (y) y.click(); }
  function act(name, filter) {
    const b = [...document.querySelectorAll('#modal:not([hidden]) [data-act], #screen [data-act], #topbar [data-act], #sidebar [data-act]')].find((x) => x.dataset.act === name && Object.entries(filter || {}).every(([k, v]) => x.dataset[k] === v));
    if (!b) throw new Error('Aksi tidak ada: ' + name + ' di ' + scr());
    b.click(); yes();
  }
  /** Isi kolom seperti mengetik: kirim event input agar tampilan yang bergantung isian (kotak kode, tombol) ikut berubah. */
  const fill = (id, v) => { const e = document.getElementById(id); if (!e) throw new Error('Isian tidak ada: ' + id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  const radio = (name, v) => { const e = el(`input[name="${name}"][value="${v}"]`); if (!e) throw new Error('Pilihan tidak ada: ' + name + '=' + v); e.checked = true; };
  const subOf = (mhs) => C.activeSub(st(), mhs).id;
  /** Centang pernyataan yakin sebelum memilih bidang (bidang tidak bisa dibatalkan). */
  /** Isi checklist dan catatan ACC dosen (wajib sebelum menyetujui). */
  const accForm = () => { document.querySelectorAll('input[name="acc"]').forEach((e) => { e.checked = true; }); fill('f-accnote', 'Judul jelas dan sesuai bidang.'); };
  const yakin = () => { const e = document.getElementById('f-yakin'); if (!e) throw new Error('Centang yakin tidak ada'); e.checked = true; };
  function login(nomor, pw, role) {
    App.session = null; sessionStorage.clear(); App.go('LOGIN');
    fill('f-id', nomor); fill('f-pw', pw || 'demo1234'); edge('LOGIN_ACT|Masuk');
    if (role) { expect('ROLE_PICK'); act('pickRole', { role }); }
  }
  function step(name, fn) { try { fn(); log.push('OK ' + name); } catch (e) { fails.push(name + ': ' + e.message); } }

  App.state = C.seed(); App.save(); C.traces.clear();
  UI.acts.impTemplate = () => UI.toast('(uji) template tidak diunduh');

  step('Lupa sandi: kode, kirim ulang, kode salah, atur ulang, hubungi admin', () => {
    App.go('LOGIN'); edge('LOGIN_ACT|Lupa kata sandi'); expect('FORGOT');
    fill('f-email', 'nadia@kampus.test'); act('forgot'); expect('FORGOT');
    edge('FORGOT_ACT|Kirim ulang kode'); fill('f-kode', '12');
    if (!document.querySelector('.otp-submit').disabled) throw new Error('Verifikasi harus nonaktif sebelum 6 digit');
    fill('f-kode', '000000'); edge('FORGOT_ACT|Verifikasi'); expect('FORGOT', 'kode salah tetap di layar kode');
    fill('f-kode', App.route.p.code); edge('FORGOT_ACT|Verifikasi'); expect('CHANGE_PW');
    fill('f-pw1', 'sandiNadia1'); fill('f-pw2', 'sandiNadia1'); act('changePw'); expect('LOGIN');
    login('2401', 'sandiNadia1'); expect('M_DASH'); edge('M_MENU|Keluar'); expect('FINISH');
    App.go('LOGIN'); edge('LOGIN_ACT|Lupa kata sandi'); fill('f-email', 'rina@kampus.test'); act('forgot'); edge('FORGOT_ACT|Hubungi admin'); expect('LOGIN');
    if (!C.pwHelpList(st()).some((h) => h.userId === 'u11' && h.kind === 'bantuan')) throw new Error('permintaan bantuan tidak tercatat');
  });
  step('Ingat saya 30 hari saat aplikasi dibuka lagi', () => {
    App.session = null; sessionStorage.clear(); App.go('LOGIN');
    fill('f-id', '2301'); fill('f-pw', 'demo1234'); document.getElementById('f-ingat').checked = true; edge('LOGIN_ACT|Masuk'); expect('M_DASH');
    App.session = null; sessionStorage.clear(); App.restore(); expect('M_DASH', 'sesi tersimpan harus dipakai');
    offset += 31 * C.HARI; App.session = null; sessionStorage.clear(); App.restore(); expect('LOGIN', 'lewat 30 hari harus login');
    offset -= 31 * C.HARI;
  });
  step('Gagal 5 kali lalu terkunci, buka setelah 15 menit', () => {
    for (let i = 0; i < 5; i++) login('2501', 'salah');
    login('2501', 'demo1234'); expect('LOGIN'); offset += 16 * 60 * 1000; login('2501', 'demo1234'); expect('M_DASH');
  });
  step('Login pertama wajib ganti sandi', () => { login('2305'); expect('CHANGE_PW'); fill('f-pw1', 'sandiBayu1'); fill('f-pw2', 'sandiBayu1'); act('changePw'); expect('M_DASH'); });
  step('Multi peran dan ganti peran', () => {
    login('0701', null, 'prodi'); expect('P_DASH'); edge('P_MENU|Ganti peran'); act('pickRole', { role: 'dosen' }); expect('D_DASH');
    edge('D_MENU|Ganti peran'); act('pickRole', { role: 'prodi' }); expect('P_DASH'); edge('P_MENU|Keluar'); expect('FINISH');
  });
  step('Mahasiswa: periode ditutup', () => {
    login('2501'); expect('M_DASH'); edge('M_MENU|Pilih bidang'); expect('M_DASH');
    if (C.activeSub(st(), 'u16')) throw new Error('bidang tersimpan padahal periode tutup');
  });
  step('Mahasiswa: menu sebelum bidang, pilih tanpa yakin, pilih', () => {
    login('2301'); expect('M_DASH'); edge('M_MENU|Ajukan judul'); expect('M_DASH');
    edge('M_MENU|Pantau status'); expect('M_STATUS'); act('go', { to: 'M_DASH' });
    edge('M_MENU|Pilih bidang'); expect('M_BIDANG'); edge('M_BIDANG_CONF|Batal'); expect('M_DASH');
    edge('M_MENU|Pilih bidang'); radio('bidang', 'b1'); edge('M_BIDANG_CONF|Ya'); expect('M_BIDANG', 'tanpa centang yakin harus tetap di daftar');
    yakin(); edge('M_BIDANG_CONF|Ya'); expect('M_STATUS'); act('go', { to: 'M_DASH' });
    edge('M_MENU|Pilih bidang'); expect('M_DASH');
    if (document.querySelector('[data-act="mCancel"]')) throw new Error('tombol batal bidang masih ada');
  });
  step('Prodi: plotting P1', () => {
    login('0701', null, 'prodi'); edge('P_MENU|Plotting P1'); expect('P_QUEUE_P1'); edge('P_QP1_ACT|Kembali'); expect('P_DASH');
    edge('P_MENU|Plotting P1'); edge('P_QP1_ACT|Buka', { sub: subOf('u10') }); expect('P_P1'); edge('P_P1_CONF|Tidak'); expect('P_QUEUE_P1');
    edge('P_QP1_ACT|Buka', { sub: subOf('u10') }); edge('P_P1_CONF|Ya'); expect('P_P1', 'tanpa pilihan');
    radio('p1', 'u4'); edge('P_P1_CONF|Ya'); expect('P_QUEUE_P1');
  });
  step('Mahasiswa: ajukan judul, Jaccard, draf, kirim', () => {
    login('2301'); edge('M_MENU|Ajukan judul'); expect('M_FORM');
    fill('f-judul', 'Sistem Informasi Penjualan Berbasis Web pada Toko Bangunan'); edge('M_ACT|Cek kemiripan'); expect('M_FORM');
    fill('f-judul', 'Aplikasi Penjadwalan Praktikum Laboratorium Berbasis Web'); fill('f-desk', 'Jadwal lab.'); edge('M_ACT|Cek kemiripan');
    edge('M_ACT|Simpan draf'); expect('M_DASH'); edge('M_MENU|Ajukan judul'); edge('M_ACT|Batal'); expect('M_DASH');
    edge('M_MENU|Ajukan judul'); fill('f-desk', 'Jadwal lab.'); edge('M_ACT|Kirim'); edge('M_CONFIRM|Tidak'); expect('M_FORM');
    edge('M_ACT|Kirim'); edge('M_CONFIRM|Ya'); expect('M_STATUS');
  });
  step('Dosen P1: navigasi dan minta revisi', () => {
    login('0703'); edge('D_MENU|Judul masuk (sebagai P1)'); expect('D_QUEUE'); edge('D_QUEUE_ACT|Kembali'); expect('D_DASH');
    edge('D_MENU|Judul masuk (sebagai P1)'); edge('D_QUEUE_ACT|Buka', { sub: subOf('u10') }); expect('D_REVIEW'); edge('D_DEC|Kembali'); expect('D_QUEUE');
    edge('D_QUEUE_ACT|Buka', { sub: subOf('u10') }); edge('D_DEC|Minta revisi'); expect('D_NOTE'); edge('D_CONF_REV|Tidak'); expect('D_REVIEW');
    edge('D_DEC|Minta revisi'); fill('f-note', 'Perjelas objek penelitian'); edge('D_CONF_REV|Ya'); expect('D_QUEUE');
    act('go', { to: 'D_DASH' }); edge('D_MENU|Mahasiswa bimbingan'); expect('D_LIST'); act('go', { to: 'D_DASH' });
    edge('D_MENU|Usul perubahan judul'); expect('D_CHANGE_LIST'); act('go', { to: 'D_DASH' }); edge('D_MENU|Keluar'); expect('FINISH');
  });
  const revisi = (judul) => { login('2301'); edge('M_MENU|Pantau status'); fill('f-judul', judul); edge('M_REV_CONF|Ya'); expect('M_STATUS'); };
  const p1Acc = (nomor, mhs) => { login(nomor); edge('D_MENU|Judul masuk (sebagai P1)'); edge('D_QUEUE_ACT|Buka', { sub: subOf(mhs) }); edge('D_DEC|Setujui judul'); accForm(); edge('D_CONF_ACC|Ya'); expect('D_QUEUE'); };
  step('Mahasiswa revisi: batal lalu kirim', () => {
    login('2301'); edge('M_MENU|Pantau status'); expect('M_STATUS'); edge('M_REV_CONF|Batal'); expect('M_DASH');
    revisi('Aplikasi Penjadwalan Praktikum Laboratorium Komputer Berbasis Web');
  });
  step('Dosen P1: konfirmasi Tidak lalu setujui', () => {
    login('0703'); edge('D_MENU|Judul masuk (sebagai P1)'); edge('D_QUEUE_ACT|Buka', { sub: subOf('u10') }); edge('D_DEC|Setujui judul');
    expect('D_ACC'); edge('D_CONF_ACC|Ya'); expect('D_ACC', 'tanpa checklist harus tetap di form');
    edge('D_CONF_ACC|Tidak'); expect('D_REVIEW'); edge('D_DEC|Setujui judul'); accForm(); edge('D_CONF_ACC|Ya'); expect('D_QUEUE');
  });
  step('Prodi ACC judul: revisi, tolak Tidak, ACC', () => {
    login('0701', null, 'prodi'); edge('P_MENU|ACC judul'); expect('P_QUEUE_FINAL'); edge('P_QFINAL_ACT|Kembali'); expect('P_DASH');
    edge('P_MENU|ACC judul'); edge('P_QFINAL_ACT|Buka', { sub: subOf('u10') }); expect('P_FINAL'); edge('P_FINAL_DEC|Kembali'); expect('P_QUEUE_FINAL');
    edge('P_QFINAL_ACT|Buka', { sub: subOf('u10') }); edge('P_FINAL_DEC|Perlu revisi'); expect('P_FNOTE'); edge('P_FCONF_REV|Tidak'); expect('P_FINAL');
    edge('P_FINAL_DEC|Perlu revisi'); fill('f-note', 'Sesuaikan scope'); edge('P_FCONF_REV|Ya'); expect('P_QUEUE_FINAL');
    revisi('Aplikasi Penjadwalan Praktikum Laboratorium Informatika'); p1Acc('0703', 'u10');
    login('0701', null, 'prodi'); edge('P_MENU|ACC judul'); edge('P_QFINAL_ACT|Buka', { sub: subOf('u10') });
    edge('P_FINAL_DEC|Tolak, di luar scope'); expect('P_REASON'); edge('P_FCONF_REJ|Tidak'); expect('P_FINAL');
    edge('P_FINAL_DEC|ACC judul'); edge('P_FCONF_ACC|Tidak'); expect('P_FINAL'); edge('P_FINAL_DEC|ACC judul'); edge('P_FCONF_ACC|Ya'); expect('P_PLOT');
  });
  step('Prodi tolak judul lain (Dimas)', () => {
    p1Acc('0702', 'u12'); login('0701', null, 'prodi'); edge('P_MENU|ACC judul'); edge('P_QFINAL_ACT|Buka', { sub: subOf('u12') });
    edge('P_FINAL_DEC|Tolak, di luar scope'); fill('f-note', 'Di luar scope bidang'); edge('P_FCONF_REJ|Ya'); expect('P_QUEUE_FINAL');
  });
  step('Plotting P2: kembali, ganti P1, ACC, SK', () => {
    login('0701', null, 'prodi'); edge('P_MENU|Plotting P2'); edge('P_QPLOT_ACT|Kembali'); expect('P_DASH');
    edge('P_MENU|Plotting P2'); edge('P_QPLOT_ACT|Buka', { sub: subOf('u10') }); expect('P_PLOT'); edge('P_PLOT_DEC|Kembali'); expect('P_QUEUE_PLOT');
    edge('P_QPLOT_ACT|Buka', { sub: subOf('u10') }); edge('P_PLOT_DEC|Perlu ganti P1'); expect('P_FIX'); radio('fix', 'u3'); act('pFix'); expect('P_QUEUE_PLOT');
    p1Acc('0702', 'u10');
    login('0701', null, 'prodi'); edge('P_MENU|Plotting P2'); edge('P_QPLOT_ACT|Buka', { sub: subOf('u10') });
    edge('P_PLOT_DEC|Ya'); edge('P_CONF_PLOT|Tidak'); expect('P_PLOT'); edge('P_PLOT_DEC|Ya'); edge('P_CONF_PLOT|Ya'); expect('P_PLOT', 'tanpa P2');
    radio('p2', 'u4'); edge('P_PLOT_DEC|Ya'); edge('P_CONF_PLOT|Ya'); expect('P_SK'); edge('P_SK_DEC|Nanti'); expect('P_DASH');
    edge('P_MENU|SK menunggu terbit'); edge('P_SK_DEC|Ya', { sub: subOf('u10') }); expect('P_DASH');
    if (C.activeSub(st(), 'u10').stage !== 'terbit') throw new Error('SK belum terbit');
  });
  step('Perubahan judul: dosen usul, prodi tolak lalu setujui', () => {
    const usul = () => { login('0703'); edge('D_MENU|Usul perubahan judul'); act('go', { to: 'D_CHANGE' }); fill('f-judul', 'Aplikasi Penjadwalan Praktikum Lab Terpadu'); fill('f-alasan', 'Objek diperluas'); };
    usul(); edge('D_CH_ACT|Cek kemiripan'); expect('D_CHANGE'); edge('D_CH_ACT|Batal'); expect('D_DASH');
    usul(); edge('D_CH_ACT|Kirim'); edge('D_CHANGE_CONF|Tidak'); expect('D_CHANGE'); edge('D_CH_ACT|Kirim'); edge('D_CHANGE_CONF|Ya'); expect('D_DASH');
    login('0701', null, 'prodi'); edge('P_MENU|Perubahan judul'); edge('P_QCHANGE_ACT|Kembali'); expect('P_DASH');
    edge('P_MENU|Perubahan judul'); edge('P_QCHANGE_ACT|Buka'); expect('P_CHANGE'); edge('P_CHANGE_DEC|Kembali'); expect('P_QUEUE_CHANGE');
    edge('P_QCHANGE_ACT|Buka'); edge('P_CHANGE_DEC|Tidak'); expect('P_CHANGE_NOTE'); edge('P_CONF_CREJ|Tidak'); expect('P_CHANGE');
    edge('P_CHANGE_DEC|Tidak'); fill('f-note', 'Belum perlu'); edge('P_CONF_CREJ|Ya'); expect('P_QUEUE_CHANGE');
    usul(); edge('D_CH_ACT|Kirim'); edge('D_CHANGE_CONF|Ya');
    login('0701', null, 'prodi'); edge('P_MENU|Perubahan judul'); edge('P_QCHANGE_ACT|Buka'); edge('P_CHANGE_DEC|Ya'); edge('P_CHANGE_CONF|Tidak'); expect('P_CHANGE');
    edge('P_CHANGE_DEC|Ya'); edge('P_CHANGE_CONF|Ya'); expect('P_QUEUE_CHANGE');
    if (C.activeSub(st(), 'u10').sk.length !== 2) throw new Error('SK versi 2 tidak terbit');
  });
  step('Prodi: data prodi, arsip, tidak aktif', () => {
    login('0701', null, 'prodi'); edge('P_MENU|Bidang, dosen, kuota, ambang'); edge('P_MASTER_CONF|Tidak'); expect('P_DASH');
    edge('P_MENU|Bidang, dosen, kuota, ambang'); fill('fb-b4', '0'); edge('P_MASTER_CONF|Ya'); expect('P_MASTER', 'kuota terlalu kecil');
    fill('fb-b4', '2'); edge('P_MASTER_CONF|Ya'); expect('P_DASH');
    edge('P_MENU|Arsip judul lama'); fill('f-judul', 'Sistem Informasi Penjualan Berbasis Web pada Toko Bangunan'); fill('f-tahun', '2020'); edge('P_ARCH_ACT|Simpan'); expect('P_ARCHIVE');
    fill('f-judul', 'Judul Arsip Uji Antarmuka'); fill('f-tahun', '2020'); edge('P_ARCH_ACT|Simpan'); edge('P_ARCH_ACT|Selesai / batal'); expect('P_DASH');
    C.sub(st(), 's1').updatedAt -= 60 * C.HARI;
    edge('P_MENU|Pengajuan tidak aktif'); expect('P_INACTIVE'); edge('P_INACT_ACT|Kirim pengingat', { sub: 's1' }); edge('P_INACT_ACT|Lepas pengajuan', { sub: 's1' });
    edge('P_RELEASE_CONF|Tidak'); expect('P_INACTIVE'); edge('P_INACT_ACT|Lepas pengajuan', { sub: 's1' }); edge('P_RELEASE_CONF|Ya'); expect('P_INACTIVE');
    edge('P_INACT_ACT|Kembali'); expect('P_DASH');
  });
  step('Kuota bidang baru saja penuh dan semua penuh', () => {
    login('2305', 'sandiBayu1'); edge('M_MENU|Pilih bidang'); expect('M_BIDANG');
    C.bidang(st(), 'b2').quota = C.bidangUsed(st(), 'b2'); radio('bidang', 'b2'); yakin(); edge('M_BIDANG_CONF|Ya'); expect('M_BIDANG', 'harus kembali ke daftar');
    edge('M_BIDANG_CONF|Batal'); st().bidang.filter((b) => b.prodiId === 'p1').forEach((b) => { b.quota = C.bidangUsed(st(), b.id); });
    edge('M_MENU|Pilih bidang'); expect('M_DASH'); if (!st().waitlist.includes('u14')) throw new Error('tidak masuk daftar tunggu');
  });
  step('Admin: akun, bidang, dosen', () => {
    login('admin'); edge('A_MENU|Kelola akun'); expect('A_USERS');
    edge('A_USERS_ACT|Tambah akun'); edge('A_USERS_CONF|Tidak'); expect('A_USERS');
    edge('A_USERS_ACT|Tambah akun'); fill('f-nomor', '2399'); fill('f-nama', 'Uji Akun'); fill('f-email', 'uji@kampus.test'); fill('f-prodi', 'p1');
    el('input[name="roles"][value="mahasiswa"]').checked = true; edge('A_USERS_CONF|Ya'); expect('A_USERS'); act('close');
    if (!st().users.some((u) => u.nomor === '2399')) throw new Error('akun baru tidak tersimpan');
    edge('A_USERS_ACT|Ubah', { edit: 'u12' }); fill('f-nama', 'Dimas Saputra'); edge('A_USERS_CONF|Ya'); expect('A_USERS');
    edge('A_USERS_ACT|Nonaktifkan atau aktifkan', { user: 'u12' }); edge('A_USERS_CONF|Tidak'); expect('A_USERS');
    edge('A_USERS_ACT|Nonaktifkan atau aktifkan', { user: 'u12' }); edge('A_USERS_CONF|Ya'); if (C.user(st(), 'u12').active) throw new Error('akun tidak nonaktif');
    edge('A_USERS_ACT|Nonaktifkan atau aktifkan', { user: 'u12' }); edge('A_USERS_CONF|Ya'); if (!C.user(st(), 'u12').active) throw new Error('akun tidak aktif lagi');
    edge('A_USERS_ACT|Reset kata sandi', { user: 'u11' }); edge('A_USERS_CONF|Ya'); act('close');
    if (C.pwHelpList(st()).some((h) => h.userId === 'u11')) throw new Error('permintaan bantuan Rina belum tertutup');
    edge('A_MENU|Data prodi, bidang, kuota'); expect('A_PRODI'); act('go', { to: 'A_BIDANG_LIST', prodi: 'p1' });
    edge('A_BIDANG_ACT|Tambah bidang'); expect('A_BIDANG_FORM'); edge('A_FORM_ACT|Batal'); expect('A_BIDANG_LIST');
    edge('A_BIDANG_ACT|Tambah bidang'); edge('A_FORM_ACT|Simpan'); expect('A_BIDANG_FORM', 'nama kosong');
    fill('f-nama', 'Data Science'); fill('f-kuota', '3'); edge('A_FORM_ACT|Simpan'); expect('A_BIDANG_LIST');
    const nb = st().bidang.find((b) => b.name === 'Data Science').id;
    edge('A_BIDANG_ACT|Ubah nama atau kuota', { bidang: nb }); fill('f-kuota', '4'); edge('A_FORM_ACT|Simpan'); expect('A_BIDANG_LIST');
    edge('A_BIDANG_ACT|Hapus bidang', { bidang: 'b1' }); expect('A_BIDANG_LIST');
    edge('A_BIDANG_ACT|Hapus bidang', { bidang: nb }); edge('A_DEL_CONF|Tidak'); expect('A_BIDANG_LIST');
    edge('A_BIDANG_ACT|Hapus bidang', { bidang: nb }); edge('A_DEL_CONF|Ya'); edge('A_BIDANG_ACT|Kembali'); expect('A_DASH');
    edge('A_MENU|Dosen dan kuota bimbingan'); edge('A_DOSEN_ACT|Atur dosen', { user: 'u3' }); expect('A_DOSEN_FORM'); edge('A_DOSEN_FORM_ACT|Batal'); expect('A_DOSEN_LIST');
    edge('A_DOSEN_ACT|Atur dosen', { user: 'u3' }); document.querySelectorAll('input[name="bid"]').forEach((x) => { x.checked = false; }); edge('A_DOSEN_FORM_ACT|Simpan'); expect('A_DOSEN_FORM', 'tanpa bidang');
    radio('bid', 'b1'); fill('f-kuota', '5'); edge('A_DOSEN_FORM_ACT|Simpan'); expect('A_DOSEN_LIST'); edge('A_DOSEN_ACT|Kembali'); expect('A_DASH');
  });
  step('Admin: impor Excel semua jenis dan cabang', () => {
    login('admin'); edge('A_MENU|Impor data Excel'); edge('A_IMP_TYPE|Kembali'); expect('A_DASH'); edge('A_MENU|Impor data Excel');
    ['Prodi, bidang, kuota', 'Dosen per bidang dan kuota', 'Akun mahasiswa dan dosen'].forEach((l) => { edge('A_IMP_TYPE|' + l); expect('A_IMP_MENU'); edge('A_IMP_MENU|Kembali'); expect('A_IMP_TYPE'); });
    edge('A_IMP_TYPE|Arsip judul lama'); edge('A_IMP_MENU|Unduh template'); edge('A_IMP_MENU|Unggah file'); expect('A_IMP_FILE');
    UI.impProcess('arsip', [['Kolom Salah']], 'salah.xlsx'); expect('A_IMP_MENU');
    const make = (rows) => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([C.TEMPLATES.arsip.cols].concat(rows)), 'Isi data'); return UI.readXlsx(new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }))); };
    const good = make([['Judul Impor Uji Satu', 2022, 'Informatika', 'Machine Learning'], ['X', 1990, 'Hukum', 'Pidana']]);
    UI.impProcess('arsip', good, 'arsip.xlsx'); expect('A_IMP_PREVIEW'); edge('A_IMP_ACT|Batal, tidak menyimpan'); expect('A_IMP_MENU');
    UI.impProcess('arsip', good, 'arsip.xlsx'); edge('A_IMP_ACT|Perbaiki file lalu unggah ulang'); expect('A_IMP_FILE');
    UI.impProcess('arsip', make([['X', 1990, 'Hukum', 'Pidana']]), 'arsip.xlsx'); edge('A_IMP_ACT|Simpan baris valid'); expect('A_IMP_PREVIEW', 'tanpa baris valid');
    UI.impProcess('arsip', good, 'arsip.xlsx'); edge('A_IMP_ACT|Simpan baris valid'); edge('A_IMP_CONF|Tidak'); expect('A_IMP_PREVIEW');
    edge('A_IMP_ACT|Simpan baris valid'); edge('A_IMP_CONF|Ya'); expect('A_IMP_RESULT');
    if (!st().titles.some((t) => t.judul === 'Judul Impor Uji Satu')) throw new Error('arsip impor tidak tersimpan');
    act('go', { to: 'A_DASH' }); edge('A_MENU|Pantau semua proses'); expect('A_MONITOR'); act('go', { to: 'A_DASH' });
    edge('A_MENU|Uji sebagai peran lain'); expect('A_SWITCH'); act('go', { to: 'A_DASH' }); edge('A_MENU|Keluar'); expect('FINISH');
  });

  window.__walk = { ok: log.length, fails, traces: [...C.traces].sort() };
  window.UI.toast('Uji UI: ' + log.length + ' langkah lulus, ' + fails.length + ' gagal, ' + C.traces.size + ' cabang dilalui', fails.length ? 'err' : 'ok');
  console.log('UI WALK', JSON.stringify({ ok: log.length, fails }));
})();
