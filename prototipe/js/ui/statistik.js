/* Layar Statistik data (Admin): isi database langsung dari aplikasi. Jumlah mahasiswa, dosen, bidang, dan judul
   per prodi, mahasiswa per angkatan, serta judul per bidang untuk prodi terpilih. Semua dihitung dari data, hanya baca.
   Bukan cabang flowchart (seperti Bantuan); masuk dari menu Admin. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, S = UI.screens, A = UI.acts;
  const I = (n, s) => window.ICON(n, s);
  const STATUS = [['arsip', 'Arsip lama'], ['diproses', 'Diproses'], ['disetujui', 'Disetujui'], ['ditolak', 'Ditolak'], ['dibatalkan', 'Dibatalkan']];

  const isMhs = (u) => u.roles.includes('mahasiswa');
  const count = (list, fn) => list.filter(fn).length;

  /** Ringkasan satu prodi: mahasiswa, dosen, bidang, pengajuan aktif, SK terbit, dan judul per status. */
  const prodiRow = (st, p) => ({
    p, mhs: count(st.users, (u) => isMhs(u) && u.prodiId === p.id), dosen: count(st.dosen, (d) => d.prodiId === p.id),
    bidang: count(st.bidang, (b) => b.prodiId === p.id), aktif: count(st.subs, (s) => s.prodiId === p.id && C.isActive(s)),
    sk: count(st.subs, (s) => s.prodiId === p.id && s.stage === 'terbit'),
    judul: Object.fromEntries(STATUS.map(([k]) => [k, count(st.titles, (t) => t.prodiId === p.id && t.status === k)])),
  });

  const summary = (label, value, hint, icon) => `<div class="stat"><span class="stat-ic">${I(icon, 20)}</span><span class="stat-txt"><span>${UI.h(label)}</span><b>${value}</b><small>${UI.h(hint)}</small></span></div>`;

  S.A_STAT = (st, s, p) => {
    const rows = st.prodi.map((x) => prodiRow(st, x));
    const pick = p.prodi || st.prodi[0].id;
    const years = [...new Set(st.users.filter(isMhs).map((u) => u.angkatan).filter(Boolean))].sort();
    const bid = st.bidang.filter((b) => b.prodiId === pick).map((b) => ({ b, n: count(st.titles, (t) => t.bidangId === b.id) }));
    const max = Math.max(1, ...bid.map((x) => x.n));
    const totalJudul = st.titles.length;
    return {
      title: 'Statistik data', back: 'A_DASH',
      body: `<div class="stats">${summary('Mahasiswa', count(st.users, isMhs), count(st.users, (u) => isMhs(u) && !u.active) + ' nonaktif', 'user')}
          ${summary('Dosen pembimbing', st.dosen.length, st.prodi.length + ' prodi', 'users')}
          ${summary('Judul di database', totalJudul, count(st.titles, (t) => t.status === 'arsip') + ' arsip lama', 'archive')}
          ${summary('SK terbit', count(st.subs, (x) => x.stage === 'terbit'), count(st.subs, C.isActive) + ' pengajuan aktif', 'file')}</div>
        ${UI.card('Per prodi', `<table class="tbl"><tr><th>Prodi</th><th>Mahasiswa</th><th>Dosen</th><th>Bidang</th><th>Pengajuan aktif</th><th>SK terbit</th></tr>
          ${rows.map((r) => `<tr><td><b>${UI.h(r.p.name)}</b></td><td>${r.mhs}</td><td>${r.dosen}</td><td>${r.bidang}</td><td>${r.aktif}</td><td>${r.sk}</td></tr>`).join('')}</table>`)}
        ${UI.card('Judul per prodi dan status', `<table class="tbl"><tr><th>Prodi</th>${STATUS.map(([, t]) => `<th>${t}</th>`).join('')}<th>Total</th></tr>
          ${rows.map((r) => `<tr><td><b>${UI.h(r.p.name)}</b></td>${STATUS.map(([k]) => `<td>${r.judul[k]}</td>`).join('')}<td><b>${Object.values(r.judul).reduce((a, b) => a + b, 0)}</b></td></tr>`).join('')}</table>`)}
        <div class="grid-2">${UI.card('Mahasiswa per angkatan', years.length ? `<table class="tbl"><tr><th>Angkatan</th>${st.prodi.map((x) => `<th>${UI.h(x.code)}</th>`).join('')}<th>Total</th></tr>
            ${years.map((y) => `<tr><td><b>${y}</b></td>${st.prodi.map((x) => `<td>${count(st.users, (u) => isMhs(u) && u.angkatan === y && u.prodiId === x.id)}</td>`).join('')}<td><b>${count(st.users, (u) => isMhs(u) && u.angkatan === y)}</b></td></tr>`).join('')}</table>` : UI.empty('Belum ada data angkatan.'))}
          <section class="card"><div class="card-head"><h3>Judul per bidang</h3>${UI.select('f-stat-prodi', st.prodi.map((x) => [x.id, x.name]), pick)}</div>
            <ul class="bars" aria-label="Jumlah judul per bidang">${bid.map((x) => `<li><span>${UI.h(x.b.name)}</span><i style="--w:${Math.round(x.n / max * 100)}%"></i><b>${x.n}</b></li>`).join('')}</ul></section></div>`,
    };
  };
  // Ganti prodi pada grafik judul per bidang tanpa menambah riwayat browser.
  document.addEventListener('change', (ev) => { if (ev.target.id === 'f-stat-prodi') App.go('A_STAT', { prodi: ev.target.value }, true); });
})();
