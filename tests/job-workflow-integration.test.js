"use strict";
const assert=require("node:assert/strict");
const Schema=require("../job-schema.js");
const Workspace=require("../job-workspace.js");

const db={dataSchemaVersion:2,version:48,units:[{id:"unit-1",site:"Main Kitchen",type:"Walk-in freezer",brand:"Copeland",model:"ZB45",serial:"S-100",v:"208–240",ph:"3",hz:"60",kwx:"1.85–2.20 kW"}],calls:[],hvacAudits:[],equipmentAudits:[],jobs:[]};
Schema.migrateDatabase(db);
const job=Workspace.createJob(db,{siteSnapshot:"Main Kitchen",unitId:"unit-1",technician:"Field Technician",complaint:"Walk-in freezer temperature rising",initialCondition:"Temperature alarm active; product moved to backup storage."});
Schema.setActiveJob(db,job.id);
Workspace.updateJob(db,job.id,{diagnosis:"Condenser fan circuit fault",workPerformed:"Repaired fan circuit and verified operation",operatingRestrictions:"Monitor temperature trend",followUp:"Recheck after 24 hours"});
Workspace.addReading(db,job.id,{point:"Supply voltage",value:"208–240",unit:"V"});
Workspace.addReading(db,job.id,{point:"Room temperature",value:"-12.5",unit:"°C"});
Workspace.addPart(db,job.id,{description:"Contactor",partNumber:"OEM-CT-01",quantity:1,unit:"pcs"});
Workspace.addLabor(db,job.id,{technician:"Field Technician",hours:1.75,description:"Electrical diagnosis and repair"});

const call={id:"call-1",jobId:job.id,unit:job.unitId,date:"2026-12-22",complaint:job.complaint.reported,findings:job.diagnosis,work:job.workPerformed,parts:"OEM-CT-01"};
const serviceLink=Schema.linkServiceCall(db,job.id,call.id);
db.calls.push(call);
assert.equal(job.serviceCallId,call.id);
assert.equal(job.revision,serviceLink.job.revision);

const hvac={id:"hva-1",jobId:job.id,date:"2026-12-22",equipmentType:"walk-in",equipmentLabel:"Walk-in freezer",site:"Main Kitchen",technician:"Field Technician",checklistVersion:"1.0.0",readings:"Suction pressure recorded",defects:"Fan circuit fault",notes:"OEM procedure followed",items:[{id:"coil",title:"Condenser coil",status:"pass",evidence:"Clean and unobstructed"},{id:"fan",title:"Condenser fan",status:"attention",evidence:"Electrical repair completed"}]};
const equipment={id:"eka-1",jobId:job.id,date:"2026-12-22",equipmentType:"walk-in",equipmentLabel:"Walk-in freezer",site:"Main Kitchen",technician:"Field Technician",checklistVersion:"1.0.0",readings:"Room temperature -12.5 °C",defects:"Temperature trend requires monitoring",notes:"Product moved to backup storage",items:[{id:"door",title:"Door and gasket",status:"pass",evidence:"Seal intact"}]};
const hvacLink=Schema.linkInspection(db,job.id,{kind:"hvac",id:hvac.id,checklistVersion:hvac.checklistVersion});
const equipmentLink=Schema.linkInspection(db,job.id,{kind:"equipment",id:equipment.id,checklistVersion:equipment.checklistVersion});
db.hvacAudits.push(hvac);db.equipmentAudits.push(equipment);
assert.equal(hvacLink.job.inspectionRefs.length,2);
assert.equal(equipmentLink.job.inspectionRefs.length,2);
assert.equal(hvacLink.job,equipmentLink.job,"both audit links update the same canonical job object");

const photoKey="jobimg_"+job.id+"_att_integration";
Workspace.addAttachment(db,job.id,{id:"att_integration",store:"i",key:photoKey,mediaType:"image/jpeg",purpose:"condition",capturedAt:"2026-12-22T12:00:00.000Z"});
const photoData="data:image/jpeg;base64,QUJDREVGRw==";
assert.equal(JSON.stringify(job).includes(photoData),false,"photo bytes remain outside the local JSON job record");
const photos=[{key:photoKey,value:photoData}];

