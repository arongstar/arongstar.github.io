/* 한 번 열면 인터넷이 끊겨도 된다. 파일을 바꾸면 VERSION을 올린다 */
const VERSION = 'retro-arcade-3';
const GAMES = ['snake', 'blocks', 'gomoku', 'runner', 'solitaire', 'maze', 'breakout', 'reversi', 'whack', '2048', 'pong', 'sokoban', 'frog', 'connect4', 'invaders', 'mines', 'memory', 'meteor', 'sliding', 'tictactoe'];
const NEED = ['./', 'index.html', 'css/style.css', 'js/core.js', 'js/app.js', ...GAMES.map((id) => `js/games/${id}.js`)];
const NICE = ['manifest.webmanifest', 'images/icon.png', 'fonts/Galmuri11.woff2', 'fonts/Galmuri11-Bold.woff2', ...GAMES.map((id) => `images/${id}.webp`)]; // 없어도 게임은 된다
const fresh = (f) => new Request(f, { cache: 'reload' });
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => Promise.all([c.addAll(NEED.map(fresh)), Promise.allSettled(NICE.map((f) => c.add(fresh(f))))])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('retro-arcade-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
