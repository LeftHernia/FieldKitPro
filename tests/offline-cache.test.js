"use strict";
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync(require.resolve("../sw.js"), "utf8");
const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
const scriptStart = html.lastIndexOf("<script>");
const scriptEnd = html.lastIndexOf("</script>");
assert(scriptStart >= 0 && scriptEnd > scriptStart, "application inline script exists");
new vm.Script(html.slice(scriptStart + 8, scriptEnd), { filename: "index.html inline script" });
assert(html.includes("function prepareOfflineOCR()"), "app exposes explicit OCR preparation action");
assert(html.includes("fieldkit-pro-v41-offline-ocr"), "readiness checks target exact versioned cache");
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
vm.runInNewContext(source, context, { filename: "sw.js" });
(async () => {
  let installPromise;
  handlers.install({ waitUntil(p) { installPromise = p; } });
  await installPromise;
  assert.strictEqual(skipWaiting, 1, "core shell install must activate without OCR models");
  assert.strictEqual(calls.some(x => x.endsWith("/ocr/rec.onnx")), false, "install must not download large OCR models");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/index.html"), "core shell cached");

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
  assert.strictEqual(done.cached.length, 13, "all OCR assets should be cached");
  const progress = messages.filter(x => x.type === "progress");
  assert.strictEqual(progress.length, 8, "one progress update is emitted per OCR asset");
  assert(progress.every((x, i) => x.completed === i + 1 && x.total === 8), "OCR progress must stay within 1/8 through 8/8");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/ocr/rec.onnx"), "cache-write retry stores model");
  assert(store.has("https://fieldkitpro.mechanictomediabuyer.com/ocr/dict.txt"), "network retry stores dictionary");
  const parserUrl = "https://fieldkitpro.mechanictomediabuyer.com/ocr/universal-nameplate.js";
  await cache.put(parserUrl, new Response("stale-parser", { status: 200 }));
  let parserResponsePromise;
  handlers.fetch({ request: new Request(parserUrl), respondWith(p) { parserResponsePromise = p; } });
  const refreshedParser = await parserResponsePromise;
  assert.strictEqual(await refreshedParser.text(), "asset:" + parserUrl, "parser module refreshes from network when online");
  assert.strictEqual(await (await cache.match(parserUrl)).text(), "asset:" + parserUrl, "fresh parser module replaces stale cached copy");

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
