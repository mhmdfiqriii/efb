/* BARANG SUGAB - service worker
   Naikkan CACHE_VERSION tiap kali file situs berubah,
   supaya HP mengambil versi baru. */
const CACHE_VERSION = 'sugab-v1';
const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // simpan satu per satu: satu file gagal tidak membatalkan semua
    await Promise.all(SHELL.map(async (url) => {
      try { await cache.add(new Request(url, { cache: 'reload' })); } catch (e) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // biarkan aset luar lewat jaringan

  // Halaman dan file situs: jaringan dulu (selalu versi terbaru), kalau offline pakai salinan
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const key = req.mode === 'navigate' ? '/index.html' : req;
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.status === 200 && fresh.type === 'basic') cache.put(key, fresh.clone());
      return fresh;
    } catch (e) {
      return (await cache.match(key)) || (req.mode === 'navigate' && await cache.match('/')) ||
             new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
