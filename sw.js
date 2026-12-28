/* 여행 노트 — 서비스 워커 (인터넷이 없어도 앱이 열리게)
 *
 * - 앱 파일(아래 SHELL)을 처음 열 때 저장해 두고, 인터넷이 안 되거나 4초 넘게 느리면 저장된 것으로 열어요.
 *   인터넷이 되면 항상 서버의 최신 파일을 써서, 새 버전이 배포되면 다음 새로고침부터 바로 적용돼요.
 * - VERSION은 앱 파일 내용으로 계산한 값이에요. 파일이 바뀌어 배포되면 새 버전이 설치되고,
 *   화면에 "새 버전이 있어요 · 새로고침" 안내가 떠요 (js/pwa.js).
 * - Supabase(로그인·저장), 날씨·환율 API, 공개 보기 페이지(view.html)는 건드리지 않고 항상 인터넷으로 가요.
 *
 * 이 파일은 split 도구가 만들어요. 직접 고치지 마세요.
 */
const VERSION = '367002beebfe';
const SHELL = [
  './',
  'manifest.webmanifest',
  'css/style.css',
  'js/data.js',
  'js/config.js',
  'js/partners.js',
  'js/app/01-util.js',
  'js/app/02-places.js',
  'js/app/03-state.js',
  'js/app/04-live.js',
  'js/app/05-layout.js',
  'js/app/06-dashboard.js',
  'js/app/07-detail.js',
  'js/app/08-travel.js',
  'js/app/09-spots.js',
  'js/app/10-packdocs.js',
  'js/app/11-schedule.js',
  'js/app/12-budget.js',
  'js/app/13-pickers.js',
  'js/app/14-views.js',
  'js/app/15-search.js',
  'js/app/16-chat.js',
  'js/app/17-main.js',
  'js/auth.js',
  'js/sync.js',
  'js/pwa.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png'
];
const CACHE = 'tripnote-app-' + VERSION;
const CDN_CACHE = 'tripnote-cdn-v1';
const CDN_HOSTS = ['cdn.jsdelivr.net'];
const scoped = p => new URL(p, self.registration.scope).href;

self.addEventListener('install', e => {
  // 앱 파일을 인터넷 먼저 쓰니 기다릴 필요가 없어요: 새 버전은 받자마자 바로 맡아요
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.addAll(SHELL.map(p => new Request(scoped(p), { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(k => k.startsWith('tripnote-app-') && k !== CACHE).map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 화면에서 [새로고침]을 누르면 기다리던 새 버전으로 바로 바꿔요
self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

// 인터넷 먼저, 느리거나 안 되면 저장해 둔 것
async function networkFirst(req, fallback) {
  const cache = await caches.open(CACHE);
  const saved = () => cache.match(fallback ? scoped(fallback) : req, { ignoreSearch: true });
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 4000))
    ]);
    if (res && res.ok && !fallback) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await saved();
    if (hit) return hit;
    throw err;
  }
}

// 저장해 둔 것 먼저 (글꼴·Supabase 라이브러리 같은 CDN 파일)
async function cacheFirst(req) {
  const cache = await caches.open(CDN_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (/\/view\.html$/.test(url.pathname)) return; // 공개 보기 페이지는 항상 서버에서
    if (req.mode === 'navigate') return e.respondWith(networkFirst(req, './'));
    if (/\/js\/(config|partners)\.js$/.test(url.pathname)) return e.respondWith(networkFirst(req)); // 직접 고치는 설정 파일은 항상 최신으로
    return e.respondWith(networkFirst(req)); // 앱 파일도 인터넷 먼저: 새 버전이 배포되면 다음 새로고침부터 바로 적용돼요 (끊기면 저장해 둔 것)
  }
  if (CDN_HOSTS.includes(url.hostname)) return e.respondWith(cacheFirst(req));
  // 그 밖(Supabase, 날씨·환율 API 등)은 그대로 인터넷으로 가요
});
