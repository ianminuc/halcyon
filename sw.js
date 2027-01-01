/* The build script replaces this ID when the packaged game changes. */
const BUILD = '6191065b09b4f3b2';
const CACHE = 'halcyon-pocket-' + BUILD;
let preparing;
const base = new URL('./', self.location.href);
const localURL = path => new URL(path, base).href;
/* CORE is everything the main game needs, sound included. It is saved as one piece or not at all. */
const CORE = ["index.html", "course.js", "game.js", "app.webmanifest", "offline.js", "ads.js", "ads-config.json", "ad-slots.json", "media/manifest.json", "media/halcyon-beat.m4a", "app-icons/apple-touch-icon.png", "app-icons/icon-192.png", "app-icons/icon-512.png", "app-icons/icon-maskable.png", "offline-list.json"];
/* Checksums: a host may hand out old and new files side by side for a few minutes after an upload.
   Such a mix is refused, the phone keeps its working version and tries again next time. */
const SUMS = {"index.html": "d9a7f82b03eb4c4bad648eb15b4eb6deecc4b4c1d056b1412d9075709dd8a67a", "course.js": "af90bc0b81586defe9759546986cdf5c88c6499de4bc803db6c254b8a699e05b", "game.js": "4b698880fd5ddded9c4005541bb6ac5b449c583cf127d37020bfd4fa02dc5ca7", "app.webmanifest": "5d92c04aa3a1089f069f809ed58bb94e39d002d5d920a6251624f7a9d6d79eb4", "offline.js": "e95dbea251957c6adc35c7a7eefd0fe5c6399fbc3ff179229a1851f061fad968", "ads.js": "a504fddf1cbc3c4acd83e64387b4a045e66540c7031b93a8b7f8ee0dc1185d82", "ads-config.json": "e106b9a0364fecfcbd2718978ae2d5303e8a8dd38c35117bd5350e81c236c528", "ad-slots.json": "8cfd8886bd7088c7166e19dfa4c5184097da752b693cf47c904344e21e8f70b2", "media/manifest.json": "02acabcd6de00798d3e47790b673541eccb6da2f14c0816455fd956e3cbabb75", "media/halcyon-beat.m4a": "aaea62f36660bfab4432efb3a91826c94a1e9a577fc796aafa8956e993b7dd28", "app-icons/apple-touch-icon.png": "886430ec4af4e0a833765ef6688e45063b552f1fedd5fb70619887f4891a1579", "app-icons/icon-192.png": "2f56155c0705762ea7e13d0bfd827872f9d40e44de29be8f2cf913da452c30b5", "app-icons/icon-512.png": "d930bd5a9a969115be8ed44609954b768ae3ffba6fc729624a664eaf10ad2416", "app-icons/icon-maskable.png": "5c26312aeff349c88fe92a180780df9593d169b3681820ee47ccf06ce2d41d1b"};
async function genuine(path, response) {
  const bytes = await response.clone().arrayBuffer();
  if (path === 'index.html' || path === 'offline-list.json') return new TextDecoder().decode(bytes).includes(BUILD);   // hosts may add to the page itself
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
  return sum === SUMS[path];
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async path => {
      // Some static hosts redirect /index.html to the canonical / URL.
      const source = path === 'index.html' ? base.href : localURL(path);
      const response = await fetch(source, { cache: 'reload', credentials: 'same-origin' });
      if (!response.ok || response.redirected) throw new Error('Could not save ' + path);
      if (!await genuine(path, response)) throw new Error('Not from this version: ' + path);
      await cache.put(localURL(path), response);
    }));
    // Updating: carry over unchanged event files instead of downloading them again.
    const { files } = await (await cache.match(localURL('offline-list.json'))).json();
    for (const file of files) if (!CORE.includes(file.url)) {
      const old = await caches.match(localURL(file.url));
      if (old && (await old.clone().arrayBuffer()).byteLength === file.size) await cache.put(localURL(file.url), old);
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Older versions kept the music video on the phone. Remove everything that is not this version.
    for (const name of await caches.keys()) if (name.startsWith('halcyon-pocket-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});
async function status(message) { for (const client of await self.clients.matchAll({ includeUncontrolled: true })) client.postMessage(message); }
async function prepareOffline() {
  const cache = await caches.open(CACHE);
  const listing = await cache.match(localURL('offline-list.json'));
  if (!listing) throw new Error('목록을 찾지 못했어요. 연결 후 다시 시도해 주세요.');
  const { files } = await listing.json();
  let completed = 0;
  for (const file of files) {
    const url = localURL(file.url);
    let saved = await cache.match(url);
    if (saved && file.size && +(saved.headers.get('Content-Length') || 0) !== file.size) {
      // Some hosts omit Content-Length; compare bytes before trusting an existing download.
      if ((await saved.clone().arrayBuffer()).byteLength !== file.size) saved = null;
    }
    if (!saved) {
      const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
      if (!response.ok || response.redirected) throw new Error('파일 저장에 실패했어요. 연결 후 다시 시도해 주세요.');
      const bytes = await response.arrayBuffer();
      if (file.size && bytes.byteLength !== file.size) throw new Error('다운로드가 완료되지 않았어요. 다시 시도해 주세요.');
      await cache.put(url, new Response(bytes, { status: 200, headers: response.headers }));
    }
    completed++; await status({ type: 'progress', completed, total: files.length });
  }
  return { type: 'ready' };
}
self.addEventListener('message', event => {
  if (event.data?.type !== 'PREPARE_OFFLINE') return;
  const port = event.ports?.[0];
  if (!preparing) preparing = prepareOffline().finally(() => { preparing = null; });
  const work = preparing.then(result => { port?.postMessage(result); return status(result); }).catch(error => {
    const result = { type: 'error', message: error.message }; port?.postMessage(result); return status(result);
  });
  event.waitUntil(work);
});
async function rangeResponse(request, response) {
  const range = request.headers.get('Range');
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const buffer = await response.arrayBuffer(), size = buffer.byteLength;
  if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  let end = match[1] ? (match[2] ? Number(match[2]) : size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  end = Math.min(end, size - 1);
  const headers = new Headers(response.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`); headers.set('Content-Length', String(end - start + 1)); headers.set('Accept-Ranges', 'bytes');
  return new Response(buffer.slice(start, end + 1), { status: 206, headers });
}
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  if (request.mode === 'navigate' && url.pathname !== base.pathname && url.pathname !== new URL('index.html', base).pathname) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Authenticated hosting may put a key in the first URL. Never use it as a cache identity.
    const normal = new URL(url); normal.search = ''; normal.hash = '';
    const key = request.mode === 'navigate' ? localURL('index.html') : normal.href;
    const cached = await cache.match(key);
    if (cached) return rangeResponse(request, cached);
    try { return await fetch(request); }
    catch { return new Response('저장하지 않은 파일입니다. 인터넷 연결 후 다시 실행해 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  })());
});
