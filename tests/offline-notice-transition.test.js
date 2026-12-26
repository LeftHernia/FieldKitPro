"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("sw.js", "utf8");
const versionSource = fs.readFileSync("cache-version.js", "utf8");
const oldName = "fieldkit-pro-v56-asset-mobile-safe-icons";
const newName = "fieldkit-pro-v58-offline-ocr-preserve";
const license = "licenses/onnxruntime-MIT.txt";
const model = "ocr/det.onnx";

async function scenario(scope, cachedLicense, failLicense) {
  const stores = new Map();
  const old = new Map([[scope + model, new Response("model")]]);
  if (cachedLicense) old.set(scope + license, new Response("license"));
  stores.set(oldName, old);
  stores.set("unrelated", new Map());
  const handlers = {};
  let claimed = false, waiting = false;
  const caches = {
    async keys() { return [...stores.keys()]; },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async match(key) { return entries.get(typeof key === "string" ? key : key.url)?.clone(); },
        async put(key, response) { entries.set(typeof key === "string" ? key : key.url, response.clone()); }
      };
    },
    async delete(name) { return stores.delete(name); }
  };
  const self = {
    registration: { scope }, location: { origin: new URL(scope).origin },
    addEventListener(name, fn) { handlers[name] = fn; },
    async skipWaiting() { waiting = true; },
    clients: { async claim() { claimed = true; } }
  };
  const calls = [];
  const fetch = async request => {
    calls.push(request.url);
    if (failLicense && request.url === scope + license) throw Error("offline license");
    return new Response("fresh");
  };
  const context = { self, caches, fetch, URL, Request, Response, AbortController,
    setTimeout, clearTimeout, Date, Promise, Error, String, Number };
  context.importScripts = function(path) { assert.equal(path, "./cache-version.js"); vm.runInNewContext(versionSource, context, { filename: "cache-version.js" }); };
  vm.runInNewContext(source, context);
  let install;
  handlers.install({ waitUntil(p) { install = p; } });
  if (failLicense && !cachedLicense) {
    await assert.rejects(install, /offline license/);
    assert.equal(waiting, false);
    assert.equal(stores.get(oldName), old);
    assert.equal(old.size, 1);
    assert.equal(claimed, false);
    return;
  }
  await install;
  assert.equal(waiting, true);
  assert.equal(old.size, cachedLicense ? 2 : 1);
  assert.equal(await stores.get(newName).get(scope + model).clone().text(), "model");
  assert(!calls.includes(scope + model), "prepared OCR must be reused");
  assert(stores.get(newName).has(scope + license));
  let activate;
  handlers.activate({ waitUntil(p) { activate = p; } });
  await activate;
  assert.equal(claimed, true);
  assert(stores.has(oldName), "previous cache remains until every one of the seven OCR assets is verified in the new cache");
  assert(stores.has("unrelated"));
}
(async () => {
  for (const scope of ["https://example.test/", "https://example.test/FieldKitPro/"]) {
    await scenario(scope, false, false);
    await scenario(scope, true, true);
    await scenario(scope, false, true);
  }
  console.log("Cache transition and license failure tests passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
