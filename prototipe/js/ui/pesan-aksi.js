/* Aksi pesan seperti WhatsApp: tekan lama (HP) atau tombol ⋯ / klik kanan (laptop) untuk reaksi, balas, salin, edit, hapus,
   serta lampiran foto (dikecilkan otomatis) dan dokumen PDF/Word maks 1 MB. Semua hapus dan unggah ditanya dulu. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, A = UI.acts;
  const I = (n, s) => window.ICON(n, s);
  const LONG_PRESS_MS = 500;
  const FOTO_MAX_PX = 1024;

  const kb = (n) => (n >= 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  /** Isi gelembung: pesan dihapus, foto, dokumen, dan teks. */
  UI.bubbleBody = (m) => {
    if (m.deleted) return `<p class="b-del">${I('xcircle', 14)} Pesan ini dihapus</p>`;
    const f = m.file;
    const lamp = !f ? '' : f.kind === 'img'
      ? `<a class="b-img" href="${f.data}" download="${UI.h(f.name)}" title="Unduh foto"><img src="${f.data}" alt="Foto ${UI.h(f.name)}"></a>`
      : `<a class="b-doc" href="${f.data}" download="${UI.h(f.name)}">${I('file', 20)}<span><b>${UI.h(f.name)}</b><small>${kb(f.size)} · ketuk untuk unduh</small></span></a>`;
    return lamp + (m.text ? `<p>${UI.h(m.text)}</p>` : '');
  };

  const msg = (id) => App.state.messages.find((m) => m.id === id);
  const withId = () => App.route.p.with;
  const refresh = () => App.go('PESAN_CHAT', { with: withId() }, true);

  /** Menu pesan: baris reaksi, balas, salin, edit (pesan sendiri 15 menit), hapus untuk saya, hapus untuk semua (60 jam). */
  A.chatMenu = (d) => {
    const m = msg(d.mid); if (!m || m.deleted) return;
    const me = App.session.userId;
    const items = [{ label: 'Batal', act: 'close', cls: 'ghost' }, { label: 'Balas', act: 'chatReply', data: { mid: m.id }, cls: 'ghost' }];
    if (m.text) items.push({ label: 'Salin', act: 'chatCopy', data: { mid: m.id }, cls: 'ghost', text: 'Salin teks' });
    if (C.canEdit(m, me)) items.push({ label: 'Edit', act: 'chatEditStart', data: { mid: m.id }, cls: 'ghost', text: 'Edit pesan' });
    items.push({ label: 'Hapus saya', act: 'chatDelAsk', data: { mid: m.id, all: '' }, cls: 'ghost', text: 'Hapus untuk saya' });
    if (C.canDeleteAll(m, me)) items.push({ label: 'Hapus semua', act: 'chatDelAsk', data: { mid: m.id, all: '1' }, cls: 'danger', text: 'Hapus untuk semua' });
    UI.modal(null, m.text ? '"' + (m.text.length > 60 ? m.text.slice(0, 60) + '...' : m.text) + '"' : 'Lampiran ' + (m.file ? m.file.name : ''), items);
    const mine = (m.reactions || {})[me];
    document.querySelector('#modal .sheet').insertAdjacentHTML('afterbegin', `<div class="react-bar" role="group" aria-label="Beri reaksi">${C.REAKSI.map((e) =>
      `<button type="button" class="react-opt${mine === e ? ' on' : ''}" data-act="chatReact" data-mid="${m.id}" data-e="${e}" aria-label="Reaksi ${e}" aria-pressed="${mine === e}">${e}</button>`).join('')}</div>`);
  };
  A.chatReact = (d) => { C.react(App.state, App.session, d.mid, d.e); App.save(); UI.closeModal(); refresh(); };
  /** Balas: kutipan pesan muncul di atas kotak ketik sampai pesan dikirim atau dibatalkan. */
  A.chatReply = (d) => { App._reply = { with: withId(), id: d.mid }; App._edit = null; UI.closeModal(); refresh(); const el = document.getElementById('f-chat'); if (el) el.focus(); };
  A.chatCopy = (d) => {
    const m = msg(d.mid); UI.closeModal();
    const done = () => UI.toast('Teks disalin.');
    if (navigator.clipboard) navigator.clipboard.writeText(m.text).then(done, () => UI.toast('Browser menolak menyalin. Blok teks lalu salin manual.', 'err'));
  };
  A.chatEditStart = (d) => { const m = msg(d.mid); App._edit = { id: m.id, text: m.text }; UI.closeModal(); refresh(); const el = document.getElementById('f-chat'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  A.chatEditCancel = () => { App._edit = null; refresh(); };
  A.chatDelAsk = (d) => UI.modal(null, d.all ? 'Hapus pesan untuk semua? Lawan bicara akan melihat "Pesan ini dihapus".' : 'Hapus pesan ini dari tampilan Anda saja?', [
    { label: 'Batal', act: 'close', cls: 'ghost' }, { label: 'Hapus', act: 'chatDelYes', data: d, cls: 'danger', text: 'Ya, hapus' }]);
  A.chatDelYes = (d) => { C.deleteMessage(App.state, App.session, d.mid, !!d.all); App.save(); UI.closeModal(); UI.toast('Pesan dihapus.'); refresh(); };

  // Tekan lama pada gelembung (HP) atau klik kanan (laptop) membuka menu pesan.
  let timer = null;
  document.addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('.bubble[data-mid]:not(.deleted)'); if (!b || ev.target.closest('a, button')) return;
    timer = setTimeout(() => { timer = null; App.run(() => A.chatMenu({ mid: b.dataset.mid })); }, LONG_PRESS_MS);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach((t) => document.addEventListener(t, (ev) => { if (timer && (t !== 'pointermove' || Math.abs(ev.movementX) + Math.abs(ev.movementY) > 4)) { clearTimeout(timer); timer = null; } }));
  document.addEventListener('contextmenu', (ev) => { const b = ev.target.closest('.bubble[data-mid]:not(.deleted)'); if (!b) return; ev.preventDefault(); App.run(() => A.chatMenu({ mid: b.dataset.mid })); });

  /** Kecilkan foto ke sisi terpanjang FOTO_MAX_PX lalu jadikan JPEG agar muat di penyimpanan browser. */
  const shrink = (file) => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, FOTO_MAX_PX / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(img.src);
      ok({ kind: 'img', name: file.name, type: 'image/jpeg', size: file.size, data: cv.toDataURL('image/jpeg', 0.8) });
    };
    img.onerror = () => fail(new Error('Gambar tidak bisa dibaca.'));
    img.src = URL.createObjectURL(file);
  });
  const readDoc = (file) => new Promise((ok, fail) => {
    if (!C.DOK_TYPES.includes(file.type)) return fail(new Error('Dokumen harus PDF atau Word.'));
    if (file.size > C.MAX_DOK) return fail(new Error('Dokumen maksimal 1 MB.'));
    const r = new FileReader(); r.onload = () => ok({ kind: 'doc', name: file.name, type: file.type, size: file.size, data: r.result }); r.onerror = () => fail(new Error('File tidak bisa dibaca.')); r.readAsDataURL(file);
  });

  // Pilih lampiran → pratinjau → "Yakin kirim?" → kirim. Bila penyimpanan penuh, pesan dibatalkan.
  document.addEventListener('change', (ev) => {
    if (ev.target.id !== 'f-lamp' || !ev.target.files[0]) return;
    const file = ev.target.files[0]; ev.target.value = '';
    const stop = UI.busy(/^image\//.test(file.type) ? 'Mengecilkan foto…' : 'Membaca dokumen…');
    (/^image\//.test(file.type) ? shrink(file) : readDoc(file)).finally(stop).then((f) => {
      App._lamp = f;
      UI.modal(null, 'Kirim ' + (f.kind === 'img' ? 'foto' : 'dokumen') + ' ini? Teks di kotak pesan ikut sebagai keterangan.', [
        { label: 'Batal', act: 'chatLampNo', cls: 'ghost' }, { label: 'Kirim', act: 'chatLampYes', cls: 'primary', text: 'Ya, kirim' }]);
      document.querySelector('#modal .sheet').insertAdjacentHTML('afterbegin', `<div class="lamp-preview">${UI.bubbleBody({ file: f })}</div>`);
    }).catch((e) => UI.toast(e.message, 'err'));
  });
  A.chatLampNo = () => { App._lamp = null; UI.closeModal(); };
  A.chatLampYes = () => {
    const m = C.sendMessage(App.state, App.session, withId(), UI.val('f-chat'), App._lamp, App._reply && App._reply.with === withId() ? App._reply.id : null);
    App._lamp = null; App._reply = null; UI.closeModal();
    if (!App.save()) { App.state.messages = App.state.messages.filter((x) => x.id !== m.id); return; }
    App._chatDraft = null; refresh();
  };
})();
