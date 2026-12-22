(function(root){
"use strict";
var VERSION=2;
var activeJobId="";
function isRecord(value){return value!==null&&typeof value==="object"&&!Array.isArray(value)}
function migrateJob(job){
 if(!isRecord(job))throw new TypeError("FieldKit job record must be an object");
 var version=job.schemaVersion===undefined?1:job.schemaVersion;
 if(!Number.isInteger(version)||version<1||version>VERSION)throw new Error("Unsupported FieldKit job schema version: "+version);
 ["readings","attachmentRefs","inspectionRefs","parts","labor","operatingRestrictions","followUp","statusHistory"].forEach(function(key){
  if(job[key]!==undefined&&!Array.isArray(job[key]))throw new TypeError("FieldKit job collection "+key+" must be an array");
  if(!Array.isArray(job[key]))job[key]=[];
 });
 if(job.report!==undefined&&!isRecord(job.report))throw new TypeError("FieldKit job report must be an object");
 if(!isRecord(job.report))job.report={generatedAt:null,snapshot:null};
 if(job.report.snapshot!==undefined&&job.report.snapshot!==null&&!isRecord(job.report.snapshot))throw new TypeError("FieldKit job report snapshot must be an object");
 if(job.report.generatedAt===undefined)job.report.generatedAt=null;
 if(job.report.snapshot===undefined)job.report.snapshot=null;
 if(job.report.revision===undefined)job.report.revision=job.report.snapshot?1:0;
 if(!Number.isInteger(job.report.revision)||job.report.revision<0)throw new TypeError("FieldKit job report revision is invalid");
 if(job.report.history!==undefined&&!Array.isArray(job.report.history))throw new TypeError("FieldKit job report history must be an array");
 if(!Array.isArray(job.report.history))job.report.history=[];
 if(job.report.correctionReason===undefined)job.report.correctionReason=null;
 if(job.report.status===undefined)job.report.status=job.report.snapshot?"finalized":"draft";
 job.schemaVersion=VERSION;
 return job;
}
function migrateDatabase(database){
 if(!isRecord(database))throw new TypeError("FieldKit database must be an object");
 ["units","calls","hvacAudits","equipmentAudits"].forEach(function(key){
  if(database[key]!==undefined&&!Array.isArray(database[key]))throw new TypeError("FieldKit database collection "+key+" must be an array");
 });
 if(database.jobs!==undefined&&!Array.isArray(database.jobs))throw new TypeError("FieldKit database collection jobs must be an array");
 if(database.dataSchemaVersion!==undefined&&(!Number.isInteger(database.dataSchemaVersion)||database.dataSchemaVersion<1||database.dataSchemaVersion>VERSION)){
  throw new Error("Unsupported FieldKit data schema version: "+database.dataSchemaVersion);
 }
 if(!Array.isArray(database.jobs))database.jobs=[];
 database.jobs.forEach(migrateJob);
 database.dataSchemaVersion=VERSION;
 return database;
}
function findJob(database,jobId){if(!isRecord(database)||!Array.isArray(database.jobs))throw new TypeError("FieldKit jobs collection is unavailable");var id=String(jobId||"");if(!id)throw new Error("A job ID is required");var job=database.jobs.filter(function(item){return isRecord(item)&&String(item.id)===id})[0];if(!job)throw new Error("The active job no longer exists");return job}
function setActiveJob(database,jobId){if(jobId==null||jobId===""){activeJobId="";return ""}var job=findJob(database,jobId),correctionOpen=job.report&&job.report.correctionReason&&!job.report.snapshot;if((job.status==="completed"||job.status==="cancelled")&&!correctionOpen)throw new Error("A completed or cancelled job cannot accept new records");activeJobId=String(job.id);return activeJobId}
function getActiveJobId(database){if(!activeJobId)return "";try{return findJob(database,activeJobId)?activeJobId:""}catch(e){activeJobId="";return ""}}
function clearActiveJob(){activeJobId="";return ""}
function linkServiceCall(database,jobId,callId){
 var job=findJob(database,jobId),id=String(callId||"");
 if(!job.unitId)throw new Error("Select a registered asset before linking a service call");
 if(!id)throw new Error("A service-call ID is required");
 if(job.serviceCallId&&String(job.serviceCallId)!==id)throw new Error("This job already has a linked service call");
 var previous=job.serviceCallId,previousUpdatedAt=job.updatedAt,previousRevision=job.revision;
 job.serviceCallId=id;job.updatedAt=new Date().toISOString();job.revision=(Number(job.revision)||0)+1;
 return{job:job,previous:previous,previousUpdatedAt:previousUpdatedAt,previousRevision:previousRevision};
}
function rollbackServiceCall(link){
 if(!link||!link.job)return;
 if(link.previous===undefined)delete link.job.serviceCallId;else link.job.serviceCallId=link.previous;
 if(link.previousUpdatedAt===undefined)delete link.job.updatedAt;else link.job.updatedAt=link.previousUpdatedAt;
 if(link.previousRevision===undefined)delete link.job.revision;else link.job.revision=link.previousRevision;
}
function linkInspection(database,jobId,ref){
 var job=findJob(database,jobId);
 if(!job.unitId)throw new Error("Select a registered asset before linking an inspection");
 if(!isRecord(ref)||["hvac","equipment"].indexOf(ref.kind)<0||!ref.id)throw new Error("A valid inspection reference is required");
 var previous=Array.isArray(job.inspectionRefs)?job.inspectionRefs.slice():[],previousUpdatedAt=job.updatedAt,previousRevision=job.revision;
 var exists=previous.some(function(item){return item&&item.kind===ref.kind&&String(item.id)===String(ref.id)});
 if(!exists){job.inspectionRefs=previous.concat([{kind:ref.kind,id:String(ref.id),checklistVersion:String(ref.checklistVersion||"")}]);job.updatedAt=new Date().toISOString();job.revision=(Number(job.revision)||0)+1}
 return{job:job,previous:previous,previousUpdatedAt:previousUpdatedAt,previousRevision:previousRevision,changed:!exists};
}
function rollbackInspection(link){
 if(!link||!link.job||!link.changed)return;
 link.job.inspectionRefs=link.previous;
 if(link.previousUpdatedAt===undefined)delete link.job.updatedAt;else link.job.updatedAt=link.previousUpdatedAt;
 if(link.previousRevision===undefined)delete link.job.revision;else link.job.revision=link.previousRevision;
}
var api={VERSION:VERSION,migrateDatabase:migrateDatabase,setActiveJob:setActiveJob,getActiveJobId:getActiveJobId,clearActiveJob:clearActiveJob,linkServiceCall:linkServiceCall,rollbackServiceCall:rollbackServiceCall,linkInspection:linkInspection,rollbackInspection:rollbackInspection};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.FieldKitJobSchema=api;
})(typeof globalThis!=="undefined"?globalThis:this);
