(function(root,factory){
 "use strict";
 var api=factory(root);
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.FieldKitJobWorkspace=api;
})(typeof window!=="undefined"?window:(typeof globalThis!=="undefined"?globalThis:this),function(root){
 "use strict";
 var STATUSES=["draft","in_progress","on_hold","completed","cancelled"];
 function isRecord(v){return v!==null&&typeof v==="object"&&!Array.isArray(v)}
 function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
 function jobs(db){if(!isRecord(db))throw new TypeError("FieldKit database is unavailable");if(!Array.isArray(db.jobs))db.jobs=[];return db.jobs}
 function findJob(db,id){var job=jobs(db).filter(function(x){return isRecord(x)&&String(x.id)===String(id)})[0];if(!job)throw new Error("Job not found");return job}
 function findUnit(db,id){return (Array.isArray(db.units)?db.units:[]).filter(function(x){return x&&String(x.id)===String(id)})[0]||null}
 function snapshotUnit(unit){if(!unit)return null;var snapshot={};Object.keys(unit).forEach(function(key){if(["img","image","photo","photos","attachments"].indexOf(key)>=0)return;var value=unit[key];if(value==null||["string","number","boolean"].indexOf(typeof value)>=0)snapshot[key]=value});snapshot.unitId=String(unit.id||"");snapshot.brand=unit.brand||unit.manufacturer||unit.mfr||"";snapshot.model=unit.model||"";snapshot.serial=unit.serial||"";snapshot.equipmentType=unit.type||unit.equipmentType||"";return snapshot}
 function createJob(db,input,now){
  input=input||{};jobs(db);
  var site=String(input.siteSnapshot||"").trim(),technician=String(input.technician||"").trim(),complaint=String(input.complaint||"").trim(),unitId=String(input.unitId||"");
  if(!site)throw new Error("Site location is required");
  if(!technician)throw new Error("Technician name is required");
  if(!complaint)throw new Error("Customer complaint is required");
  var unit=unitId?findUnit(db,unitId):null;
  if(unitId&&!unit)throw new Error("Selected asset does not exist");
  var at=now||new Date().toISOString(),id="job_"+Date.now().toString(36)+Math.random().toString(36).slice(2,8),status=unit?"in_progress":"draft";
  var job={id:id,schemaVersion:2,status:status,createdAt:at,updatedAt:at,revision:1,unitId:unit?String(unit.id):null,siteSnapshot:site,assetSnapshot:snapshotUnit(unit),technician:technician,complaint:{reported:complaint,reportedAt:at,source:"customer"},initialCondition:String(input.initialCondition||"").trim(),readings:[],attachmentRefs:[],diagnosis:"",workPerformed:"",parts:[],labor:[],operatingRestrictions:[],followUp:[],serviceCallId:null,inspectionRefs:[],statusHistory:status==="in_progress"?[{from:"draft",to:"in_progress",at:at,reason:"Job created with a registered asset"}]:[],report:{generatedAt:null,snapshot:null,revision:0,history:[],correctionReason:null},sync:{state:"local_only",idempotencyKey:id}};
  db.jobs.unshift(job);return job;
 }
 function updateJob(db,id,input,now){
  input=input||{};var job=findJob(db,id),correctionOpen=job.report&&job.report.correctionReason&&!job.report.snapshot;
  if(job.report&&job.report.snapshot)throw new Error("Finalized reports are immutable; start a corrected report revision first");
  if((job.status==="completed"||job.status==="cancelled")&&!correctionOpen)throw new Error("Closed jobs are read-only; explicitly reopen the job first");
  var site=String(input.siteSnapshot==null?job.siteSnapshot:input.siteSnapshot).trim(),technician=String(input.technician==null?job.technician:input.technician).trim(),complaint=String(input.complaint==null?(job.complaint&&job.complaint.reported):input.complaint).trim(),diagnosis=String(input.diagnosis==null?job.diagnosis:input.diagnosis).trim(),workPerformed=String(input.workPerformed==null?job.workPerformed:input.workPerformed).trim();
  if(!site)throw new Error("Site location is required");
  if(!technician)throw new Error("Technician name is required");
  if(!complaint)throw new Error("Customer complaint is required");
  var linkedCall=null,oldComplaint=String(job.complaint&&job.complaint.reported||""),oldDiagnosis=String(job.diagnosis||""),oldWorkPerformed=String(job.workPerformed||""),complaintChanged=complaint!==oldComplaint;if(job.serviceCallId&&(complaintChanged||diagnosis!==oldDiagnosis||workPerformed!==oldWorkPerformed)){if(complaintChanged&&!correctionOpen)throw new Error("Complaint cannot be changed after a service call is linked");linkedCall=(db.calls||[]).filter(function(c){return c&&c.id===job.serviceCallId&&c.jobId===job.id})[0];if(!linkedCall)throw new Error("The linked service call is missing; job correction is blocked.");}
  var unitId=input.unitId===undefined?job.unitId:String(input.unitId||"")||null,unit=unitId?findUnit(db,unitId):null;
  if(unitId&&!unit)throw new Error("Selected asset does not exist");
  if(String(unitId||"")!==String(job.unitId||"")&&(job.serviceCallId||(Array.isArray(job.inspectionRefs)&&job.inspectionRefs.length)))throw new Error("Asset cannot be changed after a service call or inspection is linked");
  job.siteSnapshot=site;job.technician=technician;job.complaint=Object.assign({},job.complaint||{},{reported:complaint});if(linkedCall){if(complaintChanged)linkedCall.complaint=complaint;if(diagnosis!==oldDiagnosis)linkedCall.findings=diagnosis;if(workPerformed!==oldWorkPerformed)linkedCall.work=workPerformed;}job.initialCondition=String(input.initialCondition==null?job.initialCondition:input.initialCondition).trim();job.diagnosis=diagnosis;job.workPerformed=workPerformed;job.operatingRestrictions=normalizeLines(input.operatingRestrictions==null?job.operatingRestrictions:input.operatingRestrictions);job.followUp=normalizeLines(input.followUp==null?job.followUp:input.followUp);
  if(String(unitId||"")!==String(job.unitId||"")){job.unitId=unit?String(unit.id):null;job.assetSnapshot=snapshotUnit(unit)}
  job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;return job;
 }
 function transitionJob(db,id,next,reason,now){
  var job=findJob(db,id),target=String(next||""),why=String(reason||"").trim();
  if(STATUSES.indexOf(target)<0)throw new Error("Unsupported job status");
  if(job.report&&job.report.snapshot)throw new Error("Finalized reports are immutable; start a corrected report revision first.");
  if(target===job.status)return job;
  if((job.status==="completed"||job.status==="cancelled")&&target!=="in_progress")throw new Error("Closed jobs must be explicitly reopened before another status change");
  if((job.status==="completed"||job.status==="cancelled")&&target==="in_progress"&&why!=="Reopened by technician")throw new Error("Reopening requires an explicit technician action");
  if(target!=="draft"&&!job.unitId)throw new Error("Select a registered asset before starting or advancing this job");
  if(!why)throw new Error("A reason is required for the status change");
  var at=now||new Date().toISOString();job.statusHistory=Array.isArray(job.statusHistory)?job.statusHistory:[];job.statusHistory.push({from:job.status,to:target,at:at,reason:why});job.status=target;job.updatedAt=at;job.revision=(Number(job.revision)||0)+1;return job;
 }
 function normalizeLines(value){
  var values=Array.isArray(value)?value:String(value||"").split(/\r?\n/);
  return values.map(function(x){return String(x||"").trim()}).filter(Boolean).slice(0,100);
 }
 function canEditJob(job){return job.status!=="completed"&&job.status!=="cancelled"||!!(job.report&&job.report.correctionReason&&!job.report.snapshot)}
 function addReading(db,id,input,now){
  input=input||{};var job=findJob(db,id),point=String(input.point||"").trim(),value=String(input.value==null?"":input.value).trim(),unit=String(input.unit||"").trim();
  if(!canEditJob(job)||job.report&&job.report.snapshot)throw new Error("This job is read-only until a corrected report revision is started.");
  if(!point||!value||!unit)throw new Error("Reading point, value and unit are required.");
  job.readings=Array.isArray(job.readings)?job.readings:[];
  var reading={id:"reading_"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),point:point,value:value,unit:unit,capturedAt:now||new Date().toISOString(),source:"manual",verified:true};
  job.readings.push(reading);job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;return reading;
 }
 function addPart(db,id,input,now){
  input=input||{};var job=findJob(db,id),description=String(input&&input.description||"").trim(),quantity=Number(input&&input.quantity),unit=String(input&&input.unit||"").trim();
  if(!canEditJob(job)||job.report&&job.report.snapshot)throw new Error("This job is read-only until a corrected report revision is started.");
  if(!description||!Number.isFinite(quantity)||quantity<=0||!unit)throw new Error("Part description, positive quantity and unit are required.");
  job.parts=Array.isArray(job.parts)?job.parts:[];
  var part={id:"part_"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),description:description,quantity:quantity,unit:unit,partNumber:String(input.partNumber||"").trim()};
  job.parts.push(part);job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;return part;
 }
 function addLabor(db,id,input,now){
  input=input||{};var job=findJob(db,id),technician=String(input&&input.technician||"").trim(),hours=Number(input&&input.hours),description=String(input&&input.description||"").trim();
  if(!canEditJob(job)||job.report&&job.report.snapshot)throw new Error("This job is read-only until a corrected report revision is started.");
  if(!technician||!Number.isFinite(hours)||hours<=0||!description)throw new Error("Technician, positive labor hours and work description are required.");
  job.labor=Array.isArray(job.labor)?job.labor:[];
  var labor={id:"labor_"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),technician:technician,hours:hours,description:description};
  job.labor.push(labor);job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;return labor;
 }
 function clone(value){return value==null?value:JSON.parse(JSON.stringify(value))}
 function auditReportSnapshot(db,ref,jobId){
  var list=ref.kind==="hvac"?db.hvacAudits:db.equipmentAudits,audit=(Array.isArray(list)?list:[]).filter(function(x){return x&&String(x.id)===String(ref.id)})[0];
  if(!audit||audit.jobId!==jobId)throw new Error("A linked inspection is missing or inconsistent; report finalization is blocked.");
  var items=Array.isArray(audit.items)?audit.items:(Array.isArray(audit.tasks)?audit.tasks:[]),counts={pass:0,attention:0,na:0,notChecked:0};
  items.forEach(function(item){var status=String(item.status||item.result||"").toLowerCase();if(["pass","passed","ok"].indexOf(status)>=0)counts.pass++;else if(["attention","fail","failed","defect"].indexOf(status)>=0)counts.attention++;else if(["na","n/a","not_applicable"].indexOf(status)>=0)counts.na++;else counts.notChecked++});
  var detailItems=items.map(function(item,index){return{label:item&&String(item.label||item.task||item.name||item.title||item.question||("Inspection item "+(index+1))),status:item&&String(item.status||item.result||"Not recorded"),value:item&&String(item.value||item.reading||""),unit:item&&String(item.unit||""),notes:item&&String(item.notes||item.note||item.comment||item.evidence||"")}});
  return{kind:ref.kind,id:String(audit.id),date:audit.date||audit.createdAt||"",site:audit.site||audit.siteLocation||"",technician:audit.tech||audit.technician||"",equipment:audit.equipmentLabel||audit.type||audit.equipmentType||audit.family||"",checklistVersion:audit.checklistVersion||"",manualReference:audit.manualReference||"",nameplate:clone(audit.nameplate||{}),readings:audit.readings||"",defects:audit.defects||"",notes:audit.notes||"",itemCount:items.length,counts:counts,items:detailItems};
 }
 function finalizeReport(db,id,now){
  var job=findJob(db,id);if(job.status!=="completed")throw new Error("Complete the job before finalizing its service report.");
  if(job.report&&job.report.snapshot)throw new Error("This report is already finalized; start a corrected report revision first.");
  var report=job.report&&isRecord(job.report)?job.report:{generatedAt:null,snapshot:null,revision:0,history:[],correctionReason:null};
  var call=null;if(job.serviceCallId){call=(db.calls||[]).filter(function(x){return x&&String(x.id)===String(job.serviceCallId)&&x.jobId===job.id})[0]||null;if(!call)throw new Error("The linked service call is missing or inconsistent; report finalization is blocked.")}
  var refs=Array.isArray(job.inspectionRefs)?job.inspectionRefs:[],inspections=refs.map(function(ref){return auditReportSnapshot(db,ref,job.id)});
  var readings=Array.isArray(job.readings)?job.readings:[],parts=Array.isArray(job.parts)?job.parts:[],labor=Array.isArray(job.labor)?job.labor:[];
  if(!call&&!inspections.length&&!readings.length&&!String(job.diagnosis||"").trim()&&!String(job.workPerformed||"").trim())throw new Error("Add a service call, inspection, reading, diagnosis or work record before finalizing.");
  var at=now||new Date().toISOString(),revision=(Number(report.revision)||0)+1;
  var snapshot={format:"FieldKitProServiceReport",jobId:String(job.id),reportRevision:revision,generatedAt:at,jobRevision:Number(job.revision)||1,status:job.status,createdAt:job.createdAt,updatedAt:job.updatedAt,statusHistory:clone(job.statusHistory||[]),siteSnapshot:job.siteSnapshot,technician:job.technician,unitId:job.unitId,assetSnapshot:clone(job.assetSnapshot),complaint:clone(job.complaint),initialCondition:job.initialCondition||"",readings:clone(readings),diagnosis:job.diagnosis||"",workPerformed:job.workPerformed||"",parts:clone(parts),labor:clone(labor),operatingRestrictions:clone(job.operatingRestrictions||[]),followUp:clone(job.followUp||[]),serviceCall:clone(call),inspections:inspections,attachments:clone(job.attachmentRefs||[]),correctionReason:report.correctionReason||""};
  report.generatedAt=at;report.revision=revision;report.history=Array.isArray(report.history)?report.history:[];report.snapshot=freezeDeep(clone(snapshot));report.correctionReason=null;report.status="finalized";job.report=report;job.updatedAt=at;job.revision=(Number(job.revision)||0)+1;return report.snapshot;
 }
 function startReportCorrection(db,id,reason,now){
  var job=findJob(db,id),report=job.report;if(!report||!report.snapshot)throw new Error("There is no finalized report to correct.");
  var why=String(reason||"").trim();if(!why)throw new Error("Enter a correction reason before starting a new report revision.");
  var at=now||new Date().toISOString();report.history=Array.isArray(report.history)?report.history:[];
  report.history.push({reportRevision:report.revision,finalizedAt:report.generatedAt,supersededAt:at,reason:why,snapshot:freezeDeep(clone(report.snapshot))});
  report.snapshot=null;report.correctionReason=why;report.status="correction_in_progress";job.updatedAt=at;job.revision=(Number(job.revision)||0)+1;return job;
 }
 function freezeDeep(value){
  if(!value||typeof value!=="object"||typeof Object.freeze!=="function")return value;
  Object.keys(value).forEach(function(key){freezeDeep(value[key])});return Object.freeze(value);
 }
 function reportHtml(snapshot){
  function list(values){return Array.isArray(values)&&values.length?values.map(function(x){return"<li>"+esc(x)+"</li>"}).join(""):"<li>None recorded</li>"}
  var asset=snapshot.assetSnapshot||{},call=snapshot.serviceCall,assetDetails=Object.keys(asset).filter(function(k){return["id","unitId","site","name","brand","model","serial","type","equipmentType","lastPM","pend"].indexOf(k)<0&&asset[k]!==""&&asset[k]!=null}).map(function(k){return"<tr><td>"+esc(k.replace(/([A-Z])/g," $1"))+"</td><td>"+esc(asset[k])+"</td></tr>"}).join(""),readingRows=(snapshot.readings||[]).map(function(r){return"<tr><td>"+esc(r.point)+"</td><td>"+esc(r.value)+"</td><td>"+esc(r.unit)+"</td><td>"+esc(r.capturedAt)+"</td></tr>"}).join("");
  var partRows=(snapshot.parts||[]).map(function(p){return"<tr><td>"+esc(p.description)+"</td><td>"+esc(p.partNumber)+"</td><td>"+esc(p.quantity)+"</td><td>"+esc(p.unit)+"</td></tr>"}).join("");
  var laborRows=(snapshot.labor||[]).map(function(l){return"<tr><td>"+esc(l.technician)+"</td><td>"+esc(l.description)+"</td><td>"+esc(l.hours)+"</td></tr>"}).join("");
  var inspections=(snapshot.inspections||[]).map(function(a){var rows=(a.items||[]).map(function(item){return"<tr><td>"+esc(item.label)+"</td><td>"+esc(item.status)+"</td><td>"+esc(item.value)+" "+esc(item.unit)+"</td><td>"+esc(item.notes)+"</td></tr>"}).join(""),nameplateRows=Object.keys(a.nameplate||{}).map(function(k){return"<tr><td>"+esc(k)+"</td><td>"+esc(a.nameplate[k])+"</td></tr>"}).join("");return"<h3>"+esc(a.kind.toUpperCase())+" inspection · "+esc(a.id)+"</h3><p>"+esc(a.date)+" · "+esc(a.equipment)+" · "+esc(a.itemCount)+" checks · "+esc(a.counts.attention)+" requiring attention</p><p>Audit readings: "+esc(a.readings)+"</p><p>Defects: "+esc(a.defects)+"</p><p>Notes: "+esc(a.notes)+"</p><p>Manual reference: "+esc(a.manualReference)+"</p><table><tr><th>Check</th><th>Result</th><th>Reading</th><th>Notes</th></tr>"+rows+"</table><table><tr><th>Nameplate field</th><th>Recorded value</th></tr>"+nameplateRows+"</table>"}).join("")||"<p>None recorded</p>";
  var attachments=(snapshot.attachments||[]).map(function(a){return"<li>"+esc(a.purpose)+" · "+esc(a.capturedAt)+" ("+esc(a.mediaType)+")</li>"}).join("")||"<li>None recorded</li>";
  var statusRows=(snapshot.statusHistory||[]).map(function(x){return"<li>"+esc(x.at)+" · "+esc(x.from)+" → "+esc(x.to)+" · "+esc(x.reason)+"</li>"}).join("")||"<li>No status changes recorded</li>";
  return'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FieldKit Pro Service Report</title><style>body{font:14px Arial,sans-serif;color:#18212b;margin:28px;line-height:1.45}h1,h2{margin:0 0 10px}h2{margin-top:22px;border-bottom:1px solid #bbb;padding-bottom:5px}p{margin:6px 0}table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:6px;text-align:left}button{padding:9px 14px;margin:0 0 15px}@media print{button{display:none}body{margin:10mm}}</style></head><body><button onclick="window.print()">Print / Save PDF</button><h1>FieldKit Pro — Service Report</h1><p>Job: '+esc(snapshot.jobId)+' · Report revision '+esc(snapshot.reportRevision)+' · '+esc(snapshot.generatedAt)+'</p>'+(snapshot.correctionReason?'<p>Correction reason: '+esc(snapshot.correctionReason)+'</p>':'')+'<h2>Site and equipment</h2><p>Site: '+esc(snapshot.siteSnapshot)+'</p><p>Technician: '+esc(snapshot.technician)+'</p><p>Asset: '+esc(asset.brand)+' '+esc(asset.model)+' · Serial: '+esc(asset.serial)+' · '+esc(asset.equipmentType)+'</p><h3>Nameplate and asset details</h3><table>'+assetDetails+'</table><h2>Reported complaint and initial condition</h2><p>'+esc(snapshot.complaint&&snapshot.complaint.reported)+'</p><p>'+esc(snapshot.initialCondition)+'</p><h2>Readings</h2><table><tr><th>Point</th><th>Value</th><th>Unit</th><th>Captured</th></tr>'+readingRows+'</table><h2>Diagnosis and work performed</h2><p><b>Diagnosis / findings:</b> '+esc(snapshot.diagnosis)+'</p><p><b>Work performed:</b> '+esc(snapshot.workPerformed)+'</p><p><b>Service call:</b> '+esc(call?call.id:"Not linked")+' · '+esc(call&&call.date||"")+'</p><p><b>Service findings:</b> '+esc(call&&call.findings||"")+'</p><p><b>Service work:</b> '+esc(call&&call.work||"")+'</p><h2>Parts used</h2><table><tr><th>Description</th><th>Part number</th><th>Quantity</th><th>Unit</th></tr>'+partRows+'</table><h2>Labor</h2><table><tr><th>Technician</th><th>Description</th><th>Hours</th></tr>'+laborRows+'</table><h2>Inspections</h2>'+inspections+'<h2>Operating restrictions</h2><ul>'+list(snapshot.operatingRestrictions)+'</ul><h2>Follow-up</h2><ul>'+list(snapshot.followUp)+'</ul><h2>Job status history</h2><ul>'+statusRows+'</ul><h2>Evidence photos</h2><ul>'+attachments+'</ul><p>Report generated from the frozen job record. This report does not replace site permits, OEM procedures or applicable safety requirements.</p></body></html>';
 }
 function addAttachment(db,id,ref,now){
  var job=findJob(db,id),allowed=["nameplate","condition","reading","repair","other"];
  if(!canEditJob(job)||job.report&&job.report.snapshot)throw new Error("This job is read-only until a corrected report revision is started.");
  if(!isRecord(ref)||!/^[A-Za-z0-9_-]{1,80}$/.test(String(ref.id||""))||!/^[A-Za-z0-9_-]{1,80}$/.test(String(ref.key||"")))throw new Error("Attachment identity is invalid");
  if(ref.store!=="i"||String(ref.key).indexOf("jobimg_"+job.id+"_")!==0)throw new Error("Attachment must use a unique job-scoped IndexedDB key");
  if(!/^image\/(jpeg|png|webp)$/.test(String(ref.mediaType||"")))throw new Error("Attachment media type is not supported");
  if(allowed.indexOf(ref.purpose)<0)throw new Error("Select a valid attachment purpose");
  job.attachmentRefs=Array.isArray(job.attachmentRefs)?job.attachmentRefs:[];
  if(job.attachmentRefs.some(function(x){return x&&String(x.id)===String(ref.id)||x&&String(x.key)===String(ref.key)}))throw new Error("Attachment is already linked to this job");
  var saved={id:String(ref.id),store:"i",key:String(ref.key),mediaType:String(ref.mediaType),capturedAt:String(ref.capturedAt||now||new Date().toISOString()),purpose:ref.purpose};
  job.attachmentRefs.push(saved);job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;return saved;
 }
 function render(db){
  db=db||{};var list=jobs(db),selectedId=root.FK_SELECTED_JOB_ID||"",selected=null;
  if(selectedId)selected=list.filter(function(j){return j&&String(j.id)===String(selectedId)})[0]||null;
  if(selected&&selected.report){if(selected.report.snapshot)freezeDeep(selected.report.snapshot);(selected.report.history||[]).forEach(function(h){if(h&&h.snapshot)freezeDeep(h.snapshot)})}
  if(selected&&root.FieldKitJobSchema){var correctionOpen=selected.report&&selected.report.correctionReason&&!selected.report.snapshot;if((selected.status==="completed"||selected.status==="cancelled")&&!correctionOpen)root.FieldKitJobSchema.clearActiveJob();else root.FieldKitJobSchema.setActiveJob(db,selected.id)}
  var unitOptions='<option value="">No registered asset yet (draft)</option>'+(Array.isArray(db.units)?db.units:[]).map(function(u){return'<option value="'+esc(u.id)+'">'+esc(u.site||u.name||u.id)+' · '+esc(u.type||"asset")+'</option>'}).join("");
  var html='<h2>Technician Work</h2><p class="m">One job record keeps the service visit, asset identity, complaint and linked inspections together. All records are saved locally on this device.</p>';
  html+='<div class="c"><h3>Start a service job</h3><div class="fg2"><label class="m">Site / location<input id="fkJobSite" placeholder="Building, floor, room, line or roof"></label><label class="m">Registered asset<select id="fkJobUnit">'+unitOptions+'</select></label><label class="m">Technician<input id="fkJobTech" placeholder="Technician name"></label></div><label class="m">Customer-reported complaint<textarea id="fkJobComplaint" placeholder="Record the reported symptom in the customer’s words where possible."></textarea></label><label class="m">Initial condition / observations<textarea id="fkJobInitial" placeholder="Record the condition observed before work begins."></textarea></label><button class="b" onclick="fkJobCreate()">Create job</button><p class="m">A job without a registered asset is saved as a draft. Select an existing asset before starting service or linking an inspection.</p></div>';
  if(selected){
   var closed=selected.status==="completed"||selected.status==="cancelled",correctionOpen=selected.report&&selected.report.correctionReason&&!selected.report.snapshot,readOnly=closed&&!correctionOpen,asset=selected.assetSnapshot||{},report=selected.report||{};
   var readings=Array.isArray(selected.readings)?selected.readings:[],parts=Array.isArray(selected.parts)?selected.parts:[],labor=Array.isArray(selected.labor)?selected.labor:[];
   html+='<div class="c"><h3>Job details</h3><p class="m">'+esc(selected.id)+' · Revision '+esc(selected.revision)+' · '+esc(selected.status)+'</p><div class="fg2"><label class="m">Site / location<input id="fkJobSiteEdit" value="'+esc(selected.siteSnapshot)+'" '+(readOnly?"disabled":"")+'></label><label class="m">Registered asset<select id="fkJobUnitEdit" '+(readOnly?"disabled":"")+'><option value="">No registered asset</option>'+(Array.isArray(db.units)?db.units:[]).map(function(u){return'<option value="'+esc(u.id)+'"'+(String(u.id)===String(selected.unitId||"")?" selected":"")+'>'+esc(u.site||u.name||u.id)+' · '+esc(u.type||"asset")+'</option>'}).join("")+'</select></label><label class="m">Technician<input id="fkJobTechEdit" value="'+esc(selected.technician)+'" '+(readOnly?"disabled":"")+'></label></div><label class="m">Customer complaint<textarea id="fkJobComplaintEdit" '+(readOnly?"disabled":"")+'>'+esc(selected.complaint&&selected.complaint.reported)+'</textarea></label><label class="m">Initial condition<textarea id="fkJobInitialEdit" '+(readOnly?"disabled":"")+'>'+esc(selected.initialCondition)+'</textarea></label><label class="m">Diagnosis / findings<textarea id="fkJobDiagnosisEdit" '+(readOnly?"disabled":"")+'>'+esc(selected.diagnosis)+'</textarea></label><label class="m">Work performed<textarea id="fkJobWorkEdit" '+(readOnly?"disabled":"")+'>'+esc(selected.workPerformed)+'</textarea></label><label class="m">Operating restrictions (one per line)<textarea id="fkJobRestrictionsEdit" '+(readOnly?"disabled":"")+'>'+esc((selected.operatingRestrictions||[]).join("\n"))+'</textarea></label><label class="m">Follow-up actions (one per line)<textarea id="fkJobFollowUpEdit" '+(readOnly?"disabled":"")+'>'+esc((selected.followUp||[]).join("\n"))+'</textarea></label>';
   html+='<p class="m">Asset snapshot: '+esc(asset.brand||"")+' '+esc(asset.model||"")+' · S/N '+esc(asset.serial||"not recorded")+' · '+esc(asset.equipmentType||"")+'</p>';
   html+='<button class="b" '+(readOnly?"disabled":"")+' onclick="fkJobSave()">Save job details</button> ';
   if(readOnly){
    if(report.snapshot)html+='<button class="g" onclick="fkJobViewReport()">View finalized report</button><p class="m">Report revision '+esc(report.revision)+' · '+esc(report.generatedAt)+' · Previous revisions: '+esc((report.history||[]).length)+'</p><label class="m">Correction reason<input id="fkJobCorrectionReason" placeholder="Why does this report need correction?"></label><button class="g" onclick="fkJobStartCorrection()">Start corrected report revision</button>';
    else if(selected.status==="completed")html+='<button class="g" onclick="fkJobFinalizeReport()">Finalize service report</button>';
    if(!report.snapshot)html+='<button class="g" data-job-id="'+esc(selected.id)+'" onclick="fkJobSetStatus(this.dataset.jobId,\'in_progress\')">Reopen job</button>';
   }else{
    html+='<button class="g" onclick="fkJobGo(\'log\')">Open service log</button><button class="g" onclick="fkJobGo(\'hvacAudit\')">HVAC inspection</button><button class="g" onclick="fkJobGo(\'equipmentAudit\')">Equipment inspection</button>';
    if(!closed)html+='<div class="fg2"><label class="m">Job status<select id="fkJobStatus">'+STATUSES.filter(function(st){return st!=="draft"||selected.status==="draft"}).map(function(st){return'<option value="'+st+'"'+(st===selected.status?" selected":"")+'>'+st.replace(/_/g," ")+'</option>'}).join("")+'</select></label><label class="m">Status reason<input id="fkJobReason" placeholder="Reason for status change"></label></div><button class="g" data-job-id="'+esc(selected.id)+'" onclick="fkJobSetStatus(this.dataset.jobId,document.getElementById(\'fkJobStatus\').value)">Update status</button>';
    if(correctionOpen)html+='<p class="m">Correction in progress: '+esc(report.correctionReason)+'</p><button class="g" onclick="fkJobFinalizeReport()">Finalize corrected report revision</button>';
   }
   html+='<h3>Readings</h3>'+(readings.length?readings.map(function(r){return'<p class="m">'+esc(r.point)+': '+esc(r.value)+' '+esc(r.unit)+' · '+esc(r.capturedAt)+'</p>'}).join(""):'<p class="m">No readings recorded.</p>')+'<div class="fg2"><label class="m">Reading point<input id="fkJobReadingPoint" placeholder="Suction pressure, discharge temp…" '+(readOnly?"disabled":"")+' ></label><label class="m">Value<input id="fkJobReadingValue" placeholder="Record exact observed value" '+(readOnly?"disabled":"")+' ></label><label class="m">Unit<input id="fkJobReadingUnit" placeholder="psig, °C, V, A…" '+(readOnly?"disabled":"")+' ></label></div><button class="g" '+(readOnly?"disabled":"")+' onclick="fkJobAddReading()">Add reading</button>';
   html+='<h3>Parts used</h3>'+(parts.length?parts.map(function(p){return'<p class="m">'+esc(p.description)+' · '+esc(p.quantity)+' '+esc(p.unit)+' · '+esc(p.partNumber||"No part number")+'</p>'}).join(""):'<p class="m">No parts recorded.</p>')+'<div class="fg2"><label class="m">Part description<input id="fkJobPartDescription" placeholder="Compressor, contactor, filter…" '+(readOnly?"disabled":"")+' ></label><label class="m">Part number<input id="fkJobPartNumber" placeholder="OEM / supplier part number" '+(readOnly?"disabled":"")+' ></label><label class="m">Quantity<input id="fkJobPartQty" type="number" min="0.01" step="any" placeholder="1" '+(readOnly?"disabled":"")+' ></label><label class="m">Unit<input id="fkJobPartUnit" placeholder="pcs, m, kg…" '+(readOnly?"disabled":"")+' ></label></div><button class="g" '+(readOnly?"disabled":"")+' onclick="fkJobAddPart()">Add part</button>';
   html+='<h3>Labor</h3>'+(labor.length?labor.map(function(l){return'<p class="m">'+esc(l.technician)+' · '+esc(l.hours)+' h · '+esc(l.description)+'</p>'}).join(""):'<p class="m">No labor entries recorded.</p>')+'<div class="fg2"><label class="m">Technician<input id="fkJobLaborTech" value="'+esc(selected.technician)+'" '+(readOnly?"disabled":"")+' ></label><label class="m">Hours<input id="fkJobLaborHours" type="number" min="0.01" step="any" placeholder="1.5" '+(readOnly?"disabled":"")+' ></label><label class="m">Work description<input id="fkJobLaborDescription" placeholder="Diagnosis, repair, testing…" '+(readOnly?"disabled":"")+' ></label></div><button class="g" '+(readOnly?"disabled":"")+' onclick="fkJobAddLabor()">Add labor</button>';
   html+='<h3>Evidence photos</h3>'+(Array.isArray(selected.attachmentRefs)&&selected.attachmentRefs.length?selected.attachmentRefs.map(function(r){return'<p class="m">'+esc(r.purpose)+' · '+esc(r.mediaType)+' · '+esc(r.capturedAt)+' <button class="g" data-photo-key="'+esc(r.key)+'" onclick="fkJobViewAttachment(this.dataset.photoKey)">View photo</button></p>'}).join(""):'<p class="m">No evidence photos attached.</p>')+'<div class="fg2"><label class="m">Photo purpose<select id="fkJobPhotoPurpose" '+(readOnly?"disabled":"")+'><option value="nameplate">Nameplate</option><option value="condition">Condition</option><option value="reading">Reading</option><option value="repair">Repair</option><option value="other">Other</option></select></label><label class="m">Add evidence photo<input id="fkJobPhoto" type="file" accept="image/*" capture="environment" onchange="fkJobAttach(this)" '+(readOnly?"disabled":"")+'></label></div><p class="m" id="fkJobPhotoStatus">Photos are stored in IndexedDB; the job keeps only a reference.</p>';
   html+='<p class="m">Service call: '+esc(selected.serviceCallId||"not linked")+' · Inspections: '+esc((selected.inspectionRefs||[]).length)+'</p><h3>Status history</h3>'+(Array.isArray(selected.statusHistory)&&selected.statusHistory.length?selected.statusHistory.map(function(x){return'<p class="m">'+esc(x.at)+' · '+esc(x.from)+' → '+esc(x.to)+' · '+esc(x.reason)+'</p>'}).join(""):'<p class="m">No status changes recorded.</p>')+'</div>';
  }
  html+='<h3>Saved jobs</h3>';
  if(!list.length)html+='<p class="m">No jobs have been created yet.</p>';
  else html+=list.slice().sort(function(a,b){return String(b.updatedAt||"").localeCompare(String(a.updatedAt||""))}).map(function(j){return'<div class="c"><b>'+esc(j.siteSnapshot||"Unspecified site")+'</b> · '+esc(j.status)+'<p class="m">'+esc(j.id)+' · '+esc(j.technician||"")+' · '+esc(j.complaint&&j.complaint.reported||"")+'</p><button class="g" data-job-id="'+esc(j.id)+'" onclick="fkJobOpen(this.dataset.jobId)">Open job</button></div>'}).join("");
  return html;
 }
 function persist(before){if(typeof root.save==="function"&&root.save())return true;root.DB.jobs=before;return false}
 function formValue(id){var el=root.document&&root.document.getElementById(id);return el?el.value:""}
 function createFromForm(){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[])),job;
  try{job=createJob(root.DB,{siteSnapshot:formValue("fkJobSite"),unitId:formValue("fkJobUnit"),technician:formValue("fkJobTech"),complaint:formValue("fkJobComplaint"),initialCondition:formValue("fkJobInitial")});if(!persist(before))return false;root.FK_SELECTED_JOB_ID=job.id;if(root.FieldKitJobSchema)root.FieldKitJobSchema.setActiveJob(root.DB,job.id);root.view();return true}
  catch(e){root.DB.jobs=before;if(typeof root.alert==="function")root.alert(e.message);return false}
 }
 function saveFromForm(){
  var id=root.FK_SELECTED_JOB_ID,before=JSON.parse(JSON.stringify(root.DB.jobs||[])),beforeCalls=JSON.parse(JSON.stringify(root.DB.calls||[]));
  try{updateJob(root.DB,id,{siteSnapshot:formValue("fkJobSiteEdit"),unitId:formValue("fkJobUnitEdit"),technician:formValue("fkJobTechEdit"),complaint:formValue("fkJobComplaintEdit"),initialCondition:formValue("fkJobInitialEdit"),diagnosis:formValue("fkJobDiagnosisEdit"),workPerformed:formValue("fkJobWorkEdit"),operatingRestrictions:formValue("fkJobRestrictionsEdit"),followUp:formValue("fkJobFollowUpEdit")});if(!persist(before)){root.DB.calls=beforeCalls;return false}root.view();return true}
  catch(e){root.DB.jobs=before;root.DB.calls=beforeCalls;if(typeof root.alert==="function")root.alert(e.message);return false}
 }
 function addReadingFromForm(){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
  try{addReading(root.DB,root.FK_SELECTED_JOB_ID,{point:formValue("fkJobReadingPoint"),value:formValue("fkJobReadingValue"),unit:formValue("fkJobReadingUnit")});if(!persist(before))return false;root.view();return true}
  catch(e){root.DB.jobs=before;if(root.alert)root.alert(e.message);return false}
 }
 function addPartFromForm(){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
  try{addPart(root.DB,root.FK_SELECTED_JOB_ID,{description:formValue("fkJobPartDescription"),partNumber:formValue("fkJobPartNumber"),quantity:formValue("fkJobPartQty"),unit:formValue("fkJobPartUnit")});if(!persist(before))return false;root.view();return true}
  catch(e){root.DB.jobs=before;if(root.alert)root.alert(e.message);return false}
 }
 function addLaborFromForm(){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
  try{addLabor(root.DB,root.FK_SELECTED_JOB_ID,{technician:formValue("fkJobLaborTech"),hours:formValue("fkJobLaborHours"),description:formValue("fkJobLaborDescription")});if(!persist(before))return false;root.view();return true}
  catch(e){root.DB.jobs=before;if(root.alert)root.alert(e.message);return false}
 }
 function finalizeFromForm(){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
  try{finalizeReport(root.DB,root.FK_SELECTED_JOB_ID);if(!persist(before))return false;root.view();return true}
  catch(e){root.DB.jobs=before;if(root.alert)root.alert(e.message);return false}
 }
 function startCorrectionFromForm(){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
  try{startReportCorrection(root.DB,root.FK_SELECTED_JOB_ID,formValue("fkJobCorrectionReason"));if(!persist(before))return false;if(root.FieldKitJobSchema)root.FieldKitJobSchema.setActiveJob(root.DB,root.FK_SELECTED_JOB_ID);root.view();return true}
  catch(e){root.DB.jobs=before;if(root.alert)root.alert(e.message);return false}
 }
 function viewFinalReport(){
  try{var job=findJob(root.DB,root.FK_SELECTED_JOB_ID);if(!job.report||!job.report.snapshot)throw new Error("No finalized report is available.");var win=root.open("about:blank","_blank");if(!win)throw new Error("The browser blocked the report window. Allow pop-ups and retry.");win.document.open();win.document.write(reportHtml(job.report.snapshot));win.document.close();return true}
  catch(e){if(root.alert)root.alert(e.message);return false}
 }
 function setStatusFromForm(id,next){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[])),reason=String(formValue("fkJobReason")||"").trim();
  if(next==="in_progress"&&findJob(root.DB,id).status!=="in_progress"&&(findJob(root.DB,id).status==="completed"||findJob(root.DB,id).status==="cancelled"))reason="Reopened by technician";
  try{transitionJob(root.DB,id,next,reason);if(!persist(before))return false;if(next==="completed"||next==="cancelled"){if(root.FieldKitJobSchema)root.FieldKitJobSchema.clearActiveJob()}else if(root.FieldKitJobSchema)root.FieldKitJobSchema.setActiveJob(root.DB,id);root.view();return true}
  catch(e){root.DB.jobs=before;if(typeof root.alert==="function")root.alert(e.message);return false}
 }
 function setPhotoStatus(message){var el=root.document&&root.document.getElementById("fkJobPhotoStatus");if(el)el.textContent=message}
 async function attachFromInput(input){
  var file=input&&input.files&&input.files[0];if(!file)return false;
  var store=root.FKJobPhotoStore,key="",staged=false,before=null;
  try{
   var job=findJob(root.DB,root.FK_SELECTED_JOB_ID);if(job.status==="completed"||job.status==="cancelled")throw new Error("Reopen the job before attaching evidence.");
   if(!store||typeof store.prepare!=="function"||typeof store.put!=="function"||typeof store.get!=="function"||typeof store.delete!=="function")throw new Error("Local photo storage is not ready. Reopen the Work tab and retry.");
   setPhotoStatus("Preparing and compressing photo…");
   var prepared=await store.prepare(file),attachmentId="att_"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
   key="jobimg_"+job.id+"_"+attachmentId;before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
   await store.put(key,prepared.dataUrl);staged=true;
   var verified=await store.get(key);if(verified!==prepared.dataUrl)throw new Error("Staged photo could not be verified after writing to IndexedDB.");
   addAttachment(root.DB,job.id,{id:attachmentId,store:"i",key:key,mediaType:prepared.mediaType,capturedAt:new Date().toISOString(),purpose:formValue("fkJobPhotoPurpose")||"other"});
   if(!root.save()){root.DB.jobs=before;throw new Error("Job record save failed. The new photo was removed if cleanup succeeded.");}
   setPhotoStatus("Evidence photo attached and verified.");root.view();return true;
  }catch(e){
   if(before)root.DB.jobs=before;
   var message=(e&&e.message)||String(e);
   if(staged&&store){try{await store.delete(key)}catch(cleanupError){message+=" Cleanup failed; the unlinked staged photo is retained for safe later cleanup. Reference key: "+key}}
   setPhotoStatus(message);if(typeof root.alert==="function")root.alert(message);return false;
  }finally{if(input)input.value=""}
 }
 function viewAttachment(key){
  try{
   var job=findJob(root.DB,root.FK_SELECTED_JOB_ID),ref=(job.attachmentRefs||[]).filter(function(x){return x&&x.key===key})[0];
   if(!ref)throw new Error("Photo reference not found on this job.");
   if(!root.FKJobPhotoStore)throw new Error("Local photo storage is unavailable.");
   var win=root.open("about:blank","_blank");if(!win){if(root.alert)root.alert("The browser blocked the photo window. Allow pop-ups and retry.");return}
   root.FKJobPhotoStore.get(ref.key).then(function(data){if(!data){win.close();if(root.alert)root.alert("The stored photo is missing. Restore it from a verified backup.");return}win.location.href=data}).catch(function(e){win.close();if(root.alert)root.alert("Could not open photo: "+e.message)});
  }catch(e){if(root.alert)root.alert(e.message)}
 }
 root.fkJobAttach=attachFromInput;root.fkJobViewAttachment=viewAttachment;
 function openJob(id){var job=findJob(root.DB,id),correctionOpen=job.report&&job.report.correctionReason&&!job.report.snapshot;root.FK_SELECTED_JOB_ID=job.id;if(root.FieldKitJobSchema){if((job.status==="completed"||job.status==="cancelled")&&!correctionOpen)root.FieldKitJobSchema.clearActiveJob();else root.FieldKitJobSchema.setActiveJob(root.DB,job.id)}root.tab="work";root.view()}
 function go(tabName){var job=findJob(root.DB,root.FK_SELECTED_JOB_ID),correctionOpen=job.report&&job.report.correctionReason&&!job.report.snapshot;if((job.status==="completed"||job.status==="cancelled")&&!correctionOpen){if(typeof root.alert==="function")root.alert("Start a corrected report revision before adding service records.");return false}if(!job.unitId){if(typeof root.alert==="function")root.alert("Select a registered asset before opening a service record or inspection.");return false}if(root.FieldKitJobSchema)root.FieldKitJobSchema.setActiveJob(root.DB,job.id);root.tab=tabName;root.view();return true}
 root.fkJobCreate=createFromForm;root.fkJobSave=saveFromForm;root.fkJobOpen=openJob;root.fkJobSetStatus=setStatusFromForm;root.fkJobGo=go;root.fkJobAddReading=addReadingFromForm;root.fkJobAddPart=addPartFromForm;root.fkJobAddLabor=addLaborFromForm;root.fkJobFinalizeReport=finalizeFromForm;root.fkJobStartCorrection=startCorrectionFromForm;root.fkJobViewReport=viewFinalReport;
 return{statuses:STATUSES,createJob:createJob,updateJob:updateJob,transitionJob:transitionJob,addReading:addReading,addPart:addPart,addLabor:addLabor,addAttachment:addAttachment,finalizeReport:finalizeReport,startReportCorrection:startReportCorrection,render:render,reportHtml:reportHtml};
});
