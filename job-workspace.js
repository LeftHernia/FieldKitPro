(function(root){
"use strict";
var pending=null;
var fields=["complaint","condition","readings","diagnosis","work","parts","labor","restrictions","followup"];
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var assetQuery="";
function jobs(){return Array.isArray(root.DB&&root.DB.jobs)?root.DB.jobs:[]}
function find(id){return jobs().filter(function(j){return String(j.id)===String(id)})[0]||null}
function active(){return find(root.FieldKitJobContext.getActiveJobId())}
function unit(id){return (root.DB.units||[]).filter(function(u){return String(u.id)===String(id)})[0]||null}
function field(k){var e=root.document.getElementById("job_"+k);return e?String(e.value||"").trim():""}
function clone(v){return JSON.parse(JSON.stringify(v))}
function persist(before){if(root.save())return true;root.DB=before;return false}
function saveForm(){
 var id=field("id"),asset=field("asset"),u=unit(asset),existing=id?find(id):null;
 if(!u){root.alert("Select a saved asset first.");return null}
 if(id&&!existing){root.alert("Job not found.");return null}
 if(existing&&["completed","cancelled"].indexOf(existing.status)>=0){root.alert("This job is closed.");return null}
 if(existing&&String(existing.unitId||existing.unit||"")!==asset&&(existing.serviceCallId||(existing.pmCallIds||[]).length||(existing.inspectionRefs||[]).length)){root.alert("The asset cannot change after records are linked.");return null}
 var before=clone(root.DB),now=new Date().toISOString();
 try{
  root.FieldKitJobSchema.migrateDatabase(root.DB);
  var j=existing||{id:"job_"+root.uid(),createdAt:now,status:"in_progress",inspectionRefs:[],pmCallIds:[]};
  j.unitId=asset;j.siteSnapshot=u.site||u.name||"";j.updatedAt=now;
  fields.forEach(function(k){j[k]=field(k)});
  if(!existing)root.DB.jobs.push(j);
  root.FieldKitJobSchema.validateJobLinks(root.DB);
  if(!persist(before))return null;
  try{root.FieldKitJobContext.setActiveJob(j.id,root.DB)}catch(e){root.alert("Job saved, but active selection could not be stored: "+e.message)}
  pending=null;
  return j;
 }catch(e){root.DB=before;root.alert(e.message||String(e));return null}
}
function render(){
 var j=active(),selected=j?String(j.unitId||j.unit||""):String(pending&&pending.asset||"");
 var opts='<option value="">Select asset</option>'+(root.DB.units||[]).map(function(u){return '<option value="'+esc(u.id)+'"'+(String(u.id)===selected?" selected":"")+'>'+esc([u.site||u.name,u.brand,u.model,u.serial].filter(Boolean).join(" · "))+'</option>'}).join("");
 var labels={complaint:"Complaint / symptoms",condition:"Initial condition",readings:"Readings and evidence notes",diagnosis:"Diagnosis",work:"Work performed",parts:"Parts used",labor:"Labor / time",restrictions:"Operational restrictions",followup:"Follow-up"};
 var list=jobs().map(function(x){return '<div><button class="g" data-job-id="'+esc(x.id)+'" onclick="FieldKitJobWorkspace.open(this.dataset.jobId)">'+esc(x.siteSnapshot||x.id)+' · '+esc(x.complaint||x.status)+'</button><button class="g" data-job-id="'+esc(x.id)+'" onclick="FieldKitJobWorkspace.exportReport(this.dataset.jobId)">HTML report</button><button class="g" data-job-id="'+esc(x.id)+'" onclick="FieldKitJobWorkspace.exportReportJSON(this.dataset.jobId)">JSON</button></div>'}).join("");
 var query=assetQuery.toLowerCase(),assetMatches=(root.DB.units||[]).filter(function(u){return !query||[u.site,u.name,u.type,u.brand,u.model,u.serial,u.id].join(" ").toLowerCase().indexOf(query)>=0}).slice(0,12);var assetFinder='<div class="c"><h3>Find asset history</h3><label class="m" for="work_asset_search">Search saved equipment assets</label><input id="work_asset_search" aria-label="Search saved equipment assets by site, tag, brand, model or serial" placeholder="Search site, asset tag, brand, model or serial" value="'+esc(assetQuery)+'" oninput="FieldKitJobWorkspace.filterAssets(this.value)"><div>'+assetMatches.map(function(u){return '<button class="g" data-asset-id="'+esc(u.id)+'" onclick="FieldKitJobWorkspace.assetHistory(this.dataset.assetId)">'+esc([u.site||u.name,u.brand,u.model,u.serial].filter(Boolean).join(" · ")||u.id)+' · History</button>'}).join("")+(assetMatches.length?"":'<p class="m">No matching saved assets.</p>')+'</div></div>';return '<h2>Work</h2><p class="m" role="note">Job notes are stored only in this browser on this device. Include only necessary customer/site details; exported reports may contain the same information.</p>'+assetFinder+'<div class="c"><h3>'+(j?"Continue job":"New service job")+'</h3><input type="hidden" id="job_id" value="'+esc(j&&j.id||"")+'"><label class="m">Asset / site<select id="job_asset">'+opts+'</select></label>'+
 fields.map(function(k){return '<label class="m">'+labels[k]+'<textarea id="job_'+k+'">'+esc(j&&j[k]||pending&&pending[k]||"")+'</textarea></label>'}).join("")+
 '<label class="k"><input id="job_alsoSaveUnit" type="checkbox" checked> Also save/update unit in Assets</label><button class="b" type="button" onclick="saveWorkServiceReport()">Save service report</button><span id="jobReportStatus" class="m" role="status" aria-live="polite"></span><button class="b" onclick="FieldKitJobWorkspace.save()">Save job</button>'+(j?'<button class="g" onclick="FieldKitJobWorkspace.exportReportJSON(\"'+esc(j.id)+'\")">Export JSON report</button>':"")+'<button class="g" onclick="FieldKitJobWorkspace.newAsset()">Create / edit asset</button><button class="g" onclick="FieldKitJobWorkspace.route(\'units\')">Asset / nameplate</button><button class="g" onclick="FieldKitJobWorkspace.route(\'inspect\')">Inspect</button><button class="g" onclick="FieldKitJobWorkspace.route(\'log\')">Service log</button><button class="g" onclick="FieldKitJobWorkspace.route(\'pm\')">PM visit</button><button class="g" onclick="FieldKitJobWorkspace.report()">Export job report</button><button class="g" onclick="FieldKitJobWorkspace.complete()">Complete job</button></div>'+
 '<div class="c"><h3>Jobs</h3><button class="g" onclick="FieldKitJobWorkspace.newJob()">New job</button>'+list+'</div>';
}
function open(id){var j=find(id);if(j&&["completed","cancelled"].indexOf(j.status)>=0)return exportReport(id);try{pending=null;root.FieldKitJobContext.setActiveJob(id,root.DB);root.FK_JOB_ROUTE="";root.tab="work";root.view()}catch(e){root.alert(e.message)}}
function newJob(){try{pending=null;root.FieldKitJobContext.clearActiveJob();root.FK_JOB_ROUTE="";root.tab="work";root.view()}catch(e){root.alert(e.message)}}
function startForAsset(id){if(!unit(id))return;pending={asset:String(id)};try{root.FieldKitJobContext.clearActiveJob();root.FK_JOB_ROUTE="";root.tab="work";root.view()}catch(e){root.alert(e.message)}}
function save(){var j=saveForm();if(j){root.FK_JOB_ROUTE="";root.view()}return !!j}
function route(target){
 var j=saveForm();if(!j)return;
 if(target==="inspect"){root.FK_JOB_ROUTE="inspect";root.tab="inspect"}
 else{root.FK_JOB_ROUTE=target;root.tab=target}
 root.view();
 if(target==="units"&&typeof root.editUnit==="function")root.editUnit(j.unitId);
 if(target==="log"){
  var sel=root.document.getElementById("cu");if(sel)sel.value=j.unitId;
  var complaint=root.document.getElementById("cc");if(complaint&&!complaint.value)complaint.value=j.complaint||"";
 }
}
function inspect(kind){
 if(["hvacAudit","equipmentAudit"].indexOf(kind)<0)return;
 var fromJob=root.FK_JOB_ROUTE==="inspect";root.FK_JOB_ROUTE=fromJob?"inspect":"";root.tab=kind;root.view();if(fromJob)prepareInspection(kind);
}
function newAsset(){
 if(active()){var j=saveForm();if(!j)return;root.FK_JOB_ROUTE="units";root.tab="units";root.view();return}
 pending={};fields.forEach(function(k){pending[k]=field(k)});
 root.FK_JOB_ROUTE="units";root.tab="units";root.view();
}
function back(){root.FK_JOB_ROUTE="";root.tab="work";root.view()}
function inspectView(){return root.FieldKitUX?root.FieldKitUX.inspectionMenu():"<h2>Inspect</h2>"}
function inspectDomain(domain){
 if(!root.FieldKitUX||!root.FieldKitUX.domains[domain])return;
 var kind=domain==="hvacr"?"hvacAudit":"equipmentAudit",j=active(),asset=j?unit(j.unitId):null,actual=asset?root.FieldKitUX.domainForUnit(asset,root.CAT):"";
 if(actual&&actual!==domain){root.alert("The active job asset belongs to "+root.FieldKitUX.domains[actual].label+". Select that inspection domain or choose the matching job.");return}
 var fromJob=root.FK_JOB_ROUTE==="inspect";root.FK_INSPECTION_DOMAIN=domain;root.FK_JOB_ROUTE=fromJob?"inspect":"";root.tab=kind;root.view();
 root.FieldKitUX.selectAuditFamily(domain,asset&&asset.type,root.document,asset&&asset.id);
 if(fromJob)prepareInspection(kind,domain)
}
function prepareInspection(kind,domain){
 var j=active();if(!j||root.FK_JOB_ROUTE!=="inspect")return;
 domain=domain||root.FK_INSPECTION_DOMAIN|| (kind==="hvacAudit"?"hvacr":"kitchen");
 root.FK_JOB_ROUTE=kind;
 var asset=unit(j.unitId);
 if(root.FieldKitUX&&root.FieldKitUX.selectAuditFamily)root.FieldKitUX.selectAuditFamily(domain,asset&&asset.type,root.document,j.unitId);else{var prefix=kind==="hvacAudit"?"hva":"eka",sel=root.document.getElementById(prefix+"-unit"),api=kind==="hvacAudit"?root.FieldKitHVACAudit:root.FieldKitEquipmentAudit;if(sel){sel.value=j.unitId;if(api&&api.unitChanged)api.unitChanged()}}
}
function link(kind,record){
 var route=root.FK_JOB_ROUTE,expected=kind==="serviceCall"?(record.type==="PM"?"pm":"log"):kind==="hvac"?"hvacAudit":"equipmentAudit";
 if(route!==expected)return function(){};
 var j=active();if(!j)throw new Error("Select an active job first.");
 return root.FieldKitJobRecords.linkRecord(root.DB,record,kind,j.id);
}
function complete(){
 var j=saveForm();if(!j)return;
 if(!j.complaint||!j.diagnosis||!j.work||!(j.inspectionRefs||[]).length){root.alert("Record the complaint, diagnosis, work and an inspection before completing the job.");return}
 var before=clone(root.DB);j.status="completed";j.updatedAt=new Date().toISOString();
 if(!persist(before))return;
 root.FieldKitJobContext.clearActiveJob();root.FK_JOB_ROUTE="";root.view();
}
async function report(){var j=saveForm();if(j)return exportReport(j.id)}
async function exportReport(id,format){
 var j=find(id);if(!j){root.alert("Job not found.");return}
 try{
  root.FieldKitJobSchema.validateJobLinks(root.DB);
  var u=unit(j.unitId);if(!u)throw new Error("Linked asset is missing.");var photo=await root.iget(j.unitId),originalPhoto=null;if(u.img&&!photo)throw new Error("Nameplate preview is missing. Restore it before exporting.");if(u.originalPhotoKey){var originalBlob=await root.iget(u.originalPhotoKey);if(!originalBlob)throw new Error("Original unmodified nameplate photo is missing. Restore it before exporting.");originalPhoto=await root.FieldKitPhotoEvidence.blobToDataURL(originalBlob);if(u.originalPhotoMimeType&&String(originalBlob.type||"").toLowerCase()!==String(u.originalPhotoMimeType).toLowerCase())throw new Error("Original photo MIME type does not match its saved evidence metadata.");}
  var calls=(root.DB.calls||[]).filter(function(x){return String(x.jobId||"")===String(j.id)});
  var inspections=(root.DB.hvacAudits||[]).concat(root.DB.equipmentAudits||[]).filter(function(x){return String(x.jobId||"")===String(j.id)});
  var tech={};try{tech=JSON.parse(root.localStorage.getItem("fk_technician")||"{}")}catch(ignore){}var payload={format:"FieldKitProJobReport",generatedAt:new Date().toISOString(),technician:{name:tech.name||"",email:tech.email||""},job:clone(j),asset:clone(u),serviceCalls:clone(calls),inspections:clone(inspections),nameplatePhoto:originalPhoto||photo||null,nameplatePreviewPhoto:photo||null,originalPhotoMimeType:u.originalPhotoMimeType||"",originalPhotoName:u.originalPhotoName||""};
  payload.asset.electricalSummary=root.FieldKitUX?root.FieldKitUX.currentSummary(u):"";
  var image=typeof (photo||originalPhoto)==="string"&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(photo||originalPhoto)?'<img alt="Nameplate evidence preview" style="max-width:100%" src="'+esc(photo||originalPhoto)+'">':"";
  var html='<!doctype html><html lang="en"><meta charset="utf-8"><title>FieldKit Pro service report</title><h1>Service report</h1><p>Job '+esc(j.id)+' · '+esc(payload.generatedAt)+'</p><h2>Job details</h2><pre>'+esc(JSON.stringify(payload.job,null,2))+'</pre><h2>Asset</h2><h3>Electrical summary</h3><p>'+esc(payload.asset.electricalSummary)+'</p>'+(root.FieldKitUX?root.FieldKitUX.renderElectricalDetails(u,esc):"")+'<pre>'+esc(JSON.stringify(payload.asset,null,2))+'</pre>'+image+'<h2>Service calls</h2><pre>'+esc(JSON.stringify(payload.serviceCalls,null,2))+'</pre><h2>Inspections</h2><pre>'+esc(JSON.stringify(payload.inspections,null,2))+'</pre><h2>Report data</h2><pre>'+esc(JSON.stringify(payload,null,2))+'</pre></html>';
  var isJson=format==="json",blob=new Blob([isJson?JSON.stringify(payload,null,2):html],{type:isJson?"application/json":"text/html"}),url=URL.createObjectURL(blob),a=root.document.createElement("a");
  a.href=url;a.download="fieldkit-job-"+j.id+(isJson?".json":".html");a.click();setTimeout(function(){URL.revokeObjectURL(url)},1500);
 }catch(e){root.alert("Report export failed: "+(e.message||String(e)))}
}
function exportReportJSON(id){return exportReport(id,"json")}
function filterAssets(value){assetQuery=String(value||"");root.view();var input=root.document.getElementById("work_asset_search");if(input){input.focus();input.setSelectionRange(assetQuery.length,assetQuery.length)}}
function assetHistory(id){if(typeof root.assetHistory==="function")root.assetHistory(id)}
function recordPM(record,schedule){
 if(!record||record.type!=="PM"||!record.id||!record.unit)throw new Error("A valid asset-linked PM record is required.");
 var before=clone(root.DB),u=unit(record.unit);if(!u)throw new Error("The PM asset no longer exists.");
 var j=active(),created=false;
 if(j&&String(j.unitId||j.unit||"")!==String(record.unit))throw new Error("The active job belongs to a different asset. Select the matching job or start a new PM job.");
 try{
  if(!j){var now=new Date().toISOString();j={id:"job_"+root.uid(),createdAt:now,updatedAt:now,status:"in_progress",unitId:String(record.unit),siteSnapshot:u.site||u.name||"",complaint:"Preventive maintenance",condition:"",readings:"",diagnosis:"PM checklist completed",work:record.work||"Preventive maintenance visit",parts:"",labor:"",restrictions:"",followup:"",inspectionRefs:[],pmCallIds:[]};root.DB.jobs=root.DB.jobs||[];root.DB.jobs.push(j);created=true;}
  root.FieldKitJobRecords.linkRecord(root.DB,record,"serviceCall",j.id);
  root.DB.calls=root.DB.calls||[];u.lastPM=String(record.date||schedule&&schedule.lastCompletedAt||"");
  j.pmSchedule=clone(schedule||{});j.updatedAt=new Date().toISOString();
  if(created){j.status="completed";j.completedAt=j.updatedAt;}
  root.DB.calls.push(record);
  root.FieldKitJobSchema.validateJobLinks(root.DB);
  if(!root.save())throw new Error("PM completion could not be durably saved.");
  return j;
 }catch(error){root.DB=before;throw error;}
}
function more(){return '<h2>More</h2><div class="c">'+[["home","Dashboard"],["log","Service log"],["tools","Calculators / settings"],["dev","Devices"],["sym","Symbols"],["ai","AI prompts"]].map(function(x){return '<button class="g" data-section="'+x[0]+'" onclick="FieldKitJobWorkspace.section(this.dataset.section)">'+esc(x[1])+'</button>'}).join("")+"</div>"}
function section(t){if(["home","log","tools","dev","sym","ai"].indexOf(t)<0)return;root.FK_JOB_ROUTE="";root.tab=t;root.view()}
var api={more:more,section:section,startForAsset:startForAsset,newAsset:newAsset,inspect:inspect,inspectDomain:inspectDomain,inspectView:inspectView,back:back,exportReport:exportReport,exportReportJSON:exportReportJSON,render:render,open:open,newJob:newJob,save:save,route:route,prepareInspection:prepareInspection,link:link,recordPM:recordPM,filterAssets:filterAssets,assetHistory:assetHistory,complete:complete,report:report,active:active};
root.FieldKitJobWorkspace=api;
})(typeof window!=="undefined"?window:globalThis);
