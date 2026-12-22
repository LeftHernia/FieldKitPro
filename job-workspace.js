(function(root){
"use strict";
var STATUSES=["draft","in_progress","on_hold","completed","cancelled"];
function record(v){return v!==null&&typeof v==="object"&&!Array.isArray(v)}
function job(db,id){return (db.jobs||[]).filter(function(x){return x&&x.id===id})[0]||null}
function asset(db,id){return (db.units||[]).filter(function(x){return String(x.id)===String(id)})[0]||null}
function snapshot(u){return u?{brand:u.brand||u.manufacturer||u.mfr||"",model:u.model||"",serial:u.serial||"",equipmentType:u.type||u.equipmentType||""}:null}
function create(db,input,id,now){
 if(!record(db)||!Array.isArray(db.jobs))throw new Error("Job storage is unavailable.");
 input=input||{};if(typeof id!=="string"||!/^job_[A-Za-z0-9_-]{1,80}$/.test(id))throw new Error("A valid unique job ID is required.");
 if(job(db,id))throw new Error("This job ID already exists.");
 var unitId=input.unitId?String(input.unitId):null,u=unitId?asset(db,unitId):null;
 if(unitId&&!u)throw new Error("Select an asset that exists in this device's register.");
 var reported=String(input.complaint||"").trim();
 if(!unitId&&!reported)throw new Error("Select an asset or enter the customer-reported complaint before creating a job.");
 var site=String(input.siteSnapshot|| (u&&(u.site||u.name)) ||"").trim();
 return {id:id,schemaVersion:1,status:"draft",createdAt:now,updatedAt:now,revision:1,unitId:unitId,siteSnapshot:site,assetSnapshot:snapshot(u),complaint:{reported:reported,reportedAt:reported?now:null,source:"customer"},initialCondition:"",readings:[],attachmentRefs:[],diagnosis:"",workPerformed:"",parts:[],labor:[],operatingRestrictions:[],followUp:[],serviceCallId:null,inspectionRefs:[],statusHistory:[{from:null,to:"draft",at:now,reason:"Job created"}],report:{generatedAt:null,snapshot:null,history:[],current:false},sync:{state:"local_only",idempotencyKey:id}};
}
function update(db,id,patch,now){
 var old=job(db,id);if(!old)throw new Error("Job not found.");
 if(["completed","cancelled"].indexOf(old.status)>=0)throw new Error("Closed jobs are read-only. Reopen the job before editing.");
 patch=patch||{};var next=JSON.parse(JSON.stringify(old));
 ["siteSnapshot","initialCondition","diagnosis","workPerformed"].forEach(function(k){if(patch[k]!==undefined)next[k]=String(patch[k]).trim()});
 if(patch.complaint!==undefined){next.complaint=next.complaint||{};next.complaint.reported=String(patch.complaint).trim();next.complaint.reportedAt=now;next.complaint.source="customer"}
 next.updatedAt=now;next.revision=(Number(old.revision)||0)+1;if(next.report&&next.report.snapshot)next.report.current=false;
 db.jobs[db.jobs.indexOf(old)]=next;return next;
}
function linkAsset(db,id,unitId,now){
 var old=job(db,id),u=asset(db,unitId);if(!old)throw new Error("Job not found.");if(!u)throw new Error("Select an asset that exists in this device's register.");
 if(["completed","cancelled"].indexOf(old.status)>=0)throw new Error("Reopen the job before changing its asset.");
 if(old.unitId&&String(old.unitId)!==String(unitId))throw new Error("This job already has an asset. Changing it after creation requires a reviewed correction.");
 if(old.serviceCallId||(old.inspectionRefs||[]).length)throw new Error("The job already has linked service records. Its asset cannot be changed.");
 var next=JSON.parse(JSON.stringify(old));next.unitId=String(unitId);next.siteSnapshot=next.siteSnapshot||u.site||u.name||"";next.assetSnapshot=snapshot(u);next.updatedAt=now;next.revision=(Number(old.revision)||0)+1;if(next.report&&next.report.snapshot)next.report.current=false;
 db.jobs[db.jobs.indexOf(old)]=next;return next;
}
function setStatus(db,id,status,reason,now,reopen){
 var old=job(db,id);if(!old)throw new Error("Job not found.");if(STATUSES.indexOf(status)<0)throw new Error("Unsupported job status.");
 if(["completed","cancelled"].indexOf(old.status)>=0&&status!==old.status&&!reopen)throw new Error("Reopening a closed job requires an explicit action.");
 if(status===old.status)return old;
 var allowed={draft:["in_progress","cancelled"],in_progress:["on_hold","completed","cancelled"],on_hold:["in_progress","completed","cancelled"],completed:["in_progress"],cancelled:["in_progress"]};
 if((reopen&&["completed","cancelled"].indexOf(old.status)>=0&&status!=="in_progress")||(!reopen&&(allowed[old.status]||[]).indexOf(status)<0))throw new Error("This job status transition is not allowed.");
 if(status==="completed"&&!old.unitId)throw new Error("Link the job to its asset before completing it.");
 if(status==="completed"&&(!old.report||!old.report.snapshot||old.report.current!==true))throw new Error("Finalize or refresh the customer report before completing the job.");
 var next=JSON.parse(JSON.stringify(old));next.status=status;next.updatedAt=now;next.revision=(Number(old.revision)||0)+1;
 next.statusHistory=Array.isArray(next.statusHistory)?next.statusHistory:[];
 next.statusHistory.push({from:old.status,to:status,at:now,reason:String(reason||"Status changed").trim()});
 db.jobs[db.jobs.indexOf(old)]=next;return next;
}
function appendEntry(db,id,collection,entry,now){
 var old=job(db,id);if(!old)throw new Error("Job not found.");if(["completed","cancelled"].indexOf(old.status)>=0)throw new Error("Closed jobs are read-only. Reopen the job before editing.");
 var next=JSON.parse(JSON.stringify(old));next[collection]=Array.isArray(next[collection])?next[collection]:[];next[collection].push(entry);next.updatedAt=now;next.revision=(Number(old.revision)||0)+1;if(next.report&&next.report.snapshot)next.report.current=false;db.jobs[db.jobs.indexOf(old)]=next;return next;
}
function addReading(db,id,input,entryId,now){
 input=input||{};var point=String(input.point||"").trim(),value=String(input.value==null?"":input.value).trim(),unit=String(input.unit||"").trim();
 if(!point||!value||!unit)throw new Error("Enter the reading point, value and unit.");
 return appendEntry(db,id,"readings",{id:entryId,point:point,value:value,unit:unit,capturedAt:now,source:"manual",verified:!!input.verified},now);
}
function addPart(db,id,input,entryId,now){
 input=input||{};var description=String(input.description||"").trim();if(!description)throw new Error("Enter the part description.");
 return appendEntry(db,id,"parts",{id:entryId,description:description,partNumber:String(input.partNumber||"").trim(),quantity:String(input.quantity||"").trim(),unit:String(input.unit||"").trim(),notes:String(input.notes||"").trim(),addedAt:now},now);
}
function addLabor(db,id,input,entryId,now){
 input=input||{};var task=String(input.task||"").trim(),hours=input.hours==null||input.hours===""?null:Number(input.hours);
 if(!task)throw new Error("Enter the labor task.");if(hours!==null&&(!Number.isFinite(hours)||hours<0))throw new Error("Labor hours must be a non-negative number.");
 return appendEntry(db,id,"labor",{id:entryId,technician:String(input.technician||"").trim(),task:task,hours:hours,recordedAt:now},now);
}
function addTextItem(db,id,collection,value,entryId,now){
 if(["operatingRestrictions","followUp"].indexOf(collection)<0)throw new Error("Unsupported job note type.");
 var text=String(value||"").trim();if(!text)throw new Error("Enter a note before saving.");
 return appendEntry(db,id,collection,{id:entryId,text:text,createdAt:now},now);
}
function getServiceCall(db,id){return (db.calls||[]).filter(function(c){return c&&c.id===id})[0]||null}
function getInspection(db,kind,id){
 var list=kind==="hvac"?(db.hvacAudits||[]):kind==="equipment"?(db.equipmentAudits||[]):[];
 return list.filter(function(a){return a&&a.id===id})[0]||null;
}
function formatServiceCall(c){
 if(!c)return "Linked service call record is unavailable.";
 return ["SERVICE CALL", "ID: "+(c.id||""),"Date: "+(c.date||""),"Type: "+(c.type||"Service call"),"Asset ID: "+(c.unit||""),"Complaint: "+(c.complaint||"Not recorded"),"Findings / readings: "+(c.findings||"Not recorded"),"Work performed: "+(c.work||"Not recorded"),"Parts: "+(c.parts||"None recorded")].join("\n");
}
function formatInspection(a,kind){
 if(!a)return "Linked inspection record is unavailable.";
 var sum=a.summary||{},plate=Object.keys(a.nameplate||{}).map(function(k){return k+": "+a.nameplate[k]}).filter(function(x){return x.split(": ").slice(1).join(": ").trim()!==""}),lines=[String(kind||"").toUpperCase()+" INSPECTION","ID: "+(a.id||""),"Date: "+(a.date||""),"Equipment: "+(a.equipmentLabel||a.equipmentType||"Not recorded"),"Site: "+(a.site||"Not recorded"),"Technician: "+(a.technician||"Not recorded"),"Manufacturer / model / serial: "+[a.manufacturer||a.brand||"",a.model||"",a.serial||""].filter(Boolean).join(" · "),"Summary: "+(sum.pass||0)+" pass · "+(sum.attention||0)+" attention · "+(sum.na||0)+" N/A · "+(sum.not_checked||0)+" not checked","Nameplate: "+(plate.join("; ")||"Not recorded"),"Readings: "+(a.readings||"Not recorded"),"Defects / corrective actions: "+(a.defects||"Not recorded"),"Notes: "+(a.notes||"Not recorded"),"Checklist version: "+(a.checklistVersion||"Not recorded")];
 (a.items||[]).forEach(function(x){lines.push((x.status||"not_checked").toUpperCase()+" — "+(x.title||x.id||"Inspection item")+(x.evidence?" · "+x.evidence:""))});
 return lines.join("\n");
}
function getLinkedInspectionSummaries(db,refs){
 return (refs||[]).map(function(ref){var a=getInspection(db,ref.kind,ref.id);return{kind:ref.kind,id:ref.id,summary:formatInspection(a,ref.kind)}})
}
function finalizeReport(db,id,now,reason){
 var old=job(db,id);if(!old)throw new Error("Job not found.");
 if(["completed","cancelled"].indexOf(old.status)>=0)throw new Error("Reopen the job before finalizing a report.");
 if(old.status==="draft")throw new Error("Start the job before finalizing the customer report.");
 if(!old.unitId)throw new Error("Link the job to its asset before finalizing the report.");
 if(!(old.complaint&&String(old.complaint.reported||"").trim()))throw new Error("Record the customer-reported complaint before finalizing the report.");
 if(!(String(old.diagnosis||"").trim()||String(old.workPerformed||"").trim()))throw new Error("Record the diagnosis or work performed before finalizing the report.");
 if(old.serviceCallId){var linkedCall=getServiceCall(db,old.serviceCallId);if(!linkedCall||linkedCall.jobId!==old.id||String(linkedCall.unit)!==String(old.unitId))throw new Error("The linked service call is missing or inconsistent; repair the job link before finalizing.")}
 if((old.inspectionRefs||[]).some(function(ref){var a=getInspection(db,ref.kind,ref.id);return !a||a.jobId!==old.id||String(a.unitId)!==String(old.unitId)}))throw new Error("A linked inspection is missing or inconsistent; repair the job link before finalizing.");
 var next=JSON.parse(JSON.stringify(old)),report=next.report||{generatedAt:null,snapshot:null,history:[],current:false};
 report.history=Array.isArray(report.history)?report.history:[];
 if(report.snapshot){if(!String(reason||"").trim())throw new Error("Enter a correction reason before replacing an issued report.");report.history.push({snapshot:report.snapshot,supersededAt:now,reason:String(reason).trim()})}
 var snapshot={jobId:old.id,unitId:old.unitId,createdAt:old.createdAt,sourceRevision:old.revision,finalizedAt:now,siteSnapshot:old.siteSnapshot||"",assetSnapshot:JSON.parse(JSON.stringify(old.assetSnapshot||{})),complaint:JSON.parse(JSON.stringify(old.complaint||{})),initialCondition:old.initialCondition||"",readings:JSON.parse(JSON.stringify(old.readings||[])),diagnosis:old.diagnosis||"",workPerformed:old.workPerformed||"",parts:JSON.parse(JSON.stringify(old.parts||[])),labor:JSON.parse(JSON.stringify(old.labor||[])),operatingRestrictions:JSON.parse(JSON.stringify(old.operatingRestrictions||[])),followUp:JSON.parse(JSON.stringify(old.followUp||[])),serviceCallId:old.serviceCallId||null,serviceCallSummary:old.serviceCallId?formatServiceCall(getServiceCall(db,old.serviceCallId)):"No linked service call.",inspectionRefs:JSON.parse(JSON.stringify(old.inspectionRefs||[])),inspectionSummaries:getLinkedInspectionSummaries(db,old.inspectionRefs),attachmentRefs:JSON.parse(JSON.stringify(old.attachmentRefs||[]))};
 report.generatedAt=now;report.snapshot=snapshot;report.current=true;next.report=report;next.updatedAt=now;next.revision=(Number(old.revision)||0)+1;
 db.jobs[db.jobs.indexOf(old)]=next;return next;
}
function formatReport(s){
 if(!s)return "";
 var a=s.assetSnapshot||{},lines=["FIELDKIT PRO — SERVICE REPORT","Job: "+(s.jobId||""),"Created: "+(s.createdAt||""),"Asset ID: "+(s.unitId||"Not linked"),"Site: "+(s.siteSnapshot||"Not recorded"),"Asset: "+[a.brand,a.model,a.serial?"S/N "+a.serial:"",a.equipmentType].filter(Boolean).join(" · "),"Report finalized: "+(s.finalizedAt||""),"","CUSTOMER COMPLAINT",s.complaint&&s.complaint.reported||"Not recorded","","INITIAL CONDITION",s.initialCondition||"Not recorded","","READINGS"];
 (s.readings||[]).forEach(function(x){lines.push((x.point||"Reading")+": "+(x.value||"")+" "+(x.unit||"")+(x.verified?" (verified)":" (not verified)"))});
 if(!(s.readings||[]).length)lines.push("No readings recorded.");
 lines.push("","DIAGNOSIS",s.diagnosis||"Not recorded","","WORK PERFORMED",s.workPerformed||"Not recorded","","PARTS");
 (s.parts||[]).forEach(function(x){lines.push([x.description,x.partNumber,x.quantity,x.unit].filter(Boolean).join(" · "))});
 if(!(s.parts||[]).length)lines.push("No parts recorded.");
 lines.push("","LABOR");(s.labor||[]).forEach(function(x){lines.push([x.task,x.technician,x.hours==null?"":x.hours+" h"].filter(Boolean).join(" · "))});
 if(!(s.labor||[]).length)lines.push("No labor entries recorded.");
 lines.push("","OPERATING RESTRICTIONS");(s.operatingRestrictions||[]).forEach(function(x){lines.push(x.text||String(x))});if(!(s.operatingRestrictions||[]).length)lines.push("None recorded.");
 lines.push("","FOLLOW-UP");(s.followUp||[]).forEach(function(x){lines.push(x.text||String(x))});if(!(s.followUp||[]).length)lines.push("None recorded.");
 lines.push("","EVIDENCE PHOTOS");(s.attachmentRefs||[]).forEach(function(x){lines.push((x.purpose||"Photo")+" · "+(x.fileName||"Evidence photo")+" · "+(x.mediaType||"")+" · "+(x.sizeBytes||0)+" bytes · "+(x.capturedAt||""))});if(!(s.attachmentRefs||[]).length)lines.push("No photos attached.");
 lines.push("","LINKED SERVICE CALL",s.serviceCallSummary||"No linked service call.");if(!(s.inspectionSummaries||[]).length)lines.push("","LINKED INSPECTIONS","No inspections linked.");(s.inspectionSummaries||[]).forEach(function(x){lines.push("","LINKED "+String(x.kind||"").toUpperCase()+" INSPECTION",x.summary||"Inspection details unavailable.")});
 return lines.join("\n");
}
function render(db,selectedId,activeId,esc){
 esc=esc||function(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
 var arg=function(v){return esc(String(v==null?"":v).replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/\r/g,"\\r").replace(/\n/g,"\\n").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029"))};
 var jobs=(db.jobs||[]).slice().sort(function(a,b){return String(b.updatedAt||"").localeCompare(String(a.updatedAt||""))});
 var selected=selectedId?job(db,selectedId):null;
 var html='<h2>Technician Work</h2><p class="m">One service visit, one job record. Keep the complaint, asset context, observations and work together.</p>';
 if(activeId){var active=job(db,activeId);if(active)html+='<div class="c"><b>Active job:</b> '+esc(active.id)+' · '+esc(active.siteSnapshot||"Site not recorded")+' <button class="g" onclick="deactivateJob()">Deactivate</button></div>'}
 if(selected){
  var locked=["completed","cancelled"].indexOf(selected.status)>=0;
  var opts='<option value="">Select registered asset</option>'+(db.units||[]).map(function(u){return '<option value="'+esc(u.id)+'"'+(String(u.id)===String(selected.unitId)?" selected":"")+'>'+esc(u.site||u.name||u.id)+'</option>'}).join("");
  html+='<div class="c"><button class="g" onclick="closeJob()">← All jobs</button><h3>'+esc(selected.siteSnapshot||"Unassigned job")+'</h3><p class="m">'+esc(selected.id)+' · Revision '+esc(selected.revision)+' · '+esc(selected.status)+'</p>';
  html+='<label class="m">Asset<select id="jobAsset" '+(locked||selected.unitId?"disabled":"")+'>'+opts+'</select></label>';
  if(!selected.unitId&&!locked)html+='<button class="g" onclick="linkJobAsset(\''+arg(selected.id)+'\')">Link asset</button>';
  html+='<label class="m">Site / location snapshot<input id="jobSite" value="'+esc(selected.siteSnapshot||"")+'" '+(locked?"disabled":"")+'></label>';
  html+='<label class="m">Customer-reported complaint<textarea id="jobComplaint" '+(locked?"disabled":"")+'>'+esc(selected.complaint&&selected.complaint.reported||"")+'</textarea></label>';
  html+='<label class="m">Initial condition / observations<textarea id="jobInitial" '+(locked?"disabled":"")+'>'+esc(selected.initialCondition||"")+'</textarea></label>';
  html+='<label class="m">Technician diagnosis<textarea id="jobDiagnosis" '+(locked?"disabled":"")+'>'+esc(selected.diagnosis||"")+'</textarea></label>';
  html+='<label class="m">Work performed<textarea id="jobWork" '+(locked?"disabled":"")+'>'+esc(selected.workPerformed||"")+'</textarea></label>';
  if(!locked)html+='<button class="b" onclick="saveJobDetails(\''+arg(selected.id)+'\')">Save job details</button>';
  if(activeId===selected.id)html+='<button class="g" onclick="deactivateJob()">Deactivate job</button>';else if(!locked)html+='<button class="g" onclick="activateJob(\''+arg(selected.id)+'\')">Activate job</button>';
  html+='<h3>Continue this job</h3>';
  if(selected.unitId&&activeId===selected.id)html+='<p class="m">New service calls and audits will be linked to this active job.</p>'+(selected.serviceCallId?'<p class="m">One service-call record is already linked in this phase. Open it above or create a separate job for another visit.</p>':'<button class="g" onclick="openJobTab(\'log\')">Service log</button>')+'<button class="g" onclick="openJobTab(\'hvacAudit\')">HVAC inspection</button><button class="g" onclick="openJobTab(\'equipmentAudit\')">Equipment inspection</button>';
  else if(selected.unitId)html+='<p class="m">Activate this job before creating service calls or inspections so new records are linked correctly.</p>';
  else html+='<p class="m">Link a registered asset before creating service calls or inspections for this job.</p>';
  if(!locked){html+='<h3>Job status</h3><button class="g" onclick="changeJobStatus(\''+arg(selected.id)+'\',\'in_progress\')">Start job</button><button class="g" onclick="changeJobStatus(\''+arg(selected.id)+'\',\'on_hold\')">Put on hold</button>'+(selected.report&&selected.report.snapshot&&selected.report.current?'<button class="g" onclick="changeJobStatus(\''+arg(selected.id)+'\',\'completed\')">Complete job</button>':'<p class="m">Finalize a current customer report before completing this job.</p>')+'<button class="g" onclick="changeJobStatus(\''+arg(selected.id)+'\',\'cancelled\')">Cancel job</button>'}
  else html+='<p class="m">This job is closed and read-only. Reopening creates a new revision and status-history entry.</p><button class="g" onclick="reopenJob(\''+arg(selected.id)+'\')">Reopen job</button>';
  html+='<h3>Readings</h3>'+(selected.readings||[]).map(function(x){return '<p class="m">'+esc(x.point)+': '+esc(x.value)+' '+esc(x.unit)+(x.verified?' · Verified':' · Unverified')+'</p>'}).join("");
  if(!locked)html+='<div class="fg2"><label class="m">Reading point<input id="jobReadingPoint" placeholder="Suction pressure, box temperature…"></label><label class="m">Value<input id="jobReadingValue" placeholder="Exact value"></label><label class="m">Unit<input id="jobReadingUnit" placeholder="kPa, °C, A…"></label><label class="m"><input id="jobReadingVerified" type="checkbox"> Technician verified</label></div><button class="g" onclick="addJobReading()">Add reading</button>';
  html+='<h3>Parts used</h3>'+(selected.parts||[]).map(function(x){return '<p class="m">'+esc(x.description)+' · '+esc(x.partNumber||'No part number')+' · '+esc(x.quantity||'')+' '+esc(x.unit||'')+'</p>'}).join("");
  if(!locked)html+='<div class="fg2"><label class="m">Part description<input id="jobPartDescription"></label><label class="m">Part number<input id="jobPartNumber"></label><label class="m">Quantity<input id="jobPartQuantity"></label><label class="m">Unit<input id="jobPartUnit" placeholder="pcs, m, kg…"></label></div><button class="g" onclick="addJobPart()">Add part</button>';
  html+='<h3>Labor</h3>'+(selected.labor||[]).map(function(x){return '<p class="m">'+esc(x.task)+' · '+esc(x.technician||'Technician not recorded')+' · '+esc(x.hours==null?'Hours not recorded':x.hours+' h')+'</p>'}).join("");
  if(!locked)html+='<div class="fg2"><label class="m">Labor task<input id="jobLaborTask"></label><label class="m">Technician<input id="jobLaborTech"></label><label class="m">Hours<input id="jobLaborHours" type="number" min="0" step="0.1"></label></div><button class="g" onclick="addJobLabor()">Add labor</button>';
  html+='<h3>Operating restrictions</h3>'+(selected.operatingRestrictions||[]).map(function(x){return '<p class="m">'+esc(x.text||x)+'</p>'}).join("");
  if(!locked)html+='<input id="jobRestriction" placeholder="Operating restriction or handover condition"><button class="g" onclick="addJobText(\'operatingRestrictions\')">Add restriction</button>';
  html+='<h3>Follow-up</h3>'+(selected.followUp||[]).map(function(x){return '<p class="m">'+esc(x.text||x)+'</p>'}).join("");
  if(!locked)html+='<input id="jobFollowUp" placeholder="Return visit, parts, monitoring or customer action"><button class="g" onclick="addJobText(\'followUp\')">Add follow-up</button>';
  html+='<h3>Evidence photos</h3>'+(selected.attachmentRefs||[]).map(function(x){return '<p class="m">'+esc(x.purpose)+' · '+esc(x.fileName||'Evidence photo')+' · '+esc(x.sizeBytes||0)+' bytes · '+esc(x.capturedAt)+' <button class="g" onclick="viewJobAttachment(\''+arg(x.key)+'\')">Preview / print</button></p>'}).join("");
  if(!locked)html+='<div class="fg2"><label class="m">Photo<input id="jobAttachmentFile" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label><label class="m">Purpose<select id="jobAttachmentPurpose"><option value="nameplate">Nameplate</option><option value="condition">Equipment condition</option><option value="reading">Reading / measurement</option><option value="repair">Repair evidence</option><option value="other">Other</option></select></label></div><button class="g" onclick="addJobAttachment()">Attach photo</button>';
  html+='<button class="g" onclick="cleanupJobAttachmentOrphans()">Clean up unreferenced staged photos</button>';
  html+='<h3>Customer report</h3>';
  if(selected.report&&selected.report.snapshot){html+='<p class="m">'+(selected.report.current?'Finalized report is current.':'Saved report is out of date; refresh it before completing the job.')+' · '+esc(selected.report.generatedAt||"")+'</p><button class="g" onclick="printJobReport()">Print saved report</button>'}
  else html+='<p class="m">No customer report has been finalized.</p>';
  if(!locked)html+='<label class="m">Correction reason (required when replacing an issued report)<input id="jobReportReason" placeholder="Required only when refreshing a saved report"></label><button class="b" onclick="finalizeJobReport()">Finalize / refresh customer report</button>';
  html+='<h3>Linked records</h3>';
  if(selected.serviceCallId)html+='<p class="m">Service call: '+esc(selected.serviceCallId)+' <button class="g" onclick="viewJobServiceCall()">View saved call</button></p>';
  else html+='<p class="m">No service call linked.</p>';
  html+=(selected.inspectionRefs||[]).map(function(ref){return '<p class="m">'+esc(ref.kind)+' inspection: '+esc(ref.id)+' <button class="g" onclick="viewJobInspection(\''+arg(ref.kind)+'\',\''+arg(ref.id)+'\')">View saved inspection</button></p>'}).join("");
  html+="</div>";
 }else{
  html+='<div class="c"><h3>Start a job</h3><label class="m">Registered asset (optional for a draft)<select id="newJobAsset"><option value="">No asset selected yet</option>'+(db.units||[]).map(function(u){return '<option value="'+esc(u.id)+'">'+esc(u.site||u.name||u.id)+'</option>'}).join("")+'</select></label><label class="m">Customer-reported complaint<input id="newJobComplaint" placeholder="What was reported?"></label><label class="m">Site / location snapshot (optional)<input id="newJobSite" placeholder="Building, room, line or plant"></label><button class="b" onclick="createJob()">Create job</button></div>';
  html+='<h3>Recent jobs ('+jobs.length+')</h3>';
  html+=jobs.length?jobs.map(function(j){var u=asset(db,j.unitId);return '<div class="c"><b>'+esc(j.siteSnapshot||u&&u.site||"Unassigned job")+'</b><div class="m">'+esc(j.id)+' · '+esc(j.status)+' · Rev '+esc(j.revision)+'</div><p>'+esc(j.complaint&&j.complaint.reported||"No complaint recorded")+'</p><button class="g" onclick="openJob(\''+arg(j.id)+'\')">Open job</button>'+(activeId===j.id?' <span class="m">Active</span>':"")+'</div>'}).join(""):'<div class="c m">No jobs yet. Create a job to keep the service visit together.</div>';
 }
 return html;
}
root.FieldKitJobWorkspace={create:create,update:update,linkAsset:linkAsset,setStatus:setStatus,addReading:addReading,addPart:addPart,addLabor:addLabor,addTextItem:addTextItem,finalizeReport:finalizeReport,formatReport:formatReport,formatInspection:formatInspection,formatServiceCall:formatServiceCall,getServiceCall:getServiceCall,getInspection:getInspection,render:render,getJob:job};
if(typeof module!=="undefined"&&module.exports)module.exports=root.FieldKitJobWorkspace;
})(typeof globalThis!=="undefined"?globalThis:this);
