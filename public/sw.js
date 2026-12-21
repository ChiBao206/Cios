const CACHE_NAME = 'cios-cache-v4';
const API_CACHE_NAME = 'cios-api-v4';

const PRECACHE_URLS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

const READONLY_API_PATHS = [
  '/api/products',
  '/api/categories',
  '/api/projects',
  '/api/settings',
  '/api/vouchers',
];

// Install: tải trước vỏ ứng dụng và trang offline dự phòng
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { cache: 'reload' }).then((res) => {
            if (res && res.ok) {
              return cache.put(url, res);
            }
          })
        )
      )
    )
  );
  self.skipWaiting();
});

// Activate: xóa toàn bộ cache phiên bản cũ
self.addEventListener('activate', (event) => {
  const validCaches = [CACHE_NAME, API_CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => !validCaches.includes(name))
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch: xử lý theo từng loại tài nguyên để vừa cập nhật mới khi online, vừa chạy được khi offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Bỏ qua Range requests (video mp4 trả về 206 Partial Content không cache được bằng Cache.put)
  if (event.request.headers.has('range')) return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 1. API đọc danh mục/sản phẩm: Network-First + fallback Cache khi offline
  if (READONLY_API_PATHS.includes(url.pathname)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(API_CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then(
            (cached) =>
              cached ||
              new Response(JSON.stringify({ offline: true }), {
                status: 503,
                headers: { 'Content-Type': 'application/json' },
              })
          )
        )
    );
    return;
  }

  // 2. Các API giao dịch/đăng nhập/giỏ hàng: luôn gọi mạng trực tiếp
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 3. Tài nguyên build tĩnh đã có hash của Next.js (JS, CSS, FontAwesome local): Cache-First
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // 4. Payload RSC hoặc _next/image: ưu tiên mạng, fallback cache nếu có
  if (
    url.pathname.startsWith('/_next/') ||
    url.searchParams.has('_rsc') ||
    event.request.headers.get('RSC') === '1'
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok && url.pathname.startsWith('/_next/image')) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 5. Điều hướng trang (HTML): Network-First, rớt mạng trả về trang đã cache hoặc /offline.html
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cachedPage = await caches.match(event.request);
          if (cachedPage) return cachedPage;
          const offlineFallback = await caches.match('/offline.html');
          if (offlineFallback) return offlineFallback;
          return caches.match('/');
        })
    );
    return;
  }

  // 6. Ảnh, icon, manifest: Network-First + Cache fallback
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
