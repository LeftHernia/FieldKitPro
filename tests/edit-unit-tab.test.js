"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("async function editUnit(id){");
const end=html.indexOf("\nfunction cancelEdit()",start);
assert(start>=0&&end>start,"production editUnit() exists");
const source=html.slice(start,end);

(async()=>{
 const record={id:"asset_saved_1",site:"Kitchen 4",brand:"Hoshizaki",model:"DCM-60KE",serial:"H10829B",notes:"Legacy additional info",technicianNotes:"Technician verified compressor",additionalInformation:"Saved additional info",type:"Fryer (gas)",rawOcr:"plate transcript",ocrStatus:"verified"};
 const fields={};
 const makeField=()=>({value:"",textContent:"",innerHTML:"",style:{},classList:{remove(){},add(){}},scrollIntoView(){this.scrolled=true;}});
 const sandbox={
  tab:"home",EDIT_ID:"",LAST_SAVED_ASSET_ID:"old-id",FULL:"",IMG:"",PEND:false,rawOcr:"",OCR_STATUS:"",
  unit:id=>id===record.id?record:null,iget:async()=>null,thumb:()=>"preview",
  unitAdditionalInformation:u=>u.additionalInformation??u.otherNotes??u.notes??"",
  updateElectricalSummary(){},view(){this.viewCount=(this.viewCount||0)+1;fields.f_site=fields.f_site||makeField();},
  $:id=>fields[id]||null,window:{},CHK:{"Fryer (gas)":true},OTH:"Other",String,Promise
 };
 ["f_site","f_brand","f_model","f_serial","f_notes","f_technicianNotes","f_type","f_ctype","editBanner","addUnitBtn","cancelEditBtn","startUnitReportBtn","sc"].forEach(k=>fields[k]=makeField());
 sandbox.view=function(){sandbox.viewCount=(sandbox.viewCount||0)+1;};
 vm.runInNewContext(source,sandbox,{filename:"index.html editUnit"});
 await sandbox.editUnit(record.id);
 assert.equal(sandbox.tab,"units","Edit switches from Dashboard/home to Asset tab");
 assert.equal(sandbox.EDIT_ID,record.id,"Edit binds the saved record id");
 assert.equal(fields.f_site.value,record.site,"Asset form is hydrated after tab mounting");
 assert.equal(fields.f_brand.value,record.brand);
 assert.equal(fields.f_model.value,record.model);
 assert.equal(fields.f_serial.value,record.serial);
 assert.equal(fields.f_notes.value,"Saved additional info");
 assert.equal(fields.f_technicianNotes.value,record.technicianNotes);
 assert.equal(fields.addUnitBtn.textContent,"Update equipment record","save action label changes to Update equipment record");
 assert.equal(fields.f_site.scrolled,true,"Asset form scrolls into view");
 assert.equal(sandbox.viewCount,1,"Asset tab is mounted before hydration");
 console.log("editUnit regression passed: Asset tab opens, form hydrates, record id and Update label are correct.");
})().catch(error=>{console.error(error);process.exitCode=1;});
