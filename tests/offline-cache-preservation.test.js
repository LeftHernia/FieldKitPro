"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync("sw.js","utf8");
const handlers={};
const store=new Map();
const calls=[];
const scope="https://fieldkitpro.mechanictomediabuyer.com/";
const cacheName="fieldkit-pro-v41-offline-ocr";
const oldAssets=["ocr/paddle.js","ocr/universal-nameplate.js","ocr/det.onnx","ocr/rec.onnx","ocr/dict.txt","ocr/zx.js","ocr/ort-wasm-simd-threaded.mjs","ocr/ort-wasm-simd-threaded.wasm"];
oldAssets.forEach(path=>store.set(scope+path,new Response("previously-prepared:"+path,{status:200})));
const cache={
 async put(key,value){const url=typeof key==="string"?key:key.url;store.set(url,value.clone?value.clone():value)},
 async match(key){const url=typeof key==="string"?key:key.url;const v=store.get(url);return v?(v.clone?v.clone():v):undefined},
 async delete(key){const url=typeof key==="string"?key:key.url;return store.delete(url)}
};
const deleted=[];
const caches={
 async open(){return cache},
 async keys(){return[cacheName,"fieldkit-pro-v40-old","unrelated-app-cache"]},
 async delete(key){deleted.push(key);return true}
};
async function fakeFetch(input){
 const url=typeof input==="string"?input:input.url;
 calls.push(url);
 if(url.indexOf("https://cdn.jsdelivr.net/npm/libheif-js@1.23.7/")===0){
  const codecStub="/* pinned libheif runtime fixture */ function HeifDecoder(){} function heif_get_version(){return '1.23.7';} "+"x".repeat(1200);
  return new Response(codecStub,{status:200,headers:{"Content-Length":String(codecStub.length),"Content-Type":"application/javascript"}});
 }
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
vm.runInNewContext(source,context,{filename:"sw.js"});
(async()=>{
 let install;handlers.install({waitUntil(p){install=p}});await install;
 let activate;handlers.activate({waitUntil(p){activate=p}});await activate;
 assert.ok(store.has(scope+"hvac-audit.js"),"new HVAC module enters the existing core cache");
 assert.ok(store.has(scope+"equipment-audit.js"),"new equipment module enters the existing core cache");
 assert.ok(store.has(scope+"equipment-recognition.js"),"equipment recognition helper enters the existing core cache");
 assert.ok(store.has(scope+"report-queue.js"),"report queue module enters the existing core cache");
 assert.ok(store.has(scope+"ocr/heic-image.js"),"HEIC helper enters the existing core cache");
 assert.ok(oldAssets.every(p=>store.has(scope+p)),"previously prepared OCR assets remain in the cache");
 assert.ok(!deleted.includes(cacheName),"active cache namespace is retained");
 assert.ok(deleted.includes("fieldkit-pro-v40-old"),"obsolete FieldKit cache is cleaned up");
 assert.ok(!deleted.includes("unrelated-app-cache"),"unrelated origin caches are preserved");
 await cache.put(scope+"ocr/libheif.js",new Response("corrupt cached decoder",{status:200,headers:{"Content-Type":"application/javascript"}}));
 const messages=[];let message;
 const port={postMessage(x){messages.push(x)}};
 handlers.message({data:{type:"FK_PREPARE_OFFLINE_OCR"},ports:[port],waitUntil(p){message=p}});
 await message;
 const done=messages.find(x=>x.type==="complete");
 assert.ok(done,"offline preparation completes");
 assert.equal(done.failed.length,0,"reused cache plus new HEIC decoder prepares cleanly: "+JSON.stringify(done.failed));
 assert.equal(done.cached.length,21,"all v46 core and OCR assets are accounted for");
 for(const path of oldAssets)assert.equal(calls.filter(x=>x===scope+path).length,0,path+" must not be downloaded again");
 assert.ok(calls.includes("https://cdn.jsdelivr.net/npm/libheif-js@1.23.7/libheif/libheif.js"),"only new HEIC codec is downloaded from CDN");
 const verifiedHeic=await cache.match(scope+"ocr/libheif.js");
 assert.ok((await verifiedHeic.text()).includes("HeifDecoder"),"corrupt cached HEIC decoder is replaced with a verified response");
 const status=await cache.match(scope+"__offline-assets-status.json");
 assert.equal((await status.json()).appBuild,"v46-report-queue-idb");
 console.log("Offline cache upgrade preservation tests passed: v41 OCR model reuse, v46 core-shell install, optional HEIC codec download and unrelated-cache preservation.");
})().catch(e=>{console.error(e);process.exitCode=1});
