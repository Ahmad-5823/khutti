/* Service Worker — خطّتي
 * الاستراتيجية: Offline-First
 * - عند التثبيت: تخزين كل ملفات التطبيق مسبقاً (Precache).
 * - التنقل (فتح التطبيق): يُقدَّم index.html من الذاكرة فوراً، فيفتح التطبيق بلا انتظار حتى بدون إنترنت.
 * - باقي الملفات: من الذاكرة أولاً، ثم الشبكة مع حفظ نسخة.
 * - التحديث: عند نشر نسخة جديدة يُثبَّت الـ SW الجديد وينتظر، ويعرض التطبيق زر "تحديث".
 */

const VERSION = '__BUILD_VERSION__';
const CACHE_NAME = `khutti-${VERSION}`;
const PRECACHE_URLS = '__PRECACHE_MANIFEST__';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('khutti-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // فتح التطبيق أو أي صفحة: نقدّم الواجهة المخزنة فوراً
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const scope = self.registration.scope;
        const cached =
          (await cache.match(new URL('index.html', scope).href)) || (await cache.match(scope));
        if (cached) return cached;
        try {
          return await fetch(request);
        } catch (error) {
          return new Response('<h1 dir="rtl">لا يوجد اتصال بالإنترنت</h1>', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // باقي الملفات: الذاكرة أولاً ثم الشبكة
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })()
  );
});
