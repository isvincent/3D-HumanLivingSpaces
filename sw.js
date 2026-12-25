/* 由 tools/build.mjs 產生，請勿手動修改 sw.js */
const VERSION = 'dwell3d-14081ae619', FILES = [
 "./",
 "./assets/data/earth.jpg",
 "./assets/data/land.json",
 "./assets/fonts/OFL.txt",
 "./assets/fonts/title.woff2",
 "./assets/icons/apple-touch-icon.png",
 "./assets/icons/icon-192.png",
 "./assets/icons/icon-512.png",
 "./assets/icons/icon.svg",
 "./assets/icons/maskable-512.png",
 "./assets/icons/og.jpg",
 "./assets/js/act1-34WUUISE.js",
 "./assets/js/act2-VDQWAXT5.js",
 "./assets/js/act3-B72ZOYXO.js",
 "./assets/js/act4-AKIRCI4C.js",
 "./assets/js/app.js",
 "./assets/js/chunk-3Q6SJ54S.js",
 "./assets/js/chunk-6X5HP45Y.js",
 "./assets/js/chunk-BLUSNN76.js",
 "./assets/js/chunk-DTE7HHF4.js",
 "./assets/js/chunk-JY3SFEMH.js",
 "./assets/js/chunk-OOJM4CTU.js",
 "./assets/js/chunk-VWGMXBVX.js",
 "./assets/js/chunk-WGKXT6D7.js",
 "./assets/js/esm-CQ4J3OJZ.js",
 "./assets/js/home-X6IQE72A.js",
 "./assets/js/lab-LBLEIVAB.js",
 "./assets/js/map-IHNJGD4C.js",
 "./assets/js/rapier-X2KZM7F7.js",
 "./css/maplibre.css",
 "./css/style.css",
 "./index.html",
 "./manifest.webmanifest"
];
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(VERSION); for (let i = 0; i < FILES.length; i += 6) await Promise.all(FILES.slice(i, i + 6).map(async f => { const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, r); })); if (!self.registration.active) await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('dwell3d-') && k !== VERSION) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith((async () => { const c = await caches.open(VERSION); const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }); if (hit) return hit; try { return await fetch(e.request); } catch (err) { if (e.request.mode === 'navigate') return (await c.match('index.html')) || Response.error(); throw err; } })()); });
