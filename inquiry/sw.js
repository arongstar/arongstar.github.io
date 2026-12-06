/* 인터넷이 끊겨도 열리게 — 한 번 연 화면을 이 기기에 저장해 둬요.
   - 이 사이트 파일: 인터넷이 되면 늘 새것부터(network-first), 안 되면 저장해 둔 것.
   - 글꼴(CDN): 버전이 박혀 있어 저장해 둔 것부터(cache-first).
   - 내려받기 PDF·ZIP 같은 큰 파일은 저장하지 않아요.
   단원 내용은 원래 localStorage 에 있어서 여기와 상관없어요. */
const CACHE = 'ci-shell-v5';
const CORE = [
  './', 'index.html', 'unit.html', 'summary.html', 'plan.html', 'map.html', 'progress.html', 'request.html', 'compare.html', 'council.html', 'print.html', 'sheets.html', 'board.html', 'routines.html', 'guide.html', 'downloads.html', 'sources.html',
  'css/app.css', 'css/board.css', 'css/sheets.css',
  'data/curriculum.js',
  'js/common.js', 'js/data.js', 'js/examples.js', 'js/home.js', 'js/wizard.js', 'js/checker.js', 'js/prompt.js', 'js/summary.js', 'js/plan.js', 'js/map.js', 'js/bundle.js', 'js/space.js', 'js/progress.js', 'js/request.js', 'js/compare.js', 'js/council.js',
  'js/print.js', 'js/sheets.js', 'js/sheetkit.js', 'js/typekit.js', 'js/board.js',
  'img/favicon.svg', 'img/hero-teacher.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ci-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const BIG = /\.(pdf|zip|hwp|hwpx|pptx|docx)(\?|$)/i;
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(new URL('./', self.location).pathname) || BIG.test(url.pathname)) return;
    e.respondWith(networkFirst(req));
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(cacheFirst(req));
  }
});

async function networkFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') c.put(stripSearch(req), res.clone());
    return res;
  } catch (err) {
    const hit = (await c.match(stripSearch(req))) || (req.mode === 'navigate' ? await c.match('index.html') : null);
    if (hit) return hit;
    throw err;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
  return res;
}
/* ?unit=… 같은 주소 뒤 꼬리는 빼고 저장해요 (화면 파일은 하나라서) */
function stripSearch(req) {
  const u = new URL(req.url);
  if (!u.search) return req;
  u.search = '';
  return new Request(u.href);
}
