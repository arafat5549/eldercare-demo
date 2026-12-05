/* 养老院视频监控演示平台 · Service Worker
   目标：离线可开 + 秒开。全部资源同源，无第三方依赖。 */

var CACHE = "eldercare-demo-v5";

// 预缓存：主页面 + 数字孪生大屏。index.html 约 1.36 MB（含内嵌视频与条款图），
// twin.html + vendor/three.min.js 约 0.82 MB；media/ 是大屏「直播画面」的演示片段
// （3 段共约 0.21 MB，不是实时流）。首次安装即缓存，之后离线直接命中。
var ASSETS = [
  "./",
  "./index.html",
  "./app-demo.html",
  "./twin.html",
  "./vendor/three.min.js",
  "./media/live-v1.mp4",
  "./media/live-v3.mp4",
  "./media/live-v4.mp4",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // 逐个加，单个失败不拖垮整次安装
      return Promise.all(
        ASSETS.map(function (u) {
          return c.add(u).catch(function () { /* 忽略单条失败 */ });
        })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE) return caches.delete(k);
        })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== location.origin) return; // 不接管跨域

  // 导航请求：网络优先，断网回落缓存
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        // ignoreSearch：大屏页常带 ?scene= / ?kiosk=1，按完整 URL 匹配会打不中预缓存
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match("./index.html") || caches.match("./");
        });
      })
    );
    return;
  }

  // 静态资源：缓存优先
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
