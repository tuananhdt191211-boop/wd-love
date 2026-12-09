/*
 * Service worker của web app (PWA). Cố ý tối giản:
 * - Trang (điều hướng): luôn lấy mới từ mạng; mất mạng thì hiện /offline đã lưu sẵn.
 * - File tĩnh có mã băm (/_next/static) và biểu tượng app: lưu lại, lần sau lấy từ máy cho nhanh.
 * - Mọi thứ khác (API, ảnh /media, dữ liệu): không đụng tới, đi thẳng ra mạng.
 * Đổi VERSION khi sửa file này để xóa bộ nhớ cũ.
 */
const VERSION = "v1";
const SHELL = `amo-shell-${VERSION}`;
const STATIC = `amo-static-${VERSION}`;
const OFFLINE = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll([OFFLINE, "/app/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/app/")) {
    event.respondWith(
      caches.open(STATIC).then((cache) =>
        cache.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res.ok) cache.put(req, res.clone());
              return res;
            }),
        ),
      ),
    );
  }
});
