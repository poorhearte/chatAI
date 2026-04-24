// tooktak Service Worker - 강제 업데이트 버전
const CACHE_NAME = 'tooktak-v2';

self.addEventListener('install', function(e) {
  self.skipWaiting(); // 대기 없이 즉시 활성화
});

// 메인 앱에서 SKIP_WAITING 메시지 받으면 즉시 활성화
self.addEventListener('message', function(e) {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim(); // 열린 탭 즉시 장악
    })
  );
});

self.addEventListener('fetch', function(e) {
  var req = e.request;

  // Firebase / Google API → 절대 개입 안 함
  if (req.url.includes('googleapis.com') ||
      req.url.includes('firebase') ||
      req.url.includes('gstatic.com')) {
    return;
  }

  // HTML 페이지 (앱 진입) → 네트워크 우선, 실패 시 캐시
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(function(res) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put(req, clone); });
          return res;
        })
        .catch(function() {
          return caches.match(req);
        })
    );
    return;
  }

  // 정적 리소스 → 캐시 우선
  e.respondWith(
    caches.match(req).then(function(cached) {
      var networkFetch = fetch(req).then(function(res) {
        if (res && res.status === 200) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put(req, clone); });
        }
        return res;
      }).catch(function() { return cached; });
      return cached || networkFetch;
    })
  );
});
