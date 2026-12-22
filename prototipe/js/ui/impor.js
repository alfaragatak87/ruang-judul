/* Layar impor Excel Admin: pilih jenis, unduh template, unggah .xlsx (SheetJS), pratinjau, simpan. Halaman 12 flowchart. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  const A = UI.acts, S = UI.screens;
  const ses = () => App.session;

  const IMP_ICON = { bidang: 'layers', arsip: 'archive', dosen: 'shield', akun: 'users' };
  /** Jenis data disusun menurun; tiap baris menyebut kolom template agar admin tahu isinya sebelum memilih. */
  S.A_IMP_TYPE = () => ({
    title: 'Impor data Excel', back: 'A_DASH', backEdge: 'A_IMP_TYPE|Kembali',
    body: `<p class="lead">Pilih jenis data yang akan diimpor.</p><div class="pick-list">${Object.entries(C.TEMPLATES).map(([k, t]) => `<button type="button" class="pick-row" data-act="go" data-to="A_IMP_MENU" data-type="${k}" data-edge="A_IMP_TYPE|${UI.h(t.label)}">
      <span class="tile-ic">${window.ICON(IMP_ICON[k] || 'file')}</span><span><b>${UI.h(t.label)}</b><small>Kolom: ${UI.h(t.cols.join(', '))}</small></span>${window.ICON('chevron', 18)}</button>`).join('')}</div>`,
  });
  S.A_IMP_MENU = (st, s, p) => {
    const t = C.TEMPLATES[p.type];
    return {
      title: t.label, back: 'A_IMP_TYPE', backEdge: 'A_IMP_MENU|Kembali',
      body: `${UI.note('Kolom template: ' + t.cols.join(', ') + '. Isi di sheet "Isi data".', 'info')}
        ${UI.choices('A_IMP_MENU', [{ label: 'Unduh template', act: 'impTemplate', data: { type: p.type }, cls: 'ghost' }, { label: 'Unggah file', act: 'go', data: { to: 'A_IMP_FILE', type: p.type }, cls: 'primary' }])}`,
    };
  };
  A.impTemplate = (d) => {
    const a = document.createElement('a');
    a.href = 'assets/templates/' + C.TEMPLATES[d.type].file; a.download = C.TEMPLATES[d.type].file;
    document.body.appendChild(a); a.click(); a.remove();
    UI.toast('Template diunduh.');
  };
  S.A_IMP_FILE = (st, s, p) => ({
    title: 'Unggah file',
    body: `${UI.field('File .xlsx yang sudah diisi', `<input id="f-xlsx" type="file" accept=".xlsx">`)}${UI.btn('Periksa file', 'impRead', { cls: 'primary', data: { type: p.type }, confirm: 'Yakin unggah dan periksa file ini? Belum ada data yang disimpan sampai Anda menyetujui pratinjau.' })}`,
  });

  /** Baca sheet "Isi data" (atau sheet pertama) menjadi baris array. */
  UI.readXlsx = (buf) => {
    const wb = window.XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets['Isi data'] || wb.Sheets[wb.SheetNames[0]];
    return window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
  };
  /** Proses baris hasil baca: cek format lalu cek tiap baris. Dipakai juga oleh uji UI. */
  UI.impProcess = (type, rows, name) => {
    if (!C.checkFormat(type, rows[0] || []) || !/\.xlsx$/i.test(name || '')) {
      App.save(); UI.toast('Format atau kolom salah. Gunakan template.', 'err'); return App.go('A_IMP_MENU', { type });
    }
    App._imp = { type, checked: C.checkRows(App.state, type, rows.slice(1)) };
    App.go('A_IMP_PREVIEW', { type });
  };
  A.impRead = (d) => {
    const f = document.getElementById('f-xlsx').files[0] || C.fail('empty', 'Pilih file terlebih dahulu.');
    const stop = UI.busy ? UI.busy('Membaca file Excel…') : () => {};
    f.arrayBuffer().then((buf) => App.run(() => UI.impProcess(d.type, UI.readXlsx(new Uint8Array(buf)), f.name)))
      .catch(() => { UI.toast('File tidak bisa dibaca sebagai Excel.', 'err'); App.go('A_IMP_MENU', { type: d.type }); })
      .finally(stop);
  };

  S.A_IMP_PREVIEW = (st, s, p) => {
    const rows = (App._imp || {}).checked || [];
    const bad = rows.filter((r) => r.errors.length).length;
    return {
      title: 'Pratinjau impor',
      body: `${UI.kv([['Baris valid', rows.length - bad], ['Baris bermasalah', bad]])}
        <table class="tbl"><tr><th>#</th><th>Data</th><th>Hasil</th></tr>${rows.map((r) => `<tr class="${r.errors.length ? 'bad' : 'good'}"><td>${r.no}</td><td>${UI.h(r.data.join(' · '))}</td><td>${r.errors.length ? UI.h(r.errors.join('; ')) : 'Valid'}</td></tr>`).join('')}</table>
        ${UI.choices('A_IMP_ACT', [{ label: 'Batal, tidak menyimpan', act: 'go', data: { to: 'A_IMP_MENU', type: p.type }, cls: 'ghost' }, { label: 'Perbaiki file lalu unggah ulang', act: 'go', data: { to: 'A_IMP_FILE', type: p.type }, cls: 'ghost' },
          { label: 'Simpan baris valid', act: 'impSave', data: { type: p.type }, cls: 'primary' }])}`,
    };
  };
  A.impSave = (d) => {
    if (!App._imp) { UI.toast('Data pratinjau sudah tidak ada. Unggah ulang file.', 'info'); return App.go('A_IMP_FILE', { type: d.type }); }
    if (!C.anyValid(App._imp.checked)) return UI.toast('Tidak ada baris yang bisa disimpan.', 'warn');
    UI.modal('A_IMP_CONF', 'Yakin simpan baris valid? Baris bermasalah dilewati.', [{ label: 'Tidak', act: 'close', cls: 'ghost' }, { label: 'Ya', act: 'impSaveYa', data: d, cls: 'primary' }]);
  };
  // _imp dikosongkan setelah simpan agar tombol Back tidak bisa menyimpan baris yang sama dua kali.
  A.impSaveYa = (d) => {
    if (!App._imp) return App.go('A_IMP_FILE', { type: d.type });
    App._impResult = C.saveImport(App.state, ses(), d.type, App._imp.checked); App._imp = null; App.go('A_IMP_RESULT');
  };
  S.A_IMP_RESULT = () => {
    const r = App._impResult;
    return {
      title: 'Ringkasan impor',
      body: `${UI.kv([['Tersimpan', r.saved], ['Dilewati', r.skipped]])}${r.temps.length ? UI.card('Kata sandi sementara akun baru', `<ul>${r.temps.map((t) => `<li>${UI.h(t.nomor)}: <code>${UI.h(t.temp)}</code></li>`).join('')}</ul>`) : ''}
        ${UI.btn('Selesai', 'go', { cls: 'primary', data: { to: 'A_DASH' } })}`,
    };
  };
})();
