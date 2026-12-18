const CACHE = 'treino-pwa-v7';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// O manifesto e a página sempre tentam a rede primeiro: assim uma correção no
// manifest.json chega na hora e nunca fica presa num cache antigo (o Chrome lê o
// manifesto pelo service worker para decidir se o app pode ser instalado).
function buscarNaRede(request) {
  return fetch(request, { cache: 'no-store' }).then((resposta) => {
    if (resposta && resposta.ok && request.mode !== 'navigate') {
      const copia = resposta.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copia)).catch(() => {});
    }
    return resposta;
  });
}

function respostaDoCache(request) {
  return caches.match(request).then((cached) => {
    if (cached) return cached;
    if (request.mode === 'navigate') {
      return caches.match('./index.html').then((pagina) => pagina || Response.error());
    }
    return Response.error();
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const pedeVersaoNova =
    event.request.mode === 'navigate' || url.pathname.endsWith('/manifest.json');

  if (pedeVersaoNova) {
    event.respondWith(buscarNaRede(event.request).catch(() => respostaDoCache(event.request)));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || buscarNaRede(event.request).catch(() => Response.error()))
  );
});