Workspace.transitionJob(db,job.id,"completed","Repair and inspection completed","2026-12-22T12:30:00.000Z");
const snapshot=Workspace.finalizeReport(db,job.id,"2026-12-22T12:35:00.000Z");
assert.equal(snapshot.reportRevision,1);
assert.equal(snapshot.inspections.length,2);
assert.equal(snapshot.inspections[0].items[0].label,"Condenser coil");
assert.equal(snapshot.inspections[0].items[1].notes,"Electrical repair completed");
assert.equal(snapshot.inspections[1].items[0].label,"Door and gasket");
assert.equal(snapshot.assetSnapshot.kwx,"1.85–2.20 kW");
assert.equal(snapshot.readings.length,2);
assert.equal(snapshot.parts[0].partNumber,"OEM-CT-01");
assert.equal(snapshot.labor[0].hours,1.75);
assert.equal(snapshot.attachments[0].key,photoKey);
assert.ok(Object.isFrozen(snapshot));

const backup={version:48,db:JSON.parse(JSON.stringify(db)),photos:JSON.parse(JSON.stringify(photos))};
const restored=JSON.parse(JSON.stringify(backup));
Schema.migrateDatabase(restored.db);
const restoredJob=restored.db.jobs[0];
assert.equal(restored.version,48);
assert.equal(restored.db.dataSchemaVersion,2);
assert.equal(restoredJob.schemaVersion,2);
assert.equal(restoredJob.report.snapshot.reportRevision,1);
assert.equal(restoredJob.report.snapshot.inspections.length,2);
assert.equal(restoredJob.attachmentRefs[0].key,photoKey);
assert.equal(restored.photos[0].value,photoData);
for(const ref of restoredJob.attachmentRefs)assert.ok(restored.photos.some(photo=>photo.key===ref.key),"every job photo reference has a backup payload");

global.FK_SELECTED_JOB_ID=restoredJob.id;
global.FieldKitJobSchema=Schema;
const html=Workspace.render(restored.db);
assert.match(html,/View finalized report/);
assert.ok(Object.isFrozen(restoredJob.report.snapshot),"restored finalized report is frozen when reopened");
const printable=Workspace.reportHtml(restoredJob.report.snapshot);
assert.match(printable,/Condenser coil/);
assert.match(printable,/Room temperature/);
assert.match(printable,/OEM-CT-01/);

Workspace.startReportCorrection(restored.db,restoredJob.id,"Corrected service findings","2026-12-22T13:00:00.000Z");
Workspace.updateJob(restored.db,restoredJob.id,{diagnosis:"Condenser fan circuit fault — corrected wording",complaint:"Temperature alarm and rising box temperature"});
assert.equal(restored.db.calls[0].complaint,"Temperature alarm and rising box temperature");
const corrected=Workspace.finalizeReport(restored.db,restoredJob.id,"2026-12-22T13:10:00.000Z");
assert.equal(corrected.reportRevision,2);
assert.equal(corrected.correctionReason,"Corrected service findings");
assert.equal(restoredJob.report.history.length,1);
assert.equal(restoredJob.report.history[0].snapshot.reportRevision,1);
assert.equal(restoredJob.report.history[0].snapshot.complaint.reported,"Walk-in freezer temperature rising");
assert.equal(corrected.complaint.reported,"Temperature alarm and rising box temperature");

const finalBackup=JSON.parse(JSON.stringify({version:48,db:restored.db,photos:restored.photos}));
Schema.migrateDatabase(finalBackup.db);
assert.equal(finalBackup.db.jobs[0].report.revision,2);
assert.equal(finalBackup.db.jobs[0].report.history.length,1);
assert.equal(finalBackup.db.jobs[0].report.history[0].snapshot.reportRevision,1);
assert.equal(finalBackup.photos[0].value,photoData);
console.log("Job workflow integration tests passed: job → service call → HVAC/equipment inspections → readings/parts/labor/photo → frozen report → backup restore → corrected revision.");
