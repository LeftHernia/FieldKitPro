(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root&&root.document&&typeof root.collectUnitReport==="function"){
    var queue=api.createReportQueue({
      getReports:function(){return root._getReports()},
      saveReports:function(list){return root._saveReports(list)},
      put:function(key,value){return root.iput(key,value)},
      get:function(key){return root.iget(key)},
      del:function(key){return root.idel(key)},
      collect:function(){return root.collectUnitReport()},
      fetch:function(){return root.fetch.apply(root,arguments)},
      refresh:function(){return root.fkRefreshSession()},
      endpoint:function(){var f=root.FKStorage||{};if(!f.projectUrl){f.projectUrl=root.localStorage.getItem("fk_sb_url")||"";f.publishableKey=root.localStorage.getItem("fk_sb_key")||"";if(f.projectUrl)f.reportEndpoint=f.projectUrl+"/functions/v1/submit-equipment-report";}return{url:f.reportEndpoint||"",key:f.publishableKey||""};},
      online:function(){return !!root.navigator.onLine},
      consent:function(){var e=root.document.getElementById("reportConsent");return !!(e&&e.checked)},
      site:function(){var e=root.document.getElementById("f_site");return e?String(e.value||"").trim():""},
      status:function(message){var e=root.document.getElementById("repSt");if(e)e.textContent=message;},
      count:function(list){var e=root.document.getElementById("repCnt");if(e)e.textContent="Queued audit reports: "+list.filter(function(r){return r.status!=="sent"}).length+" pending / "+list.length+" total";},
      button:function(disabled){var e=root.document.querySelector('button[onclick="sendUnitReport()"]');if(e)e.disabled=disabled;},
      alert:function(message){root.alert(message)},
      download:function(filename,text){var blob=new Blob([text],{type:"application/json"}),a=root.document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();},
      log:function(){if(root.console&&root.console.warn)root.console.warn.apply(root.console,arguments);}
    });
    root.FieldKitReportQueue=queue;
    root.sendUnitReport=queue.send;
    root.syncQueuedReports=queue.sync;
    root.exportAuditReports=queue.export;
    root._postReport=queue.post;
    queue.migrateLegacy().then(function(){if(root.navigator&&root.navigator.onLine)queue.sync();}).catch(function(e){if(root.console&&root.console.warn)root.console.warn("Legacy report image migration deferred:",e);});
  }
})(typeof window!=="undefined"?window:typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function safeId(v){return typeof v==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(v);}
function safeImage(v){return typeof v==="string"&&v.length<=12*1024*1024&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);}
function fingerprint(rep){
 var img=String(rep.nameplateImageDataUrl||""),thumb=String(rep.thumbnailDataUrl||"");
 var value=JSON.stringify({unit:rep.unit||{},rawOcr:rep.rawOcr||"",reportType:rep.reportType||"",ocrStatus:rep.ocrStatus||"",image:[img.length,img.slice(0,96),img.slice(-96)],thumbnail:[thumb.length,thumb.slice(0,64)]});
 var a=2166136261,b=2246822519;
 for(var i=0;i<value.length;i++){var c=value.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,3266489917);}
 return (a>>>0).toString(36)+"-"+(b>>>0).toString(36)+"-"+value.length.toString(36);
}
function createReportQueue(deps){
 var sendBusy=false,syncBusy=false,inFlight=Object.create(null),migrationPromise=Promise.resolve(false);
 function status(m){if(deps.status)deps.status(m);}
 function count(list){if(deps.count)deps.count(list);}
 function reports(){var r=deps.getReports();return Array.isArray(r)?r:[];}
 function save(list){return deps.saveReports(list)===true;}
 function put(k,v){if(typeof deps.put!=="function")return Promise.reject(new Error("IndexedDB photo storage is unavailable."));return Promise.resolve(deps.put(k,v));}
 function get(k){if(typeof deps.get!=="function")return Promise.reject(new Error("IndexedDB photo storage is unavailable."));return Promise.resolve(deps.get(k));}
 function del(k){if(typeof deps.del!=="function")return Promise.resolve();return Promise.resolve(deps.del(k)).catch(function(){});}
 function endpoint(){return typeof deps.endpoint==="function"?deps.endpoint():{url:"",key:""};}
 function online(){return typeof deps.online==="function"?deps.online():false;}
 function cleanup(refs){return Promise.all((refs||[]).map(del));}
 function persistImages(rep){
  var refs=[];
  var full=rep.nameplateImageDataUrl,thumb=rep.thumbnailDataUrl;
  if(full&&!safeImage(full))return Promise.reject(new Error("The nameplate image is not a supported JPEG, PNG or WebP data URL."));
  if(thumb&&!safeImage(thumb))return Promise.reject(new Error("The thumbnail image is not a supported JPEG, PNG or WebP data URL."));
  var chain=Promise.resolve();
  if(full){if(!safeId(rep.id))return Promise.reject(new Error("Report identifier is invalid."));rep.imageRef="reportimg_"+rep.id;refs.push(rep.imageRef);chain=chain.then(function(){return put(rep.imageRef,full)});}
  if(thumb){if(!safeId(rep.id))return Promise.reject(new Error("Report identifier is invalid."));rep.thumbnailRef="reportthumb_"+rep.id;refs.push(rep.thumbnailRef);chain=chain.then(function(){return put(rep.thumbnailRef,thumb)});}
  return chain.then(function(){delete rep.nameplateImageDataUrl;delete rep.thumbnailDataUrl;return refs;}).catch(function(e){return cleanup(refs).then(function(){throw e;});});
 }
 function hydrate(rep){
  var payload=Object.assign({},rep),tasks=[];
  if(rep.imageRef)tasks.push(get(rep.imageRef).then(function(v){if(!v)throw new Error("Queued nameplate photo is missing from local IndexedDB.");payload.nameplateImageDataUrl=v;}));
  if(rep.thumbnailRef)tasks.push(get(rep.thumbnailRef).then(function(v){if(!v)throw new Error("Queued thumbnail is missing from local IndexedDB.");payload.thumbnailDataUrl=v;}));
  delete payload.imageRef;delete payload.thumbnailRef;
  return Promise.all(tasks).then(function(){return payload;});
 }
 function post(payload){
  var id=String(payload.id||"");
  if(id&&inFlight[id])return inFlight[id];
  var cfg=endpoint();
  if(!cfg.url||!cfg.key||!online())return Promise.resolve(false);
  var p=Promise.resolve(deps.refresh()).then(function(token){
   if(!token)return false;
   return deps.fetch(cfg.url,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token,"apikey":cfg.key,"Idempotency-Key":String(payload.idempotencyKey||payload.id||"")},body:JSON.stringify(payload)}).then(function(response){
    if(!response||!response.ok)throw new Error("Report API returned "+(response?response.status:"no response"));
    if(response.status===204)return true;
    return response.text().then(function(){return true;});
   });
  }).catch(function(e){if(deps.log)deps.log("FieldKit report sync deferred:",e);return false;});
  if(id){inFlight[id]=p.then(function(v){delete inFlight[id];return v;},function(){delete inFlight[id];return false;});return inFlight[id];}
  return p;
 }
 function duplicate(list,rep){
  var now=Date.now(),fp=rep.clientFingerprint;
  return list.some(function(old){if(!old||old.status==="sent"||old.clientFingerprint!==fp)return false;var age=now-Date.parse(old.createdAt||"");return Number.isFinite(age)&&age>=0&&age<120000;});
 }
 function migrateLegacy(){
  var original=reports(),list=JSON.parse(JSON.stringify(original)),created=[],changed=false,chain=Promise.resolve();
  list.forEach(function(rep){
   if(!rep||!safeId(rep.id))return;
   if(!rep.clientFingerprint){rep.clientFingerprint=fingerprint(rep);changed=true;}
   if(rep.nameplateImageDataUrl&&!rep.imageRef){var key="reportimg_"+rep.id,value=rep.nameplateImageDataUrl;if(!safeImage(value))return;created.push(key);changed=true;chain=chain.then(function(){return put(key,value).then(function(){rep.imageRef=key;delete rep.nameplateImageDataUrl;});});}
   if(rep.thumbnailDataUrl&&!rep.thumbnailRef){var tkey="reportthumb_"+rep.id,tvalue=rep.thumbnailDataUrl;if(!safeImage(tvalue))return;created.push(tkey);changed=true;chain=chain.then(function(){return put(tkey,tvalue).then(function(){rep.thumbnailRef=tkey;delete rep.thumbnailDataUrl;});});}
  });
  if(!changed){migrationPromise=Promise.resolve(false);return migrationPromise;}
  migrationPromise=chain.then(function(){if(!save(list))throw new Error("Could not persist migrated report queue.");count(list);return true;}).catch(function(e){return cleanup(created).then(function(){if(deps.log)deps.log("Legacy report migration deferred:",e);return false;});});return migrationPromise;
 }
 function send(){
  return migrationPromise.then(function(){return sendNow();});
 }
 function sendNow(){
  if(sendBusy){status("Report submission is already in progress. Please wait.");return Promise.resolve(false);}
  if(syncBusy){status("Queued report synchronization is in progress. Wait for it to finish before submitting another report.");return Promise.resolve(false);}
  if(typeof deps.consent==="function"&&!deps.consent()){status("Please confirm the cloud data-upload notice before sending.");return Promise.resolve(false);}
  if(typeof deps.site==="function"&&!deps.site()){status("Enter the site location before sending this equipment report.");return Promise.resolve(false);}
  var rep=deps.collect(),has=Object.keys(rep.unit||{}).some(function(k){return rep.unit[k]&&k!=="pmIntervalDays"&&k!=="site";});
  if(!has){status("Enter or scan equipment details first.");return Promise.resolve(false);}
  var now=new Date();rep.id="rep_"+now.getTime()+"_"+Math.random().toString(36).slice(2,8);rep.createdAt=now.toISOString();rep.appVersion="v47";rep.status="queued";rep.idempotencyKey=rep.id;rep.clientFingerprint=fingerprint(rep);
  var list=reports();list.forEach(function(old){if(old&&!old.clientFingerprint)old.clientFingerprint=fingerprint(old);});if(duplicate(list,rep)){status("This same report is already queued. No duplicate was added.");return Promise.resolve(false);}
  sendBusy=true;if(deps.button)deps.button(true);
  var refs=[];
  return persistImages(rep).then(function(keys){refs=keys;list.push(rep);if(!save(list))throw new Error("Device storage is full. The report was not queued.");status("Report saved on this device. Attempting secure cloud delivery…");return hydrate(rep).then(post).then(function(ok){if(ok){rep.status="sent";rep.sentAt=new Date().toISOString();if(save(list))status("Cloud endpoint acknowledged the report.");else status("Cloud endpoint acknowledged the report, but the local status could not be saved. Check the cloud queue before retrying.");}else status("Report remains queued on this device. Cloud delivery was not confirmed.");count(list);return !!ok;});}).catch(function(e){if(list.indexOf(rep)>=0){list=list.filter(function(x){return x!==rep;});save(list);}return cleanup(refs).then(function(){status("Report was not queued: "+(e&&e.message||String(e)));return false;});}).then(function(ok){sendBusy=false;if(deps.button)deps.button(false);return ok;},function(e){sendBusy=false;if(deps.button)deps.button(false);status("Report queue error: "+(e&&e.message||String(e)));return false;});
 }
 function sync(){
  return migrationPromise.then(function(){return syncNow();});
 }
 function syncNow(){
  if(syncBusy||sendBusy||!online())return Promise.resolve(false);
  var list=reports(),pending=list.filter(function(r){return r&&r.status!=="sent";});
  if(!pending.length){count(list);return Promise.resolve(true);}
  syncBusy=true;
  var chain=Promise.resolve(),sent=0;
  pending.forEach(function(rep){chain=chain.then(function(){return hydrate(rep).then(post).then(function(ok){if(ok){rep.status="sent";rep.sentAt=new Date().toISOString();if(!save(list))throw new Error("Cloud accepted report but local acknowledgement could not be saved.");sent++;}count(list);});}).catch(function(e){if(deps.log)deps.log("Queued report remains pending:",e);});});
  return chain.then(function(){count(list);return sent>0;}).finally(function(){syncBusy=false;});
 }
 function exportReports(){
  var list=reports();
  if(!list.length){if(deps.alert)deps.alert("No audit reports queued yet.");return Promise.resolve(false);}
  return Promise.all(list.map(hydrate)).then(function(full){var text=JSON.stringify(full,null,2);if(deps.download)deps.download("fieldkit-audit-reports-v47.json",text);return true;}).catch(function(e){if(deps.alert)deps.alert("Could not export report photos: "+(e&&e.message||String(e)));return false;});
 }
 return{send:send,sync:sync,post:post,hydrate:hydrate,persistImages:persistImages,migrateLegacy:migrateLegacy,export:exportReports,fingerprint:fingerprint,_state:function(){return{sendBusy:sendBusy,syncBusy:syncBusy,inFlight:Object.keys(inFlight)};}};
}
return{version:"46.0.0",createReportQueue:createReportQueue,safeId:safeId,safeImage:safeImage,fingerprint:fingerprint};
});
