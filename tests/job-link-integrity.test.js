"use strict";
const assert = require("node:assert/strict");
const Schema = require("../job-schema.js");
const storage = {};
global.localStorage = {
 getItem(k){return storage[k] || null;},
 setItem(k,v){storage[k]=String(v);},
 removeItem(k){delete storage[k];}
};
const Records = require("../job-records.js");
const db = {units:[{id:"u1"}],calls:[],hvacAudits:[],equipmentAudits:[],
 jobs:[{id:"j1",unitId:"",unit:"u1",status:"in_progress"}]};
const legacy = JSON.stringify(db);
assert.equal(Schema.validateJobLinks(db),true);
const pm={id:"pm1",unitId:"",unit:"u1",type:"PM"};
const undoPm=Records.linkRecord(db,pm,"serviceCall","j1");
db.calls.push(pm);
const call={id:"c1",unit:"u1"};
const undoCall=Records.linkRecord(db,call,"serviceCall","j1");
db.calls.push(call);
assert.deepEqual(db.jobs[0].pmCallIds,["pm1"]);
assert.equal(db.jobs[0].serviceCallId,"c1");
assert.equal(Schema.validateJobLinks(db),true);
const corrupt=JSON.parse(JSON.stringify(db));corrupt.calls[0].jobId="missing";
const snapshot=JSON.stringify(corrupt);
assert.throws(()=>Schema.migrateDatabase(corrupt),/Inconsistent|Missing/);
assert.equal(JSON.stringify(corrupt),snapshot,"invalid input must remain unchanged");
const dangling=JSON.parse(JSON.stringify(db));dangling.jobs[0].inspectionRefs=[{kind:"hvac",id:"missing"}];
assert.throws(()=>Schema.validateJobLinks(dangling),/Missing/);
const wrong=JSON.parse(JSON.stringify(db));wrong.calls[1].unit="u2";
assert.throws(()=>Schema.validateJobLinks(wrong),/asset/);
db.calls.pop();undoCall();db.calls.pop();undoPm();
assert.equal(JSON.stringify(db),legacy,"rollback restores original references");
const ctx=global.FieldKitJobContext;
ctx.setActiveJob("j1",db);ctx.setActiveJob(null,db);
assert.equal(storage.fkp_active_job,undefined,"clearing context must survive restart");
console.log("Job link integrity, PM and service links, rollback and active-context tests passed.");
