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
  const fakeLib={HeifDecoder:function(){this.decode=()=>[{
    get_width:()=>2,get_height:()=>1,
    display:(pixels,done)=>{pixels.data.set([255,0,0,255,0,255,0,255]);done(pixels)}
  }] }};
  const canvas=await HEIC.decode(file("test.heic","image/heic",[1,2,3]),fakeLib,fakeEnv);
  assert.strictEqual(canvas.width,2,"decoded canvas width");
  assert.strictEqual(canvas.height,1,"decoded canvas height");
  assert.strictEqual(written,true,"decoded pixels copied into canvas");
  function fixture(mode){
    const freed=[0,0];
    const images=[0,1].map(i=>({
      get_width:()=>mode==="invalid-dimensions"&&i===0?0:2,
      get_height:()=>1,
      free:()=>{freed[i]++},
      display:(pixels,done)=>{if(i===0){if(mode==="render-failure")done(null);else if(mode==="sync-throw")throw new Error("display failed");else if(mode!=="timeout")done(pixels)}}
    }));
    const lib={HeifDecoder:function(){this.decode=()=>images}};
    const env={
      document:{createElement:()=>mode==="missing-canvas"?null:({width:0,height:0,getContext:()=>mode==="missing-context"?null:({createImageData:()=>mode==="create-image-data-failure"?(()=>{throw new Error("no pixels")})():({data:new Uint8ClampedArray(8)}),putImageData:()=>{}})})},
      setTimeout:(fn)=>{if(mode==="timeout")fn();return 1},
      clearTimeout:()=>{}
    };
    return {lib,env,freed};
  }
  for(const mode of ["success","invalid-dimensions","missing-canvas","missing-context","create-image-data-failure","render-failure","sync-throw","timeout"]){
    const x=fixture(mode);
    if(mode==="success")await HEIC.decode(file("multi.heic","image/heic",[1]),x.lib,x.env);
    else await assert.rejects(()=>HEIC.decode(file("multi.heic","image/heic",[1]),x.lib,x.env));
    assert.deepStrictEqual(x.freed,[1,1],mode+" must free every decoded image handle exactly once");
  }
  await assert.rejects(()=>HEIC.decode({size:HEIC.maxFileBytes+1,arrayBuffer:async()=>new ArrayBuffer(0)},fakeLib,fakeEnv),/50 MiB/);
  console.log("HEIC/HEIF detection and conversion safety tests passed.");
})().catch(error=>{console.error(error);process.exitCode=1});
