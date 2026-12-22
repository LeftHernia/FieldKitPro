"use strict";
const assert=require("node:assert/strict");
const Schema=require("../job-schema.js");

const legacy={
 units:[{id:"u1",site:"Kitchen"}],
 calls:[{id:"c1",unit:"u1"}],
 hvacAudits:[{id:"h1",unitId:"u1"}],
 equipmentAudits:[{id:"e1",unitId:"u1"}],
 futureCollection:[{id:"future-1",payload:{keep:true}}],
 version:46,
 customMetadata:{owner:"technician"}
};
const before=JSON.parse(JSON.stringify(legacy));
const migrated=Schema.migrateDatabase(legacy);
assert.deepEqual(migrated,before.jobs===undefined?Object.assign({},before,{jobs:[],dataSchemaVersion:1}):before);
assert.equal(migrated.jobs.length,0,"legacy records are not fabricated into jobs");
assert.equal(migrated.dataSchemaVersion,1,"new schema marker is additive");
assert.equal(migrated.version,46,"backup format version remains unchanged");
assert.deepEqual(migrated.units,before.units);
assert.deepEqual(migrated.calls,before.calls);
assert.deepEqual(migrated.hvacAudits,before.hvacAudits);
assert.deepEqual(migrated.equipmentAudits,before.equipmentAudits);
assert.deepEqual(migrated.futureCollection,before.futureCollection);
assert.deepEqual(migrated.customMetadata,before.customMetadata);

const first=JSON.stringify(migrated);
Schema.migrateDatabase(migrated);
assert.equal(JSON.stringify(migrated),first,"migration is idempotent and does not rewrite existing data");

const alreadyMigrated={dataSchemaVersion:1,jobs:[{id:"job-existing",status:"in_progress"}],units:[],calls:[],hvacAudits:[],equipmentAudits:[]};
const existingSnapshot=JSON.stringify(alreadyMigrated);
assert.equal(Schema.migrateDatabase(alreadyMigrated),alreadyMigrated);
assert.equal(JSON.stringify(alreadyMigrated),existingSnapshot,"existing jobs are preserved byte-for-value");

assert.throws(()=>Schema.migrateDatabase(null),/must be an object/);
assert.throws(()=>Schema.migrateDatabase([]),/must be an object/);
assert.throws(()=>Schema.migrateDatabase({units:{}}),/units must be an array/);
assert.throws(()=>Schema.migrateDatabase({jobs:{}}),/jobs must be an array/);
assert.throws(()=>Schema.migrateDatabase({dataSchemaVersion:2}),/Unsupported FieldKit data schema version/);
const linked={units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1",serviceCallId:"c1",inspectionRefs:[{kind:"hvac",id:"h1"}]}],calls:[{id:"c1",unit:"u1",jobId:"j1"}],hvacAudits:[{id:"h1",unitId:"u1",jobId:"j1"}],equipmentAudits:[]};
assert.equal(Schema.validateReferences(linked),linked,"valid reciprocal job links pass backup validation");
assert.throws(()=>Schema.validateReferences({units:[],jobs:[],calls:[{id:"c1",jobId:"missing"}]}),/missing job/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1",serviceCallId:"c2"}],calls:[],hvacAudits:[],equipmentAudits:[]}),/service-call reference/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1"}],calls:[{id:"c1",unit:"u2",jobId:"j1"}],hvacAudits:[],equipmentAudits:[]}),/asset mismatch/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1"}],calls:[{id:"c1",jobId:"j1"}],hvacAudits:[],equipmentAudits:[]}),/missing its asset/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"bad id",unitId:"u1"}],calls:[],hvacAudits:[],equipmentAudits:[]}),/Backup job identity is invalid/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1",inspectionRefs:[{kind:"hvac",id:"bad id"}]}],calls:[],hvacAudits:[],equipmentAudits:[]}),/Job inspection reference is invalid/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1"}],calls:[{id:"c1",unit:"u1",jobId:"j1"}],hvacAudits:[],equipmentAudits:[]}),/Service-call job link is not reciprocal/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:"u1"}],calls:[],hvacAudits:[{id:"h1",unitId:"u1",jobId:"j1"}],equipmentAudits:[]}),/Inspection job link is not reciprocal/);
assert.throws(()=>Schema.validateReferences({units:[{id:"u1"}],jobs:[{id:"j1",unitId:null}],calls:[{id:"c1",unit:"u1",jobId:"j1"}],hvacAudits:[],equipmentAudits:[]}),/before an asset is selected/);
const withAttachment={units:[],jobs:[{id:"j1",attachmentRefs:[{id:"a1",store:"i",key:"jobimg_j1_a1",mediaType:"image/jpeg",purpose:"nameplate",capturedAt:"2026-12-22T12:00:00.000Z",fileName:"plate.jpg",sizeBytes:100}]}],calls:[],hvacAudits:[],equipmentAudits:[]};
assert.equal(Schema.validateAttachments(withAttachment,[{key:"jobimg_j1_a1",value:"data:image/jpeg;base64,QUJD"}]),withAttachment);
withAttachment.jobs[0].report={snapshot:{attachmentRefs:withAttachment.jobs[0].attachmentRefs},history:[{snapshot:{attachmentRefs:withAttachment.jobs[0].attachmentRefs}}]};
assert.equal(Schema.validateAttachments(withAttachment,[{key:"jobimg_j1_a1",value:"data:image/jpeg;base64,QUJD"}]),withAttachment,"current and historical report photos are validated");
assert.throws(()=>Schema.validateAttachments(withAttachment,[]),/photo is missing/);
assert.throws(()=>Schema.validateAttachments({jobs:[{id:"j1",attachmentRefs:[{id:"a1",store:"i",key:"bad key",mediaType:"image/jpeg",purpose:"other",capturedAt:"now",fileName:"evidence.jpg",sizeBytes:100}]}]},[]),/reference is invalid/);
assert.throws(()=>Schema.validateAttachments({jobs:[{id:"j1",report:"invalid"}]},[]),/report data is invalid/);
assert.throws(()=>Schema.validateAttachments({jobs:[{id:"j1",report:{snapshot:"invalid"}}]},[]),/report snapshot is invalid/);
assert.throws(()=>Schema.validateAttachments({jobs:[{id:"j1",attachmentRefs:[{id:"a1",store:"i",key:"jobimg_j1_a1",mediaType:"image/jpeg",purpose:"other",capturedAt:"now",fileName:"bad\nname.jpg",sizeBytes:1}]}]},[{key:"jobimg_j1_a1"}]),/reference is invalid/);
console.log("Job schema migration tests passed: additive legacy upgrade, idempotence, existing job preservation and invalid-shape rejection.");
