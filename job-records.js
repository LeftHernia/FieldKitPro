(function(root){
"use strict";
var ACTIVE_KEY="fkp_active_job",activeJobId=null;try{activeJobId=localStorage.getItem(ACTIVE_KEY)||null}catch(e){}
function isRecord(v){return v!==null&&typeof v==="object"&&!Array.isArray(v)}
function findJob(db,id){return (db.jobs||[]).filter(function(j){return j&&j.id===id})[0]||null}
function linkRecord(db,record,kind,jobId,now){
 if(!jobId)return function(){};
 if(!isRecord(db)||!Array.isArray(db.jobs)||!isRecord(record))throw new Error("Job record context is unavailable.");
 var job=findJob(db,jobId);
 if(!job)throw new Error("The active job no longer exists. Select the job again.");
 if(["serviceCall","hvac","equipment"].indexOf(kind)<0)throw new Error("Unsupported job record type.");
 if(typeof record.id!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(record.id))throw new Error("The linked record has an invalid identifier.");
 if(["completed","cancelled"].indexOf(job.status)>=0)throw new Error("This job is closed and cannot accept new records.");
 var unitId=record.unitId!=null?record.unitId:record.unit;
 if(!job.unitId)throw new Error("Link the draft job to its asset before saving service records.");
 if(!unitId)throw new Error("The linked record must identify its asset.");
 if(String(job.unitId)!==String(unitId))throw new Error("The selected asset does not match the active job.");
 var oldJobId=record.jobId,hadJobId=Object.prototype.hasOwnProperty.call(record,"jobId");
 var oldServiceCallId=job.serviceCallId,hadServiceCallId=Object.prototype.hasOwnProperty.call(job,"serviceCallId");
 var oldRefs=job.inspectionRefs,hadRefs=Object.prototype.hasOwnProperty.call(job,"inspectionRefs");
 var oldUpdatedAt=job.updatedAt,hadUpdatedAt=Object.prototype.hasOwnProperty.call(job,"updatedAt"),oldRevision=job.revision,hadRevision=Object.prototype.hasOwnProperty.call(job,"revision"),oldReport=job.report,hadReport=Object.prototype.hasOwnProperty.call(job,"report");
 if(oldJobId&&oldJobId!==jobId)throw new Error("This record is already linked to another job.");
 if(kind==="serviceCall"){
  if(job.serviceCallId&&job.serviceCallId!==record.id)throw new Error("This job already has a linked service call.");
  record.jobId=jobId;job.serviceCallId=record.id;
 }else{
  if(kind!=="hvac"&&kind!=="equipment")throw new Error("Unsupported job record type.");
  job.inspectionRefs=Array.isArray(job.inspectionRefs)?job.inspectionRefs.slice():[];
  if(job.inspectionRefs.some(function(x){return x&&x.kind===kind&&x.id===record.id;}))throw new Error("This inspection is already linked to the job.");
  record.jobId=jobId;
  job.inspectionRefs.push({kind:kind,id:record.id,checklistVersion:record.checklistVersion||record.version||"1.0.0"});
 }
 job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;if(job.report&&job.report.snapshot)job.report=Object.assign({},job.report,{current:false});
 return function(){
  if(hadJobId)record.jobId=oldJobId;else delete record.jobId;
  if(hadServiceCallId)job.serviceCallId=oldServiceCallId;else delete job.serviceCallId;
  if(hadRefs)job.inspectionRefs=oldRefs;else delete job.inspectionRefs;
  if(hadUpdatedAt)job.updatedAt=oldUpdatedAt;else delete job.updatedAt;if(hadRevision)job.revision=oldRevision;else delete job.revision;if(hadReport)job.report=oldReport;else delete job.report;
 };
}
function getActiveJobId(){return activeJobId}
function setActiveJob(id,db){
 if(id==null||id===""){activeJobId=null;return null}
 if(!findJob(db,id))throw new Error("Cannot activate a job that does not exist.");
 activeJobId=id;try{localStorage.setItem(ACTIVE_KEY,id)}catch(e){}return id;
}
function clearActiveJob(){activeJobId=null;try{localStorage.removeItem(ACTIVE_KEY)}catch(e){}}
function restoreActiveJob(db){if(!activeJobId)return null;var j=findJob(db,activeJobId);if(!j||["completed","cancelled"].indexOf(j.status)>=0){clearActiveJob();return null}return activeJobId}
root.FieldKitJobContext={getActiveJobId:getActiveJobId,setActiveJob:setActiveJob,clearActiveJob:clearActiveJob,restoreActiveJob:restoreActiveJob};
root.FieldKitJobRecords={linkRecord:linkRecord};
if(typeof module!=="undefined"&&module.exports)module.exports=root.FieldKitJobRecords;
})(typeof globalThis!=="undefined"?globalThis:this);
