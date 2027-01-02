"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const workspace=fs.readFileSync("job-workspace.js","utf8");
assert(workspace.includes("u.originalPhotoKey"),"job report reads the original photo Blob by its separate IndexedDB key");
assert(workspace.includes("nameplatePhoto:originalPhoto||photo||null"),"job report embeds original photo bytes");
assert(workspace.includes("originalPhotoMimeType:u.originalPhotoMimeType"),"job report preserves the original photo MIME type");
const start=html.indexOf("async function addUnit(){");
const end=html.indexOf("\nfunction vHome()",start);
assert(start>=0&&end>start,"equipment save function exists");
const source=html.slice(start,end);
const deleteStart=html.indexOf("async function delUnit(i){");
const deleteEnd=html.indexOf("\nfunction vPM",deleteStart);
assert(deleteStart>=0&&deleteEnd>deleteStart,"asset deletion cleanup function exists");
const deleteSource=html.slice(deleteStart,deleteEnd);
function fields(){
 const values={site:"Plant room",brand:"Maker",model:"M-1",serial:"S-1",type:"HVAC",ctype:""};
 const out={addUnitBtn:{disabled:false,textContent:"Save"},f_type:{value:"HVAC"}};
 Object.keys(values).forEach(k=>out["f_"+k]={value:values[k]});
 return out;
}
async function runDelete(saveOK){
 const asset={id:"unit-del",originalPhotoKey:"original_unit-del"};
 const db={units:[asset],calls:[{id:"c1",unit:"unit-del"}],jobs:[]};
 const data=new Map([["unit-del","preview"],["original_unit-del",new Blob(["original"],{type:"image/jpeg"})]]);
 const alerts=[];
 const ctx={DB:db,$:()=>null,unit:()=>asset,confirm:()=>true,save:()=>saveOK,idel:async k=>{data.delete(k)},view:()=>{},alert:m=>alerts.push(m),Array};
 vm.runInNewContext(deleteSource,ctx);
 await ctx.delUnit("unit-del");
 if(saveOK){assert.equal(db.units.length,0);assert.equal(data.has("unit-del"),false);assert.equal(data.has("original_unit-del"),false);}
 else{assert.equal(db.units.length,1);assert.equal(data.has("unit-del"),true);assert.equal(data.has("original_unit-del"),true);}
}
async function run(existing){
 const data=new Map(),oldPreview="data:image/jpeg;base64,b2xk",oldOriginal=new Blob(["old-original"],{type:"image/jpeg"});
 if(existing){data.set("unit-1",oldPreview);data.set("original_unit-1",oldOriginal);}
 const db={units:existing?[{id:"unit-1",site:"Plant room",brand:"Maker",model:"M-1"}]:[],calls:[],jobs:[]};
 const f=fields(),alerts=[],storage={fkp1:JSON.stringify(db),fk_reports:"[]"};
 const localStorage={getItem:k=>Object.prototype.hasOwnProperty.call(storage,k)?storage[k]:null,setItem:(k,v)=>storage[k]=String(v),removeItem:k=>delete storage[k]};
 const ctx={
  $:id=>f[id]||null,DB:db,KEY:"fkp1",localStorage,window:{FK_REPORT_QUEUE_CORRUPT:false,LASTRAW:""},_getReports:()=>[],_saveReports:()=>true,collectUnitReport:()=>({id:"report-test"}),
  EDIT_ID:existing?"unit-1":"",FULL:"data:image/jpeg;base64,bmV3",IMG:"data:image/jpeg;base64,dGh1bWI=",PEND:false,
  ORIGINAL_FILE:new Blob(["new-original"],{type:"image/png"}),ORIGINAL_MIME:"image/png",ORIGINAL_NAME:"plate.png",
  uid:()=>"unit-new",iget:async k=>data.get(k),iput:async(k,v)=>{data.set(k,v)},idel:async k=>{data.delete(k)},
  save:()=>false,view:()=>{},alert:m=>alerts.push(m),Array,Promise
 };
 vm.runInNewContext(source,ctx);
 await ctx.addUnit();
 assert.equal(db.units.length,existing?1:0,"failed save must restore the local database record");
 if(existing){
  assert.equal(data.get("unit-1"),oldPreview,"failed edit restores prior preview");
  assert.equal(data.get("original_unit-1"),oldOriginal,"failed edit restores prior original Blob");
 }else{
  assert.equal(data.has("unit-new"),false,"failed new save removes preview");
  assert.equal(data.has("original_unit-new"),false,"failed new save removes original Blob");
 }
}
(async()=>{await run(true);await run(false);await runDelete(true);await runDelete(false);console.log("Original-photo rollback and explicit delete cleanup tests passed.");})().catch(e=>{console.error(e);process.exitCode=1});
