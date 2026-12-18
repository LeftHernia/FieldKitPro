const C="fkp-v2",F=["./","index.html","manifest.json","icon-192.png","icon-512.png","tess/tesseract.min.js","tess/worker.min.js","tess/tesseract-core-lstm.wasm.js","tess/tesseract-core-simd-lstm.wasm.js","tess/eng.traineddata.gz"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!="GET")return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match("index.html"))))});
