const CACHE="fieldkit-pro-offline-v10";
const CORE=["./","index.html","manifest.json","icon-192.png","icon-512.png","tess/tesseract.min.js","tess/worker.min.js","tess/tesseract-core-lstm.wasm.js","tess/tesseract-core-simd-lstm.wasm.js","tess/eng.traineddata.gz"];
self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE);await self.skipWaiting()})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener("fetch",event=>{const req=event.request;if(req.method!=="GET")return;const url=new URL(req.url);if(url.origin!==self.location.origin)return;
if(req.mode==="navigate"){event.respondWith((async()=>{try{const fresh=await fetch(req);const cache=await caches.open(CACHE);cache.put("./",fresh.clone());cache.put("index.html",fresh.clone());return fresh}catch(e){return (await caches.match(req))||(await caches.match("index.html"))}})());return}
event.respondWith((async()=>{const cached=await caches.match(req);if(cached)return cached;try{const fresh=await fetch(req);if(fresh&&fresh.ok){const cache=await caches.open(CACHE);cache.put(req,fresh.clone())}return fresh}catch(e){return cached||Response.error()}})())});
