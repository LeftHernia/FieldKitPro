"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const swSource = fs.readFileSync("sw.js", "utf8");
const versionSource = fs.readFileSync("cache-version.js", "utf8");
const handlers = {};
const scope = "https://fieldkitpro.example/FieldKitPro/";
const paths = [
  "ocr/paddle.js",
  "ocr/det.onnx",
  "ocr/rec.onnx",
  "ocr/dict.txt",
  "ocr/zx.js",
  "ocr/ort-wasm-simd-threaded.mjs",
  "ocr/ort-wasm-simd-threaded.wasm"
];
const old55 = new Map();
const old56 = new Map();
const stores = new Map([
  ["fieldkit-pro-v55-true-dashboard-devices-calc-checklists", old55],
  ["fieldkit-pro-v56-asset-mobile-safe-icons", old56]
]);
const deleted = [];
let online = true;
let claims = 0;
let skipWaiting = 0;

function urlOf(key) {
  return typeof key === "string" ? key : key.url;
}
function stripSearch(url) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  return u.href;
}
function cacheFor(name) {
  if (!stores.has(name)) stores.set(name, new Map());
  const map = stores.get(name);
  return {
    async put(key, value) { map.set(urlOf(key), value.clone()); },
    async match(key, options) {
      assert.equal(options && options.ignoreSearch, true, "all OCR cache lookups must ignore query strings");
      const url = urlOf(key);
      let found = map.get(url);
      if (!found && options && options.ignoreSearch) {
        const normalized = stripSearch(url);
        for (const [storedUrl, value] of map.entries()) {
          if (stripSearch(storedUrl) === normalized) { found = value; break; }
        }
      }
      return found ? found.clone() : undefined;
    }
  };
}
const caches = {
  async open(name) { return cacheFor(name); },
  async keys() { return Array.from(stores.keys()); },
  async delete(name) { deleted.push(name); return stores.delete(name); }
};
const old55Paths = paths.slice(0, 4);
const old56Paths = paths.slice(4);
old55Paths.forEach((path, i) => old55.set(scope + path + "?v=55", new Response("v55:" + path, { status: 200 })));
old56Paths.forEach((path, i) => old56.set(scope + path + "?v=56", new Response("v56:" + path, { status: 200 })));

async function fakeFetch(input) {
  if (!online) throw new TypeError("offline flight mode");
  const url = urlOf(input);
  return new Response("network:" + url, { status: 200, headers: { "Content-Length": "12" } });
}
const self = {
  location: { origin: "https://fieldkitpro.example" },
  registration: { scope },
  clients: { async claim() { claims++; } },
  async skipWaiting() { skipWaiting++; },
  addEventListener(name, fn) { handlers[name] = fn; }
};
const context = {
  self, caches, fetch: fakeFetch, Request, Response, URL, AbortController,
  setTimeout, clearTimeout, Promise, Date, Error, String, Number
};
context.importScripts = function (path) {
  assert.equal(path, "./cache-version.js");
  vm.runInNewContext(versionSource, context, { filename: "cache-version.js" });
};
vm.runInNewContext(swSource, context, { filename: "sw.js" });
// A valid current-cache OCR entry must not be overwritten by an older v55 copy.
const activeCacheName = context.FIELDKIT_CACHE_VERSION;
stores.set(activeCacheName, new Map([[scope + paths[0], new Response("current-verified", { status: 200 })]]));

(async () => {
  assert.equal(context.FIELDKIT_OCR_ASSETS.length, 7, "the shared manifest defines exactly seven OCR runtime/model files");
  let install;
  handlers.install({ waitUntil(p) { install = p; } });
  await install;
  assert.equal(skipWaiting, 1, "worker installation completes after core shell verification");

  const current = await caches.open(activeCacheName);
  for (const path of paths) {
    const hit = await current.match(scope + path, { ignoreSearch: true });
    assert.ok(hit && hit.status === 200, "upgrade copied " + path + " from the prior v55/v56 caches");
  }

  let activate;
  handlers.activate({ waitUntil(p) { activate = p; } });
  await activate;
  assert.equal(claims, 1, "activated worker claims the installed PWA client");
  assert.ok(deleted.includes("fieldkit-pro-v55-true-dashboard-devices-calc-checklists"));
  assert.ok(deleted.includes("fieldkit-pro-v56-asset-mobile-safe-icons"));

  online = false;
  for (let rescan = 1; rescan <= 3; rescan++) {
    // This mirrors the app readiness check after every rescan and deliberately
    // varies the query string to prove Cache Storage matching ignores search.
    const hits = await Promise.all(paths.map(path =>
      current.match(scope + path + "?rescan=" + rescan, { ignoreSearch: true })
    ));
    assert.equal(hits.filter(Boolean).length, 7, "rescan " + rescan + " sees all seven OCR cache entries");
    for (let i = 0; i < paths.length; i++) {
      assert.equal(hits[i].status, 200, "rescan " + rescan + " reads " + paths[i]);
      let responsePromise;
      const request = new Request(scope + paths[i] + "?rescan=" + rescan);
      handlers.fetch({ request, respondWith(p) { responsePromise = p; } });
      const response = await responsePromise;
      assert.equal(response.status, 200, "Service Worker serves " + paths[i] + " offline during rescan " + rescan);
      const body = await response.text();
      if (i === 0) assert.equal(body, "current-verified", "verified current OCR cache entry is not overwritten");
      else assert.match(body, /^(v55:|v56:)/, "cached OCR evidence is served without a network fetch");
    }
  }
  assert.equal(stores.has(activeCacheName), true, "current OCR cache survives all three offline rescans");
  console.log("Offline OCR rescan regression passed: v55/v56 assets copied, activation verified, all seven files readable across three offline rescans.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
