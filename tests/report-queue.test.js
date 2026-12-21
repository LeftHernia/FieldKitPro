"use strict";
const assert=require("node:assert/strict");
const queueModule=require("../report-queue.js");
function makeDeps(options){
 options=options||{};
 let reports=JSON.parse(JSON.stringify(options.reports||[]));
 const idb=new Map(),sent=[],statuses=[],downloads=[],alerts=[];
 let online=options.online!==false,fetchCount=0,releaseFetch=null;
 const deps={
  getReports:()=>JSON.parse(JSON.stringify(reports)),
  saveReports:list=>{reports=JSON.parse(JSON.stringify(list));return options.saveFails?false:true;},
  put:(k,v)=>{if(options.putFails)return Promise.reject(new Error("simulated IndexedDB failure"));idb.set(k,v);return Promise.resolve();},
  get:k=>Promise.resolve(idb.get(k)),
  del:k=>{idb.delete(k);return Promise.resolve();},
  collect:()=>({unit:{site:"Plant room",model:"RC-001"},rawOcr:"Model RC-001",reportType:"complete_equipment_interface",nameplateImageDataUrl:"data:image/jpeg;base64,QUJD",thumbnailDataUrl:"data:image/jpeg;base64,REVG",notifyByEmail:false}),
  fetch:(url,init)=>{fetchCount++;sent.push({url,init});if(options.delayFetch)return new Promise(resolve=>{releaseFetch=()=>resolve({ok:true,status:204,text:()=>Promise.resolve("")})});return Promise.resolve({ok:true,status:204,text:()=>Promise.resolve("")});},
  refresh:()=>Promise.resolve("test-jwt"),
  endpoint:()=>({url:"https://project.example/functions/v1/submit-equipment-report",key:"public-key"}),
  online:()=>online,
  consent:()=>options.consent!==false,
  site:()=>"Plant room",
  status:m=>statuses.push(m),
  count:()=>{},
  button:()=>{},
  alert:m=>alerts.push(m),
  download:(name,text)=>downloads.push({name,text}),
  log:()=>{}
 };
 return{queue:queueModule.createReportQueue(deps),reports:()=>reports,idb,sent,statuses,downloads,alerts,setOnline:v=>{online=v},fetchCount:()=>fetchCount,release:()=>releaseFetch&&releaseFetch()};
}
(async()=>{
 assert.equal(queueModule.safeId("reportimg_rep_123"),true);
 assert.equal(queueModule.safeImage("data:image/jpeg;base64,QUJD"),true);
 assert.equal(queueModule.safeImage('data:image/jpeg;base64,"><svg onload=alert(1)>'),false);

 const d=makeDeps({online:false});
 const first=await d.queue.send();
 assert.equal(first,false,"offline submit remains queued");
 assert.equal(d.reports().length,1);
 const saved=d.reports()[0];
 assert.ok(saved.imageRef&&saved.thumbnailRef,"full and thumbnail images move to IndexedDB references");
 assert.equal("nameplateImageDataUrl" in saved,false,"base64 full image is not kept in localStorage queue");
 assert.equal("thumbnailDataUrl" in saved,false,"base64 thumbnail is not kept in localStorage queue");
 assert.equal(d.idb.size,2);
 await d.queue.send();
 assert.equal(d.reports().length,1,"same report is not queued twice within duplicate window");

 d.setOnline(true);
 await d.queue.sync();
 assert.equal(d.reports()[0].status,"sent","204 response is treated as successful acknowledgement");
 assert.equal(d.fetchCount(),1);
 const payload=JSON.parse(d.sent[0].init.body);
 assert.equal(payload.nameplateImageDataUrl,"data:image/jpeg;base64,QUJD","photo is rehydrated for upload");
 assert.equal(payload.thumbnailDataUrl,"data:image/jpeg;base64,REVG","thumbnail is rehydrated for upload");
 assert.equal(d.sent[0].init.headers["Idempotency-Key"],saved.id,"client idempotency key is sent to the endpoint");
 await d.queue.export();
 assert.ok(d.downloads[0].text.includes("data:image/jpeg;base64,QUJD"),"explicit report export includes hydrated image data");
 assert.equal(d.downloads[0].name,"fieldkit-audit-reports-v46.json");

 const legacy=makeDeps({online:false,reports:[{id:"rep_legacy",status:"queued",createdAt:new Date().toISOString(),unit:{site:"Kitchen"},nameplateImageDataUrl:"data:image/jpeg;base64,QUJD",thumbnailDataUrl:"data:image/jpeg;base64,REVG"}]});
 await legacy.queue.migrateLegacy();
 assert.ok(legacy.reports()[0].imageRef&&legacy.reports()[0].thumbnailRef,"legacy base64 queue migrates to IndexedDB");
 assert.equal("nameplateImageDataUrl" in legacy.reports()[0],false);
 assert.ok(legacy.reports()[0].clientFingerprint,"legacy report gets duplicate fingerprint");

 const fail=makeDeps({online:false,putFails:true});
 assert.equal(await fail.queue.send(),false,"IndexedDB failure prevents unsafe localStorage fallback");
 assert.equal(fail.reports().length,0,"report is not queued without durable photo storage");

 const noConsent=makeDeps({consent:false,online:false});
 assert.equal(await noConsent.queue.send(),false);
 assert.equal(noConsent.reports().length,0,"explicit consent remains required");

 const delayed=makeDeps({online:true,delayFetch:true,reports:[{id:"rep_pending",idempotencyKey:"rep_pending",status:"queued",createdAt:new Date().toISOString(),unit:{site:"Plant"}}]});
 const one=delayed.queue.sync();
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const two=await delayed.queue.sync();
 assert.equal(two,false,"concurrent queue sync is locked");
 assert.equal(delayed.fetchCount(),1,"same pending report is not posted concurrently");
 delayed.release();
 await one;

 console.log("Report queue tests passed: IndexedDB image persistence, duplicate guard, 204 acknowledgement, hydration/export, legacy migration, consent, failure safety and concurrent sync lock.");
})().catch(e=>{console.error(e);process.exitCode=1});
