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

  let written=false,freed=0;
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
  const fakeLib={heif_get_version:()=>"1.23.7",HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>2,get_height:()=>1,
    display:(pixels,done)=>{pixels.data.set([255,0,0,255,0,255,0,255]);done(pixels)},
    free:()=>{freed++}
  },{
    get_width:()=>1,get_height:()=>1,free:()=>{freed++}
  }] }};
  const canvas=await HEIC.decode(file("test.heic","image/heic",[1,2,3]),fakeLib,fakeEnv);
  assert.strictEqual(canvas.width,2,"decoded canvas width");
  assert.strictEqual(canvas.height,1,"decoded canvas height");
  assert.strictEqual(written,true,"decoded pixels copied into canvas");
  assert.strictEqual(freed,2,"all decoded image handles, including unused sequence frames, are released");
  let invalidFreed=0;
  const invalidLib={heif_get_version:()=>"1.23.7",HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>0,get_height:()=>1,free:()=>{invalidFreed++}
  },{
    get_width:()=>1,get_height:()=>1,free:()=>{invalidFreed++}
  }] }};
  await assert.rejects(()=>HEIC.decode(file("bad.heic","image/heic",[1]),invalidLib,fakeEnv),/dimensions are invalid/);
  assert.strictEqual(invalidFreed,2,"all decoded image handles are released when validation fails before rendering");
  let canvasFailureFreed=0;
  const noCanvasEnv={document:{createElement:()=>({getContext:()=>null})},setTimeout,clearTimeout};
  const noCanvasLib={heif_get_version:()=>"1.23.7",HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>2,get_height:()=>2,free:()=>{canvasFailureFreed++}
  }] }};
  await assert.rejects(()=>HEIC.decode(file("bad-canvas.heic","image/heic",[1]),noCanvasLib,noCanvasEnv),/Canvas is unavailable/);
  assert.strictEqual(canvasFailureFreed,1,"decoded image handle is released when canvas setup fails");
  let renderFailureFreed=0;
  const renderFailureLib={heif_get_version:()=>"1.23.7",HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>2,get_height:()=>2,
    display:(pixels,done)=>done(null),
    free:()=>{renderFailureFreed++}
  },{free:()=>{renderFailureFreed++}}] }};
  await assert.rejects(()=>HEIC.decode(file("render-failure.heic","image/heic",[1]),renderFailureLib,fakeEnv),/could not render/);
  assert.strictEqual(renderFailureFreed,2,"all decoded image handles are released after an asynchronous render failure");

  let displayThrowFreed=0;
  const displayThrowLib={heif_get_version:()=>"1.23.7",HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>2,get_height:()=>2,
    display:()=>{throw new Error("display exploded")},
    free:()=>{displayThrowFreed++}
  }] }};
  await assert.rejects(()=>HEIC.decode(file("display-throw.heic","image/heic",[1]),displayThrowLib,fakeEnv),/rendering failed: display exploded/);
  assert.strictEqual(displayThrowFreed,1,"decoded image handles are released when display throws synchronously");

  let timeoutFreed=0;
  const timeoutLib={heif_get_version:()=>"1.23.7",HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>2,get_height:()=>2,
    display:()=>{},
    free:()=>{timeoutFreed++}
  },{free:()=>{timeoutFreed++}}] }};
  const timeoutEnv={
    document:fakeEnv.document,
    setTimeout:(fn)=>setTimeout(fn,5),
    clearTimeout
  };
  await assert.rejects(()=>HEIC.decode(file("timeout.heic","image/heic",[1]),timeoutLib,timeoutEnv),/timed out/);
  assert.strictEqual(timeoutFreed,2,"all decoded image handles are released after decoder timeout");

  await assert.rejects(()=>HEIC.decode({size:HEIC.maxFileBytes+1,arrayBuffer:async()=>new ArrayBuffer(0)},fakeLib,fakeEnv),/50 MiB/);
  console.log("HEIC/HEIF detection and conversion safety tests passed.");
})().catch(error=>{console.error(error);process.exitCode=1});
