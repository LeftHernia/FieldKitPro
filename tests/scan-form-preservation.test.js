"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const resetMatch=html.match(/function resetOCRState\(\)\{[\s\S]*?\n\}/);
assert(resetMatch,"production split resetOCRState() must remain present");
const scanStart=html.indexOf("function scan(inp){"),scanEnd=html.indexOf("async function delUnit",scanStart);
assert(scanStart>=0&&scanEnd>scanStart,"production scan() must remain present");
const keys=["site","brand","model","serial","ref","chg","hp","clim","amb","v","a","mca","mop","rla","fla","lra","am","ah","kwm","kwh","kwx","ip","wpm","wpx","ph","hz","notes","ctype","int","technicianNotes"];
async function runScan(editing){
 const fields={};keys.forEach(k=>fields[k]={value:"CONFIRMED "+k,classList:{remove(){}}});
 fields.site.value="Manual site";fields.technicianNotes.value="Keep technician note";
 fields.type={value:"Mixer"};fields.pmIntervalVerified={checked:true};
 const sc={textContent:"",innerHTML:""},bc={innerHTML:"stale barcode"};
 const sandbox={EDIT_ID:editing?"asset-editing":"",FULL:"old-full",IMG:"old-img",PEND:true,HI:{old:true},ORIGINAL_FILE:{old:true},ORIGINAL_MIME:"image/jpeg",ORIGINAL_NAME:"old.jpg",rawOcr:"old raw",OCR_STATUS:"old status",LASTRAW:"old raw",navigator:{onLine:false},Promise,setTimeout,esc:String,window:null,
  $:id=>id==="sc"?sc:id==="bc"?bc:id.indexOf("f_")===0?fields[id.slice(2)]||null:null,
  loadPhotoForScan:()=>Promise.reject(new Error("decoder unavailable")),
  input:{files:[{name:"plate.jpg",type:"image/jpeg"}],value:"selected"}};
 sandbox.window=sandbox;
 vm.runInNewContext(resetMatch[0]+"\n"+html.slice(scanStart,scanEnd)+"\nscan(input);",sandbox);
 await new Promise(resolve=>setTimeout(resolve,0));
 return {sandbox,fields,sc};
}
(async()=>{
 const fresh=await runScan(false);
 assert.equal(fresh.fields.site.value,"Manual site");
 assert.equal(fresh.fields.technicianNotes.value,"Keep technician note");
 keys.filter(k=>k!=="site"&&k!=="technicianNotes").forEach(k=>assert.equal(fresh.fields[k].value,"",k+" is cleared for a new Asset"));
 assert.equal(fresh.fields.type.value,"","new Asset type is reset");
 assert.equal(fresh.fields.pmIntervalVerified.checked,false,"new Asset PM verification is reset");
 assert.equal(fresh.sandbox.FULL,"");assert.equal(fresh.sandbox.IMG,"");assert.equal(fresh.sandbox.PEND,false);assert.equal(fresh.sandbox.HI,null);
 assert.equal(fresh.sandbox.rawOcr,"");assert.equal(fresh.sandbox.LASTRAW,"");assert.match(fresh.sandbox.OCR_STATUS,/Image could not be prepared/);
 const edit=await runScan(true);
 assert.equal(edit.sandbox.EDIT_ID,"asset-editing","existing Asset identity remains selected");
 assert.equal(edit.fields.site.value,"Manual site","existing Asset site is untouched");
 assert.equal(edit.fields.technicianNotes.value,"Keep technician note","Technician Note survives an existing Asset rescan");
 keys.filter(k=>k!=="site"&&k!=="technicianNotes").forEach(k=>assert.equal(edit.fields[k].value,"CONFIRMED "+k,k+" technician-confirmed field survives an existing Asset rescan"));
 assert.equal(edit.fields.type.value,"Mixer","existing Asset type remains confirmed");
 assert.equal(edit.fields.pmIntervalVerified.checked,true,"existing PM verification remains confirmed");
 assert.equal(edit.sandbox.rawOcr,"");assert.equal(edit.sandbox.LASTRAW,"");assert.match(edit.sandbox.OCR_STATUS,/Image could not be prepared/);
 assert.equal(edit.sandbox.FULL,"old-full","existing saved photo evidence is retained if image preparation fails");
 assert.equal(edit.sandbox.IMG,"old-img","existing saved thumbnail is retained if image preparation fails");
 assert.match(edit.sc.innerHTML,/Image could not be prepared/);
 assert.match(html,/function liveBC\(\)\{resetOCRState\(\);/,"barcode scan applies the same split reset");
 console.log("Split OCR reset passed: new Assets clear OCR fields; existing Assets preserve confirmed fields and Technician Note.");
})().catch(e=>{console.error(e);process.exitCode=1});
