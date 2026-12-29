// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
// Ao publicar uma versão nova, mude o número abaixo para os celulares baixarem de novo.
const CACHE = 'pokedex-tcg-v5';
const FILES = [
  './', 'index.html', 'data.js', 'types.css', 'firebase-config.js', 'cloud.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'logo.svg',
  'img/s0.webp', 'img/s1.webp', 'img/s2.webp', 'img/s3.webp', 'img/s4.webp',
  'img/s5.webp', 'img/s6.webp', 'img/s7.webp', 'img/s8.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const own = url.origin === location.origin;
  // Arquivos do app e bibliotecas do Firebase e fontes ficam guardados.
  // Os dados do Firebase (login e coleção) passam direto, sem cache aqui.
  const lib = url.hostname === 'www.gstatic.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com';
  if (!own && !lib) return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => own ? caches.match('index.html') : Response.error()))
  );
});
