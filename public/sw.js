// PWA Service Worker：预缓存核心页面，离线可访问
// 策略：HTML 网络优先；带 hash 的构建资源缓存优先；其他静态资源后台更新。
const CACHE = 'zicongluo-v12';
const PRECACHE = [
  '/',
  '/notes/',
  '/projects/',
  '/search/',
  '/site-index.json',
  '/about/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/avatar.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  const path = new URL(req.url).pathname;
  if (/\.(?:pdf|rar|zip|ipynb)$/i.test(path)) return;
  // 跳过带 hash 的锚点请求
  if (req.url.includes('#')) return;

  const isHTML = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  if (isHTML) {
    // HTML：网络优先，成功后顺手更新缓存，离线才用缓存兜底
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('/'))
      )
    );
    return;
  }

  // 带 hash 的构建资源直接复用；其他静态资源在返回缓存后后台更新。
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit && (path.startsWith('/_astro/') || path.startsWith('/shelf/previews/'))) return hit;
      const update = fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(req, clone)));
        }
        return res;
      }).catch(() => hit);
      // 有缓存：立刻显示旧图，后台默默换新
      if (hit) {
        e.waitUntil(update);
        return hit;
      }
      // 无缓存：等网络，顺便写入缓存
      return update;
    })
  );
});
