// Uso senza rete: prima la rete, poi la copia. Il dominio è condiviso con gli altri giochi, quindi tocca solo le proprie copie.
const PREFISSO = 'occhio-e-mente:' + new URL(self.registration.scope).pathname + ':', COPIA = PREFISSO + '0.4.1';
const FILE = ['./', 'app.webmanifest', 'css/stile.css', 'icone/icona.svg', 'icone/icona-192.png', ...(new URL(self.registration.scope).pathname.startsWith('/sala-zero/') ? [] : ['pagine/dati-conto.html']), 'testi/indice.json',
  ...['aiuto', 'app', 'disegni', 'figure', 'fonetica', 'grafici', 'lettura', 'memoria', 'metodo', 'parole', 'preferenze', 'progressi', 'regole', 'studio', 'testi', 'ui', 'motore/conto', 'motore/salva'].map(f => `js/${f}.js`),
  ...Array.from({ length: 9 }, (_, i) => `figure/${i}.webp`),
  ...['atkinson-hyperlegible', 'literata', 'lexend', 'opendyslexic'].flatMap(f => [400, 700].map(p => `font/${f}-latin-${p}-normal.woff2`))];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(COPIA); await c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })));
  const opere = new Set((await (await c.match('testi/indice.json')).json()).map(b => b.f)); await Promise.allSettled([...opere].map(f => c.add(`testi/${f}.json`)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFISSO) && k !== COPIA) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(COPIA);
    try {
      const r = await fetch(e.request, { signal: AbortSignal.timeout(6000) });
      if (r.ok && !e.request.headers.has('range')) e.waitUntil(c.put(e.request, r.clone()));
      return r;
    } catch (x) { const r = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')); if (r) return r; throw x; }
  })());
});
