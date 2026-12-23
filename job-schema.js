(function(root){
"use strict";
var VERSION=1;
var activeJobId="";
function isRecord(value){return value!==null&&typeof value==="object"&&!Array.isArray(value)}
function migrateDatabase(database){
 if(!isRecord(database))throw new TypeError("FieldKit database must be an object");
 ["units","calls","hvacAudits","equipmentAudits"].forEach(function(key){
  if(database[key]!==undefined&&!Array.isArray(database[key]))throw new TypeError("FieldKit database collection "+key+" must be an array");
 });
 if(database.jobs!==undefined&&!Array.isArray(database.jobs))throw new TypeError("FieldKit database collection jobs must be an array");
 if(database.dataSchemaVersion!==undefined&&(!Number.isInteger(database.dataSchemaVersion)||database.dataSchemaVersion<1||database.dataSchemaVersion>VERSION)){
  throw new Error("Unsupported FieldKit data schema version: "+database.dataSchemaVersion);
 }
 validateJobLinks(database);
 if(!Array.isArray(database.jobs))database.jobs=[];
 if(database.dataSchemaVersion===undefined)database.dataSchemaVersion=VERSION;
 return database;
}
function findJob(database,jobId){if(!isRecord(database)||!Array.isArray(database.jobs))throw new TypeError("FieldKit jobs collection is unavailable");var id=String(jobId||"");if(!id)throw new Error("A job ID is required");var job=database.jobs.filter(function(item){return isRecord(item)&&String(item.id)===id})[0];if(!job)throw new Error("The active job no longer exists");return job}
function setActiveJob(database,jobId){if(jobId==null||jobId===""){activeJobId="";return ""}var job=findJob(database,jobId);if(job.status==="completed"||job.status==="cancelled")throw new Error("A completed or cancelled job cannot accept new records");activeJobId=String(job.id);return activeJobId}
function getActiveJobId(database){if(!activeJobId)return "";try{return findJob(database,activeJobId)?activeJobId:""}catch(e){activeJobId="";return ""}}
function clearActiveJob(){activeJobId="";return ""}
function linkServiceCall(database,jobId,callId){var job=findJob(database,jobId),id=String(callId||"");if(!id)throw new Error("A service-call ID is required");if(job.serviceCallId&&String(job.serviceCallId)!==id)throw new Error("This job already has a linked service call");var previous=job.serviceCallId;job.serviceCallId=id;return{job:job,previous:previous}}
function rollbackServiceCall(link){if(!link||!link.job)return;if(link.previous===undefined)delete link.job.serviceCallId;else link.job.serviceCallId=link.previous}
function linkInspection(database,jobId,ref){var job=findJob(database,jobId);if(!isRecord(ref)||["hvac","equipment"].indexOf(ref.kind)<0||!ref.id)throw new Error("A valid inspection reference is required");var previous=Array.isArray(job.inspectionRefs)?job.inspectionRefs.slice():[];var exists=previous.some(function(item){return item&&item.kind===ref.kind&&String(item.id)===String(ref.id)});if(!exists){job.inspectionRefs=previous.concat([{kind:ref.kind,id:String(ref.id),checklistVersion:String(ref.checklistVersion||"")}])}return{job:job,previous:job.inspectionRefs===previous?previous:previous}}
function rollbackInspection(link){if(!link||!link.job)return;link.job.inspectionRefs=link.previous}
function assetId(record){return String((record&&(record.unitId||record.unit))||"")}
function validateJobLinks(db){
 if(!isRecord(db))throw new TypeError("FieldKit database must be an object");
 var jobs=db.jobs===undefined?[]:db.jobs;
 if(!Array.isArray(jobs))throw new TypeError("FieldKit database collection jobs must be an array");
 var byId=Object.create(null);
 jobs.forEach(function(job){
  if(!isRecord(job)||!job.id)throw new Error("Job ID is required");
  var id=String(job.id);if(byId[id])throw new Error("Duplicate job ID: "+id);byId[id]=job;
 });
 function records(key){
  var list=db[key]===undefined?[]:db[key];
  if(!Array.isArray(list))throw new TypeError("FieldKit database collection "+key+" must be an array");
  return list;
 }
 var calls=records("calls"), audits={hvac:records("hvacAudits"),equipment:records("equipmentAudits")};
 function check(record,job,kind){
  if(!record||String(record.jobId||"")!==String(job.id))throw new Error("Inconsistent "+kind+" job link");
  if(!assetId(job)||!assetId(record)||assetId(job)!==assetId(record))throw new Error("Inconsistent "+kind+" asset link");
 }
 function lookup(list,id){return list.filter(function(x){return x&&String(x.id)===String(id)})}
 jobs.forEach(function(job){
  var seen=Object.create(null);
  function checkRef(list,id,kind){
   if(!id)throw new Error("Missing "+kind+" ID");
   var key=kind+":"+String(id);if(seen[key])throw new Error("Duplicate "+kind+" reference");seen[key]=true;
   var found=lookup(list,id);if(found.length!==1)throw new Error("Missing or duplicate "+kind+" record");
   check(found[0],job,kind);
   if(kind==="PM"&&found[0].type!=="PM")throw new Error("PM reference must identify a PM visit");
  }
  if(job.serviceCallId)checkRef(calls,job.serviceCallId,"service call");
  if(job.pmCallIds!==undefined&&!Array.isArray(job.pmCallIds))throw new Error("PM links must be an array");
  (job.pmCallIds||[]).forEach(function(id){checkRef(calls,id,"PM")});
  if(job.inspectionRefs!==undefined&&!Array.isArray(job.inspectionRefs))throw new Error("Inspection links must be an array");
  (job.inspectionRefs||[]).forEach(function(ref){
   if(!isRecord(ref)||!audits[ref.kind])throw new Error("Invalid inspection reference");
   checkRef(audits[ref.kind],ref.id,ref.kind);
  });
 });
 function checkBack(list,kind){
  list.forEach(function(record){
   if(!record||!record.jobId)return;
   var job=byId[String(record.jobId)];if(!job)throw new Error("Missing job for "+kind);
   check(record,job,kind);
   var id=String(record.id||"");if(!id)throw new Error("Missing "+kind+" ID");
   var linked=kind==="service call"?(record.type==="PM"?(String(job.serviceCallId||"")===id||(job.pmCallIds||[]).some(function(x){return String(x)===id})):String(job.serviceCallId||"")===id):
    (job.inspectionRefs||[]).some(function(x){return x&&x.kind===kind&&String(x.id)===id});
   if(!linked)throw new Error("Missing reciprocal "+kind+" link");
  });
 }
 checkBack(calls,"service call");checkBack(audits.hvac,"hvac");checkBack(audits.equipment,"equipment");
 return true;
}
var api={VERSION:VERSION,validateJobLinks:validateJobLinks,migrateDatabase:migrateDatabase,setActiveJob:setActiveJob,getActiveJobId:getActiveJobId,clearActiveJob:clearActiveJob,linkServiceCall:linkServiceCall,rollbackServiceCall:rollbackServiceCall,linkInspection:linkInspection,rollbackInspection:rollbackInspection};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.FieldKitJobSchema=api;
})(typeof globalThis!=="undefined"?globalThis:this);
