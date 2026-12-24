"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),start=html.indexOf('var RESTORE_JOURNAL_KEY="fkp_restore_journal"'),end=html.indexOf("function safeBackupId",start);
assert(start>=0&&end>start,"production restore journal functions must be present");
const code=html.slice(start,end);
async function runRecovery(failFirstPhotoReplace){
 const ls={},idb=new Map(),reports={value:[{id:"old-report"}]},oldDb={units:[{id:"asset_old",rawOcr:"old"}],calls:[]},newDb={units:[{id:"asset_new",rawOcr:"new"}],calls:[]};
 let replacements=0;const journal={id:"run",state:"staged"};
 const ctx={Promise,JSON,Object,Array,Error,String,DB:oldDb,KEY:"fkp1",localStorage:{getItem:k=>ls[k]||null,setItem:(k,v)=>ls[k]=String(v),removeItem:k=>delete ls[k]},
 save(){ls.fkp1=JSON.stringify(ctx.DB);return true},_saveReports(v){reports.value=v;return true},_getReports(){return reports.value},
 iput:async(k,v)=>idb.set(k,v),iget:async k=>idb.get(k),idel:async k=>idb.delete(k),
 iall:async()=>Array.from(idb,([key,value])=>({key,value})),
 ireplace:async items=>{replacements++;if(failFirstPhotoReplace&&replacements===1)throw new Error("simulated interrupted IndexedDB replacement");for(const k of Array.from(idb.keys()))if(k.startsWith("original_")||k.startsWith("preview_"))idb.delete(k);for(const x of items)idb.set(x.key,x.value)}};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 const meta={oldDb:JSON.stringify(oldDb),newDb:JSON.stringify(newDb),oldReports:JSON.stringify([{id:"old-report"}]),newReports:JSON.stringify([{id:"new-report"}]),oldPhotoCount:1,newPhotoCount:1};
 ls.fkp_restore_journal=JSON.stringify(journal);
 idb.set("__fkp_restore_run_meta_0",meta);idb.set("__fkp_restore_run_oldphoto_0",{key:"original_old",value:"old-blob"});idb.set("__fkp_restore_run_newphoto_0",{key:"original_new",value:"new-blob"});idb.set("original_old","old-blob");
 const outcome=await ctx.recoverBackupRestore();
 if(failFirstPhotoReplace){assert.equal(outcome,"rolled-back");assert.deepEqual(JSON.parse(ls.fkp1),oldDb);assert.deepEqual(reports.value,[{id:"old-report"}]);assert.equal(idb.get("original_old"),"old-blob");assert.equal(idb.has("original_new"),false,"rollback removes imported original blob");}
 else{assert.equal(outcome,"completed");assert.deepEqual(JSON.parse(ls.fkp1),newDb);assert.deepEqual(reports.value,[{id:"new-report"}]);assert.equal(idb.get("original_new"),"new-blob");assert.equal(idb.has("original_old"),false,"completed restore replaces old original photo set");}
 assert.equal(ls.fkp_restore_journal,undefined,"journal clears only after verified completion or rollback");
}
runRecovery(false).then(()=>runRecovery(true)).then(()=>console.log("Interrupted backup restore journal completion and rollback simulations passed.")).catch(e=>{console.error(e);process.exitCode=1});
