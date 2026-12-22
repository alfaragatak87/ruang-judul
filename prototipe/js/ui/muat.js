/* Animasi memuat: layar pembuka saat aplikasi dibuka, kerangka (skeleton) singkat saat pindah halaman,
   penanda "sedang memproses" untuk kerja yang memang makan waktu (baca Excel, kecilkan foto), dan banner koneksi.
   Dimuat setelah app.js karena membungkus App.go. Mati di uji UI (?walk) dan audit jarak agar hasil uji tidak berubah. */
(function () {
  'use strict';
  const UI = window.UI, App = window.App;
  const BOOT_MIN_MS = 600;   // layar pembuka tampil minimal sekian agar tidak sekadar berkedip
  const PAGE_MS = 320;       // lama kerangka halaman sebelum konten tampil
  const ONLINE_MS = 2500;    // lama banner "Tersambung lagi"
  const skip = () => App.walk || window.AUDIT;

  /** Layar pembuka: tutup setelah semua berkas termuat dan minimal BOOT_MIN_MS sejak halaman dibuka. */
  const boot = document.getElementById('boot');
  if (boot) {
    const close = () => { boot.classList.add('done'); setTimeout(() => boot.remove(), 300); };
    const later = () => setTimeout(close, skip() ? 0 : Math.max(0, BOOT_MIN_MS - performance.now()));
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  }

  /** Kerangka halaman: menutupi konten baru sebentar lalu memudar. Konten sudah digambar di bawahnya,
      jadi navigasi tetap seketika bagi kode lain (uji, tombol Back). */
  const SKELETON = '<div class="pl-bar"></div><div class="pl-body"><i class="skel skel-title"></i><i class="skel skel-line"></i><div class="skel-row"><i class="skel skel-card"></i><i class="skel skel-card"></i><i class="skel skel-card"></i></div><i class="skel skel-block"></i></div>';
  let timer = null;
  UI.pageLoad = () => {
    const host = document.getElementById('content');
    let el = host.querySelector('.page-load');
    clearTimeout(timer);
    if (!el) { el = document.createElement('div'); el.className = 'page-load'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = SKELETON; host.prepend(el); }
    el.classList.remove('out'); host.setAttribute('aria-busy', 'true');
    timer = setTimeout(() => { el.classList.add('out'); host.removeAttribute('aria-busy'); timer = setTimeout(() => el.remove(), 220); }, PAGE_MS);
  };
  const go = App.go;
  App.go = (screen, p, fromHistory) => {
    const prev = App.route.screen;
    go(screen, p, fromHistory);
    if (App.route.screen !== prev && !skip()) UI.pageLoad();
  };

  /** Penanda proses di bagian atas layar; kembalikan fungsi untuk menutupnya. */
  UI.busy = (text) => {
    const el = document.createElement('div');
    el.className = 'busy'; el.setAttribute('role', 'status');
    el.innerHTML = `<span class="spin" aria-hidden="true"></span>${UI.h(text)}`;
    document.body.append(el);
    return () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };
  };

  /** Banner koneksi: muncul saat internet putus, berubah hijau sebentar saat tersambung lagi. */
  const net = document.createElement('div');
  net.className = 'net'; net.setAttribute('role', 'status'); net.hidden = true;
  document.body.append(net);
  let netTimer = null;
  function showNet(online) {
    clearTimeout(netTimer);
    net.className = 'net ' + (online ? 'on' : 'off'); net.hidden = false;
    net.innerHTML = online ? `${window.ICON('check', 18)}Tersambung lagi.` : '<span class="spin" aria-hidden="true"></span>Koneksi internet terputus. Menunggu tersambung lagi…';
    if (online) netTimer = setTimeout(() => { net.hidden = true; }, ONLINE_MS);
  }
  window.addEventListener('offline', () => showNet(false));
  window.addEventListener('online', () => showNet(true));
  if (!navigator.onLine) showNet(false);
})();
