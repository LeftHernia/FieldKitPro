const CACHE = "fieldkit-pro-v40-universal-nameplate";
const CORE_SHELL = ["./", "index.html", "manifest.json"];
const STATIC_ASSETS = [
  "icon-192.png",
  "icon-512.png",
  "ocr/paddle.js",
  "ocr/universal-nameplate.js",
  "ocr/det.onnx",
  "ocr/rec.onnx",
  "ocr/dict.txt",
  "ocr/zx.js",
  "ocr/ort-wasm-simd-threaded.mjs",
  "ocr/ort-wasm-simd-threaded.wasm"
];
const ALL_ASSETS = CORE_SHELL.concat(STATIC_ASSETS);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const failed = [];
    const cached = [];

    for (const path of ALL_ASSETS) {
      try {
        const resolvedUrl = new URL(path, self.registration.scope).href;
        const req = new Request(resolvedUrl, { cache: "reload" });
        const response = await fetch(req);
        if (!response.ok) throw new Error("HTTP " + response.status);
        await cache.put(resolvedUrl, response);
        cached.push(path);
      } catch (error) {
        failed.push({ path, error: String(error) });
      }
    }

    const statusPayload = {
      version: CACHE,
      checked: ALL_ASSETS.length,
      cachedCount: cached.length,
      failed,
      updatedAt: new Date().toISOString()
    };

    await cache.put(
      "./__offline-assets-status.json",
      new Response(JSON.stringify(statusPayload), {
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      })
    );

    if (failed.length === 0) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isHtmlRequest(request, url) {
  if (request.mode === "navigate") return true;
  const path = url.pathname;
  return path.endsWith("/") || path.endsWith("/index.html") || path.endsWith("/manifest.json");
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // Always serve the latest install status from cache directly
  if (url.pathname.endsWith("/__offline-assets-status.json")) {
    event.respondWith(
      caches.open(CACHE).then(cache => cache.match("./__offline-assets-status.json")).then(hit => {
        if (hit) return hit;
        return new Response(JSON.stringify({ version: CACHE, checked: ALL_ASSETS.length, cachedCount: 0, failed: [{ path: "status", error: "not yet cached" }] }), {
          headers: { "Content-Type": "application/json" }
        });
      })
    );
    return;
  }

  // Network-first for app shell so GitHub Pages updates propagate quickly online
  if (isHtmlRequest(event.request, url)) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request, { ignoreSearch: true })
            .then(hit => hit || caches.match("index.html"))
        )
    );
    return;
  }

  // Cache-first for heavy static OCR models, WASM, scripts, and icons
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      });
    })
  );
});
