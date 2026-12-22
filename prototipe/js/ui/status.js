/* Komponen status bersama: sapaan, waktu relatif, meter kuota, kartu periode, linimasa riwayat,
   kartu status mahasiswa (ilustrasi + kalimat ramah + aksi berikutnya), dan baris pembimbing.
   Semua angka dari data; ilustrasi hanya hiasan, keadaan selalu ditulis sebagai teks. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, I = (n, s) => window.ICON(n, s);

  UI.firstName = (u) => (u ? u.name.split(',')[0] : '');
  /** Ringkasan data kampus: mahasiswa "Informatika · Kelas A · Semester 5"; selain mahasiswa: peran dan prodinya. */
  UI.mhsInfo = (st, u) => {
    const prodi = u.prodiId ? C.prodi(st, u.prodiId).name : '';
    if (!u.roles.includes('mahasiswa')) return [u.roles.map((r) => C.ROLES[r]).join(' · '), prodi].filter(Boolean).join(' · ');
    const sem = C.semester(u);
    return [prodi, u.kelas && 'Kelas ' + u.kelas, sem && 'Semester ' + sem].filter(Boolean).join(' · ');
  };
  UI.greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
  UI.tgl = (day) => new Date(C.parseDay(day)).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  /** Waktu relatif singkat: "baru saja", "3 jam lalu", "kemarin", "5 hari lalu". */
  UI.ago = (ms) => {
    const m = Math.round((C.now() - ms) / 60000);
    if (m < 1) return 'baru saja';
    if (m < 60) return m + ' menit lalu';
    if (m < 1440) return Math.round(m / 60) + ' jam lalu';
    const d = Math.round(m / 1440);
    return d === 1 ? 'kemarin' : d + ' hari lalu';
  };

  /** Meter terpakai/kapasitas, misalnya kuota bidang atau kuota bimbingan. */
  UI.meter = (label, used, total, hint) => {
    const pct = total ? Math.min(100, Math.round(used / total * 100)) : 0;
    const tone = used >= total ? 'full' : pct >= 75 ? 'high' : '';
    return `<div class="meter-row"><div class="meter-top"><span>${UI.h(label)}</span><b>${used}/${total}</b></div>
      <div class="meter ${tone}" role="progressbar" aria-label="${UI.h(label)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${used}"><i style="width:${pct}%"></i></div>
      ${hint ? `<small>${UI.h(hint)}</small>` : ''}</div>`;
  };

  /** Kartu periode pengajuan prodi dengan hitung mundur jujur (tanggal nyata, tanpa animasi mendesak). */
  UI.periodeCard = (st, prodiId) => {
    const p = C.periodeOf(st, prodiId);
    const head = (tag) => `<div class="per-head"><span class="per-ic">${I('calendar', 20)}</span><div><p class="eyebrow">Periode pengajuan</p><h3>${UI.h(p.nama || 'Belum dijadwalkan')}</h3></div>${tag}</div>`;
    if (p.status === 'kosong') return `<section class="card periode">${head('<span class="tag">Belum diatur</span>')}<p class="per-note">Prodi belum mengatur jadwal pengajuan.</p></section>`;
    const range = `<p class="per-dates">${UI.tgl(p.mulai)} sampai ${UI.tgl(p.selesai)}</p>`;
    if (p.status === 'tutup') return `<section class="card periode closed">${head('<span class="tag">Ditutup</span>')}<p class="per-note">Pengajuan baru ditutup. Proses yang sudah berjalan tetap dilanjutkan.</p>${range}</section>`;
    if (p.status === 'belum') return `<section class="card periode">${head('<span class="tag info">Segera dibuka</span>')}<div class="per-count"><b>${p.sisaHari}</b><span>hari lagi dibuka</span></div>${range}</section>`;
    const soon = p.sisaHari <= 3;
    return `<section class="card periode ${soon ? 'soon' : 'open'}">${head(`<span class="tag ${soon ? 'warn' : 'ok'}">${soon ? 'Segera ditutup' : 'Dibuka'}</span>`)}
      <div class="per-count"><b>${p.sisaHari}</b><span>hari lagi ditutup</span></div>
      <div class="meter ${soon ? 'high' : ''}" role="progressbar" aria-label="Waktu periode berjalan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p.progres * 100)}"><i style="width:${Math.round(p.progres * 100)}%"></i></div>${range}</section>`;
  };

  // Ikon dan warna linimasa dari isi riwayat; urutan penting (yang lebih khusus dulu).
  const KIND = [[/meminta revisi/i, 'pen', 'warn'], [/SK/, 'file', 'ok'], [/ditolak|dibatalkan/i, 'xcircle', 'err'],
    [/dikirim|Draf/i, 'send', 'info'], [/disetujui|ACC/i, 'check', 'ok'], [/P1|P2|pembimbing/i, 'users', 'info'], [/Bidang/i, 'layers', 'info']];
  /** Linimasa vertikal riwayat pengajuan, terbaru di atas. */
  UI.timeline = (sub) => `<ol class="timeline">${sub.history.slice().reverse().map((h, i) => {
    const [, ic, tone] = KIND.find(([re]) => re.test(h.text)) || [null, 'clock', 'info'];
    return `<li class="tl-${tone}${i === 0 ? ' now' : ''}"><span class="tl-dot">${I(ic, 16)}</span><div><p>${UI.h(h.text)}</p><small><time datetime="${new Date(h.at).toISOString()}">${UI.ago(h.at)} · ${UI.date(h.at)}</time></small></div></li>`;
  }).join('')}</ol>`;

  /** Baris pembimbing dengan avatar; slot kosong ditandai garis putus-putus. */
  UI.people = (st, sub) => `<div class="people">${[['Pembimbing 1', sub && sub.p1], ['Pembimbing 2', sub && sub.p2]].map(([role, id]) => {
    const u = id && C.user(st, id);
    const pres = u ? UI.presenceText(st, u.id) : '';
    const chat = u && App.session && C.canChat(st, C.user(st, App.session.userId), u)
      ? `<button type="button" class="icon-btn small-ic" data-act="go" data-to="PESAN_CHAT" data-with="${u.id}" aria-label="Kirim pesan ke ${UI.h(u.name)}">${I('chat', 18)}</button>` : '';
    return `<div class="person${u ? '' : ' empty'}">${u ? UI.avatarP(st, u, 44) : `<span class="avatar-empty">${I('user', 18)}</span>`}<div><b>${UI.h(u ? u.name : 'Belum ditetapkan')}</b><small>${role}${pres ? ' · ' + UI.h(pres) : ''}</small></div>${chat}</div>`;
  }).join('')}</div>`;

  // Prodi memberi ACC dua kali: ACC judul (sebelum ada P2) dan ACC plotting saat menetapkan P2. P2 tidak ikut ACC judul.
  UI.TAHAP = ['Pilih bidang', 'Plotting P1', 'Kirim judul', 'ACC P1', 'ACC judul (prodi)', 'P2 + ACC plotting', 'SK terbit'];
  UI.TAHAP_IDX = { bidang: 1, p1: 2, acc_p1: 3, revisi: 2, acc_prodi: 4, plot_p2: 5, sk: 6, terbit: 7 };
  /** Stepper tahap: centang untuk yang selesai, nomor untuk yang belum, tahap sekarang disorot. at = jumlah tahap selesai. */
  UI.steps = (at) => `<ol class="stepper" aria-label="Tahap pengajuan">${UI.TAHAP.map((t, i) => {
    const cls = i < at ? 'done' : i === at ? 'now' : '';
    return `<li class="${cls}"${i === at ? ' aria-current="step"' : ''}><span class="st-dot" aria-hidden="true">${i < at ? I('tick', 15) : i + 1}</span><span class="st-label">${UI.h(t)}</span></li>`;
  }).join('')}</ol>`;

  /** Isi kartu status per keadaan: [ilustrasi, nada, judul, kalimat, aksi]. Aksi = [label cabang M_MENU, teks tombol]. */
  const HERO = {
    mulai: (x) => ['mulai', 'info', 'Mulai dari memilih bidang', 'Baca deskripsi tiap bidang dulu. Setelah dipilih, bidang tidak bisa dibatalkan.', ['Pilih bidang', 'Pilih bidang']],
    tutup: (x) => ['tutup', 'muted', x.per.status === 'belum' ? 'Periode pengajuan dibuka ' + UI.tgl(x.per.mulai) : x.per.status === 'kosong' ? 'Periode pengajuan belum dijadwalkan' : 'Periode pengajuan sudah ditutup',
      x.sub ? 'Judul belum sempat dikirim. Hubungi prodi untuk periode berikutnya.' : 'Pilih bidang hanya bisa saat periode dibuka. Pantau pengumuman prodi.', null],
    tolak: (x) => ['tolak', 'err', x.last.stage === 'ditolak' ? 'Pengajuan sebelumnya ditolak' : 'Pengajuan sebelumnya dilepas prodi',
      (x.last.note ? x.last.note + ' ' : '') + 'Anda bisa memilih bidang lagi saat periode dibuka.', x.per.open ? ['Pilih bidang', 'Pilih bidang lagi'] : null],
    bidang: (x) => ['tunggu', 'info', 'Menunggu prodi menetapkan pembimbing', 'Bidang ' + x.bidang + ' sudah tercatat. Prodi sedang memilih Pembimbing 1 untuk Anda.', ['Pantau status', 'Pantau status']],
    p1: (x) => ['tulis', 'info', 'Saatnya mengajukan judul', 'Diskusikan judul dengan ' + x.p1 + ', lalu kirim. Cek kemiripan dulu agar tidak terlalu mirip arsip.', ['Ajukan judul', 'Ajukan judul']],
    acc_p1: (x) => ['baca', 'info', 'Judul Anda sedang diperiksa ' + x.p1, 'Anda akan mendapat notifikasi begitu ada keputusan.', ['Pantau status', 'Pantau status']],
    revisi: (x) => ['revisi', 'warn', 'Ada catatan revisi dari ' + (x.sub.revisionBy === 'P1' ? x.p1 : 'prodi'), '"' + x.sub.note + '"', ['Pantau status', 'Perbaiki judul']],
    acc_prodi: (x) => ['baca', 'info', 'P1 sudah setuju, sekarang giliran prodi', 'Prodi memeriksa kesesuaian judul dengan bidang ' + x.bidang + '.', ['Pantau status', 'Pantau status']],
    plot_p2: (x) => ['setuju', 'ok', 'Judul Anda disetujui', 'Prodi sedang menetapkan Pembimbing 2 dan meng-ACC plotting P1 dan P2. Setelah itu SK diterbitkan.', ['Pantau status', 'Pantau status']],
    sk: (x) => ['setuju', 'ok', 'Pembimbing lengkap, SK sedang disiapkan', x.p1 + ' dan ' + x.p2 + ' akan membimbing Anda.', ['Pantau status', 'Pantau status']],
    terbit: (x) => { const k = x.sub.sk[x.sub.sk.length - 1]; return ['sk', 'ok', 'SK pembimbing sudah terbit', 'Nomor ' + k.nomor + (k.versi > 1 ? ' versi ' + k.versi : '') + '. Selamat mengerjakan skripsi!', ['Pantau status', 'Lihat dan unduh SK']]; },
  };

  /** Keadaan mahasiswa untuk kartu status. Hasil: {key, sub, last, per, at}. */
  UI.mhsState = (st, u) => {
    const sub = C.activeSub(st, u.id), last = C.lastSub(st, u.id), per = C.periodeOf(st, u.prodiId);
    let key = sub ? sub.stage : last ? 'tolak' : 'mulai';
    if ((key === 'mulai' || key === 'p1') && !per.open) key = 'tutup';
    return { key, sub, last, per, at: sub ? UI.TAHAP_IDX[sub.stage] : 0 };
  };

  /** Baris "Sekarang / berikutnya" di bawah stepper; tampil di HP karena label tahap disembunyikan. */
  const nowLine = (at) => at >= UI.TAHAP.length ? '<p class="st-now">Semua tahap selesai</p>'
    : `<p class="st-now">Sekarang: <b>${UI.h(UI.TAHAP[at])}</b>${at + 1 < UI.TAHAP.length ? ' · berikutnya ' + UI.h(UI.TAHAP[at + 1]) : ''}</p>`;

  /** Kartu status besar. opt.action=false menyembunyikan tombol (di halaman status), opt.steps menampilkan tahap. */
  UI.statusHero = (st, u, opt = {}) => {
    const s = UI.mhsState(st, u);
    const x = { sub: s.sub, last: s.last, per: s.per, p1: s.sub ? C.name(st, s.sub.p1) : '', p2: s.sub ? C.name(st, s.sub.p2) : '', bidang: s.sub ? C.bidang(st, s.sub.bidangId).name : '' };
    const [ilus, tone, title, text, action] = HERO[s.key](x);
    const btn = opt.action !== false && action
      ? `<button type="button" class="btn primary" data-act="${action[0] === 'Pantau status' ? 'go' : action[0] === 'Pilih bidang' ? 'mBidang' : 'mAjukan'}" data-edge="M_MENU|${action[0]}"${action[0] === 'Pantau status' ? ' data-to="M_STATUS"' : ''}>${UI.h(action[1])} ${I('arrow', 18)}</button>` : '';
    return `<section class="hero tone-${tone}" aria-live="polite"><div class="hero-art">${window.ILUS(ilus)}</div>
      <div class="hero-body"><p class="eyebrow"><span class="eb-step">${Math.min(s.at, UI.TAHAP.length)}/${UI.TAHAP.length} tahap</span>${s.sub ? UI.h(UI.stageText[s.sub.stage]) : 'Pengajuan judul'}</p><h2>${UI.h(title)}</h2><p class="hero-text">${UI.h(text)}</p>${btn}</div>
      ${opt.steps ? `<div class="hero-steps">${UI.steps(s.at)}${nowLine(s.at)}</div>` : ''}</section>`;
  };
})();
