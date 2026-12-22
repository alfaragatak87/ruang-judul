/* Navigasi per peran: grup menu sidebar. Setiap item membawa kunci cabang menu flowchart (NODE|label)
   dan daftar layar yang membuatnya aktif. Badge hanya dari jumlah antrean nyata. */
(function () {
  'use strict';
  const C = window.Core;
  const go = (to) => ({ act: 'go', data: { to } });
  // Alasan menu mahasiswa terkunci (teks kosong = terbuka). Menu tetap bisa diketuk: gerbang flowchart menampilkan alasannya.
  const lockBidang = (st, ses) => {
    const u = C.user(st, ses.userId);
    if (C.activeSub(st, u.id)) return 'Bidang sudah dipilih';
    return C.periodeOf(st, u.prodiId).open ? '' : 'Periode pengajuan ditutup';
  };
  const lockJudul = (st, ses) => {
    const u = C.user(st, ses.userId); const sub = C.activeSub(st, u.id);
    if (!sub || sub.stage === 'bidang') return 'Terbuka setelah P1 ditetapkan';
    if (sub.stage !== 'p1') return 'Judul sudah dikirim';
    return C.periodeOf(st, u.prodiId).open ? '' : 'Periode pengajuan ditutup';
  };
  window.NAV = {
    mahasiswa: { node: 'M_MENU', home: 'M_DASH', groups: [
      ['Utama', [{ label: 'Dashboard', icon: 'home', ...go('M_DASH'), screens: ['M_DASH'], plain: true }]],
      ['Pengajuan', [
        { label: 'Pilih bidang', icon: 'layers', act: 'mBidang', screens: ['M_BIDANG'], tab: 'Bidang', lock: lockBidang },
        { label: 'Ajukan judul', icon: 'pen', act: 'mAjukan', screens: ['M_FORM'], tab: 'Judul', lock: lockJudul },
        { label: 'Pantau status', icon: 'clock', ...go('M_STATUS'), screens: ['M_STATUS'], tab: 'Status' }]],
    ] },
    dosen: { node: 'D_MENU', home: 'D_DASH', groups: [
      ['Utama', [{ label: 'Dashboard', icon: 'home', ...go('D_DASH'), screens: ['D_DASH'], plain: true }]],
      ['Bimbingan', [
        { label: 'Judul masuk (sebagai P1)', icon: 'inbox', ...go('D_QUEUE'), screens: ['D_QUEUE', 'D_REVIEW', 'D_NOTE'], badge: (st, s) => C.queueP1(st, s).length, tab: 'Judul masuk' },
        { label: 'Mahasiswa bimbingan', icon: 'users', ...go('D_LIST'), screens: ['D_LIST'], tab: 'Bimbingan' },
        { label: 'Usul perubahan judul', icon: 'swap', ...go('D_CHANGE_LIST'), screens: ['D_CHANGE_LIST', 'D_CHANGE'] }]],
    ] },
    prodi: { node: 'P_MENU', home: 'P_DASH', groups: [
      ['Utama', [{ label: 'Dashboard', icon: 'home', ...go('P_DASH'), screens: ['P_DASH'], plain: true }]],
      ['Alur pengajuan', [
        { label: 'Plotting P1', icon: 'one', ...go('P_QUEUE_P1'), screens: ['P_QUEUE_P1', 'P_P1'], badge: (st, s) => C.queueProdiP1(st, s).length, tab: 'P1' },
        { label: 'ACC judul', icon: 'check', ...go('P_QUEUE_FINAL'), screens: ['P_QUEUE_FINAL', 'P_FINAL', 'P_FNOTE', 'P_REASON'], badge: (st, s) => C.queueFinal(st, s).length, tab: 'ACC' },
        { label: 'Plotting P2', icon: 'two', ...go('P_QUEUE_PLOT'), screens: ['P_QUEUE_PLOT', 'P_PLOT', 'P_FIX'], badge: (st, s) => C.queuePlot(st, s).length, tab: 'P2' },
        { label: 'SK menunggu terbit', icon: 'file', ...go('P_SK'), screens: ['P_SK'], badge: (st, s) => C.queueSK(st, s).length },
        { label: 'Perubahan judul', icon: 'swap', ...go('P_QUEUE_CHANGE'), screens: ['P_QUEUE_CHANGE', 'P_CHANGE', 'P_CHANGE_NOTE'], badge: (st, s) => C.queueChange(st, s).length },
        { label: 'Pengajuan tidak aktif', icon: 'pause', ...go('P_INACTIVE'), screens: ['P_INACTIVE'], badge: (st, s) => C.inactiveList(st, s).length }]],
      ['Data prodi', [
        { label: 'Bidang, dosen, kuota, ambang', icon: 'settings', ...go('P_MASTER'), screens: ['P_MASTER'] },
        { label: 'Arsip judul lama', icon: 'archive', ...go('P_ARCHIVE'), screens: ['P_ARCHIVE'] }]],
    ] },
    admin: { node: 'A_MENU', home: 'A_DASH', groups: [
      ['Utama', [{ label: 'Dashboard', icon: 'home', ...go('A_DASH'), screens: ['A_DASH'], plain: true },
        { label: 'Pantau semua proses', icon: 'eye', ...go('A_MONITOR'), screens: ['A_MONITOR'] },
        { label: 'Statistik data', icon: 'chart', ...go('A_STAT'), screens: ['A_STAT'], plain: true }]],
      ['Data master', [
        { label: 'Kelola akun', icon: 'users', ...go('A_USERS'), screens: ['A_USERS'], tab: 'Akun' },
        { label: 'Data prodi, bidang, kuota', icon: 'layers', ...go('A_PRODI'), screens: ['A_PRODI', 'A_BIDANG_LIST', 'A_BIDANG_FORM'] },
        { label: 'Dosen dan kuota bimbingan', icon: 'shield', ...go('A_DOSEN_LIST'), screens: ['A_DOSEN_LIST', 'A_DOSEN_FORM'] },
        { label: 'Impor data Excel', icon: 'upload', ...go('A_IMP_TYPE'), screens: ['A_IMP_TYPE', 'A_IMP_MENU', 'A_IMP_FILE', 'A_IMP_PREVIEW', 'A_IMP_RESULT'], tab: 'Impor' }]],
      ['Pengujian', [{ label: 'Uji sebagai peran lain', icon: 'flask', ...go('A_SWITCH'), screens: ['A_SWITCH'] }]],
    ] },
  };

  const HELP = ['Lainnya', [{ label: 'Bantuan', icon: 'help', ...go('BANTUAN'), screens: ['BANTUAN'], plain: true }]];
  Object.values(window.NAV).forEach((n) => n.groups.push(HELP));

  /** HTML satu tombol menu. Item "plain" (Dashboard, Bantuan) bukan cabang flowchart; sisanya membawa data-edge. */
  const navBtn = (nav, it, active, cls, text, st, ses) => {
    const UI = window.UI; const n = it.badge ? it.badge(st, ses) : 0; const lock = it.lock ? it.lock(st, ses) : '';
    const data = Object.entries(it.data || {}).map(([k, v]) => ` data-${k}="${v}"`).join('');
    return `<button type="button" class="${cls}${active ? ' active' : ''}${lock ? ' locked' : ''}" data-act="${it.act}"${data}${it.plain ? '' : ` data-edge="${UI.h(nav.node + '|' + it.label)}"`}${active ? ' aria-current="page"' : ''} title="${UI.h(lock ? it.label + ' (terkunci: ' + lock + ')' : it.label)}">`
      + `<span class="nav-ic">${window.ICON(it.icon)}${lock ? `<i class="lock-badge">${window.ICON('lock', 11)}</i>` : ''}</span><span class="nav-label">${UI.h(text)}${lock ? `<small class="lock-why">${UI.h(lock)}</small>` : ''}</span>${n ? `<b class="count">${n}</b>` : ''}</button>`;
  };

  /** Tab bar bawah (HP): Beranda dan menu utama bertanda "tab". Laci berisi semua menu dibuka dari tombol ☰ kiri atas. */
  window.renderTabbar = (st, ses, screen) => {
    const nav = window.NAV[ses.role];
    const items = nav.groups.flatMap(([, list]) => list).filter((it) => it.tab);
    const home = nav.groups[0][1][0];
    return navBtn(nav, home, home.screens.includes(screen), 'tab', 'Beranda', st, ses)
      + items.map((it) => navBtn(nav, it, it.screens.includes(screen), 'tab', it.tab, st, ses)).join('');
  };

  /** HTML sidebar untuk sesi aktif. Item "Dashboard" bukan cabang flowchart (plain), sisanya membawa data-edge. */
  window.renderSidebar = (st, ses, screen) => {
    const nav = window.NAV[ses.role]; const UI = window.UI; const u = C.user(st, ses.userId);
    const item = (it) => navBtn(nav, it, it.screens.includes(screen), 'nav-item', it.label, st, ses);
    const multi = u.roles.length > 1 && (ses.role === 'dosen' || ses.role === 'prodi');
    return `<div class="sb-head"><span class="logo" aria-hidden="true">RJ</span><span class="nav-label brandname">Ruang Judul<small>${UI.h(u.prodiId ? C.prodi(st, u.prodiId).name : 'Administrator')}</small></span></div>
      <nav class="sb-nav" aria-label="Menu ${UI.h(C.ROLES[ses.role])}">${nav.groups.map(([g, items]) => `<p class="sb-group nav-label">${UI.h(g)}</p>${items.map(item).join('')}`).join('')}</nav>
      <div class="sb-foot">
        ${multi ? `<button type="button" class="nav-item" data-act="switchRole" data-edge="${nav.node}|Ganti peran" title="Ganti peran">${window.ICON('refresh')}<span class="nav-label">Ganti peran</span></button>` : ''}
        <button type="button" class="nav-item" data-act="logout" data-edge="${nav.node}|Keluar" data-confirm="Yakin keluar dari aplikasi?" title="Keluar">${window.ICON('logout')}<span class="nav-label">Keluar</span></button>
      </div>`;
  };
})();
