/* Saringan daftar di layar: kotak cari + pilihan (prodi, peran, status), langsung bekerja saat mengetik.
   Item yang disaring memberi data-q (teks cari, huruf kecil) dan data-f-<kunci> (nilai dipisah spasi).
   Dipakai Kelola akun dan Pantau semua proses. Tidak mengubah data, hanya menyembunyikan item. */
(function () {
  'use strict';
  const UI = window.UI;

  /** target: id wadah item. selects: [{key, label, all, options: [[nilai, teks]]}]. total: jumlah item awal. */
  UI.filterBar = (target, placeholder, selects, total) => `<div class="filterbar" data-target="${target}">
    <label class="fb-search">${window.ICON('search', 18)}<input type="search" data-fkey="q" placeholder="${UI.h(placeholder)}" aria-label="${UI.h(placeholder)}"></label>
    ${selects.map((s) => `<select data-fkey="${s.key}" aria-label="${UI.h(s.label)}"><option value="">${UI.h(s.all)}</option>${s.options.map(([v, t]) => `<option value="${UI.h(v)}">${UI.h(t)}</option>`).join('')}</select>`).join('')}
    <p class="fb-count" aria-live="polite">${total} data</p></div>`;
  UI.filterNone = () => '<p class="empty fb-none" hidden>Tidak ada yang cocok. Ubah kata kunci atau saringan.</p>';

  const key = (k) => 'f' + k.charAt(0).toUpperCase() + k.slice(1);
  /** Tampilkan item yang cocok dengan semua isian; perbarui hitungan dan pesan kosong. */
  function run(bar) {
    const box = document.getElementById(bar.dataset.target);
    if (!box) return;
    const vals = {};
    bar.querySelectorAll('[data-fkey]').forEach((e) => { vals[e.dataset.fkey] = e.value.trim().toLowerCase(); });
    const items = box.querySelectorAll('[data-q]');
    let shown = 0;
    items.forEach((it) => {
      const ok = Object.entries(vals).every(([k, v]) => !v || (k === 'q' ? it.dataset.q.includes(v) : (' ' + (it.dataset[key(k)] || '') + ' ').includes(' ' + v + ' ')));
      it.hidden = !ok;
      if (ok) shown++;
    });
    bar.querySelector('.fb-count').textContent = shown === items.length ? items.length + ' data' : shown + ' dari ' + items.length + ' data';
    const none = document.querySelector('#screen .fb-none');
    if (none) none.hidden = shown > 0;
  }
  ['input', 'change'].forEach((type) => document.addEventListener(type, (ev) => {
    const bar = ev.target.closest && ev.target.closest('.filterbar');
    if (bar) run(bar);
  }));
})();
