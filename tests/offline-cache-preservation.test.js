"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync("sw.js","utf8");
const handlers={};
const store=new Map();
const calls=[];
const scope="https://fieldkitpro.mechanictomediabuyer.com/";
const cacheName="fieldkit-pro-v56-asset-mobile-safe-icons";
assert.ok(source.includes("const CACHE = FIELDKIT_CACHE_VERSION"),"Service Worker uses the shared cache version");
assert.ok(source.includes('importScripts("./cache-version.js")'),"shared cache manifest is imported");
const oldAssets=["ocr/paddle.js","ocr/det.onnx","ocr/rec.onnx","ocr/dict.txt","ocr/zx.js","ocr/ort-wasm-simd-threaded.mjs","ocr/ort-wasm-simd-threaded.wasm"];
oldAssets.forEach(path=>store.set(scope+path,new Response("previously-prepared:"+path,{status:200})));
const cache={
 async put(key,value){const url=typeof key==="string"?key:key.url;store.set(url,value.clone?value.clone():value)},
 async match(key){const url=typeof key==="string"?key:key.url;const v=store.get(url);return v?(v.clone?v.clone():v):undefined}
};
const deleted=[];
const caches={
 async open(){return cache},
 async keys(){return[cacheName,"fieldkit-pro-v55-true-dashboard-devices-calc-checklists","fieldkit-pro-v54-ui-dashboard-devices-checklists","fieldkit-pro-v40-old","unrelated-app-cache"]},
 async delete(key){deleted.push(key);return true}
};
async function fakeFetch(input){
 const url=typeof input==="string"?input:input.url;
 calls.push(url);
 return new Response("fresh:"+url,{status:200,headers:{"Content-Length":"20"}});
}
const self={
 location:{origin:"https://fieldkitpro.mechanictomediabuyer.com"},
 registration:{scope},
 clients:{async claim(){}},
 async skipWaiting(){},
 addEventListener(name,fn){handlers[name]=fn}
};
const context={self,caches,fetch:fakeFetch,Request,Response,URL,AbortController,setTimeout,clearTimeout,Promise,Date,Error,String,Number};
context.importScripts=function(path){assert.equal(path,"./cache-version.js");vm.runInNewContext(require("node:fs").readFileSync("cache-version.js","utf8"),context,{filename:"cache-version.js"});};
vm.runInNewContext(source,context,{filename:"sw.js"});
(async()=>{
 let install;handlers.install({waitUntil(p){install=p}});await install;
 let activate;handlers.activate({waitUntil(p){activate=p}});await activate;
 assert.ok(store.has(scope+"hvac-audit.js"),"new HVAC module enters the existing core cache");
 assert.ok(store.has(scope+"equipment-audit.js"),"new equipment module enters the existing core cache");
 assert.ok(store.has(scope+"ai-review.js"),"AI review helper enters the existing core cache");
 assert.ok(store.has(scope+"db-recovery.js"),"database recovery helper enters the existing core cache");
 assert.ok(store.has(scope+"db-recovery.js"),"database recovery helper enters the existing core cache");
 assert.ok(store.has(scope+"report-queue.js"),"report queue module enters the existing core cache");
 assert.ok(store.has(scope+"ocr/heic-image.js"),"HEIC helper enters the existing core cache");
 assert.ok(store.has(scope+"cache-version.js"),"shared cache manifest enters the core shell");
 assert.ok(store.has(scope+"ocr/universal-nameplate.js"),"nameplate parser is part of the verified core shell");
 assert.ok(store.has(scope+"ocr/photo-evidence.js"),"original photo evidence helper enters the core cache");
 assert.ok(oldAssets.every(p=>store.has(scope+p)),"previously prepared OCR assets remain in the cache");
 assert.ok(deleted.includes(cacheName),"previous v56 cache is removed only after the v57 core shell is verified");
 assert.ok(deleted.includes("fieldkit-pro-v40-old"),"obsolete FieldKit cache is cleaned up");
 assert.ok(deleted.includes("fieldkit-pro-v55-true-dashboard-devices-calc-checklists"),"legacy v55 cache is cleaned after v57 core shell verification");
 assert.ok(!deleted.includes("unrelated-app-cache"),"unrelated origin caches are preserved");
 const messages=[];let message;
 const port={postMessage(x){messages.push(x)}};
 handlers.message({data:{type:"FK_PREPARE_OFFLINE_OCR"},ports:[port],waitUntil(p){message=p}});
 await message;
 const done=messages.find(x=>x.type==="complete");
 assert.ok(done,"offline preparation completes");
 assert.equal(done.failed.length,0,"reused OCR cache plus native image and photo-evidence helpers prepare cleanly");
 assert.equal(done.cached.length,34,"twenty-seven core shell and seven OCR assets are accounted for");
 assert.ok(store.has(scope+"licenses/onnxruntime-MIT.txt"),"ONNX Runtime MIT notice remains available in the offline cache");
 for(const path of oldAssets)assert.equal(calls.filter(x=>x===scope+path).length,0,path+" must not be downloaded again");
 assert.ok(!calls.some(x=>(x.includes("jsdelivr")||x.endsWith("/ocr/libheif.js"))),"no external decoder is fetched");
 const status=await cache.match(scope+"__offline-assets-status.json");
 assert.equal((await status.json()).appBuild,"pr71-v58-offline-ocr-preserve");
 console.log("Offline cache upgrade preservation tests passed: v57 cache activation, prepared OCR model reuse, core-shell install and unrelated-cache preservation.");
})().catch(e=>{console.error(e);process.exitCode=1});
