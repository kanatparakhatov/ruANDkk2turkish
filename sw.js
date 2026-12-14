/* Yeni İstanbul: словарь и грамматика — работа без интернета.
   Страница, словарь и грамматика: сначала сеть (свежая версия), без сети или при очень медленной сети — сохранённая копия.
   Шрифты: из сохранённой копии. */
const V = 'yi-v2', VF = 'yi-v1-fonts';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'data/index.json', 'data/A1.json', 'data/A2.json', 'data/B1.json', 'data/B2.json', 'data/grammar.json'];
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('yi-') && k !== V && k !== VF).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const late = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (FONTS.test(r.url)) {
    e.respondWith(caches.open(VF).then(c => c.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') c.put(r, res.clone());
      return res;
    }))));
    return;
  }
  if (new URL(r.url).origin !== self.location.origin) return;
  const net = fetch(r);
  const save = net.then(res => {
    if (res && res.ok) { const copy = res.clone(); return caches.open(V).then(c => c.put(r, copy)); }
  }).catch(() => {});
  e.waitUntil(save);
  e.respondWith(Promise.race([net, late(5000)]).catch(async () => {
    const c = await caches.open(V);
    const hit = await c.match(r, {ignoreSearch: true}) ||
      (r.mode === 'navigate' ? (await c.match('index.html') || await c.match('./')) : undefined);
    return hit || net;
  }));
});
