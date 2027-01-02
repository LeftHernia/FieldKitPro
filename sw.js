/* FieldKit Pro v58: preserve verified offline OCR assets across worker upgrades and rescans. */
"use strict";
importScripts("./cache-version.js");
const CACHE = FIELDKIT_CACHE_VERSION;
const CACHE_PREFIX = "fieldkit-pro-";
const CORE_SHELL = ["./", "cache-version.js", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-192.svg", "icon-maskable-512.svg", "ocr/image-prep.js", "ocr/spatial-lines.js", "ocr/photo-evidence.js", "ocr/heic-image.js", "ocr/universal-nameplate.js", "third-party-notices.html", "terms.html", "privacy.html", "licenses/libheif-js-LGPL-3.0.txt", "licenses/onnxruntime-MIT.txt", "hvac-audit.js", "equipment-audit.js", "ai-review.js", "db-recovery.js", "report-queue.js", "job-schema.js", "job-records.js", "job-workspace.js", "fieldkit-ux.js"];
const OCR_ASSETS = FIELDKIT_OCR_ASSETS.slice();
const ALL_ASSETS = CORE_SHELL.concat(OCR_ASSETS);
const STATUS_URL = new URL("./__offline-assets-status.json", self.registration.scope).href;

function isVerified(response) {
  return !!(response && response.ok && response.status === 200 && response.type !== "opaque");
}

async function putVerified(cache, url, response) {
  if (!isVerified(response)) {
    throw new Error("Uncacheable response (HTTP " + (response ? response.status : "no response") + ")");
  }
  const existing = await cache.match(url, { ignoreSearch: true });
  if (isVerified(existing)) return Number(existing.headers.get("content-length")) || 0;
  // A cache entry is replaced only after a verified HTTP 200 response exists.
  await cache.put(url, response.clone());
  const stored = await cache.match(url, { ignoreSearch: true });
  if (!isVerified(stored)) throw new Error("Verified cache write is not retrievable");
  return Number(response.headers.get("content-length")) || 0;
}

async function writeStatus(cache, cached, failed) {
  const payload = {
    version: CACHE,
    appBuild: FIELDKIT_BUILD_ID,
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
  try {
    const response = await fetch(new Request(url, { cache: "reload" }));
    await putVerified(cache, url, response);
  } catch (error) {
    if (path !== "licenses/onnxruntime-MIT.txt") throw error;
    const cached = await cache.match(url, { ignoreSearch: true });
    if (!cached || !cached.ok || cached.status !== 200 || cached.type === "opaque") throw error;
  }
  return url;
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Search every prior FieldKit cache: earlier releases used inconsistent v55/v56 names.
    // Preserve already-verified current entries and copy only HTTP 200, non-opaque old entries.
    const priorNames = (await caches.keys()).filter(key =>
      key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE
    );
    for (const path of OCR_ASSETS.concat(["licenses/onnxruntime-MIT.txt"])) {
      const url = new URL(path, self.registration.scope).href;
      if (isVerified(await cache.match(url, { ignoreSearch: true }))) continue;
      for (const name of priorNames) {
        const prior = await caches.open(name);
        const response = await prior.match(url, { ignoreSearch: true });
        if (!isVerified(response)) continue;
        await putVerified(cache, url, response);
        break;
      }
    }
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
      current.match(new URL(path, self.registration.scope).href, { ignoreSearch: true })
    ));
    if (shell.some(entry => !isVerified(entry))) {
      throw new Error("Core shell cache is incomplete; refusing activation cleanup");
    }
    const ocrEntries = await Promise.all(OCR_ASSETS.map(path =>
      current.match(new URL(path, self.registration.scope).href, { ignoreSearch: true })
    ));
    // Do not delete a previous cache while any prepared OCR asset has not been
    // verified in the new cache. This protects v55/v56 installations with partial
    // model caches from losing their only offline copy during activation.
    if (ocrEntries.every(isVerified)) {
      const keys = await caches.keys();
      await Promise.all(keys
        .filter(key => key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE)
        .map(key => caches.delete(key)));
    }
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
      let hit = await cache.match(url, { ignoreSearch: true });
      if (!isVerified(hit)) {
        let lastError = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 240000);
            let response;
            try {
              const sourceUrl = url;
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
        hit = await cache.match(url, { ignoreSearch: true });
      }
      if (!isVerified(hit)) throw new Error("Asset is not retrievable after download");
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
        const requested = await cache.match(event.request, { ignoreSearch: true });
        if (isVerified(requested)) return requested;
        const index = await cache.match(new URL("index.html", self.registration.scope).href, { ignoreSearch: true });
        return isVerified(index) ? index : new Response("FieldKit Pro is unavailable offline.", { status: 503 });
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
      const cachedInterpreter = await cache.match(event.request, { ignoreSearch: true });
      return isVerified(cachedInterpreter) ? cachedInterpreter :
        new Response("Universal nameplate interpreter unavailable.", {
          status: 503, headers: { "Content-Type": "text/plain" }
        });
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (isVerified(hit)) return hit;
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
