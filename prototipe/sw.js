/* Service worker minimal: hanya untuk menampilkan notifikasi perangkat (Chrome Android mewajibkan lewat service worker)
   dan membuka aplikasi saat notifikasi diketuk. Tanpa cache dan tanpa push server: notifikasi hanya muncul selama
   aplikasi masih terbuka di salah satu tab. Aplikasi Android sungguhan memakai push server (FCM). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const data = ev.notification.data || {};
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const tab = list.find((c) => c.url.includes('/prototipe/'));
    if (!tab) return self.clients.openWindow('./index.html');
    tab.postMessage({ type: 'buka', to: data.to, with: data.with });
    return tab.focus();
  }));
});
