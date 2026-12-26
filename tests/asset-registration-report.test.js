"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("async function addUnit(){");
const end=html.indexOf("\nfunction vHome()",start);
assert(start>=0&&end>start,"production addUnit() exists");
const addSource=html.slice(start,end);

async function run({editing=false,reportWriteOk=true,corrupt=false}={}){
 const assetId=editing?"asset_existing":"asset_created";
 const original=editing?{id:assetId,site:"Old site",brand:"Old brand",model:"Old model"}:null;
 const DB={units:original?[original]:[],calls:[],hvacAudits:[],equipmentAudits:[]};
 const storage={fkp1:original?JSON.stringify(DB):null,fk_reports:"[]"};
 const alerts=[];
 const fields={
  addUnitBtn:{disabled:false,textContent:"Save equipment record"},
  f_site:{value:"Kitchen site"},f_brand:{value:"Pitco"},f_model:{value:"E15DC016235"},
  f_serial:{value:""},f_type:{value:"Fryer (gas)"},f_pmIntervalVerified:{checked:false}
 };
 const localStorage={
  getItem:k=>Object.prototype.hasOwnProperty.call(storage,k)?storage[k]:null,
  setItem:(k,v)=>{storage[k]=String(v)},
  removeItem:k=>{delete storage[k]}
 };
 const sandbox={
  DB,KEY:"fkp1",EDIT_ID:editing?assetId:"",FULL:"",IMG:"",PEND:false,ORIGINAL_FILE:null,
  ORIGINAL_MIME:"",ORIGINAL_NAME:"",OCR_STATUS:"",rawOcr:"",LAST_SAVED_ASSET_ID:"",
  uid:()=>"asset_created",Date,Math,JSON,String,Number,Array,Promise,
  $:id=>fields[id]||null,
  localStorage,window:{LASTRAW:"",FK_REPORT_QUEUE_CORRUPT:corrupt},
  alert:m=>alerts.push(String(m)),view(){},save(){const payload=JSON.stringify(DB);localStorage.setItem("fkp1",payload);return true;},
  iget:async()=>null,iput:async()=>true,idel:async()=>true,
  _getReports(){if(corrupt)return[];return JSON.parse(localStorage.getItem("fk_reports")||"[]");},
  _saveReports(items){if(!reportWriteOk)return false;localStorage.setItem("fk_reports",JSON.stringify(items));return true;},
  collectUnitReport(u){return{id:"registration_1",createdAt:"2026-12-26T00:00:00.000Z",reportType:"complete_equipment_interface",equipmentId:u.id,unit:{brand:u.brand,model:u.model}}}
 };
 vm.runInNewContext(addSource,sandbox,{filename:"index.html addUnit"});
 await sandbox.addUnit();
 return {sandbox,DB,storage,alerts,fields};
}

(async()=>{
 const created=await run();
 assert.equal(created.DB.units.length,1,"new Asset is saved in fkp1");
 assert.equal(created.DB.units[0].id,"asset_created");
 const createdReports=JSON.parse(created.storage.fk_reports);
 assert.equal(createdReports.length,1,"equipment save creates one Saved Service Report");
 assert.equal(createdReports[0].equipmentId,"asset_created","registration report links the saved Asset id");
 assert.equal(createdReports[0].reportType,"equipment_registration","registration report has the exact reportType");
 const savedViewStart=fs.readFileSync("index.html","utf8").indexOf("function vSavedReports(){");
 const savedViewEnd=fs.readFileSync("index.html","utf8").indexOf("\\nfunction vDiagnostics()",savedViewStart);
 const savedViewSource=fs.readFileSync("index.html","utf8").slice(savedViewStart,savedViewEnd);
 const renderSavedReports=Function("_getReports",savedViewSource+";return vSavedReports;")(()=>createdReports);
 assert.match(renderSavedReports(),/Saved service reports: 1/,"equipment registration appears in Saved Service Reports count");

 assert.ok(created.alerts.includes("Saved to Assets and Service Reports"),"confirmation copy identifies both destinations");
 assert.equal(createdReports[0].sourceSnapshot,true,"registration report records the saved Asset snapshot");

 const edited=await run({editing:true});
 assert.equal(edited.DB.units.length,1,"editing updates rather than duplicates the Asset");
 assert.equal(edited.DB.units[0].site,"Kitchen site");
 const editedReports=JSON.parse(edited.storage.fk_reports);
 assert.equal(editedReports.length,1);
 assert.equal(editedReports[0].equipmentId,"asset_existing");
 assert.equal(editedReports[0].reportType,"equipment_registration");

 const failed=await run({reportWriteOk:false});
 assert.equal(failed.DB.units.length,0,"Asset memory is rolled back when linked report write fails");
 assert.equal(failed.storage.fkp1,undefined,"fkp1 is restored to its pre-save absent state");
 assert.equal(failed.storage.fk_reports,"[]","fk_reports remains unchanged when registration report write fails");
 assert.ok(failed.alerts.some(x=>x.includes("could not be written")),"failed linked save is not reported as successful");

 const corrupt=await run({corrupt:true});
 assert.equal(corrupt.DB.units.length,0,"corrupt report queue blocks equipment save to avoid an unlinked Asset");
 assert.equal(corrupt.fields.addUnitBtn.disabled,false,"preflight failure restores the save button");
 assert.equal(corrupt.storage.fkp1,null);
 assert.equal(corrupt.storage.fk_reports,"[]");
 console.log("Equipment registration dual-write tests passed: fkp1 and fk_reports stay linked by equipmentId.");
})().catch(error=>{console.error(error);process.exitCode=1;});
