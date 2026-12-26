"use strict";
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync(require.resolve("../sw.js"), "utf8");
const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
const scriptStart = html.lastIndexOf("<script>");
const scriptEnd = html.indexOf("</script>", scriptStart);
assert(scriptStart >= 0 && scriptEnd > scriptStart, "application inline script exists");
new vm.Script(html.slice(scriptStart + 8, scriptEnd), { filename: "index.html inline script" });
assert(html.includes("function prepareOfflineOCR()"), "app exposes explicit OCR preparation action");
assert(html.includes("FieldKitReportQueue"), "local report queue is integrated");
assert(html.includes("Find saved asset"), "Assets exposes a local asset search");
assert(html.includes("function vHome()"), "Dashboard is a rendered primary view");
assert(html.includes("Devices &amp; Calculator"), "assets and calculators share one view");
assert(html.includes("function vSettings()"), "settings has one dedicated view");
assert(html.includes("Detailed Nameplate Ratings"), "electrical detail remains available on asset cards");
assert(html.includes("function assetHistory(id)"), "Assets exposes direct service-history lookup");
assert(html.includes("function pmDone(i)"), "PM completion persists a checklist record");
assert(html.includes("Technician-entered asset interval"), "next-due tracking states its interval basis");
assert(html.includes("f_pmIntervalVerified"), "PM intervals require explicit OEM/site-plan verification");
assert(html.includes("u.pmIntervalVerified!==true"), "unverified legacy intervals never create a due date");
assert(!html.includes("int:+formSnapshot.int||90"), "new assets do not receive an invented 90-day PM interval");
assert(source.includes('"job-workspace.js"'), "job workspace remains part of the existing offline core shell");
assert(source.includes('"fieldkit-ux.js"'), "equipment checklist and electrical summary UI is part of the offline core shell");
assert(source.includes('"terms.html"') && source.includes('"privacy.html"'), "legal acceptance documents are available for offline first launch");
assert(html.includes("window.FIELDKIT_CACHE_VERSION"), "readiness reads the shared cache namespace");
assert(html.includes("{ignoreSearch:true}"), "OCR readiness ignores URL query strings when matching cached assets");
assert(source.includes("importScripts(\"./cache-version.js\")"), "Service Worker imports the shared cache manifest");
assert(source.includes("FIELDKIT_OCR_ASSETS.slice()"), "Service Worker uses the shared seven-file OCR manifest");
assert(html.includes("Local OCR engine initialized"), "OCR readiness checks the runtime");
assert(html.includes("ocr/heic-image.js"), "HEIC helper is part of the offline core shell");
assert(source.includes('"ocr/photo-evidence.js"'), "original photo evidence helper is part of the offline core shell");
assert(!source.includes("ocr/libheif.js"), "no third-party HEIC decoder is cached");
assert(html.includes("FieldKitHVACAudit.render(DB)"), "HVAC audit tab is integrated");
assert(html.includes("FieldKitEquipmentAudit.render(DB)"), "equipment audit tab is integrated");
const handlers = {};
const store = new Map();
const calls = [];
let skipWaiting = 0;
let claims = 0;
let failOnce = true;
let failParserFetch = false;
const cache = {
  async put(key, value) {
    const url = typeof key === "string" ? key : key.url;
    if (url.endsWith("/ocr/rec.onnx") && failOnce) {
      failOnce = false;
      const e = new Error("simulated cache quota/network write failure");
      e.name = "NetworkError";
      throw e;
    }
    store.set(url, value.clone ? value.clone() : value);
  },
  async match(key) {
    const url = typeof key === "string" ? key : key.url;
    const value = store.get(url);
    return value ? (value.clone ? value.clone() : value) : undefined;
  }
};
const caches = {
  async open() { return cache; },
  async keys() { return []; },
  async delete() { return true; }
};
async function fakeFetch(input) {
  const url = typeof input === "string" ? input : input.url;
  calls.push(url);
  if (url.endsWith("/ocr/universal-nameplate.js") && failParserFetch) throw new TypeError("simulated offline parser refresh");
  if (url.endsWith("/ocr/dict.txt") && calls.filter(x => x.endsWith("/ocr/dict.txt")).length <= 2) {
    throw new TypeError("simulated transient network failure");
  }
  return new Response("asset:" + url, { status: 200, headers: { "Content-Length": "10" } });
}
const self = {
  location: { origin: "https://fieldkitpro.mechanictomediabuyer.com" },
  registration: { scope: "https://fieldkitpro.mechanictomediabuyer.com/" },
  clients: { async claim() { claims++; } },
  async skipWaiting() { skipWaiting++; },
  addEventListener(name, fn) { handlers[name] = fn; }
};
const context = { self, caches, fetch: fakeFetch, Request, Response, URL, AbortController, setTimeout, clearTimeout, Promise, Date, Error, String, Number };
context.importScripts = function (path) { assert.strictEqual(path, "./cache-version.js"); vm.runInNewContext(fs.readFileSync(require.resolve("../cache-version.js"), "utf8"), context, { filename: "cache-version.js" }); };
vm.runInNewContext(source, context, { filename: "sw.js" });
(async () => {
  let installPromise;
  handlers.install({ waitUntil(p) { installPromise = p; } });
  await installPromise;
  assert.strictEqual(skipWaiting, 1, "core shell install must activate without OCR models");
  assert.strictEqual(calls.some(x => x.endsWith("/ocr/rec.onnx")), false, "install must not download large OCR models");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/index.html"), "core shell cached");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/hvac-audit.js"), "HVAC Audit module is cached in the offline core shell");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/equipment-audit.js"), "Equipment Audit module is cached in the offline core shell");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/ai-review.js"), "AI review module is cached in the offline core shell");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/db-recovery.js"), "database recovery helper is cached in the offline core shell");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/db-recovery.js"), "database recovery helper is cached in the offline core shell");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/report-queue.js"), "report queue module is cached in the offline core shell");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/ocr/heic-image.js"), "HEIC helper is cached in the offline core shell");

  let activationPromise;
  handlers.activate({ waitUntil(p) { activationPromise = p; } });
  await activationPromise;
  assert.strictEqual(claims, 1, "activated worker claims clients");

  const messages = [];
  let messagePromise;
  const port = { postMessage(value) { messages.push(value); } };
  handlers.message({
    data: { type: "FK_PREPARE_OFFLINE_OCR" },
    ports: [port],
    waitUntil(p) { messagePromise = p; }
  });
  await messagePromise;
  const done = messages.find(x => x.type === "complete");
  assert(done, "preparation must return a completion result");
  assert.strictEqual(done.failed.length, 0, "transient fetch/cache write failures should retry successfully");
  assert.strictEqual(done.cached.length, 34, "twenty-seven core shell resources plus seven OCR assets should be cached");
  assert(done.cached.includes("licenses/onnxruntime-MIT.txt"), "ONNX Runtime MIT notice is included in the offline cache");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/licenses/onnxruntime-MIT.txt"), "ONNX Runtime MIT notice is retrievable from the offline cache");
  const progress = messages.filter(x => x.type === "progress");
  assert.strictEqual(progress.length, 7, "one progress update is emitted per OCR runtime/model asset");
  assert(progress.every((x, i) => x.completed === i + 1 && x.total === 7), "OCR progress must stay within 1/7 through 7/7");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/ocr/rec.onnx"), "cache-write retry stores model");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/ocr/dict.txt"), "network retry stores dictionary");
