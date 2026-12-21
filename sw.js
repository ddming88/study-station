/* 我是学霸 · Service Worker
   策略：静态资源「缓存优先」，保证离线可用；HTML 走「网络优先」，
   让新版本发布后能及时更新，同时断网时回退到缓存的旧页面。 */
var CACHE = 'xueba-v10';
var SHELL = [
  './', './index.html', './curriculum.js', './workbuddy-cloud-sdk.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (e.request.method !== 'GET') return;

  // 页面导航：网络优先，失败回退缓存
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
      return res;
    }).catch(function () {
      return caches.match('./index.html').then(function (r) { return r || Response.error(); });
    }));
    return;
  }

  // 静态资源：缓存优先，命中即返回；未命中则请求并缓存
  e.respondWith(caches.match(e.request).then(function (cached) {
    if (cached) return cached;
    return fetch(e.request).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    });
  }));
});
