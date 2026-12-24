"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const match=html.match(/function pmDone\(i\)\{[^\n]*\}/);
assert(match,"production PM UI handler must exist");
let saved=null,rendered=0,alerts=[];
const asset={id:"asset-1",site:"Kitchen",type:"HVAC",int:30,pmIntervalVerified:true,lastPM:""};
const labels=["Inspect electrical connections","Clean condenser coil","Verify operating pressures"];
const checks=labels.map((label,index)=>({dataset:{pmAsset:"asset-1",pmIndex:String(index)},checked:true}));
const sandbox={
 unit:id=>id==="asset-1"?asset:null,
 CHK:{HVAC:labels},CAT:{},GEN:[],
 window:{FieldKitUX:{pmItems:(unit,categories,checklists)=>checklists[unit.type]||[]}},
 document:{querySelectorAll:()=>checks},
 alert:message=>alerts.push(String(message)),
 today:()=>"2026-12-24",
 dateKey:date=>date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0"),
 uid:()=>"pm-ui-1",
 FieldKitJobWorkspace:{recordPM:(record,schedule)=>{saved={record,schedule}}},
 view:()=>{rendered++},Date,Number,String,Array
};
vm.runInNewContext(match[0]+";this.pmDone=pmDone;",sandbox);
sandbox.pmDone("asset-1");
assert(saved,"the actual UI handler must call durable recordPM()");
assert.deepEqual(saved.record.checklistItems.map(x=>x.label),labels,"all actual checked checklist labels are saved");
assert(saved.record.checklistItems.every(x=>x.completed===true),"each saved checklist item is marked complete");
assert.equal(saved.record.date,"2026-12-24","completion date is saved");
assert.equal(saved.record.intervalDays,30,"verified interval basis is retained");
assert.equal(saved.record.nextDueDate,"2027-01-23","next due date is calculated from verified interval");
assert.equal(saved.schedule.intervalBasis,"Technician-entered asset interval; verify against OEM manual or approved site plan");
assert.equal(rendered,1,"UI refresh follows successful durable save");
assert.equal(alerts.length,0,"valid completed checklist has no error");
saved=null;rendered=0;asset.pmIntervalVerified=false;
sandbox.pmDone("asset-1");
assert(saved,"unverified interval does not prevent recording completed PM");
assert.equal(saved.record.intervalDays,null,"unverified interval is not treated as verified");
assert.equal(saved.record.nextDueDate,"","unverified interval does not create a due date");
assert.match(saved.schedule.intervalBasis,/Not scheduled/);
checks[0].checked=false;saved=null;rendered=0;
sandbox.pmDone("asset-1");
assert.equal(saved,null,"incomplete checklist is not persisted");
assert.equal(rendered,0,"incomplete checklist does not refresh as saved");
assert.match(alerts[0],/Complete every checklist item/);
console.log("PM UI persistence tests passed: actual pmDone() saves checked checklist, completion date and verified schedule; incomplete and unverified cases guarded.");
