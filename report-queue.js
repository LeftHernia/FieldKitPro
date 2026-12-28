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
      site:function(){var e=root.document.getElementById("f_site");return e?String(e.value||"").trim():""},
      status:function(message){var e=root.document.getElementById("repSt");if(e)e.textContent=message;},
      count:function(list){var e=root.document.getElementById("repCnt");if(e)e.textContent="Saved service reports: "+list.length;},
      button:function(disabled){var e=root.document.querySelector('button[onclick="sendUnitReport()"]');if(e)e.disabled=disabled;},
      alert:function(message){root.alert(message);},
      download:function(filename,text){var blob=new Blob([text],{type:"application/json"}),a=root.document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();},
      log:function(){if(root.console&&root.console.warn)root.console.warn.apply(root.console,arguments);}
    });
    root.FieldKitReportQueue=queue;
    root.sendUnitReport=queue.send;
    root.exportAuditReports=queue.export;
    root._getReportsCount=function(){return queue.count();};
    queue.migrateLegacy().catch(function(e){if(root.console&&root.console.warn)root.console.warn("Legacy report image migration deferred:",e);});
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
 return(a>>>0).toString(36)+"-"+(b>>>0).toString(36)+"-"+value.length.toString(36);
}
function createReportQueue(deps){
 var saveBusy=false,migrationPromise=Promise.resolve(false);
 function status(message){if(deps.status)deps.status(message);}
 function count(list){if(deps.count)deps.count(list);return list.length;}
 function reports(){var list=deps.getReports();return Array.isArray(list)?list:[];}
 function save(list){return deps.saveReports(list)===true;}
 function put(key,value){if(typeof deps.put!=="function")return Promise.reject(new Error("IndexedDB photo storage is unavailable."));return Promise.resolve(deps.put(key,value));}
 function get(key){if(typeof deps.get!=="function")return Promise.reject(new Error("IndexedDB photo storage is unavailable."));return Promise.resolve(deps.get(key));}
 function del(key){if(typeof deps.del!=="function")return Promise.resolve();return Promise.resolve(deps.del(key)).catch(function(){});}
 function cleanup(keys){return Promise.all((keys||[]).map(del));}
 function persistImages(report){
  var refs=[],full=report.nameplateImageDataUrl,thumb=report.thumbnailDataUrl,chain=Promise.resolve();
  if(full&&!safeImage(full))return Promise.reject(new Error("The nameplate image is not a supported JPEG, PNG or WebP data URL."));
  if(thumb&&!safeImage(thumb))return Promise.reject(new Error("The thumbnail image is not a supported JPEG, PNG or WebP data URL."));
  if((full||thumb)&&!safeId(report.id))return Promise.reject(new Error("Report identifier is invalid."));
  if(full){report.imageRef="reportimg_"+report.id;refs.push(report.imageRef);chain=chain.then(function(){return put(report.imageRef,full);});}
  if(thumb){report.thumbnailRef="reportthumb_"+report.id;refs.push(report.thumbnailRef);chain=chain.then(function(){return put(report.thumbnailRef,thumb);});}
  return chain.then(function(){delete report.nameplateImageDataUrl;delete report.thumbnailDataUrl;return refs;}).catch(function(error){return cleanup(refs).then(function(){throw error;});});
 }
 function hydrate(report){
  var payload=Object.assign({},report),tasks=[];
  if(report.imageRef)tasks.push(get(report.imageRef).then(function(value){if(!value)throw new Error("Saved nameplate photo is missing from local IndexedDB.");payload.nameplateImageDataUrl=value;}));
  if(report.thumbnailRef)tasks.push(get(report.thumbnailRef).then(function(value){if(!value)throw new Error("Saved report thumbnail is missing from local IndexedDB.");payload.thumbnailDataUrl=value;}));
  delete payload.imageRef;delete payload.thumbnailRef;
  return Promise.all(tasks).then(function(){return payload;});
 }
 function duplicate(list,report){
  var now=Date.now(),fp=report.clientFingerprint;
  return list.some(function(old){
   if(!old||old.clientFingerprint!==fp)return false;
   var age=now-Date.parse(old.createdAt||"");
   return Number.isFinite(age)&&age>=0&&age<120000;
  });
 }
 function migrateLegacy(){
  var original=reports(),list=JSON.parse(JSON.stringify(original)),created=[],changed=false,chain=Promise.resolve();
  list.forEach(function(report){
   if(!report||!safeId(report.id))return;
   if(!report.clientFingerprint){report.clientFingerprint=fingerprint(report);changed=true;}
   if(report.nameplateImageDataUrl&&!report.imageRef){
    var key="reportimg_"+report.id,value=report.nameplateImageDataUrl;
    if(!safeImage(value))return;
    created.push(key);changed=true;
    chain=chain.then(function(){return put(key,value).then(function(){report.imageRef=key;delete report.nameplateImageDataUrl;});});
   }
   if(report.thumbnailDataUrl&&!report.thumbnailRef){
    var thumbnailKey="reportthumb_"+report.id,thumbnailValue=report.thumbnailDataUrl;
    if(!safeImage(thumbnailValue))return;
    created.push(thumbnailKey);changed=true;
    chain=chain.then(function(){return put(thumbnailKey,thumbnailValue).then(function(){report.thumbnailRef=thumbnailKey;delete report.thumbnailDataUrl;});});
   }
   if(report.status==="queued"){report.status="saved";changed=true;}
  });
  if(!changed){migrationPromise=Promise.resolve(false);return migrationPromise;}
  migrationPromise=chain.then(function(){if(!save(list))throw new Error("Could not persist migrated local reports.");count(list);return true;}).catch(function(error){return cleanup(created).then(function(){if(deps.log)deps.log("Legacy local report migration deferred:",error);return false;});});
  return migrationPromise;
 }
 function send(){
  return migrationPromise.then(function(){return saveLocal();});
 }
 function saveLocal(){
  if(saveBusy){status("A service report save is already in progress. Please wait.");return Promise.resolve(false);}
  if(typeof deps.site==="function"&&!deps.site()){status("Enter the site location before saving this service report.");return Promise.resolve(false);}
  var report=deps.collect(),has=Object.keys(report.unit||{}).some(function(key){return report.unit[key]&&key!=="pmIntervalDays"&&key!=="site";});
  if(!has){status("Enter or scan equipment details before saving the service report.");return Promise.resolve(false);}
  var now=new Date();
  report.id="rep_"+now.getTime()+"_"+Math.random().toString(36).slice(2,8);
  report.createdAt=now.toISOString();
  report.appVersion=typeof deps.appVersion==="function"?deps.appVersion():(deps.appVersion||"unknown");
  report.status="saved";
  report.savedLocallyAt=now.toISOString();
  report.idempotencyKey=report.id;
  report.clientFingerprint=fingerprint(report);
  var list=reports();
  list.forEach(function(old){if(old&&!old.clientFingerprint)old.clientFingerprint=fingerprint(old);});
  if(duplicate(list,report)){status("This service report is already saved. No duplicate was added.");return Promise.resolve(false);}
  saveBusy=true;if(deps.button)deps.button(true);
  var refs=[];
  return persistImages(report).then(function(keys){
   refs=keys;list.push(report);
   if(!save(list))throw new Error("Device storage is full or the report queue is unavailable. The report was not saved.");
   count(list);
   status("Service report saved on this device. It is included in the full backup; export reports separately when needed.");
   return true;
  }).catch(function(error){
   return cleanup(refs).then(function(){
    status("Service report was not saved: "+(error&&error.message||String(error)));
    return false;
   });
  }).then(function(ok){saveBusy=false;if(deps.button)deps.button(false);return ok;},function(error){
   saveBusy=false;if(deps.button)deps.button(false);
   status("Local report save failed: "+(error&&error.message||String(error)));
   return false;
  });
 }
 function exportReports(){
  var list=reports();
  if(!list.length){if(deps.alert)deps.alert("No saved service reports yet.");return Promise.resolve(false);}
  return Promise.all(list.map(hydrate)).then(function(full){
   var text=JSON.stringify(full,null,2);
   if(deps.download)deps.download("fieldkit-service-reports-v47.json",text);
   return true;
  }).catch(function(error){
   if(deps.alert)deps.alert("Could not export saved report photos: "+(error&&error.message||String(error)));
   return false;
  });
 }
 return{
  send:send,
  save:send,
  hydrate:hydrate,
  persistImages:persistImages,
  migrateLegacy:migrateLegacy,
  export:exportReports,
  fingerprint:fingerprint,
  count:function(){return count(reports());},
  _state:function(){return{saveBusy:saveBusy};}
 };
}
return{version:"47.0.0",createReportQueue:createReportQueue,safeId:safeId,safeImage:safeImage,fingerprint:fingerprint};
});
