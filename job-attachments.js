(function(root){
"use strict";
var ORPHAN_KEY="fkp_job_attachment_orphans",MAX_BYTES=8*1024*1024;
function findJob(db,id){return (db.jobs||[]).filter(function(j){return j&&j.id===id})[0]||null}
function safeFileName(value){return String(value||"evidence").replace(/[\u0000-\u001f\u007f/\\]/g,"_").slice(0,160)||"evidence"}
function isReferenced(db,key){
 return (db.jobs||[]).some(function(j){
  if((Array.isArray(j.attachmentRefs)?j.attachmentRefs:[]).some(function(r){return r&&r.key===key}))return true;
  var report=j.report||{},snapshotRefs=report.snapshot&&Array.isArray(report.snapshot.attachmentRefs)?report.snapshot.attachmentRefs:[];
  if(snapshotRefs.some(function(r){return r&&r.key===key}))return true;
  return (Array.isArray(report.history)?report.history:[]).some(function(h){return h&&h.snapshot&&(Array.isArray(h.snapshot.attachmentRefs)?h.snapshot.attachmentRefs:[]).some(function(r){return r&&r.key===key})});
 });
}
function readDataUrl(file){
 return new Promise(function(resolve,reject){
  if(!root.FileReader){reject(new Error("Photo reader is unavailable in this browser."));return}
  var reader=new root.FileReader();reader.onload=function(){resolve(reader.result)};reader.onerror=function(){reject(reader.error||new Error("Could not read the selected photo."))};reader.onabort=function(){reject(new Error("Photo reading was cancelled."))};reader.readAsDataURL(file);
 });
}
function listOrphans(){try{var v=JSON.parse(root.localStorage.getItem(ORPHAN_KEY)||"[]");return Array.isArray(v)?v.filter(function(k){return typeof k==="string"&&/^jobimg_[A-Za-z0-9_-]{1,160}$/.test(k)}):[]}catch(e){return[]}}
function saveOrphans(items){try{root.localStorage.setItem(ORPHAN_KEY,JSON.stringify(items));return true}catch(e){return false}}
function markOrphan(key){var items=listOrphans();if(items.indexOf(key)<0)items.push(key);saveOrphans(items)}
function stagingKey(key){return "fkp_job_attachment_staging_"+key}
function markStaging(key){try{var marker=String(Date.now());root.localStorage.setItem(stagingKey(key),marker);return root.localStorage.getItem(stagingKey(key))===marker}catch(e){return false}}
function isStaging(key){try{return root.localStorage.getItem(stagingKey(key))!==null}catch(e){return true}}
function clearStaging(key){try{root.localStorage.removeItem(stagingKey(key))}catch(e){}}
async function removeStaged(key){try{if(typeof root.idel!=="function")throw new Error("Photo delete function unavailable.");await root.idel(key);return true}catch(e){markOrphan(key);return false}}
async function add(db,jobId,file,purpose,attachmentId,now,saveFn,readFn){
 var j=findJob(db,jobId);if(!j)throw new Error("Job not found.");
 if(["completed","cancelled"].indexOf(j.status)>=0)throw new Error("Closed jobs are read-only.");
 if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Use a JPEG, PNG or WebP photo. Convert HEIC/HEIF to JPEG before attaching.");
 if(!Number.isFinite(file.size)||file.size<=0||file.size>MAX_BYTES)throw new Error("Photo must be larger than zero and no more than 8 MiB.");
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(jobId)||!/^[A-Za-z0-9_-]{1,80}$/.test(attachmentId))throw new Error("Attachment identity is invalid.");
 if(["nameplate","condition","reading","repair","other"].indexOf(purpose)<0)throw new Error("Select a valid attachment purpose.");
 if(typeof root.iput!=="function"||typeof root.iget!=="function"||typeof saveFn!=="function")throw new Error("Local attachment storage is unavailable.");
 var key="jobimg_"+jobId+"_"+attachmentId;if(key.length>80)throw new Error("Attachment key exceeds the backup identity limit.");if(isReferenced(db,key))throw new Error("This attachment identity is already in use.");
 var data=await (readFn?readFn(file):readDataUrl(file)),prefix="data:"+file.type+";base64,";
 if(typeof data!=="string"||data.length>12*1024*1024||data.indexOf(prefix)!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data.slice(prefix.length)))throw new Error("The selected photo could not be prepared safely.");
 if(!markStaging(key))throw new Error("Could not reserve this attachment safely in local storage. Check available browser storage and retry.");
 var staged=false;
 try{
  await root.iput(key,data);staged=true;
  var verified=await root.iget(key);
  if(verified!==data)throw new Error("The staged photo could not be verified after writing.");
  var old=j,index=db.jobs.indexOf(j);if(index<0||findJob(db,jobId)!==j)throw new Error("The job changed while the photo was being prepared. Retry the attachment.");var next=JSON.parse(JSON.stringify(j));
  next.attachmentRefs=Array.isArray(next.attachmentRefs)?next.attachmentRefs:[];
  var ref={id:attachmentId,store:"i",key:key,mediaType:file.type,capturedAt:now,purpose:purpose,fileName:safeFileName(file.name),sizeBytes:file.size};
  next.attachmentRefs.push(ref);next.updatedAt=now;next.revision=(Number(j.revision)||0)+1;
  if(next.report&&next.report.snapshot)next.report.current=false;
  db.jobs[index]=next;
  var saved=false;try{saved=saveFn()===true}catch(e){saved=false}
  if(!saved){db.jobs[index]=old;var cleaned=await removeStaged(key);staged=false;throw new Error(cleaned?"Job save failed; the staged photo was safely removed.":"Job save failed; photo cleanup is pending for key "+key+".")}
  return ref;
 }catch(error){
  if(staged)await removeStaged(key);
  throw error;
 }finally{clearStaging(key)}
}
async function cleanupOrphans(db){
 var pending=listOrphans(),remaining=[],removed=0,retained=0,seen=Object.create(null),scanComplete=false;
 for(var i=0;i<pending.length;i++){
  var key=pending[i];seen[key]=1;
  if(isStaging(key)){retained++;remaining.push(key);continue}
  if(isReferenced(db,key)){retained++;continue}
  try{if(typeof root.idel!=="function")throw new Error("Photo delete function unavailable.");await root.idel(key);removed++}catch(e){remaining.push(key)}
 }
 if(typeof root.iall==="function"){
  try{
   var photos=await root.iall();scanComplete=true;
   for(var n=0;n<photos.length;n++){
    var photoKey=photos[n]&&String(photos[n].key||"");
    if(!/^jobimg_[A-Za-z0-9_-]{1,160}$/.test(photoKey)||seen[photoKey])continue;
    seen[photoKey]=1;
    if(isStaging(photoKey))continue;
    if(isReferenced(db,photoKey))continue;
    try{if(typeof root.idel!=="function")throw new Error("Photo delete function unavailable.");await root.idel(photoKey);removed++}catch(e){remaining.push(photoKey)}
   }
  }catch(e){scanComplete=false}
 }
 saveOrphans(remaining);return{removed:removed,retained:retained,pending:remaining.length,scanComplete:scanComplete};
}
root.FieldKitJobAttachments={add:add,get:function(key){return typeof root.iget==="function"?root.iget(key):Promise.reject(new Error("Photo storage unavailable."))},listOrphans:listOrphans,cleanupOrphans:cleanupOrphans};
if(typeof module!=="undefined"&&module.exports)module.exports=root.FieldKitJobAttachments;
})(typeof globalThis!=="undefined"?globalThis:this);
