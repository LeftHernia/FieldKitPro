"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const Schema=require("../job-schema.js");

function freshJob(id,status){
 return {id:id,status:status||"in_progress",unitId:"u1",complaint:{reported:"No cooling"},diagnosis:"",workPerformed:"",revision:1,inspectionRefs:[],serviceCallId:null};
}
const db={units:[{id:"u1"}],calls:[],hvacAudits:[],equipmentAudits:[],jobs:[freshJob("job_1")]};
assert.equal(Schema.setActiveJob(db,"job_1"),"job_1");
assert.equal(Schema.getActiveJobId(db),"job_1");
const callLink=Schema.linkServiceCall(db,"job_1","call_1");
assert.equal(db.jobs[0].serviceCallId,"call_1");
assert.equal(db.jobs[0].revision,2,"service-call linking increments the job revision");
assert.throws(()=>Schema.linkServiceCall(db,"job_1","call_2"),/already has a linked service call/);
Schema.rollbackServiceCall(callLink);
assert.equal(db.jobs[0].serviceCallId,null,"failed service-call save restores the prior job link");
assert.equal(db.jobs[0].revision,1,"failed service-call save restores the prior job revision");
const inspectionLink=Schema.linkInspection(db,"job_1",{kind:"hvac",id:"hva_1",checklistVersion:"1.0.0"});
assert.deepEqual(db.jobs[0].inspectionRefs,[{kind:"hvac",id:"hva_1",checklistVersion:"1.0.0"}]);
assert.equal(db.jobs[0].revision,2,"inspection linking increments the job revision");
Schema.rollbackInspection(inspectionLink);
assert.deepEqual(db.jobs[0].inspectionRefs,[],"failed audit save restores the prior inspection references");
assert.equal(db.jobs[0].revision,1,"failed audit save restores the prior job revision");
assert.throws(()=>Schema.linkInspection(db,"job_1",{kind:"other",id:"x"}),/valid inspection reference/);
assert.throws(()=>Schema.setActiveJob(db,"missing"),/no longer exists/);
db.jobs.push(freshJob("job_done","completed"));
assert.throws(()=>Schema.setActiveJob(db,"job_done"),/completed or cancelled/);
Schema.clearActiveJob();
assert.equal(Schema.getActiveJobId(db),"");

function runAuditModule(modulePath,kind,typeField,typeValue,siteField,techField,dateField){
 const module=require(modulePath);
 const fields={};
 fields[typeField]={value:typeValue};
 fields[siteField]={value:"Plant room"};
 fields[techField]={value:"Field technician"};
 fields[dateField]={value:"2026-12-22"};
 const target={innerHTML:""};
 fields[kind==="hvac"?"hva-checklist":"eka-checklist"]=target;
 global.document={getElementById:id=>fields[id]||null,querySelector:()=>null};
 global.DB={units:[{id:"u1"}],calls:[],hvacAudits:[],equipmentAudits:[],jobs:[freshJob("job_audit")]};
 global.FieldKitJobSchema=Schema;
 global.save=()=>true;
 global.view=()=>{};
 global.alert=()=>{};
 Schema.setActiveJob(global.DB,"job_audit");
 module.build();
 assert.equal(module.save(),true,kind+" audit saves with an active job");
 const collection=kind==="hvac"?global.DB.hvacAudits:global.DB.equipmentAudits;
 assert.equal(collection.length,1);
 assert.equal(collection[0].jobId,"job_audit");
 assert.equal(global.DB.jobs[0].inspectionRefs.length,1);
 assert.equal(global.DB.jobs[0].inspectionRefs[0].kind,kind);
 assert.equal(global.DB.jobs[0].inspectionRefs[0].id,collection[0].id);
 assert.equal(global.DB.jobs[0].revision,2,kind+" audit increments the job revision");

 global.DB={units:[{id:"u1"}],calls:[],hvacAudits:[],equipmentAudits:[],jobs:[freshJob("job_audit")]};
 Schema.setActiveJob(global.DB,"job_audit");
 global.save=()=>false;
 module.build();
 assert.equal(module.save(),false,kind+" audit reports a failed save");
 assert.equal(kind==="hvac"?global.DB.hvacAudits.length:global.DB.equipmentAudits.length,0);
 assert.deepEqual(global.DB.jobs[0].inspectionRefs,[],"failed "+kind+" save rolls back the job reference");
 assert.equal(global.DB.jobs[0].revision,1,"failed "+kind+" save rolls back the job revision");
 Schema.clearActiveJob();
 global.DB={units:[{id:"u1"}],calls:[],hvacAudits:[],equipmentAudits:[],jobs:[freshJob("job_audit")]};
 global.save=()=>true;
 module.build();
 assert.equal(module.save(),true,kind+" legacy save remains supported");
 const legacy=kind==="hvac"?global.DB.hvacAudits[0]:global.DB.equipmentAudits[0];
 assert.equal(Object.prototype.hasOwnProperty.call(legacy,"jobId"),false,"legacy audit remains unlinked outside a job");
 assert.deepEqual(global.DB.jobs[0].inspectionRefs,[]);
}
runAuditModule("../hvac-audit.js","hvac","hva-type","rtu","hva-site","hva-tech","hva-date");
runAuditModule("../equipment-audit.js","equipment","eka-type",require("../equipment-audit.js").getFamilies()[0].id,"eka-site","eka-tech","eka-date");

