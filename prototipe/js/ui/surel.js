/* Panel "Kotak masuk (simulasi)": pengganti email sungguhan di prototipe. Menampilkan email kode verifikasi
   persis seperti yang akan dikirim server (pengirim, penerima, subjek, kode besar, masa berlaku, peringatan).
   Juga kolom kode 6 kotak (UI.otp). Dipakai di Lupa kata sandi dan verifikasi email pribadi. Bukan bagian flowchart. */
(function () {
  'use strict';
  const UI = window.UI;
  const PENGIRIM = 'Ruang Judul <no-reply@kampus.test>';
  const KAKI = 'ITB Widya Gama Lumajang · email otomatis, jangan dibalas';

  /** m: {to, subject, name, intro, code, outro}. Semua teks di-escape. */
  UI.mailSim = (m) => `<section class="mail-sim" aria-label="Kotak masuk simulasi">
    <p class="ms-label">${window.ICON('inbox', 16)}<span>Kotak masuk (simulasi)<small>Prototipe tidak mengirim email sungguhan</small></span></p>
    <article class="ms-mail">
      <header class="ms-head"><p><span>Dari</span>${UI.h(PENGIRIM)}</p><p><span>Kepada</span>${UI.h(m.to)}</p><b>${UI.h(m.subject)}</b></header>
      <div class="ms-body">
        <p class="ms-brand"><span class="logo" aria-hidden="true">RJ</span>Ruang Judul</p>
        <p>Halo ${UI.h(m.name)},</p>
        <p class="ms-muted">${UI.h(m.intro)}</p>
        <p class="ms-code" aria-label="Kode ${UI.h(m.code.split('').join(' '))}">${UI.h(m.code)}</p>
        <p class="ms-warn">Berlaku 10 menit. Jangan berikan kode ini ke siapa pun, termasuk admin.</p>
        <p class="ms-muted">${UI.h(m.outro)}</p>
        ${UI.btn('Pakai kode ini', 'mailFill', { cls: 'small', data: { code: m.code } })}
      </div>
      <footer class="ms-foot">${UI.h(KAKI)}</footer>
    </article></section>`;

  /** Tanpa email terkirim (email tidak terdaftar): tetap tampilkan kotak masuk kosong agar alur demo jelas. */
  UI.mailEmpty = (to) => `<section class="mail-sim" aria-label="Kotak masuk simulasi">
    <p class="ms-label">${window.ICON('inbox', 16)}<span>Kotak masuk (simulasi)<small>Tidak ada email masuk untuk ${UI.h(to)}: email itu tidak terdaftar.</small></span></p></section>`;

  /** Isi kolom kode dari email, seperti fitur isi otomatis kode di HP. */
  UI.acts.mailFill = (d) => {
    const i = document.getElementById('f-kode');
    if (!i) return;
    i.value = d.code; i.focus(); paint(i);
    UI.toast('Kode diisi. Tekan Verifikasi.');
  };

  /** Kolom kode 6 kotak. Satu input asli (transparan, menutupi kotak) menerima ketikan, tempel, dan isi otomatis
      kode dari HP; kotak hanya tampilan. Dengan begitu pembaca layar dan uji otomatis tetap melihat satu isian. */
  const DIGITS = 6;
  UI.otp = (id) => `<div class="otp"><input id="${id}" class="otp-input" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="${DIGITS}" autocomplete="one-time-code" aria-label="Kode verifikasi ${DIGITS} digit">${'<span class="otp-box" aria-hidden="true"></span>'.repeat(DIGITS)}</div>`;
  function paint(inp) {
    const v = inp.value.replace(/\D/g, '').slice(0, DIGITS);
    if (v !== inp.value) inp.value = v;
    const focus = document.activeElement === inp;
    inp.parentElement.querySelectorAll('.otp-box').forEach((b, i) => {
      b.textContent = v[i] || '';
      b.classList.toggle('filled', !!v[i]);
      b.classList.toggle('on', focus && i === Math.min(v.length, DIGITS - 1));
    });
    // Tombol Verifikasi (kelas otp-submit) baru aktif saat keenam digit terisi.
    const form = inp.closest('.auth-card, .set-form') || document;
    form.querySelectorAll('.otp-submit').forEach((b) => { b.disabled = v.length < DIGITS; });
  }
  ['input', 'focusin', 'focusout'].forEach((t) => document.addEventListener(t, (ev) => {
    if (ev.target.classList && ev.target.classList.contains('otp-input')) paint(ev.target);
  }));
})();
