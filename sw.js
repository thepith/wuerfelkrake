/* Bei jeder Änderung VERSION erhöhen. Spielstände liegen in localStorage und bleiben unberührt. */
const VERSION = 'wuerfelkrake-20';
const FILES = ['./', 'index.html', 'style.css', 'bausteine.js', 'game.js', 'sound.js', 'pdf.js', 'editor.js', 'tutor.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('wuerfelkrake-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/blaetter/')) return; // immer frisch, die App merkt sich den letzten Stand
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
