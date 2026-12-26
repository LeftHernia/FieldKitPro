"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const resetStart=html.indexOf("function resetOCRState(){");
const resetEnd=html.indexOf("\nfunction scan(inp)",resetStart);
const scanStart=html.indexOf("function scan(inp){");
const scanEnd=html.indexOf("async function delUnit",scanStart);
assert(resetStart>=0&&resetEnd>resetStart,"production resetOCRState() exists");
assert(scanStart>=0&&scanEnd>scanStart,"production scan() exists");
const resetSource=html.slice(resetStart,resetEnd);
const scanSource=html.slice(scanStart,scanEnd);
const keys=["site","brand","model","serial","ref","chg","hp","clim","amb","v","a","mca","mop","rla","fla","lra","am","ah","kwm","kwh","kwx","ip","wpm","wpx","ph","hz","notes","ctype","int","technicianNotes"];

function makeSandbox(editing){
 const fields={};
 keys.forEach(k=>fields[k]={value:"TECH CONFIRMED "+k,classList:{remove(){},add(){}}});
 fields.site.value="Manual site";
 fields.technicianNotes.value="Keep technician note";
 const sc={textContent:"",innerHTML:""},bc={innerHTML:"existing barcode"};
 const oldHi={preserve:true},oldFile={name:"previous-original.jpg"};
 const sandbox={
  EDIT_ID:editing?"asset-editing":"",
  FULL:"old-full",IMG:"old-img",PEND:true,HI:oldHi,
  ORIGINAL_FILE:oldFile,ORIGINAL_MIME:"image/jpeg",ORIGINAL_NAME:"previous-original.jpg",
  rawOcr:"old raw",OCR_STATUS:"old status",LASTRAW:"old raw",
  navigator:{onLine:false},Promise,setTimeout,esc:String,window:null,
  $:id=>id==="sc"?sc:id==="bc"?bc:id.indexOf("f_")===0?fields[id.slice(2)]||null:null,
  loadPhotoForScan:()=>Promise.reject(new Error("decoder unavailable")),
  input:{files:[{name:"new-plate.jpg",type:"image/jpeg"}],value:"selected"}
 };
 sandbox.window=sandbox;
 return {sandbox,fields,sc,bc,oldHi,oldFile};
}

async function run(editing){
 const x=makeSandbox(editing);
 vm.runInNewContext(resetSource+"\n"+scanSource+"\nscan(input);",x.sandbox);
 await new Promise(resolve=>setTimeout(resolve,0));
 const {sandbox,fields,sc}=x;
 assert.equal(sandbox.EDIT_ID,editing?"asset-editing":"","scan keeps the existing Asset identity");
 assert.equal(fields.site.value,"Manual site","manual site is preserved");
 assert.equal(fields.technicianNotes.value,"Keep technician note","Technician Note is preserved");
 assert.equal(sandbox.rawOcr,"","raw OCR buffer is reset");
 assert.equal(sandbox.LASTRAW,"","LASTRAW is reset");
 assert.match(sandbox.OCR_STATUS,/Image could not be prepared/,"internal OCR status records the current scan failure");
 assert.match(sc.innerHTML,/Image could not be prepared/,"the failure is rendered without using DOM text as state");
 if(editing){
  keys.filter(k=>k!=="site"&&k!=="technicianNotes").forEach(k=>{
   assert.equal(fields[k].value,"TECH CONFIRMED "+k,k+" remains technician-confirmed on an existing Asset");
  });
  assert.equal(sandbox.FULL,"old-full","existing preview data is retained");
  assert.equal(sandbox.IMG,"old-img","existing image preview is retained");
  assert.equal(sandbox.PEND,true,"existing pending-photo state is retained");
  assert.equal(sandbox.HI,x.oldHi,"existing image geometry is retained");
 }else{
  keys.filter(k=>k!=="site"&&k!=="technicianNotes").forEach(k=>{
   assert.equal(fields[k].value,"",k+" is cleared for a new Asset");
  });
  assert.equal(sandbox.FULL,"","new Asset clears prior full image data");
  assert.equal(sandbox.IMG,"","new Asset clears prior preview data");
  assert.equal(sandbox.PEND,false,"new Asset clears pending-photo state");
  assert.equal(sandbox.HI,null,"new Asset clears old image geometry");
 }
}

(async()=>{
 await run(true);
 await run(false);
 assert.match(html,/function liveBC\\(\\)\\{resetOCRState\\(\\);/,"barcode scanning uses the same split reset rule");
 console.log("Split OCR reset passed: existing Assets retain confirmed fields; new Assets clear OCR fields while preserving site and Technician Note.");
})().catch(error=>{console.error(error);process.exitCode=1;});
