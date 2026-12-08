// 讓 App 在沒網路時也能打開（只快取自己的檔案；先抓最新版，失敗才用快取）
// 更新 App 時：把所有 ?v=N 一起改成新數字（index.html、js/*.js、這裡）
const V = "4";
const CACHE = "movie-diary-v" + V;
const FILES = [
  "./",
  "index.html",
  `css/style.css?v=${V}`,
  `js/app.js?v=${V}`,
  `js/config.js?v=${V}`,
  `js/db.js?v=${V}`,
  `js/tmdb.js?v=${V}`,
  `js/calendar.js?v=${V}`,
  "manifest.json",
  "icons/icon-180.png",
  "icons/icon-192.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }) // 每次都向伺服器確認是否有新版
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
