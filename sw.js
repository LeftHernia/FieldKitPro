/* FieldKit Pro v46 report queue release. Retain the v41 cache namespace so previously prepared OCR models survive this feature upgrade. */
"use strict";
const CACHE = "fieldkit-pro-v41-offline-ocr";
const CACHE_PREFIX = "fieldkit-pro-";
const CORE_SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "ocr/heic-image.js", "third-party-notices.html", "licenses/libheif-js-LGPL-3.0.txt", "hvac-audit.js", "equipment-audit.js", "equipment-recognition.js", "report-queue.js"];
const OCR_ASSETS = [
  "ocr/paddle.js",
  "ocr/universal-nameplate.js",
  "ocr/libheif.js",
  "ocr/det.onnx",
  "ocr/rec.onnx",
  "ocr/dict.txt",
  "ocr/zx.js",
  "ocr/ort-wasm-simd-threaded.mjs",
  "ocr/ort-wasm-simd-threaded.wasm"
];
const ALL_ASSETS = CORE_SHELL.concat(OCR_ASSETS);
const HEIC_CODEC_SOURCE = "https://cdn.jsdelivr.net/npm/libheif-js@1.23.7/libheif/libheif.js";
const STATUS_URL = new URL("./__offline-assets-status.json", self.registration.scope).href;

async function validateHeicCodecResponse(response) {
  if (!response || !response.ok || response.status !== 200 || response.type === "opaque") {
    throw new Error("HEIC decoder download returned HTTP " + (response ? response.status : "no response"));
  }
  const type = String(response.headers.get("content-type") || "").toLowerCase();
  if (type.indexOf("javascript") < 0 && type.indexOf("ecmascript") < 0) {
    throw new Error("HEIC decoder response is not JavaScript (content-type: " + (type || "missing") + ")");
  }
  const source = await response.clone().text();
  if (source.length < 1000 || source.indexOf("HeifDecoder") < 0 || source.indexOf("heif_get_version") < 0) {
    throw new Error("Downloaded HEIC decoder is incomplete or does not expose the expected libheif API");
  }
  return response;
}

async function putVerified(cache, url, response) {
  if (!response || !response.ok || response.status !== 200 || response.type === "opaque") {
    throw new Error("Uncacheable response (HTTP " + (response ? response.status : "no response") + ")");
  }
  if (url.indexOf("/ocr/libheif.js") >= 0) await validateHeicCodecResponse(response);
  await cache.put(url, response.clone());
  const stored = await cache.match(url);
  if (!stored) throw new Error("Cache write completed without a retrievable entry");
  if (url.indexOf("/ocr/libheif.js") >= 0) await validateHeicCodecResponse(stored);
  return Number(response.headers.get("content-length")) || 0;
}

async function writeStatus(cache, cached, failed) {
  const payload = {
    version: CACHE,
    appBuild: "v46-report-queue-idb",
    checked: ALL_ASSETS.length,
    cachedCount: cached.length,
    cached: cached.slice(),
    failed: failed.slice(),
    updatedAt: new Date().toISOString()
  };
  await cache.put(STATUS_URL, new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  }));
  return payload;
}

