/* Halaman galat (error): 400, 401, 403, 404, 500. Sesuai riset UX: bahasa sederhana, tidak menyalahkan pengguna,
   kode hanya kecil di bawah, dan selalu ada langkah berikutnya. Untuk demo bisa dibuka lewat index.html?galat=404. */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI, S = UI.screens, A = UI.acts;

  const home = () => (App.session ? window.NAV[App.session.role].home : 'LOGIN');
  const btnHome = (cls = 'primary') => UI.btn(App.session ? 'Ke beranda' : 'Ke halaman masuk', 'go', { cls, data: { to: home() } });
  /** Isi per kode: [ilustrasi, judul, kalimat, tombol]. */
  const GALAT = {
    400: () => ['revisi', 'Halaman tidak bisa dibuka', 'Data untuk halaman ini tidak lengkap atau sudah berubah. Silakan mulai lagi dari beranda.', btnHome()],
    401: () => ['tutup', 'Sesi Anda sudah berakhir', 'Demi keamanan, silakan masuk lagi untuk melanjutkan.', UI.btn('Masuk lagi', 'go', { cls: 'primary', data: { to: 'LOGIN' } })],
    403: (p) => ['tutup', 'Halaman ini bukan untuk peran Anda',
      (App.session ? 'Anda masuk sebagai ' + C.ROLES[App.session.role] + '. ' : '') + (p.owner ? 'Halaman ini khusus ' + C.ROLES[p.owner] + '.' : 'Anda tidak punya akses ke halaman ini.'),
      btnHome() + (App.session && (App.me() || { roles: [] }).roles.length > 1 ? UI.btn('Ganti peran', 'switchRole', { cls: 'ghost' }) : '')],
    404: () => ['kosong', 'Halaman tidak ditemukan', 'Mungkin tautannya salah atau halamannya sudah dipindah.', btnHome() + (App.session ? UI.btn('Buka Bantuan', 'go', { cls: 'ghost', data: { to: 'BANTUAN' } }) : '')],
    500: () => ['tolak', 'Terjadi kesalahan di sistem', 'Ini bukan kesalahan Anda. Coba muat ulang halaman; data yang sudah tersimpan tetap aman.', UI.btn('Muat ulang', 'reload', { cls: 'primary' }) + btnHome('ghost')],
  };
  UI.GALAT_CODES = Object.keys(GALAT).map(Number);

  S.ERROR = (st, s, p) => {
    const code = GALAT[p.code] ? Number(p.code) : 404;
    const [ilus, title, text, actions] = GALAT[code](p);
    return {
      title: title,
      body: `<section class="galat"><div class="galat-art">${window.ILUS(ilus, 180)}</div><h1>${UI.h(title)}</h1><p class="galat-text">${UI.h(text)}</p>
        <div class="galat-actions">${actions}</div><p class="galat-code">Kode galat ${code}</p></section>`,
    };
  };
  A.reload = () => location.reload();
})();
