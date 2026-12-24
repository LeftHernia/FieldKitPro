"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("function put0(o){");
const end=html.indexOf("\nfunction _getReports",start);
assert(start>=0&&end>start,"form mapping function exists");
const source=html.slice(start,end);
const fields={};
for(const key of ["brand","model","a","type","ctype","name"]){
 fields["f_"+key]={value:key==="brand"?"Technician confirmed":key==="a"?"MCA: 12 A":"",classList:{added:[],add(x){this.added.push(x);},remove(){}}};
}
const ctx={$:key=>fields[key],formatPlateNotes:String,CHK:{},OTH:"Other",AN:""};
vm.runInNewContext(source,ctx);
ctx.put0({brand:"OCR brand",model:"ABC-123",mca:"14 A"});
assert.equal(fields.f_brand.value,"Technician confirmed");
assert.equal(fields.f_model.value,"ABC-123");
assert.equal(fields.f_a.value,"MCA: 12 A");
assert.ok(fields.f_brand.classList.added.includes("warn"),"brand conflict is flagged");
assert.ok(fields.f_a.classList.added.includes("warn"),"electrical rating conflict is flagged");
console.log("OCR form preservation tests passed.");
