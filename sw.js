const CACHE = 'abuyas-closet-1.12.0';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'css/styles.css',
  'src/main.js',
  'src/db.js',
  'src/theme.js',
  'src/samples.js',
  'src/bg-remove.js',
  'src/gemini.js',
  'src/stylist.js',
  'src/weather.js',
  'src/share-card.js',
  'src/ui/closet-view.js',
  'src/ui/add-modal.js',
  'src/ui/outfit-view.js',
  'src/ui/stylist-view.js',
  'src/ui/lookbook-view.js',
  'src/ui/calendar-view.js',
  'src/ui/packing-view.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(
        CORE.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    }).then(() => {
      if (!self.registration.active) return self.skipWaiting();
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache live Gemini API or Open-Meteo weather calls
  if (url.hostname.includes('generativelanguage.googleapis.com') || url.hostname.includes('api.open-meteo.com')) {
    return;
  }

  // Always check network first for version.json so update pop-ups work promptly
  if (url.pathname.endsWith('/version.json') || url.pathname === 'version.json') {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => caches.match(req))
    );
    return;
  }

  // Navigation requests: serve cached shell first for instant iOS launch
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = (await cache.match('index.html')) || (await cache.match('./'));
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && res.ok) cache.put('index.html', res.clone());
          return res;
        } catch (err) {
          return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
        }
      })
    );
    return;
  }

  // Same-origin & font assets: stale-while-revalidate
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      const net = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            cache.put(req, res.clone());
          }
          return res;
        })
        .catch(() => null);
      if (hit) {
        event.waitUntil(net);
        return hit;
      }
      const res = await net;
      return res || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    })
  );
});
