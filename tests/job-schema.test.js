"use strict";
const assert=require("node:assert/strict");
const Schema=require("../job-schema.js");
assert.equal(Schema.VERSION,2,"job schema version is 2");

const legacy={
 units:[{id:"u1",site:"Kitchen"}],
 calls:[{id:"c1",unit:"u1"}],
 hvacAudits:[{id:"h1",unitId:"u1"}],
 equipmentAudits:[{id:"e1",unitId:"u1"}],
 futureCollection:[{id:"future-1",payload:{keep:true}}],
 version:48,
 customMetadata:{owner:"technician"}
};
const before=JSON.parse(JSON.stringify(legacy));
const migrated=Schema.migrateDatabase(legacy);
assert.deepEqual(migrated,Object.assign({},before,{jobs:[],dataSchemaVersion:2}));
assert.equal(migrated.jobs.length,0,"legacy records are not fabricated into jobs");
assert.equal(migrated.dataSchemaVersion,2,"database schema advances additively");
assert.equal(migrated.version,48,"backup format version remains unchanged");
assert.deepEqual(migrated.units,before.units);
assert.deepEqual(migrated.calls,before.calls);
assert.deepEqual(migrated.hvacAudits,before.hvacAudits);
assert.deepEqual(migrated.equipmentAudits,before.equipmentAudits);
assert.deepEqual(migrated.futureCollection,before.futureCollection);
assert.deepEqual(migrated.customMetadata,before.customMetadata);

const first=JSON.stringify(migrated);
Schema.migrateDatabase(migrated);
assert.equal(JSON.stringify(migrated),first,"migration is idempotent");

const alreadyMigrated={dataSchemaVersion:1,jobs:[{id:"job-existing",status:"in_progress",diagnosis:"Existing diagnosis"}],units:[],calls:[],hvacAudits:[],equipmentAudits:[]};
const existing=Schema.migrateDatabase(alreadyMigrated);
assert.equal(existing.jobs[0].id,"job-existing");
assert.equal(existing.jobs[0].diagnosis,"Existing diagnosis");
assert.equal(existing.jobs[0].schemaVersion,2);
assert.deepEqual(existing.jobs[0].readings,[]);
assert.deepEqual(existing.jobs[0].parts,[]);
assert.deepEqual(existing.jobs[0].labor,[]);
assert.deepEqual(existing.jobs[0].report,{generatedAt:null,snapshot:null,revision:0,history:[],correctionReason:null,status:"draft"});
assert.equal(existing.dataSchemaVersion,2);

const priorReport={dataSchemaVersion:1,jobs:[{id:"job-report",schemaVersion:1,status:"completed",report:{generatedAt:"2026-12-22T12:00:00Z",snapshot:{jobId:"job-report",reportRevision:1}}}],units:[],calls:[],hvacAudits:[],equipmentAudits:[]};
Schema.migrateDatabase(priorReport);
assert.equal(priorReport.jobs[0].report.revision,1,"existing finalized snapshot receives a revision number");
assert.equal(priorReport.jobs[0].report.status,"finalized");
assert.deepEqual(priorReport.jobs[0].report.history,[]);
assert.equal(priorReport.jobs[0].report.snapshot.jobId,"job-report");

assert.throws(()=>Schema.migrateDatabase(null),/must be an object/);
assert.throws(()=>Schema.migrateDatabase([]),/must be an object/);
assert.throws(()=>Schema.migrateDatabase({units:{}}),/units must be an array/);
assert.throws(()=>Schema.migrateDatabase({jobs:{}}),/jobs must be an array/);
assert.throws(()=>Schema.migrateDatabase({dataSchemaVersion:3}),/Unsupported FieldKit data schema version/);
assert.throws(()=>Schema.migrateDatabase({dataSchemaVersion:1,jobs:[{id:"job-future",schemaVersion:3}]}),/Unsupported FieldKit job schema version/);
assert.throws(()=>Schema.migrateDatabase({dataSchemaVersion:1,jobs:[{id:"job-bad",readings:{}}]}),/readings must be an array/);
assert.throws(()=>Schema.migrateDatabase({dataSchemaVersion:1,jobs:[{id:"job-bad",report:{history:{}}}]}),/report history must be an array/);
console.log("Job schema migration tests passed: additive v1-to-v2 upgrade, report defaults, snapshot preservation, idempotence and future-version rejection.");
