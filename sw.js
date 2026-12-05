/* 养老院视频监控演示平台 · Service Worker
   目标：离线可开 + 秒开 + 大屏可用。全部资源同源，无第三方依赖。

   v9 变化（v6 拆分版缓存；v7 数据缺失标识；v8/v9 视频缓冲百分比覆盖全部视频位）
   ------- 
   - 线上 app-demo 改为拆分版：HTML 约 120 KB，视频在 app-assets/ 按需加载
   - 导航请求改为「缓存优先 + 后台更新」，二次打开不再等网络
   - 安装时只预缓存页面壳；app-assets 的视频/姿态数据按需缓存
   - 视频片段不随安装下载：页面在首屏稳定 20 秒后（或切后台）发消息触发预热，
     避免弱网下和「开始体验 → 视频页」抢带宽；姿态数据与截图首次使用时再缓存
*/

var CACHE = "eldercare-demo-v9";

// 页面壳：首屏就需要的资源（拆分版 HTML 约 120 KB）
var ASSETS = [
  "./",
  "./index.html",
  "./app-demo.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./twin.html",
  "./vendor/three.min.js",
  "./media/live-v1.mp4",
  "./media/live-v3.mp4",
  "./media/live-v4.mp4"
];

// 后台预热：由页面在首屏稳定后发消息触发（不在 install/activate 里抢带宽）
var WARM = [
  "./app-assets/raw-v1.mp4",
  "./app-assets/raw-v3.mp4",
  "./app-assets/raw-v4.mp4",
  "./app-assets/v2-demo.mp4"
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
    }).then(function () {
      // 这里不再主动下载视频：页面会在首屏稳定后通过 postMessage 触发，
      // 避免和「开始体验 → 视频页」抢带宽（弱网下会把 3 路视频拖死）。
      return self.clients.claim();
    })
  );
});

self.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type !== "warm") return;
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(WARM.map(function (u) {
        return c.match(u).then(function (hit) {
          return hit || c.add(u).catch(function () {});
        });
      }));
    })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== location.origin) return; // 不接管跨域

  // 导航请求：缓存优先 + 后台更新（二次打开秒开，断网回落缓存）
  if (req.mode === "navigate") {
    e.respondWith((async function () {
      var cache = await caches.open(CACHE);
      var cached = await cache.match(req, { ignoreSearch: true });

      var network = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          cache.put(req, res.clone()).catch(function () {});
        }
        return res;
      }).catch(function () { return null; });

      if (cached) return cached;
      return (await network) ||
             (await cache.match("./index.html")) ||
             (await cache.match("./"));
    })());
    return;
  }

  // 拆分出来的视频 / 姿态数据 / 截图：缓存优先，首次请求后自动入缓存
  if (url.pathname.indexOf("/app-assets/") >= 0) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  // 其余静态资源：缓存优先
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
