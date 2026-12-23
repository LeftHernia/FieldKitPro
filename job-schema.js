(function(root){
"use strict";
var VERSION=1;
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
 if(!Array.isArray(database.jobs))database.jobs=[];
 if(database.dataSchemaVersion===undefined)database.dataSchemaVersion=VERSION;
 return database;
}
function validateReferences(database){
 if(!isRecord(database))throw new TypeError("FieldKit database must be an object");
 var jobs=Array.isArray(database.jobs)?database.jobs:[],units=Array.isArray(database.units)?database.units:[],calls=Array.isArray(database.calls)?database.calls:[],hvac=Array.isArray(database.hvacAudits)?database.hvacAudits:[],equipment=Array.isArray(database.equipmentAudits)?database.equipmentAudits:[];
 var byId=Object.create(null),unitIds=Object.create(null),callIds=Object.create(null),hvacIds=Object.create(null),equipmentIds=Object.create(null);
 units.forEach(function(x){if(x&&x.id!=null)unitIds[String(x.id)]=1});
 function index(records,target,label){records.forEach(function(x){if(x&&x.id!=null){var id=String(x.id);if(target[id])throw new Error("Duplicate "+label+" id: "+id);target[id]=x;}})}
 jobs.forEach(function(j){if(!isRecord(j)||typeof j.id!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(j.id))throw new Error("Backup job identity is invalid.");if(byId[j.id])throw new Error("Duplicate job id: "+j.id);byId[j.id]=j;if(j.unitId!=null&&j.unitId!==""&&!unitIds[String(j.unitId)])throw new Error("Job references a missing asset: "+j.id)});
 index(calls,callIds,"service call");index(hvac,hvacIds,"HVAC audit");index(equipment,equipmentIds,"equipment audit");
 function checkLinked(records,kind){records.forEach(function(r){if(!r||r.jobId==null||r.jobId==="")return;var j=byId[String(r.jobId)];if(!j)throw new Error("Record references a missing job: "+r.id);var rid=r.unitId!=null?r.unitId:r.unit;if(!j.unitId)throw new Error("Job record cannot link before an asset is selected: "+r.id);if(!rid)throw new Error("Job-linked record is missing its asset: "+r.id);if(String(j.unitId)!==String(rid))throw new Error("Job record asset mismatch: "+r.id);if(kind==="serviceCall"&&String(j.serviceCallId||"")!==String(r.id))throw new Error("Service-call job link is not reciprocal: "+r.id);if(kind!=="serviceCall"&&!(Array.isArray(j.inspectionRefs)?j.inspectionRefs:[]).some(function(ref){return ref&&ref.kind===kind&&ref.id===String(r.id)}))throw new Error("Inspection job link is not reciprocal: "+r.id)})}
 checkLinked(calls,"serviceCall");checkLinked(hvac,"hvac");checkLinked(equipment,"equipment");
 jobs.forEach(function(j){
  if(j.serviceCallId!=null&&j.serviceCallId!==""){var call=callIds[String(j.serviceCallId)];if(!call||call.jobId!==j.id)throw new Error("Job service-call reference is missing or inconsistent: "+j.id)}
  if(j.inspectionRefs!==undefined&&!Array.isArray(j.inspectionRefs))throw new Error("Job inspection references are invalid: "+j.id);
  (j.inspectionRefs||[]).forEach(function(ref){if(!isRecord(ref)||!["hvac","equipment"].includes(ref.kind)||typeof ref.id!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(ref.id))throw new Error("Job inspection reference is invalid: "+j.id);var record=(ref.kind==="hvac"?hvacIds:equipmentIds)[ref.id];if(!record||record.jobId!==j.id)throw new Error("Job inspection reference is missing or inconsistent: "+j.id)});
 });
 return database;
}
function validateAttachments(database,photos){
 var photoKeys=Object.create(null);(photos||[]).forEach(function(p){if(p&&typeof p.key==="string")photoKeys[p.key]=1});
 function validateList(refs,jobId){
  if(refs!==undefined&&!Array.isArray(refs))throw new Error("Job attachment references are invalid: "+jobId);
  var seen=Object.create(null);
  (refs||[]).forEach(function(ref){
   if(!isRecord(ref)||typeof ref.id!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(ref.id)||ref.store!=="i"||typeof ref.key!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(ref.key)||ref.key.indexOf("jobimg_"+jobId+"_")!==0||!["image/jpeg","image/png","image/webp"].includes(ref.mediaType)||!["nameplate","condition","reading","repair","other"].includes(ref.purpose)||typeof ref.capturedAt!=="string"||typeof ref.fileName!=="string"||!ref.fileName||ref.fileName.length>160||/[\u0000-\u001f\u007f]/.test(ref.fileName)||!Number.isInteger(ref.sizeBytes)||ref.sizeBytes<1||ref.sizeBytes>8*1024*1024)throw new Error("Job attachment reference is invalid: "+jobId);
   if(seen[ref.id]||seen[ref.key])throw new Error("Duplicate job attachment reference: "+jobId);
   seen[ref.id]=1;seen[ref.key]=1;
   if(!photoKeys[ref.key])throw new Error("Job attachment photo is missing from the backup: "+ref.key);
  });
 }
 (database.jobs||[]).forEach(function(j){
  validateList(j.attachmentRefs,j.id);
  if(j.report!==undefined&&j.report!==null&&!isRecord(j.report))throw new Error("Job report data is invalid: "+j.id);
  var report=j.report||{};
  if(report.snapshot!==undefined&&report.snapshot!==null&&!isRecord(report.snapshot))throw new Error("Job report snapshot is invalid: "+j.id);
  if(report.snapshot)validateList(report.snapshot.attachmentRefs,j.id);
  if(report.history!==undefined&&!Array.isArray(report.history))throw new Error("Job report history is invalid: "+j.id);
  (report.history||[]).forEach(function(h){if(!isRecord(h)||!isRecord(h.snapshot))throw new Error("Job report history snapshot is invalid: "+j.id);validateList(h.snapshot.attachmentRefs,j.id)});
 });
 return database;
}
var api={VERSION:VERSION,migrateDatabase:migrateDatabase,validateReferences:validateReferences,validateAttachments:validateAttachments};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.FieldKitJobSchema=api;
})(typeof globalThis!=="undefined"?globalThis:this);
