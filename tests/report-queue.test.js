"use strict";
const assert=require("node:assert/strict");
const queueModule=require("../report-queue.js");

function makeDeps(options){
 options=options||{};
 let reports=JSON.parse(JSON.stringify(options.reports||[]));
 const idb=new Map(),statuses=[],downloads=[],alerts=[],buttonStates=[];
 let saveCalls=0;
 const deps={
  getReports:()=>JSON.parse(JSON.stringify(reports)),
  saveReports:list=>{saveCalls++;if(options.saveFails)return false;reports=JSON.parse(JSON.stringify(list));return true;},
  put:(key,value)=>{if(options.putFails)return Promise.reject(new Error("simulated IndexedDB failure"));idb.set(key,value);return Promise.resolve();},
  get:key=>Promise.resolve(idb.get(key)),
  del:key=>{idb.delete(key);return Promise.resolve();},
  collect:()=>({unit:{site:"Plant room",model:"RC-001"},rawOcr:"Model RC-001",reportType:"complete_equipment_interface",nameplateImageDataUrl:"data:image/jpeg;base64,QUJD",thumbnailDataUrl:"data:image/jpeg;base64,REVG"}),
  appVersion:()=>options.appVersion||"v58",
  site:()=>options.site===undefined?"Plant room":options.site,
  status:message=>statuses.push(message),
  count:list=>{},
  button:disabled=>buttonStates.push(disabled),
  alert:message=>alerts.push(message),
  download:(name,text)=>downloads.push({name,text}),
  log:()=>{}
 };
 return{queue:queueModule.createReportQueue(deps),reports:()=>reports,idb,statuses,downloads,alerts,buttonStates,saveCalls:()=>saveCalls};
}

(async()=>{
 assert.equal(queueModule.safeId("reportimg_rep_123"),true);
 assert.equal(queueModule.safeImage("data:image/jpeg;base64,QUJD"),true);
 assert.equal(queueModule.safeImage("data:image/png;base64,QUJD"),true);
 assert.equal(queueModule.safeImage('data:image/jpeg;base64,"><svg onload=alert(1)>'),false);

 const noSite=makeDeps({site:""});
 assert.equal(await noSite.queue.send(),false,"a service report requires its site location");
 assert.equal(noSite.reports().length,0);

 const local=makeDeps();
 assert.equal(typeof local.queue.sync,"undefined","the local-only queue exposes no cloud sync operation");
 assert.equal(typeof local.queue.post,"undefined","the local-only queue exposes no network post operation");
 assert.equal(await local.queue.send(),true,"a report saves while offline without account consent");
 assert.equal(local.reports().length,1);
 const saved=local.reports()[0];
 assert.equal(saved.status,"saved");
 assert.equal(saved.appVersion,"v58","saved reports use the active app version rather than a stale hard-coded version");
 assert.ok(saved.imageRef&&saved.thumbnailRef,"full and thumbnail images move to IndexedDB references");
 assert.equal("nameplateImageDataUrl" in saved,false,"full image data is not kept in localStorage report metadata");
 assert.equal("thumbnailDataUrl" in saved,false,"thumbnail data is not kept in localStorage report metadata");
 assert.equal(local.idb.size,2,"both original and thumbnail image blobs are retained");
 assert.ok(local.statuses.some(x=>/saved on this device/i.test(x)));
 assert.deepEqual(local.buttonStates,[true,false],"save button is locked during and released after save");

 assert.equal(await local.queue.send(),false,"the same report is not saved twice inside the duplicate window");
 assert.equal(local.reports().length,1,"duplicate guard preserves the first local report");
 assert.equal(local.idb.size,2,"duplicate attempt does not create orphaned photo blobs");

 assert.equal(await local.queue.export(),true);
 assert.ok(local.downloads[0].text.includes("data:image/jpeg;base64,QUJD"),"explicit report export includes the full photo");
 assert.ok(local.downloads[0].text.includes("data:image/jpeg;base64,REVG"),"explicit report export includes the thumbnail");
 assert.equal(local.downloads[0].name,"fieldkit-service-reports-v47.json");

 const legacy=makeDeps({reports:[{id:"rep_legacy",status:"queued",createdAt:new Date().toISOString(),unit:{site:"Kitchen",model:"Oven"},nameplateImageDataUrl:"data:image/jpeg;base64,QUJD",thumbnailDataUrl:"data:image/jpeg;base64,REVG"}]});
 assert.equal(await legacy.queue.migrateLegacy(),true,"legacy report metadata and attachments migrate locally");
 assert.equal(legacy.reports()[0].status,"saved","legacy queued reports become local saved reports");
 assert.ok(legacy.reports()[0].imageRef&&legacy.reports()[0].thumbnailRef,"legacy image data moves to IndexedDB");
 assert.equal("nameplateImageDataUrl" in legacy.reports()[0],false);
 assert.ok(legacy.reports()[0].clientFingerprint,"legacy report receives a duplicate fingerprint");
 assert.equal(legacy.idb.size,2);

 const putFail=makeDeps({putFails:true});
 assert.equal(await putFail.queue.send(),false,"IndexedDB failure prevents a metadata-only report save");
 assert.equal(putFail.reports().length,0,"no report is saved when photo persistence fails");
 assert.equal(putFail.idb.size,0);

 const saveFail=makeDeps({saveFails:true});
 assert.equal(await saveFail.queue.send(),false,"localStorage queue write failure is reported");
 assert.equal(saveFail.reports().length,0);
 assert.equal(saveFail.idb.size,0,"photo blobs are cleaned up when report metadata cannot be saved");

 console.log("Local report queue tests passed: offline save, site validation, IndexedDB photo persistence, duplicate guard, local export, legacy migration and failure cleanup.");
})().catch(error=>{console.error(error);process.exitCode=1});
