// The game's assets kept in the browser between visits (the scans, the props, the people, the
// textures, the voices, the mocap, the signs' encoder): served from the cache at once, and fetched
// again behind it so a rebuilt file shows on the next visit (a hard refresh, Cmd+Shift+R, skips this
// altogether). The code itself isn't cached here: the dev server and a deploy's hashed bundles look
// after that.
// On the dev server it's the other way round: the server first (it's on this machine, and a rebuilt
// model must show at once, not a visit late), the cache only if the server doesn't answer.
const SCOPE = new URL(self.registration.scope).pathname;
const CACHE_PREFIX = `lantern-assets:${SCOPE}:`;
const CACHE = `${CACHE_PREFIX}v1`;
const ASSETS = /^(models|textures|voices|anims|basis)\//;
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(self.location.hostname);
const isPage = (res) => (res.headers.get('content-type') ?? '').startsWith('text/html');

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => (key.startsWith(CACHE_PREFIX) && key !== CACHE) || (SCOPE === '/' && /^gl-assets-v[12]$/.test(key)))
    .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)
      || !ASSETS.test(url.pathname.slice(SCOPE.length))) return;
  // the indexes (the voices' manifest) from the network every time: a stale one pointed new lines at nothing
  if (url.pathname.endsWith('.json')) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    // (a server answers a file it hasn't got with its index page, 200 and HTML: never keep that as the asset, and drop
    // one kept before this rule, so a model asked for before it was built loads once it is)
    let hit = await cache.match(req);
    if (hit && isPage(hit)) { await cache.delete(req); hit = undefined; }
    // (kept again only when it has changed: the same file, by its ETag or its date and length, was written back whole
    // on every load, all 400 MB of the city's props, behind the loading screen)
    const same = (res) => {
      if (!hit) return false;
      const tag = res.headers.get('etag');
      if (tag) return tag === hit.headers.get('etag');
      const lm = res.headers.get('last-modified'), len = res.headers.get('content-length');
      return !!lm && lm === hit.headers.get('last-modified') && len === hit.headers.get('content-length');
    };
    const fresh = fetch(req, LOCAL ? { cache: 'no-cache' } : undefined).then((res) => {
      if (res.ok && res.status === 200 && !isPage(res) && !same(res)) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    if (hit && !LOCAL) { e.waitUntil(fresh); return hit; }
    return fresh;
  }));
});
