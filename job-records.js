(function(root){
"use strict";
var ACTIVE_KEY="fkp_active_job",activeJobId=null;try{activeJobId=localStorage.getItem(ACTIVE_KEY)||null}catch(e){}
function isRecord(v){return v!==null&&typeof v==="object"&&!Array.isArray(v)}
function findJob(db,id){return (db.jobs||[]).filter(function(j){return j&&j.id===id})[0]||null}
function linkRecord(db,record,kind,jobId){
 if(!jobId)return function(){};
 if(!isRecord(db)||!Array.isArray(db.jobs)||!isRecord(record)||!record.id)throw new Error("Job record context is unavailable.");
 if(["serviceCall","hvac","equipment"].indexOf(kind)<0)throw new Error("Unsupported job record type.");
 var job=findJob(db,jobId);
 if(!job)throw new Error("The active job no longer exists. Select the job again.");
 if(["completed","cancelled"].indexOf(job.status)>=0)throw new Error("This job is closed and cannot accept new records.");
 var asset=String(job.unitId||job.unit||""),recordAsset=String(record.unitId||record.unit||"");
 if(!asset||!recordAsset)throw new Error("Link the draft job to its asset before saving service records.");
 if(asset!==recordAsset)throw new Error("The selected asset does not match the active job.");
 if(record.jobId&&String(record.jobId)!==String(jobId))throw new Error("This record is already linked to another job.");
 var props=["serviceCallId","pmCallIds","inspectionRefs"],previous={};
 props.forEach(function(k){previous[k]={present:Object.prototype.hasOwnProperty.call(job,k),value:job[k]};});
 var hadJobId=Object.prototype.hasOwnProperty.call(record,"jobId"),oldJobId=record.jobId;
 if(kind==="serviceCall"&&record.type==="PM"){
  if(job.pmCallIds!==undefined&&!Array.isArray(job.pmCallIds))throw new Error("Invalid PM links.");
  var ids=job.pmCallIds||[];
  if(String(job.serviceCallId||"")===String(record.id)||ids.some(function(x){return String(x)===String(record.id)}))throw new Error("This PM visit is already linked.");
  job.pmCallIds=ids.concat([String(record.id)]);
 }else if(kind==="serviceCall"){
  if(job.serviceCallId&&String(job.serviceCallId)!==String(record.id))throw new Error("This job already has a linked service call.");
  job.serviceCallId=String(record.id);
 }else{
  if(job.inspectionRefs!==undefined&&!Array.isArray(job.inspectionRefs))throw new Error("Invalid inspection links.");
  var refs=job.inspectionRefs||[];
  if(refs.some(function(x){return x&&x.kind===kind&&String(x.id)===String(record.id)}))throw new Error("This inspection is already linked to the job.");
  job.inspectionRefs=refs.concat([{kind:kind,id:String(record.id),checklistVersion:record.checklistVersion||record.version||""}]);
 }
 record.jobId=jobId;
 return function(){
  if(hadJobId)record.jobId=oldJobId;else delete record.jobId;
  props.forEach(function(k){if(previous[k].present)job[k]=previous[k].value;else delete job[k]});
 };
}
function getActiveJobId(){return activeJobId}
function setActiveJob(id,db){
 if(id==null||id===""){clearActiveJob();return null}
 var job=findJob(db,id);if(!job)throw new Error("Cannot activate a job that does not exist.");
 if(["completed","cancelled"].indexOf(job.status)>=0)throw new Error("Cannot activate a closed job.");
 localStorage.setItem(ACTIVE_KEY,id);activeJobId=id;return id;
}
function clearActiveJob(){localStorage.removeItem(ACTIVE_KEY);activeJobId=null;}
function restoreActiveJob(db){if(!activeJobId)return null;var j=findJob(db,activeJobId);if(!j||["completed","cancelled"].indexOf(j.status)>=0){clearActiveJob();return null}return activeJobId}
root.FieldKitJobContext={getActiveJobId:getActiveJobId,setActiveJob:setActiveJob,clearActiveJob:clearActiveJob,restoreActiveJob:restoreActiveJob};
root.FieldKitJobRecords={linkRecord:linkRecord};
if(typeof module!=="undefined"&&module.exports)module.exports=root.FieldKitJobRecords;
})(typeof globalThis!=="undefined"?globalThis:this);
