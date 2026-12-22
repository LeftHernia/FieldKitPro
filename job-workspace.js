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
 function snapshotUnit(unit){return unit?{brand:unit.brand||unit.manufacturer||unit.mfr||"",model:unit.model||"",serial:unit.serial||"",equipmentType:unit.type||unit.equipmentType||""}:null}
 function createJob(db,input,now){
  input=input||{};jobs(db);
  var site=String(input.siteSnapshot||"").trim(),technician=String(input.technician||"").trim(),complaint=String(input.complaint||"").trim(),unitId=String(input.unitId||"");
  if(!site)throw new Error("Site location is required");
  if(!technician)throw new Error("Technician name is required");
  if(!complaint)throw new Error("Customer complaint is required");
  var unit=unitId?findUnit(db,unitId):null;
  if(unitId&&!unit)throw new Error("Selected asset does not exist");
  var at=now||new Date().toISOString(),id="job_"+Date.now().toString(36)+Math.random().toString(36).slice(2,8),status=unit?"in_progress":"draft";
  var job={id:id,schemaVersion:1,status:status,createdAt:at,updatedAt:at,revision:1,unitId:unit?String(unit.id):null,siteSnapshot:site,assetSnapshot:snapshotUnit(unit),technician:technician,complaint:{reported:complaint,reportedAt:at,source:"customer"},initialCondition:String(input.initialCondition||"").trim(),readings:[],attachmentRefs:[],diagnosis:"",workPerformed:"",parts:[],labor:[],operatingRestrictions:[],followUp:[],serviceCallId:null,inspectionRefs:[],statusHistory:status==="in_progress"?[{from:"draft",to:"in_progress",at:at,reason:"Job created with a registered asset"}]:[],report:{generatedAt:null,snapshot:null},sync:{state:"local_only",idempotencyKey:id}};
  db.jobs.unshift(job);return job;
 }
 function updateJob(db,id,input,now){
  input=input||{};var job=findJob(db,id);
  if(job.status==="completed"||job.status==="cancelled")throw new Error("Closed jobs are read-only; explicitly reopen the job first");
  var site=String(input.siteSnapshot==null?job.siteSnapshot:input.siteSnapshot).trim(),technician=String(input.technician==null?job.technician:input.technician).trim(),complaint=String(input.complaint==null?(job.complaint&&job.complaint.reported):input.complaint).trim();
  if(!site)throw new Error("Site location is required");
  if(!technician)throw new Error("Technician name is required");
  if(!complaint)throw new Error("Customer complaint is required");
  if(job.serviceCallId&&complaint!==String(job.complaint&&job.complaint.reported||""))throw new Error("Complaint cannot be changed after a service call is linked");
  var unitId=input.unitId===undefined?job.unitId:String(input.unitId||"")||null,unit=unitId?findUnit(db,unitId):null;
  if(unitId&&!unit)throw new Error("Selected asset does not exist");
  if(String(unitId||"")!==String(job.unitId||"")&&(job.serviceCallId||(Array.isArray(job.inspectionRefs)&&job.inspectionRefs.length)))throw new Error("Asset cannot be changed after a service call or inspection is linked");
  job.siteSnapshot=site;job.technician=technician;job.complaint=Object.assign({},job.complaint||{},{reported:complaint});job.initialCondition=String(input.initialCondition==null?job.initialCondition:input.initialCondition).trim();
  if(String(unitId||"")!==String(job.unitId||"")){job.unitId=unit?String(unit.id):null;job.assetSnapshot=snapshotUnit(unit)}
  job.updatedAt=now||new Date().toISOString();job.revision=(Number(job.revision)||0)+1;return job;
 }
 function transitionJob(db,id,next,reason,now){
  var job=findJob(db,id),target=String(next||""),why=String(reason||"").trim();
  if(STATUSES.indexOf(target)<0)throw new Error("Unsupported job status");
  if(target===job.status)return job;
  if((job.status==="completed"||job.status==="cancelled")&&target!=="in_progress")throw new Error("Closed jobs must be explicitly reopened before another status change");
  if((job.status==="completed"||job.status==="cancelled")&&target==="in_progress"&&why!=="Reopened by technician")throw new Error("Reopening requires an explicit technician action");
  if(target!=="draft"&&!job.unitId)throw new Error("Select a registered asset before starting or advancing this job");
  if(!why)throw new Error("A reason is required for the status change");
  var at=now||new Date().toISOString();job.statusHistory=Array.isArray(job.statusHistory)?job.statusHistory:[];job.statusHistory.push({from:job.status,to:target,at:at,reason:why});job.status=target;job.updatedAt=at;job.revision=(Number(job.revision)||0)+1;return job;
 }
 function render(db){
  db=db||{};var list=jobs(db),selectedId=root.FK_SELECTED_JOB_ID||"",selected=null;
  if(selectedId)selected=list.filter(function(j){return j&&String(j.id)===String(selectedId)})[0]||null;
  if(selected&&root.FieldKitJobSchema){if(selected.status==="completed"||selected.status==="cancelled")root.FieldKitJobSchema.clearActiveJob();else root.FieldKitJobSchema.setActiveJob(db,selected.id)}
  var unitOptions='<option value="">No registered asset yet (draft)</option>'+(Array.isArray(db.units)?db.units:[]).map(function(u){return'<option value="'+esc(u.id)+'">'+esc(u.site||u.name||u.id)+' · '+esc(u.type||"asset")+'</option>'}).join("");
  var html='<h2>Technician Work</h2><p class="m">One job record keeps the service visit, asset identity, complaint and linked inspections together. All records are saved locally on this device.</p>';
  html+='<div class="c"><h3>Start a service job</h3><div class="fg2"><label class="m">Site / location<input id="fkJobSite" placeholder="Building, floor, room, line or roof"></label><label class="m">Registered asset<select id="fkJobUnit">'+unitOptions+'</select></label><label class="m">Technician<input id="fkJobTech" placeholder="Technician name"></label></div><label class="m">Customer-reported complaint<textarea id="fkJobComplaint" placeholder="Record the reported symptom in the customer’s words where possible."></textarea></label><label class="m">Initial condition / observations<textarea id="fkJobInitial" placeholder="Record the condition observed before work begins."></textarea></label><button class="b" onclick="fkJobCreate()">Create job</button><p class="m">A job without a registered asset is saved as a draft. Select an existing asset before starting service or linking an inspection.</p></div>';
  if(selected){
   var closed=selected.status==="completed"||selected.status==="cancelled",asset=selected.assetSnapshot||{};
   html+='<div class="c"><h3>Job details</h3><p class="m">'+esc(selected.id)+' · Revision '+esc(selected.revision)+' · '+esc(selected.status)+'</p><div class="fg2"><label class="m">Site / location<input id="fkJobSiteEdit" value="'+esc(selected.siteSnapshot)+'"></label><label class="m">Registered asset<select id="fkJobUnitEdit"><option value="">No registered asset</option>'+(Array.isArray(db.units)?db.units:[]).map(function(u){return'<option value="'+esc(u.id)+'"'+(String(u.id)===String(selected.unitId||"")?" selected":"")+'>'+esc(u.site||u.name||u.id)+' · '+esc(u.type||"asset")+'</option>'}).join("")+'</select></label><label class="m">Technician<input id="fkJobTechEdit" value="'+esc(selected.technician)+'"></label></div><label class="m">Customer complaint<textarea id="fkJobComplaintEdit">'+esc(selected.complaint&&selected.complaint.reported)+'</textarea></label><label class="m">Initial condition<textarea id="fkJobInitialEdit">'+esc(selected.initialCondition)+'</textarea></label>';
   html+='<p class="m">Asset snapshot: '+esc(asset.brand||"")+' '+esc(asset.model||"")+' · S/N '+esc(asset.serial||"not recorded")+' · '+esc(asset.equipmentType||"")+'</p>';
   html+='<button class="b" '+(closed?"disabled":"")+' onclick="fkJobSave()">Save job details</button> ';
   if(closed)html+='<button class="g" data-job-id="'+esc(selected.id)+'" onclick="fkJobSetStatus(this.dataset.jobId,\'in_progress\')">Reopen job</button>';
   else html+='<button class="g" onclick="fkJobGo(\'log\')">Open service log</button><button class="g" onclick="fkJobGo(\'hvacAudit\')">HVAC inspection</button><button class="g" onclick="fkJobGo(\'equipmentAudit\')">Equipment inspection</button>';
   if(!closed)html+='<div class="fg2"><label class="m">Job status<select id="fkJobStatus">'+STATUSES.filter(function(s){return s!=="draft"||selected.status==="draft"}).map(function(s){return'<option value="'+s+'"'+(s===selected.status?" selected":"")+'>'+s.replace(/_/g," ")+'</option>'}).join("")+'</select></label><label class="m">Status reason<input id="fkJobReason" placeholder="Reason for status change"></label></div><button class="g" data-job-id="'+esc(selected.id)+'" onclick="fkJobSetStatus(this.dataset.jobId,document.getElementById(\'fkJobStatus\').value)">Update status</button>';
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
  var id=root.FK_SELECTED_JOB_ID,before=JSON.parse(JSON.stringify(root.DB.jobs||[]));
  try{updateJob(root.DB,id,{siteSnapshot:formValue("fkJobSiteEdit"),unitId:formValue("fkJobUnitEdit"),technician:formValue("fkJobTechEdit"),complaint:formValue("fkJobComplaintEdit"),initialCondition:formValue("fkJobInitialEdit")});if(!persist(before))return false;root.view();return true}
  catch(e){root.DB.jobs=before;if(typeof root.alert==="function")root.alert(e.message);return false}
 }
 function setStatusFromForm(id,next){
  var before=JSON.parse(JSON.stringify(root.DB.jobs||[])),reason=String(formValue("fkJobReason")||"").trim();
  if(next==="in_progress"&&findJob(root.DB,id).status!=="in_progress"&&(findJob(root.DB,id).status==="completed"||findJob(root.DB,id).status==="cancelled"))reason="Reopened by technician";
  try{transitionJob(root.DB,id,next,reason);if(!persist(before))return false;if(next==="completed"||next==="cancelled"){if(root.FieldKitJobSchema)root.FieldKitJobSchema.clearActiveJob()}else if(root.FieldKitJobSchema)root.FieldKitJobSchema.setActiveJob(root.DB,id);root.view();return true}
  catch(e){root.DB.jobs=before;if(typeof root.alert==="function")root.alert(e.message);return false}
 }
 function openJob(id){var job=findJob(root.DB,id);root.FK_SELECTED_JOB_ID=job.id;if(root.FieldKitJobSchema){if(job.status==="completed"||job.status==="cancelled")root.FieldKitJobSchema.clearActiveJob();else root.FieldKitJobSchema.setActiveJob(root.DB,job.id)}root.tab="work";root.view()}
 function go(tabName){var job=findJob(root.DB,root.FK_SELECTED_JOB_ID);if(job.status==="completed"||job.status==="cancelled"){if(typeof root.alert==="function")root.alert("Reopen this job before adding service records.");return false}if(!job.unitId){if(typeof root.alert==="function")root.alert("Select a registered asset before opening a service record or inspection.");return false}if(root.FieldKitJobSchema)root.FieldKitJobSchema.setActiveJob(root.DB,job.id);root.tab=tabName;root.view();return true}
 root.fkJobCreate=createFromForm;root.fkJobSave=saveFromForm;root.fkJobOpen=openJob;root.fkJobSetStatus=setStatusFromForm;root.fkJobGo=go;
 return{statuses:STATUSES,createJob:createJob,updateJob:updateJob,transitionJob:transitionJob,render:render};
});