async function fetchAndCacheCore(cache, path) {
  const url = new URL(path, self.registration.scope).href;
  const response = await fetch(new Request(url, { cache: "reload" }));
  await putVerified(cache, url, response);
  return url;
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const cached = [];
    const failed = [];
    // Only the small application shell is required for installation.
    for (const path of CORE_SHELL) {
      await fetchAndCacheCore(cache, path);
      cached.push(path);
    }
    await writeStatus(cache, cached, failed);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const current = await caches.open(CACHE);
    const shell = await Promise.all(CORE_SHELL.map(path =>
      current.match(new URL(path, self.registration.scope).href)
    ));
    if (shell.some(entry => !entry)) throw new Error("Core shell cache is incomplete; refusing activation cleanup");
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function prepareOcrAssets(port) {
  const cache = await caches.open(CACHE);
  const cached = CORE_SHELL.slice();
  const failed = [];
  let completedOcr = 0;
  for (const path of OCR_ASSETS) {
    const url = new URL(path, self.registration.scope).href;
    try {
      let hit = await cache.match(url);
      if (hit && path === "ocr/libheif.js") {
        try { await validateHeicCodecResponse(hit); }
        catch (invalidCachedCodec) {
          await cache.delete(url);
          hit = null;
        }
      }
      if (!hit) {
        let lastError = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 240000);
            let response;
            try {
              const sourceUrl = path === "ocr/libheif.js" ? HEIC_CODEC_SOURCE : url;
              response = await fetch(new Request(sourceUrl, { cache: "reload", mode: sourceUrl === url ? "same-origin" : "cors", signal: controller.signal }));
            } finally {
              clearTimeout(timer);
            }
            await putVerified(cache, url, response);
            lastError = null;
            break;
          } catch (error) {
            lastError = error;
            if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 700 * attempt));
          }
        }
        if (lastError) throw lastError;
        hit = await cache.match(url);
      }
      if (!hit) throw new Error("Asset is not retrievable after download");
      cached.push(path);
      completedOcr++;
      port.postMessage({ type: "progress", completed: completedOcr, total: OCR_ASSETS.length, path: path, message: "verified and cached" });
    } catch (error) {
      completedOcr++;
      failed.push({
        path: path,
        url: url,
        error: error && error.message ? error.message : String(error),
        name: error && error.name ? error.name : "Error"
      });
      port.postMessage({ type: "progress", completed: completedOcr, total: OCR_ASSETS.length, path: path, message: failed[failed.length - 1].error });
    }
    // Persist progress after every asset so a tab close does not erase diagnostics.
    try { await writeStatus(cache, cached, failed); } catch (statusError) {
      failed.push({ path: "__offline-assets-status.json", error: statusError.message || String(statusError), name: statusError.name || "Error" });
    }
  }
  let status = null;
  try { status = await writeStatus(cache, cached, failed); } catch (error) {
    failed.push({ path: "__offline-assets-status.json", error: error.message || String(error), name: error.name || "Error" });
  }
  port.postMessage({
    type: "complete",
    version: CACHE,
    cached: cached,
    failed: failed,
    status: status
  });
}

self.addEventListener("message", event => {
  if (!event.data || event.data.type !== "FK_PREPARE_OFFLINE_OCR") return;
  const port = event.ports && event.ports[0];
  if (!port) return;
  event.waitUntil(prepareOcrAssets(port).catch(error => {
    port.postMessage({ type: "complete", version: CACHE, cached: [], failed: [{ path: "preparation", error: error.message || String(error) }] });
  }));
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
      return (await cache.match(STATUS_URL)) || new Response(JSON.stringify({
        version: CACHE, checked: ALL_ASSETS.length, cachedCount: 0,
        failed: [{ path: "status", error: "No preparation status has been written yet" }]
      }), { headers: { "Content-Type": "application/json" } });
    })());
    return;
  }

  const cacheKey = event.request.url;
  if (url.pathname.endsWith("/ocr/libheif.js")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      let hit = await cache.match(event.request.url);
      if (hit) {
        try { await validateHeicCodecResponse(hit); return hit; }
        catch (invalidCachedCodec) { await cache.delete(event.request.url); }
      }
      const response = await fetch(new Request(HEIC_CODEC_SOURCE, { cache: "reload", mode: "cors" }));
      await putVerified(cache, event.request.url, response);
      let status = null;
      try {
        const statusResponse = await cache.match(STATUS_URL);
        status = statusResponse ? await statusResponse.json() : null;
      } catch (error) {}
      const cached = status && Array.isArray(status.cached) ? status.cached.slice() : CORE_SHELL.slice();
      if (cached.indexOf("ocr/libheif.js") < 0) cached.push("ocr/libheif.js");
      const failed = status && Array.isArray(status.failed) ? status.failed.filter(item => item.path !== "ocr/libheif.js") : [];
      try { await writeStatus(cache, cached, failed); } catch (statusError) {}
      return response;
    })().catch(error => new Response("HEIC decoder unavailable: " + (error && error.message ? error.message : String(error)), {
      status: 503, headers: { "Content-Type": "text/plain" }
    })));
    return;
  }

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

  if (url.pathname.endsWith("/ocr/universal-nameplate.js")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(event.request, { cache: "reload" });
        if (response && response.ok && response.status === 200 && response.type !== "opaque") {
          await cache.put(cacheKey, response.clone()).catch(() => {});
          return response;
        }
      } catch (error) {
        // Keep the last verified interpreter available when offline.
      }
      return (await cache.match(event.request, { ignoreSearch: true })) ||
        new Response("Universal nameplate interpreter unavailable.", {
          status: 503, headers: { "Content-Type": "text/plain" }
        });
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      // OCR assets are cached only by the explicit preparation task above.
      // Other same-origin static assets may be cached opportunistically.
      const response = await fetch(event.request);
      if (response && response.ok && !url.pathname.includes("/ocr/")) {
        await cache.put(cacheKey, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      return new Response("Offline asset unavailable: " + url.pathname, {
        status: 503, headers: { "Content-Type": "text/plain" }
      });
    }
  })());
});
