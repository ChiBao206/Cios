const CACHE_NAME = 'cios-cache-v2';

// Install: kích hoạt ngay Service Worker mới
self.addEventListener('install', () => {
  self.skipWaiting();
});

// Activate: xóa toàn bộ cache cũ để điện thoại luôn nhận giao diện mới nhất
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: luôn ưu tiên mạng cho trang/HTML/Next.js để không bị kẹt bản cũ trên mobile
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Bỏ qua API và các payload Next.js / RSC để luôn lấy dữ liệu mới nhất
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/') ||
    url.searchParams.has('_rsc') ||
    event.request.headers.get('RSC') === '1'
  ) {
    return;
  }

  // Điều hướng trang (HTML): luôn fetch mới từ mạng, chỉ fallback cache khi mất mạng
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/')))
    );
    return;
  }

  // Tài nguyên tĩnh khác (ảnh, icon, manifest): network-first
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
