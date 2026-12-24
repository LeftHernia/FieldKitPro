"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("function safeBackupId(v){");
const imp=html.indexOf("async function imp(){",start);
const end=html.indexOf("\n",imp);
assert(start>=0&&imp>start&&end>imp);
const schema=require("../job-schema.js");
require("../ocr/photo-evidence.js");
const old={units:[{id:"old",site:"Old"}],calls:[],hvacAudits:[],equipmentAudits:[]};
const image="data:image/jpeg;base64,QUJD";
const incoming={units:[{id:"u1",site:"Kitchen",img:image}],calls:[{id:"c1",unit:"u1",jobId:"j1"}],hvacAudits:[],equipmentAudits:[],jobs:[{id:"j1",unitId:"u1",serviceCallId:"c1"}],dataSchemaVersion:1};
const clone=x=>JSON.parse(JSON.stringify(x));
async function run(fail){
 let disk=clone(old),photos=[{key:"old",value:image}],reports=[],alerts=[],attempt=0;
 const input={value:JSON.stringify({database:incoming,photos:[{key:"u1",value:image}],reports:[]})};
 const ctx={DB:clone(old),DB_LOAD_ERROR:"",DB_RAW_RECOVERY:null,FieldKitJobSchema:schema,FieldKitPhotoEvidence:global.FieldKitPhotoEvidence,
  $:()=>input,_getReports:()=>clone(reports),_saveReports:r=>{reports=clone(r);return true;},
  save(){disk=clone(ctx.DB);return true;},iall:async()=>clone(photos),
  ireplace:async p=>{if(fail&&++attempt===1)throw Error("simulated IndexedDB abort");photos=clone(p);},
  confirm:()=>true,alert:m=>alerts.push(m),view(){},safeBackupId:undefined};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(html.slice(start,end)+"\nthis.runImport=imp;",ctx);
 await ctx.runImport();
 if(fail){assert.deepEqual(disk,old);assert.deepEqual(photos,[{key:"old",value:image}]);assert(alerts.some(x=>x.includes("Import failed")));}
 else{assert.deepEqual(disk,incoming);assert.deepEqual(photos,[{key:"u1",value:image}]);assert.equal(schema.validateJobLinks(disk),true);}
}
(async()=>{await run(false);await run(true);console.log("Job backup restore and photo-write rollback tests passed.");})().catch(e=>{console.error(e);process.exitCode=1;});
