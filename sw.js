/* FieldKit Pro v41 — resilient offline OCR asset caching.
   Optional OCR downloads must never block the core app shell from activating. */
const CACHE = "fieldkit-pro-v41-offline-ocr";
const CACHE_PREFIX = "fieldkit-pro-";
const CORE_SHELL = ["./", "index.html", "manifest.json"];
const OCR_ASSETS = [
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
const ALL_ASSETS = CORE_SHELL.concat(OCR_ASSETS);
const STATUS_URL = new URL("./__offline-assets-status.json", self.registration.scope).href;

async function fetchAndCache(cache, path) {
  const url = new URL(path, self.registration.scope).href;
  const response = await fetch(new Request(url, { cache: "reload" }));
  if (!response || !response.ok) {
    throw new Error("HTTP " + (response ? response.status : "no response"));
  }
  await cache.put(url, response.clone());
  return url;
}

async function writeStatus(cache, cached, failed) {
  const payload = {
    version: CACHE,
    checked: ALL_ASSETS.length,
    cachedCount: cached.length,
    cached: cached,
    failed: failed,
    updatedAt: new Date().toISOString()
  };
  await cache.put(STATUS_URL, new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  }));
  return payload;
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const cached = [];
    const failed = [];

    // Core shell is required. If it cannot be cached, fail installation.
    for (const path of CORE_SHELL) {
      await fetchAndCache(cache, path);
      cached.push(path);
    }

    // OCR models are large and optional for app-shell activation.
    // Record each result so the app can explain exactly what is unavailable.
    for (const path of OCR_ASSETS) {
      try {
        await fetchAndCache(cache, path);
        cached.push(path);
      } catch (error) {
        failed.push({
          path: path,
          url: new URL(path, self.registration.scope).href,
          error: error && error.message ? error.message : String(error)
        });
      }
      await writeStatus(cache, cached, failed);
    }

    await writeStatus(cache, cached, failed);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function isHtmlRequest(request, url) {
  if (request.mode === "navigate") return true;
  const path = url.pathname;
  return path.endsWith("/") || path.endsWith("/index.html") || path.endsWith("/manifest.json");
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith("/__offline-assets-status.json")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(STATUS_URL);
      return hit || new Response(JSON.stringify({
        version: CACHE, checked: ALL_ASSETS.length, cachedCount: 0,
        failed: [{ path: "status", error: "Current cache status has not been written" }]
      }), { headers: { "Content-Type": "application/json" } });
    })());
    return;
  }

  const cacheKey = event.request.url;
  if (isHtmlRequest(event.request, url)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(cacheKey, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE);
        return (await cache.match(event.request, { ignoreSearch: true })) ||
          (await cache.match(new URL("index.html", self.registration.scope).href)) ||
          new Response("FieldKit Pro is unavailable offline.", { status: 503 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const response = await fetch(event.request);
      if (response && response.ok) await cache.put(cacheKey, response.clone()).catch(() => {});
      return response;
    } catch (error) {
      return new Response("Offline asset unavailable: " + url.pathname, {
        status: 503, headers: { "Content-Type": "text/plain" }
      });
    }
  })());
});
