/* Dashboard per peran. Disusun dari pertanyaan pengguna di layar ini: "apa yang harus saya lakukan sekarang".
   Mahasiswa: kartu status berilustrasi. Dosen/Prodi/Admin: sapaan berilustrasi, angka antrean, meter kuota.
   Semua angka dihitung dari data; tidak ada angka karangan. Tombol menu membawa kunci cabang flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, S = UI.screens;
  const I = (n, s) => window.ICON(n, s);

  /** Kartu angka. opt: act + edge + data (bisa diklik), icon, hot (sorot bila ada antrean). */
  const stat = (label, value, hint, opt = {}) => {
    const inner = `<span class="stat-ic">${I(opt.icon || 'grid', 20)}</span><span class="stat-txt"><span>${UI.h(label)}</span><b>${value}</b><small>${UI.h(hint)}</small></span>`;
    if (!opt.act) return `<div class="stat">${inner}</div>`;
    const data = Object.entries(opt.data || {}).map(([k, v]) => ` data-${k}="${UI.h(v)}"`).join('');
    return `<button type="button" class="stat${opt.hot && value ? ' hot' : ''}" data-act="${opt.act}"${opt.edge ? ` data-edge="${UI.h(opt.edge)}"` : ''}${data}>${inner}${opt.hot && value ? '<em class="stat-flag">Perlu tindakan</em>' : ''}</button>`;
  };
  /** Sapaan berilustrasi untuk dosen, prodi, admin. */
  const hello = (u, line, ilus, action) => `<section class="hero hero-slim"><div class="hero-art">${window.ILUS(ilus, 150)}</div>
    <div class="hero-body"><p class="eyebrow">${UI.greet()}</p><h2>${UI.h(UI.firstName(u))}</h2><p class="hero-text">${line}</p>${action || ''}</div></section>`;
  /** Pengingat lengkapi kontak bila nomor HP belum diisi. Tombol X menutupnya untuk sesi ini saja; login berikutnya muncul lagi. */
  const nudge = (u) => (C.profileIncomplete(u) && !(App.session && App.session.nudgeOff) ? `<div class="nudge">${I('user', 18)}<span>Lengkapi nomor HP Anda agar prodi dan pembimbing mudah menghubungi.</span>${UI.btn('Lengkapi', 'go', { cls: 'small', data: { to: 'PROFIL', kontak: 1 } })}<button type="button" class="icon-btn nudge-x" data-act="nudgeOff" aria-label="Tutup pengingat">${I('x', 18)}</button></div>` : '');
  UI.acts.nudgeOff = () => { App.setSession(Object.assign({}, App.session, { nudgeOff: true })); App.render(); };
  const goBtn = (text, to, edge) => `<button type="button" class="btn primary" data-act="go" data-to="${to}" data-edge="${UI.h(edge)}">${UI.h(text)} ${I('arrow', 18)}</button>`;
  /** Daftar orang (avatar + nama + keterangan + tag). */
  const feed = (rows) => `<ul class="feed">${rows.join('')}</ul>`;
  const feedRow = (u, title, meta, tag) => `<li>${u ? UI.avatarP(App.state, u, 40) : ''}<div><b>${UI.h(u ? u.name : '-')}</b><span>${UI.h(title)}</span><small>${UI.h(meta)}</small></div>${tag || ''}</li>`;

  // Mahasiswa
  S.M_DASH = (st, s) => {
    const u = C.user(st, s.userId);
    const sub = C.activeSub(st, u.id);
    return {
      title: 'Dashboard',
      body: `<p class="greet">${UI.greet()}, <b>${UI.h(UI.firstName(u))}</b></p>
        ${nudge(u)}${UI.statusHero(st, u, { steps: true })}
        ${st.waitlist.includes(u.id) && !sub ? UI.note('Anda di daftar tunggu karena semua bidang penuh. Notifikasi muncul saat kuota bertambah.', 'warn') : ''}
        <div class="grid-2"><div>
          ${UI.card('Pengajuan Anda', sub ? UI.kv([['Bidang', UI.h(C.bidang(st, sub.bidangId).name)], ['Judul', UI.h(sub.judul || 'Belum diajukan')]]) + UI.people(st, sub) : UI.empty('Belum ada pengajuan aktif.'))}
          ${UI.card('Notifikasi terbaru', UI.notifs(st, u.id, 5))}
        </div><div>${UI.periodeCard(st, u.prodiId)}</div></div>`,
    };
  };

  // Dosen
  S.D_DASH = (st, s) => {
    const u = C.user(st, s.userId); const d = C.dosen(st, u.id);
    const q = C.queueP1(st, s); const bim = C.bimbingan(st, s); const ch = C.changeCandidates(st, s);
    const line = 'Dosen Pembimbing ' + UI.h(C.prodi(st, u.prodiId).name) + '. ' + (q.length ? q.length + ' judul menunggu keputusan Anda.' : 'Tidak ada judul yang menunggu keputusan.');
    return {
      title: 'Dashboard',
      body: `${nudge(u)}${hello(u, line, q.length ? 'baca' : 'setuju', q.length ? goBtn('Periksa sekarang', 'D_QUEUE', 'D_MENU|Judul masuk (sebagai P1)') : '')}
        <div class="stats three">${stat('Judul menunggu ACC', q.length, q.length ? 'buka untuk memeriksa' : 'antrean kosong', { act: 'go', hot: true, icon: 'inbox', edge: 'D_MENU|Judul masuk (sebagai P1)', data: { to: 'D_QUEUE' } })}
          ${stat('Mahasiswa bimbingan', bim.length, 'sebagai P1 atau P2', { act: 'go', icon: 'users', edge: 'D_MENU|Mahasiswa bimbingan', data: { to: 'D_LIST' } })}
          ${stat('Bisa diusulkan ubah judul', ch.length, 'judul sudah disetujui', { act: 'go', icon: 'swap', edge: 'D_MENU|Usul perubahan judul', data: { to: 'D_CHANGE_LIST' } })}</div>
        <div class="grid-2"><section class="card"><div class="card-head"><h3>Antrean ACC judul</h3>${q.length ? UI.btn('Buka antrean', 'go', { edge: 'D_MENU|Judul masuk (sebagai P1)', cls: 'small', data: { to: 'D_QUEUE' } }) : ''}</div>
            ${q.length ? feed(q.slice(0, 4).map((x) => feedRow(C.user(st, x.mhsId), x.judul, 'dikirim ' + UI.ago(x.updatedAt), '<span class="tag info">Menunggu</span>'))) : `<div class="empty-art">${window.ILUS('kosong', 120)}<p>Belum ada judul yang menunggu ACC Anda.</p></div>`}</section>
          <div>${UI.card('Kuota bimbingan', d ? UI.meter('Terpakai', C.dosenUsed(st, u.id), d.quota, 'Sisa ' + (d.quota - C.dosenUsed(st, u.id)) + ' mahasiswa') : UI.empty('Belum diatur admin.'))}
            ${UI.card('Mahasiswa bimbingan', bim.length ? feed(bim.slice(0, 4).map((x) => feedRow(C.user(st, x.mhsId), x.judul || C.bidang(st, x.bidangId).name, x.p1 === u.id ? 'sebagai P1' : 'sebagai P2', `<span class="tag">${UI.h(UI.stageText[x.stage])}</span>`))) : UI.empty('Belum ada mahasiswa bimbingan.'))}
            ${UI.card('Notifikasi terbaru', UI.notifs(st, u.id, 4))}</div></div>`,
    };
  };

  // Prodi
  S.P_DASH = (st, s) => {
    const u = C.user(st, s.userId); const p = C.prodi(st, u.prodiId);
    const box = (label, n, to, hint, icon) => stat(label, n, n ? hint : 'Tidak ada antrean', { act: 'go', hot: true, icon, edge: 'P_MENU|' + label, data: { to } });
    const counts = [C.queueProdiP1(st, s), C.queueFinal(st, s), C.queuePlot(st, s), C.queueSK(st, s), C.queueChange(st, s), C.inactiveList(st, s)].map((x) => x.length);
    const total = counts.reduce((a, b) => a + b, 0);
    const wait = st.waitlist.filter((id) => (C.user(st, id) || {}).prodiId === p.id).length;
    return {
      title: 'Dashboard',
      body: `${nudge(u)}${hello(u, 'Prodi ' + UI.h(p.name) + ' · ambang Jaccard ' + p.threshold + '%. ' + (total ? total + ' tugas menunggu tindakan.' : 'Semua antrean kosong.'), 'kalender', goBtn('Atur kuota dan periode', 'P_MASTER', 'P_MENU|Bidang, dosen, kuota, ambang'))}
        <div class="stats three">${box('Plotting P1', counts[0], 'P_QUEUE_P1', 'mahasiswa menunggu P1', 'one')}${box('ACC judul', counts[1], 'P_QUEUE_FINAL', 'judul sudah di-ACC P1', 'check')}
          ${box('Plotting P2', counts[2], 'P_QUEUE_PLOT', 'judul disetujui', 'two')}${box('SK menunggu terbit', counts[3], 'P_SK', 'plotting sudah di-ACC', 'file')}
          ${box('Perubahan judul', counts[4], 'P_QUEUE_CHANGE', 'usulan dari dosen', 'swap')}${box('Pengajuan tidak aktif', counts[5], 'P_INACTIVE', 'lebih dari ' + p.inactiveDays + ' hari', 'pause')}</div>
        <div class="grid-2"><section class="card"><div class="card-head"><h3>Kuota bidang</h3></div>
            ${st.bidang.filter((b) => b.prodiId === p.id).map((b) => { const left = C.bidangLeft(st, b.id); return UI.meter(b.name, C.bidangUsed(st, b.id), b.quota, left > 0 ? 'Sisa ' + left : 'Penuh'); }).join('')}
            ${wait ? UI.note(wait + ' mahasiswa di daftar tunggu karena semua bidang penuh.', 'warn') : ''}</section>
          <div>${UI.periodeCard(st, p.id)}${UI.card('Notifikasi terbaru', UI.notifs(st, u.id, 5))}</div></div>
        ${respons(st, p.id)}`,
    };
  };
  /** Rekap respons dosen: jumlah keputusan, rata-rata hari memutus, dan antrean yang sedang menunggu. */
  const respons = (st, prodiId) => {
    const rows = C.reviewStats(st, prodiId);
    return UI.card('Respons dosen', `<table class="tbl resp"><tr><th>Dosen</th><th>Keputusan</th><th>Rata-rata</th><th>Menunggu</th></tr>${rows.map((r) => {
      const u = C.user(st, r.userId);
      const wait = r.waiting ? `<span class="tag ${r.oldestDays >= 7 ? 'warn' : 'info'}">${r.waiting} judul · terlama ${r.oldestDays} hari</span>` : '<span class="tag ok">Tidak ada</span>';
      return `<tr><td><span class="who">${UI.avatarP(st, u, 32)}<span>${UI.h(u.name)}</span></span></td><td>${r.n}</td><td>${r.avgDays === null ? '-' : r.avgDays + ' hari'}</td><td>${wait}</td></tr>`;
    }).join('')}</table><p class="acc-hint">Rata-rata dihitung dari judul masuk antrean sampai dosen menyetujui atau meminta revisi.</p>`);
  };

  // Admin
  const STAGE_ORDER = ['bidang', 'p1', 'acc_p1', 'revisi', 'acc_prodi', 'plot_p2', 'sk', 'terbit'];
  /** Batang jumlah pengajuan per tahap (data nyata, tanpa pustaka grafik). */
  const stageBars = (st) => {
    const n = STAGE_ORDER.map((k) => st.subs.filter((x) => x.stage === k).length); const max = Math.max(1, ...n);
    return `<ul class="bars" aria-label="Jumlah pengajuan per tahap">${STAGE_ORDER.map((k, i) => `<li><span>${UI.h(UI.stageText[k])}</span><i style="--w:${Math.round(n[i] / max * 100)}%"></i><b>${n[i]}</b></li>`).join('')}</ul>`;
  };
  /** Akun yang aktif 5 menit terakhir, dikelompokkan per peran (admin boleh melihat semua). */
  const aktifCard = (st) => {
    const on = st.users.filter((x) => x.id !== App.session.userId && (C.presence(st, App.session.userId, x.id) || {}).online);
    const group = (role) => on.filter((x) => x.roles.includes(role));
    return UI.card('Akun aktif sekarang', `<p class="aktif-count"><b>${on.length}</b> akun aktif dalam 5 menit terakhir</p>
      ${['dosen', 'prodi', 'mahasiswa'].map((r) => { const g = group(r); return g.length ? `<p class="eyebrow">${UI.h(C.ROLES[r])}</p><div class="aktif-row">${g.map((x) => `<span class="aktif-chip">${UI.avatarP(st, x, 28)}${UI.h(UI.firstName(x))}</span>`).join('')}</div>` : ''; }).join('') || UI.empty('Belum ada akun lain yang aktif.')}`);
  };
  S.A_DASH = (st) => {
    const tile = (label, to, icon) => `<button type="button" class="tile" data-act="go" data-to="${to}" data-edge="A_MENU|${label}"><span class="tile-ic">${I(icon)}</span><span>${UI.h(label)}</span></button>`;
    const last = st.imports.slice(-4).reverse();
    const aktif = st.subs.filter(C.isActive).length;
    const help = C.pwHelpList(st).length;
    return {
      title: 'Dashboard',
      body: `${hello(C.user(st, App.session.userId), 'Administrator sistem. ' + st.users.length + ' akun, ' + st.prodi.length + ' prodi, ' + aktif + ' pengajuan aktif.', 'data')}
        <div class="stats">${stat('Akun', st.users.length, help ? help + ' butuh bantuan sandi' : st.users.filter((u) => !u.active).length + ' nonaktif', { icon: 'users', act: 'go', edge: 'A_MENU|Kelola akun', data: { to: 'A_USERS' } })}
          ${stat('Prodi', st.prodi.length, st.bidang.length + ' bidang', { icon: 'layers', act: 'go', edge: 'A_MENU|Data prodi, bidang, kuota', data: { to: 'A_PRODI' } })}
          ${stat('Pengajuan aktif', aktif, st.waitlist.length + ' di daftar tunggu', { icon: 'inbox', act: 'go', edge: 'A_MENU|Pantau semua proses', data: { to: 'A_MONITOR' } })}
          ${stat('Judul di database', st.titles.length, st.titles.filter((t) => t.status === 'arsip').length + ' arsip lama', { icon: 'archive', act: 'go', data: { to: 'A_STAT' } })}</div>
        <div class="grid-2"><div><section class="card"><h3>Kelola data</h3><div class="menu two">${tile('Kelola akun', 'A_USERS', 'users')}${tile('Data prodi, bidang, kuota', 'A_PRODI', 'layers')}${tile('Dosen dan kuota bimbingan', 'A_DOSEN_LIST', 'shield')}${tile('Impor data Excel', 'A_IMP_TYPE', 'upload')}</div></section>
            ${UI.card('Pengajuan per tahap', stageBars(st) + `<div class="card-foot">${UI.btn('Lihat statistik data', 'go', { cls: 'small', data: { to: 'A_STAT' } })}</div>`)}</div>
          <div>${aktifCard(st)}${UI.card('Riwayat impor', last.length ? `<ul class="notifs">${last.map((x) => `<li>${UI.h(C.TEMPLATES[x.type].label)}: ${x.saved} tersimpan, ${x.skipped} dilewati<small>${UI.date(x.at)}</small></li>`).join('')}</ul>` : `<div class="empty-art">${window.ILUS('kosong', 120)}<p>Belum ada impor. Mulai dari Impor data Excel.</p></div>`)}</div></div>`,
    };
  };
})();
