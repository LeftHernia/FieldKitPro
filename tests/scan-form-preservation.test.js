"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const resetMatch=html.match(/function resetOCRState\(\)\{[^\n]*\}/);
assert(resetMatch,"production resetOCRState() must remain present");
const scanStart=html.indexOf("function scan(inp){"),scanEnd=html.indexOf("async function delUnit",scanStart);
assert(scanStart>=0&&scanEnd>scanStart,"production scan() must remain present");
const keys=["site","brand","model","serial","ref","chg","hp","clim","amb","v","a","mca","mop","rla","fla","lra","am","ah","kwm","kwh","kwx","ip","wpm","wpx","ph","hz","notes","ctype","int","technicianNotes"];
const fields={};keys.forEach(k=>fields[k]={value:"STALE "+k,classList:{remove(){}}});
fields.site.value="Manual site";fields.technicianNotes.value="Keep technician note";
const sc={textContent:"",innerHTML:""},bc={innerHTML:"stale barcode"};
const sandbox={EDIT_ID:"asset-editing",FULL:"old-full",IMG:"old-img",PEND:true,HI:{old:true},ORIGINAL_FILE:{old:true},ORIGINAL_MIME:"image/jpeg",ORIGINAL_NAME:"old.jpg",rawOcr:"old raw",OCR_STATUS:"old status",LASTRAW:"old raw",navigator:{onLine:false},Promise,setTimeout,esc:String,window:null,
 $:id=>id==="sc"?sc:id==="bc"?bc:id.indexOf("f_")===0?fields[id.slice(2)]||null:null,
 loadPhotoForScan:()=>Promise.reject(new Error("decoder unavailable")),
 input:{files:[{name:"plate.jpg",type:"image/jpeg"}],value:"selected"}};
sandbox.window=sandbox;
vm.runInNewContext(resetMatch[0]+"\n"+html.slice(scanStart,scanEnd)+"\nscan(input);",sandbox);
setTimeout(()=>{
 assert.equal(sandbox.EDIT_ID,"asset-editing","scan keeps the edited Asset id");
 assert.equal(fields.site.value,"Manual site","manual site survives OCR reset");
 assert.equal(fields.technicianNotes.value,"Keep technician note","Technician Note survives OCR reset");
 keys.filter(k=>k!=="site"&&k!=="technicianNotes").forEach(k=>assert.equal(fields[k].value,"",k+" stale OCR value must be cleared"));
 assert.equal(sandbox.FULL,"");assert.equal(sandbox.IMG,"");assert.equal(sandbox.PEND,false);assert.equal(sandbox.HI,null);
 assert.equal(sandbox.rawOcr,"");assert.equal(sandbox.LASTRAW,"");assert.match(sandbox.OCR_STATUS,/Image could not be prepared/);
 assert.match(sc.innerHTML,/Image could not be prepared/,"failed image load still leaves old OCR state cleared");
 assert.match(html,/function liveBC\(\)\{resetOCRState\(\);/,"barcode scan resets OCR state before opening the camera");
 console.log("Atomic OCR reset passed: EDIT_ID retained; only manual site and Technician Note survive.");
},0);
