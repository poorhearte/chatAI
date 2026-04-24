// tooktak Service Worker - 강제 업데이트 버전
const CACHE_NAME = 'tooktak-v78';

self.addEventListener('install', function(e) {
  self.skipWaiting();
});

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
      return self.clients.claim();
    }).then(function() {
      // 활성화 후 열려있는 모든 페이지 강제 새로고침 (구버전 캐시 제거 보장)
      return self.clients.matchAll({ type: 'window' });
    }).then(function(clients) {
      clients.forEach(function(c) { c.navigate(c.url); });
    })
  );
});

self.addEventListener('fetch', function(e) {
  var req = e.request;

  // version.txt는 항상 네트워크에서 — 캐시 금지
  if (req.url.includes('/version.txt')) return;

  if (req.url.startsWith('https://www.googleapis.com') ||
      req.url.startsWith('https://apis.google.com') ||
      req.url.startsWith('https://fcm.googleapis.com') ||
      req.url.startsWith('https://firebaseinstallations.googleapis.com') ||
      req.url.startsWith('https://firestore.googleapis.com') ||
      req.url.startsWith('https://firebase.googleapis.com') ||
      req.url.startsWith('https://identitytoolkit.googleapis.com') ||
      req.url.startsWith('https://securetoken.googleapis.com') ||
      req.url.startsWith('https://storage.googleapis.com') ||
      req.url.startsWith('https://content.googleapis.com') ||
      req.url.startsWith('https://www.gstatic.com') ||
      req.url.startsWith('https://firebasestorage.googleapis.com')) {
    return;
  }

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

  // POST 등 캐시 불가 메서드는 그냥 네트워크로만 전달
  if (req.method !== 'GET') {
    return;
  }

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

// ── FCM 푸시 알림 수신 ──
self.addEventListener('push', function(e) {
  if (!e.data) return;
  var data = {};
  try {
    var parsed = e.data.json();
    data = parsed.data || parsed; // FCM이 { data: {...} }로 감쌀 때 unwrap
  } catch(_) { data = { title: '툭탁', body: e.data.text() }; }

  var title   = data.title || '툭탁';
  var urgentTypes = ['pick_requested','approved','cancel_requested','cancelled','settle_disputed'];
  var isUrgent = urgentTypes.indexOf(data.type || '') !== -1;
  var options = {
    body:    data.body    || '',
    icon:    '/icon-192.png',
    badge:   '/icon-192.png',
    data:    { jobId: data.jobId || null, url: data.url || '/' },
    vibrate: [200, 100, 200],
    requireInteraction: true,
  };
  e.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list) {
        list.forEach(function(c) {
          c.postMessage({ type: 'PUSH_RECEIVED', title: title, body: options.body, jobId: data.jobId || null });
        });
      }),
      self.registration.setAppBadge ? self.registration.setAppBadge(1).catch(function(){}) : Promise.resolve()
    ])
  );
});

// ── 알림 클릭 → 해당 시공건으로 이동 ──
self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  var jobId = e.notification.data && e.notification.data.jobId;
  var targetUrl = '/';
  // jobId 안전성 검증 후 URL 조합
  if (jobId && /^[a-zA-Z0-9_-]{1,64}$/.test(String(jobId))) targetUrl = '/#job/' + jobId;

  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list) {
      // 이미 열린 탭이 있으면 포커스
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.startsWith(self.location.origin)) {
          list[i].focus();
          if (jobId) list[i].postMessage({ type: 'NOTIF_CLICK', jobId: jobId });
          return;
        }
      }
      // 없으면 새 탭 열기
      return clients.openWindow(targetUrl);
    })
  );
});
