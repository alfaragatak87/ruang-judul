/* Komponen tampilan bersama: escape HTML, tombol bercabang (data-edge), menu, kartu, modal, toast.
   data-edge berisi kunci "NODE|label" flowchart dan dicatat ke pelacak saat diklik. */
(function () {
  'use strict';
  const UI = window.UI = { screens: {}, acts: {} };

  UI.h = (s) => String(s === undefined || s === null ? '' : s)
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const attrs = (data) => Object.entries(data || {}).map(([k, v]) => ` data-${k}="${UI.h(v)}"`).join('');

  /** Tombol. edge = kunci cabang flowchart atau null; act = nama aksi di UI.acts. */
  /** opt.confirm = pertanyaan "Yakin ...?" yang muncul dulu sebelum aksi dijalankan (lihat app.js). */
  UI.btn = (label, act, opt = {}) => `<button type="button" class="btn ${opt.cls || ''}" data-act="${act}"${opt.edge ? ` data-edge="${UI.h(opt.edge)}"` : ''}${opt.confirm ? ` data-confirm="${UI.h(opt.confirm)}"` : ''}${attrs(opt.data)}${opt.disabled ? ' disabled' : ''}>${UI.h(opt.text || label)}</button>`;

  /** Deretan tombol satu keputusan: label = label cabang flowchart (kunci node|label). node null = tombol di luar flowchart. */
  UI.choices = (node, items) => `<div class="choices">${UI.tipAct ? UI.tipAct(node) : ''}${items.map((it) => UI.btn(it.label, it.act, { edge: node ? node + '|' + it.label : null, cls: it.cls, data: it.data, text: it.text, disabled: it.disabled, confirm: it.confirm })).join('')}</div>`;

  /** Menu berbentuk ubin; it.icon = nama ikon di ui/icons.js. */
  UI.menu = (node, items) => `<div class="menu">${items.map((it) => `<button type="button" class="tile ${it.cls || ''}" data-act="${it.act}" data-edge="${UI.h(node + '|' + it.label)}"${attrs(it.data)}><span class="tile-ic">${window.ICON ? window.ICON(it.icon || 'file') : ''}</span><span>${UI.h(it.label)}</span>${it.badge ? `<b class="badge">${it.badge}</b>` : ''}</button>`).join('')}</div>`;

  UI.card = (title, body, cls = '') => `<section class="card ${cls}">${title ? `<h3>${UI.h(title)}</h3>` : ''}${body}</section>`;
  UI.kv = (rows) => `<dl class="kv">${rows.filter(Boolean).map(([k, v]) => `<dt>${UI.h(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  UI.empty = (text) => `<p class="empty">${UI.h(text)}</p>`;
  UI.note = (text, kind = 'info') => `<div class="note ${kind}">${UI.h(text)}</div>`;
  UI.field = (label, input, hint) => `<label class="field"><span>${UI.h(label)}</span>${input}${hint ? `<small>${UI.h(hint)}</small>` : ''}</label>`;
  UI.input = (id, value = '', type = 'text', extra = '') => `<input id="${id}" type="${type}" value="${UI.h(value)}"${type === 'number' ? ' inputmode="numeric"' : ''} ${extra}>`;
  UI.area = (id, value = '', rows = 3) => `<textarea id="${id}" rows="${rows}">${UI.h(value)}</textarea>`;
  UI.select = (id, options, value) => `<select id="${id}">${options.map(([v, t]) => `<option value="${UI.h(v)}"${v === value ? ' selected' : ''}>${UI.h(t)}</option>`).join('')}</select>`;
  UI.val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
  UI.checked = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((x) => x.value);

  /** Kartu hasil Jaccard. */
  UI.jaccard = (r) => !r ? '' : UI.card(r.warn ? 'Peringatan kemiripan' : 'Hasil cek kemiripan',
    `<p class="score ${r.warn ? 'warn' : 'ok'}">${r.score}% <small>ambang ${r.threshold}%</small></p>` +
    (r.warn ? UI.note('Skor mencapai ambang. Ini peringatan, bukan penolakan; judul tetap bisa dikirim.', 'warn') : '') +
    `<ol class="cmp">${r.top.map((t) => `<li><span>${UI.h(t.judul)}</span><em>${t.score}% · ${UI.h(t.status)}</em></li>`).join('') || '<li>Tidak ada pembanding.</li>'}</ol>`,
    r.warn ? 'warn' : '');

  // Modal konfirmasi dan toast
  UI.modal = (node, question, items) => {
    const m = document.getElementById('modal');
    m.innerHTML = `<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="modal-q" data-node="${node || ''}"><p id="modal-q">${UI.h(question)}</p>${UI.choices(node, items)}</div>`;
    m.hidden = false;
    const primary = m.querySelector('.btn.primary') || m.querySelector('.btn');
    if (primary) primary.focus();
  };
  UI.closeModal = () => { const m = document.getElementById('modal'); m.hidden = true; m.innerHTML = ''; };
  UI.toast = (text, kind = 'ok') => {
    const t = document.getElementById('toast');
    t.textContent = text; t.className = 'show ' + kind;
    clearTimeout(UI._tt); UI._tt = setTimeout(() => { t.className = ''; }, 3200);
  };
  UI.date = (ms) => new Date(ms).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  UI.stageText = {
    bidang: 'Menunggu plotting P1', p1: 'P1 ditetapkan, judul belum dikirim', acc_p1: 'Menunggu ACC P1', revisi: 'Perlu revisi',
    acc_prodi: 'Menunggu ACC judul prodi', plot_p2: 'Judul disetujui, menunggu P2 dan ACC plotting', sk: 'Menunggu SK diterbitkan',
    terbit: 'SK terbit', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan',
  };
  /** Daftar notifikasi pengguna (terbaru dulu). */
  UI.notifs = (state, userId, n = 5) => {
    const list = state.notifs.filter((x) => x.to === userId).slice(-n).reverse();
    return list.length ? `<ul class="notifs">${list.map((x) => `<li>${UI.h(x.text)}<small>${UI.date(x.at)}</small></li>`).join('')}</ul>` : UI.empty('Belum ada notifikasi.');
  };
})();
