/* Perayaan tonggak penting mahasiswa: judul disetujui prodi dan SK terbit.
   Sesuai riset: hanya untuk tonggak besar, sekali per pengajuan (tidak diulang saat Back atau buka lagi),
   confetti mati bila "Kurangi animasi" aktif atau sistem meminta gerak dikurangi; kartu ucapan tetap muncul. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const KEY = 'judul-v3-rayakan';
  const PIECES = 64;
  const COLORS = ['#024F55', '#3C949E', '#9BD8DB', '#F2BE5C', '#2E9E77'];

  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const mark = (ids) => { try { localStorage.setItem(KEY, JSON.stringify([...new Set(seen().concat(ids))])); } catch (e) { /* abaikan */ } };
  UI.resetCelebrations = () => { try { localStorage.removeItem(KEY); } catch (e) { /* abaikan */ } };

  const confetti = () => Array.from({ length: PIECES }, (_, i) => {
    const left = (i * 37 + 11) % 100, delay = (i % 16) * 0.06, dur = 1.6 + (i % 5) * 0.25, rot = (i * 47) % 360;
    return `<i style="left:${left}%;background:${COLORS[i % COLORS.length]};animation-delay:${delay}s;animation-duration:${dur}s;--r:${rot}deg"></i>`;
  }).join('');

  /** Tampilkan kartu ucapan untuk tonggak yang belum pernah dirayakan. Dipanggil setelah layar mahasiswa digambar. */
  UI.celebrateCheck = (st, session) => {
    if (!session || session.role !== 'mahasiswa' || App.walk || window.AUDIT || document.querySelector('.celebrate')) return;
    const sub = C.activeSub(st, session.userId);
    if (!sub) return;
    const done = seen();
    const sk = sub.stage === 'terbit' && !done.includes(sub.id + ':sk');
    const ok = ['plot_p2', 'sk'].includes(sub.stage) && !done.includes(sub.id + ':setuju');
    if (!sk && !ok) return;
    mark(sk ? [sub.id + ':sk', sub.id + ':setuju'] : [sub.id + ':setuju']);
    const u = C.user(st, session.userId);
    const title = 'Selamat, ' + UI.firstName(u) + '!';
    const text = sk ? 'SK pembimbing Anda sudah terbit. Perjalanan skripsi resmi dimulai.' : 'Judul Anda disetujui prodi. Tinggal penetapan Pembimbing 2 dan SK.';
    const wrap = document.createElement('div');
    wrap.className = 'celebrate';
    wrap.innerHTML = `<div class="confetti" aria-hidden="true">${confetti()}</div>
      <div class="cel-card" role="dialog" aria-modal="true" aria-labelledby="cel-t" aria-describedby="cel-d">${window.ILUS(sk ? 'sk' : 'setuju', 200)}
        <h2 id="cel-t">${UI.h(title)}</h2><p id="cel-d">${UI.h(text)}</p>
        <button type="button" class="btn primary" data-act="celClose" data-to="${sk ? 'M_STATUS' : ''}">${sk ? 'Lihat SK' : 'Lanjutkan'}</button></div>`;
    document.body.appendChild(wrap);
    wrap.querySelector('button').focus();
  };
  UI.closeCelebrate = () => { const w = document.querySelector('.celebrate'); if (w) w.remove(); };
  UI.acts.celClose = (d) => { UI.closeCelebrate(); if (d.to && App.route.screen !== d.to) App.go(d.to); };
})();
