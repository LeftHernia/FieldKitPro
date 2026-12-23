"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("window.FKJobPhotoStore={");
const end=html.indexOf("\nfunction safeBackupId",start);
assert(start>=0&&end>start,"job photo store adapter exists");
let lastImage=null,lastCanvas=null,prepareCalls=0;
const sandbox={
 window:{},iput:async()=>{},iget:async()=>null,idel:async()=>{},
 loadPhotoForScan:async file=>{prepareCalls++;lastImage={width:3200,height:1600,closed:false,close(){this.closed=true}};return lastImage},
 document:{createElement:()=>{lastCanvas={width:0,height:0,drawn:false,getContext(){return{drawImage(){lastCanvas.drawn=true}}},toDataURL(){return"data:image/jpeg;base64,QUJD"}};return lastCanvas}}
};
vm.createContext(sandbox);
vm.runInContext(html.slice(start,end),sandbox,{filename:"job-photo-store"});
(async()=>{
 const prepared=await sandbox.window.FKJobPhotoStore.prepare({name:"plate.jpg",type:"image/jpeg",size:1024});
 assert.equal(prepared.mediaType,"image/jpeg");
 assert.equal(prepared.dataUrl,"data:image/jpeg;base64,QUJD");
 assert.equal(lastCanvas.width,1600,"large photos are resized to the 1600px long-edge limit");
 assert.equal(lastCanvas.height,800);
 assert.equal(lastCanvas.drawn,true);
 assert.equal(lastImage.closed,true,"decoded image resources are released after successful preparation");
 const callsBefore=prepareCalls;
 await assert.rejects(()=>sandbox.window.FKJobPhotoStore.prepare({name:"animation.gif",type:"image/gif",size:100}),/JPEG, PNG, WebP, HEIC or HEIF/);
 assert.equal(prepareCalls,callsBefore,"unsupported files are rejected before decoding");
 await assert.rejects(()=>sandbox.window.FKJobPhotoStore.prepare({name:"large.jpg",type:"image/jpeg",size:50*1024*1024+1}),/50 MiB/);
 sandbox.loadPhotoForScan=async()=>{lastImage={width:5000,height:5000,closed:false,close(){this.closed=true}};return lastImage};
 await assert.rejects(()=>sandbox.window.FKJobPhotoStore.prepare({name:"huge.jpg",type:"image/jpeg",size:100}),/24-megapixel/);
 assert.equal(lastImage.closed,true,"oversized decoded images are released");
 sandbox.loadPhotoForScan=async()=>{lastImage={width:100,height:100,closed:false,close(){this.closed=true}};return lastImage};
 sandbox.document.createElement=()=>({width:0,height:0,getContext:()=>null});
 await assert.rejects(()=>sandbox.window.FKJobPhotoStore.prepare({name:"plate.jpg",type:"image/jpeg",size:100}),/Canvas is unavailable/);
 assert.equal(lastImage.closed,true,"canvas failures release decoded images");
 sandbox.loadPhotoForScan=async file=>{assert.equal(file.name,"plate.heic");lastImage={width:100,height:100,closed:false,close(){this.closed=true}};return lastImage};
 sandbox.document.createElement=()=>({width:0,height:0,getContext:()=>({drawImage(){}}),toDataURL:()=>"data:image/jpeg;base64,QUJD"});
 const heif=await sandbox.window.FKJobPhotoStore.prepare({name:"plate.heic",type:"application/octet-stream",size:100});
 assert.equal(heif.mediaType,"image/jpeg","HEIC filename is accepted and normalized to JPEG");
 assert.equal(lastImage.closed,true);
 console.log("Job photo store tests passed: supported formats, HEIC normalization, resize limits and decoder cleanup.");
})().catch(error=>{console.error(error);process.exitCode=1});
