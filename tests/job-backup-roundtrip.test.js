"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const journalStart=html.indexOf('var RESTORE_JOURNAL_KEY="fkp_restore_journal"');
const start=html.indexOf("function safeBackupId(v){");
const imp=html.indexOf("async function imp(){",start);
const end=html.indexOf("\n",imp);
assert(journalStart>=0&&start>journalStart&&imp>start&&end>imp);
const schema=require("../job-schema.js");
require("../ocr/photo-evidence.js");
const old={units:[{id:"old",site:"Old"}],calls:[],hvacAudits:[],equipmentAudits:[]};
const image="data:image/jpeg;base64,QUJD";
const incoming={units:[{id:"u1",site:"Kitchen",img:image}],calls:[{id:"c1",unit:"u1",jobId:"j1"}],hvacAudits:[],equipmentAudits:[],jobs:[{id:"j1",unitId:"u1",serviceCallId:"c1"}],dataSchemaVersion:1};
const clone=x=>JSON.parse(JSON.stringify(x));
async function run(fail){
 let disk=clone(old),store=new Map([["old",image]]),staged=new Map(),reports=[],alerts=[],attempt=0;
 const local={};
 const input={value:JSON.stringify({database:incoming,photos:[{key:"u1",value:image}],reports:[]})};
 const ctx={DB:clone(old),DB_LOAD_ERROR:"",DB_RAW_RECOVERY:null,KEY:"fkp1",uid:()=>"restore_test",FieldKitJobSchema:schema,FieldKitPhotoEvidence:global.FieldKitPhotoEvidence,
  localStorage:{getItem:k=>local[k]||null,setItem:(k,v)=>local[k]=String(v),removeItem:k=>delete local[k]},
  $:()=>input,_getReports:()=>clone(reports),_saveReports:r=>{reports=clone(r);return true;},
  save(){disk=clone(ctx.DB);local.fkp1=JSON.stringify(ctx.DB);return true;},
  iall:async()=>Array.from(new Map([...store,...staged]),([key,value])=>({key,value})),
  ireplace:async p=>{if(fail&&++attempt===1)throw Error("simulated IndexedDB abort");store.clear();for(const x of p){if(!String(x.key).startsWith("__fkp_restore_"))store.set(x.key,x.value);else staged.set(x.key,x.value)}},
  iput:async(k,v)=>staged.set(k,v),iget:async k=>staged.get(k),idel:async k=>staged.delete(k),
  confirm:()=>true,alert:m=>alerts.push(m),view(){}};
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(html.slice(journalStart,start)+html.slice(start,end)+"\nthis.runImport=imp;",ctx);
 await ctx.runImport();
 const photos=Array.from(store,([key,value])=>({key,value}));
 if(fail){assert.deepEqual(disk,old,"failed IndexedDB replacement rolls the record set back; alerts="+JSON.stringify(alerts));assert.deepEqual(photos,[{key:"old",value:image}],"original photo store is rolled back");assert(alerts.some(x=>x.includes("Import failed")));}
 else{assert.deepEqual(disk,incoming,"successful journal commits imported records; alerts="+JSON.stringify(alerts));assert.deepEqual(photos,[{key:"u1",value:image}],"successful journal replaces photo set");assert.equal(schema.validateJobLinks(disk),true);}
 assert.equal(local.fkp_restore_journal,undefined,"journal clears after verified commit or rollback");
}
(async()=>{await run(false);await run(true);console.log("Job backup restore and photo-write rollback tests passed.");})().catch(e=>{console.error(e);process.exitCode=1;});
