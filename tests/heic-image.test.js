"use strict";
const assert = require("assert");
const HEIC = require("../ocr/heic-image.js");
(async () => {
  const file = (name,type,bytes) => ({
    name,type,size:bytes.length,
    slice:()=>({arrayBuffer:async()=>Uint8Array.from(bytes).buffer}),
    arrayBuffer:async()=>Uint8Array.from(bytes).buffer
  });
  assert.strictEqual(await HEIC.isHeif(file("photo.HEIC","",[])),true,"HEIC extension detection");
  assert.strictEqual(await HEIC.isHeif(file("photo.bin","image/heif",[])),true,"HEIF MIME detection");
  assert.strictEqual(await HEIC.isHeif(file("photo.bin","",[
    0,0,0,24,102,116,121,112,109,105,102,49,0,0,0,0
  ])),true,"HEIF ftyp signature detection");
  assert.strictEqual(await HEIC.isHeif(file("photo.jpg","image/jpeg",[])),false,"JPEG must not be treated as HEIF");

  let written=false;
  const fakeEnv={
    document:{createElement:()=>({
      width:0,height:0,
      getContext:()=>({
        createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
        putImageData:()=>{written=true}
      })
    })},
    setTimeout:(fn)=>setTimeout(fn,1000),
    clearTimeout:(id)=>clearTimeout(id)
  };
  assert.equal(HEIC.decode, undefined, "no third-party decoder is exposed");
  console.log("Native image format detection tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