assert(!calls.some(x => (x.includes("jsdelivr")||x.endsWith("/ocr/libheif.js"))), "no external decoder is fetched");
assert(!store.has("https://fieldkitpro.mechanictomediabuyer.com/ocr/libheif.js"), "decoder is not cached");
  const parserUrl = "https://fieldkitpro.mechanictomediabuyer.com/ocr/universal-nameplate.js";
  await cache.put(parserUrl, new Response("stale-parser", { status: 200 }));
  let parserResponsePromise;
  handlers.fetch({ request: new Request(parserUrl), respondWith(p) { parserResponsePromise = p; } });
  const refreshedParser = await parserResponsePromise;
  assert.strictEqual(await refreshedParser.text(), "asset:" + parserUrl, "parser module refreshes from network when online");
  assert.strictEqual(await (await cache.match(parserUrl)).text(), "asset:" + parserUrl, "fresh parser module replaces stale cached copy");
  const statusResponse = await cache.match("https://fieldkitpro.mechanictomediabuyer.com/__offline-assets-status.json");
  const statusPayload = await statusResponse.json();
  assert.strictEqual(statusPayload.appBuild, "pr71-v58-offline-ocr-preserve", "offline status identifies the current app build independently from the cache namespace");

  failParserFetch = true;
  let offlineParserPromise;
  handlers.fetch({ request: new Request(parserUrl), respondWith(p) { offlineParserPromise = p; } });
  const offlineParser = await offlineParserPromise;
  assert.strictEqual(await offlineParser.text(), "asset:" + parserUrl, "offline parser request falls back to last verified cached copy");

  const modelUrl = "https://fieldkitpro.mechanictomediabuyer.com/ocr/rec.onnx";
  const modelFetchesBefore = calls.filter(x => x === modelUrl).length;
  let modelResponsePromise;
  handlers.fetch({ request: new Request(modelUrl), respondWith(p) { modelResponsePromise = p; } });
  await modelResponsePromise;
  assert.strictEqual(calls.filter(x => x === modelUrl).length, modelFetchesBefore, "large OCR model remains cache-first and is not re-downloaded");

  console.log("Offline cache lifecycle tests passed: core-only install, activation, retryable OCR preparation, cache verification.");
})().catch(error => { console.error(error); process.exitCode = 1; });