const index=fs.readFileSync("index.html","utf8");
assert.match(index,/call\.jobId=activeJobId/,"job-created service calls carry the stable job ID");
assert.match(index,/linkServiceCall\(DB,activeJobId,call\.id\)/,"service calls update the canonical job link");
assert.match(index,/rollbackServiceCall\(jobLink\)/,"failed service-call saves roll back the job link");
const callStart=index.indexOf("function addCall(){");
const callEnd=index.indexOf("\nfunction delCall(",callStart);
assert.ok(callStart>=0&&callEnd>callStart,"service-call action can be isolated for a behavior test");
const callSource=index.slice(callStart,callEnd)+"\nthis.addCall=addCall;";
function runServiceCallSave(saveResult){
 const callDb={units:[{id:"u1"}],calls:[],jobs:[freshJob("job_call")]};
 Schema.setActiveJob(callDb,"job_call");
 const values={cc:{value:"No cooling"},cf:{value:"Box temperature high"},cw:{value:"Inspected unit"},cp:{value:"None"},cu:{value:"u1"},cd:{value:"2026-12-22"}};
 const context={window:{FieldKitJobSchema:Schema},DB:callDb,$:id=>values[id],uid:()=>"call_ui",save:()=>saveResult,view:()=>{},alert:()=>{},LOGD:""};
 require("node:vm").runInNewContext(callSource,context);
 context.addCall();
 if(saveResult){
  assert.equal(callDb.calls.length,1,"service call saves");
  assert.equal(callDb.calls[0].jobId,"job_call");
  assert.equal(callDb.jobs[0].serviceCallId,"call_ui");
  assert.equal(callDb.jobs[0].diagnosis,"Box temperature high");
  assert.equal(callDb.jobs[0].workPerformed,"Inspected unit");
  assert.equal(callDb.jobs[0].complaint.reported,"No cooling");
  assert.equal(callDb.jobs[0].revision,2,"service-call save increments the job revision once");
 }else{
  assert.equal(callDb.calls.length,0,"failed service-call save is rolled back");
  assert.equal(callDb.jobs[0].serviceCallId,null,"failed service-call save rolls back the job link");
  assert.equal(callDb.jobs[0].diagnosis,"","failed service-call save rolls back diagnosis changes");
  assert.equal(callDb.jobs[0].workPerformed,"","failed service-call save rolls back work changes");
  assert.equal(callDb.jobs[0].revision,1,"failed service-call save restores the prior revision");
 }
 Schema.clearActiveJob();
}
runServiceCallSave(true);
runServiceCallSave(false);
const deleteStart=index.indexOf("function delCall(");
const deleteEnd=index.indexOf("\nfunction repTxt(",deleteStart);
assert.ok(deleteStart>=0&&deleteEnd>deleteStart,"service-call delete action can be isolated");
const deleteSource=index.slice(deleteStart,deleteEnd)+"\nthis.delCall=delCall;";
function runServiceCallDelete(saveResult){
 const callDb={units:[{id:"u1"}],calls:[{id:"call_delete",unit:"u1",jobId:"job_delete"}],jobs:[Object.assign(freshJob("job_delete"),{serviceCallId:"call_delete"})]};
 const context={DB:callDb,confirm:()=>true,save:()=>saveResult,view:()=>{},alert:()=>{}};
 require("node:vm").runInNewContext(deleteSource,context);
 context.delCall("call_delete");
 if(saveResult){
  assert.equal(callDb.calls.length,0,"linked service call is deleted");
  assert.equal(callDb.jobs[0].serviceCallId,null,"deleting a service call clears its canonical job link");
  assert.equal(callDb.jobs[0].revision,2,"deleting a linked call increments the job revision");
 }else{
  assert.equal(callDb.calls.length,1,"failed service-call delete restores the call");
  assert.equal(callDb.jobs[0].serviceCallId,"call_delete","failed delete restores the canonical job link");
  assert.equal(callDb.jobs[0].revision,1,"failed delete restores the prior job revision");
 }
}
runServiceCallDelete(true);
runServiceCallDelete(false);
const closedDb={units:[{id:"u1"}],calls:[{id:"call_closed",unit:"u1",jobId:"job_closed"}],jobs:[Object.assign(freshJob("job_closed","completed"),{serviceCallId:"call_closed"})]};
let closedMessage="";
const closedContext={DB:closedDb,confirm:()=>true,save:()=>true,view:()=>{},alert:m=>{closedMessage=m}};
require("node:vm").runInNewContext(deleteSource,closedContext);
closedContext.delCall("call_closed");
assert.equal(closedDb.calls.length,1,"closed job service call is retained");
assert.equal(closedDb.jobs[0].serviceCallId,"call_closed");
assert.match(closedMessage,/reopen the job or start a corrected report revision/);
const correctionDb={units:[{id:"u1"}],calls:[{id:"call_correction",unit:"u1",jobId:"job_correction"}],jobs:[Object.assign(freshJob("job_correction","completed"),{serviceCallId:"call_correction",report:{snapshot:null,correctionReason:"Correct a service-call entry",history:[]}})]};
const correctionContext={DB:correctionDb,confirm:()=>true,save:()=>true,view:()=>{},alert:()=>{}};
require("node:vm").runInNewContext(deleteSource,correctionContext);
correctionContext.delCall("call_correction");
assert.equal(correctionDb.calls.length,0,"explicit report correction permits linked call removal");
assert.equal(correctionDb.jobs[0].serviceCallId,null);
assert.equal(correctionDb.jobs[0].revision,2);

console.log("Technician job-link tests passed: active context, service-call link safety, HVAC/equipment audit links, rollback and legacy compatibility.");
