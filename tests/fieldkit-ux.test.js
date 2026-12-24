"use strict";
const assert=require("node:assert/strict");
const UX=require("../fieldkit-ux.js");
const categories={
 HVAC:["Rooftop / split HVAC"],Refrigeration:["Walk-in cooler / freezer"],Cooking:["Fryer (electric)"],Laundry:["Commercial washer / laundry"]
};
const types=["Rooftop / split HVAC","Walk-in cooler / freezer","Fryer (electric)","Commercial washer / laundry"];
const expected=["hvacr","refrigeration","kitchen","laundry"];
types.forEach((type,i)=>assert.equal(UX.domainForUnit({type},categories),expected[i],type+" maps to its equipment domain"));
const family=[["hvacr","Rooftop / split HVAC","rtu"],["refrigeration","Walk-in cooler / freezer","walk-in"],["kitchen","Fryer (electric)","cooking-hot"],["laundry","Commercial washer / laundry","washer"]];
family.forEach(([domain,type,key])=>assert.equal(UX.inspectionFamily(domain,type),key,domain+" selects a tailored audit family"));
const menu=UX.inspectionMenu();
["HVACR Inspection","Commercial Refrigeration Inspection","Commercial Kitchen Equipment Inspection","Commercial Laundry Equipment Inspection"].forEach(label=>assert.match(menu,new RegExp(label)));
assert.equal((menu.match(/data-domain=/g)||[]).length,4,"Inspect offers four dedicated equipment domains");
const calls=[];
const fields={};
global.document={getElementById:id=>fields[id]||null};
global.FieldKitHVACAudit={familyChanged:()=>calls.push("hvac-family"),unitChanged:()=>calls.push("hvac-unit"),build:()=>calls.push("hvac-build")};
global.FieldKitEquipmentAudit={familyChanged:()=>calls.push("equipment-family"),unitChanged:()=>calls.push("equipment-unit"),build:()=>calls.push("equipment-build")};
[["hvacr","Rooftop / split HVAC","rtu","hva"],["refrigeration","Walk-in cooler / freezer","walk-in","eka"],["kitchen","Fryer (electric)","cooking-hot","eka"],["laundry","Commercial washer / laundry","washer","eka"]].forEach(([domain,type,key,prefix])=>{
 fields[prefix+"-type"]={value:"",options:[{value:""},{value:key}],selectedIndex:0};
 fields[prefix+"-unit"]={value:""};
 UX.selectAuditFamily(domain,type,global.document,"unit-1");
 assert.equal(fields[prefix+"-type"].value,key,domain+" audit family is selected");
 assert.equal(fields[prefix+"-unit"].value,"unit-1",domain+" active asset is selected");
 assert.ok(calls.includes(prefix==="hva"?"hvac-build":"equipment-build"),domain+" checklist is loaded");
});
const pm=types.map(type=>UX.pmItems({type},categories,{}));
assert(pm.every(items=>items.length>=4),"each equipment domain has a structured PM list");
assert.equal(new Set(pm.map(items=>items.join("|"))).size,4,"PM items differ across all four equipment domains");
const byType=UX.pmItems({type:types[0]},categories,{[types[0]}:["OEM HVAC task"]});
assert.deepEqual(byType,["OEM HVAC task"],"known equipment-specific PM checklist is preserved");
const asset={a:"80",mca:"120",mop:"150",rla:"90",fla:"100",lra:"300",am:"8.4",ah:"12"};
assert.equal(UX.currentSummary(asset),"80 A / FLA 100 A","summary displays total current and FLA");
const details=UX.renderElectricalDetails(asset,x=>String(x));
["Total current","MCA","MOP/MOCP","RLA","FLA","LRA","Motor current","Heater current"].forEach(label=>assert.ok(details.includes(label),label+" remains distinct in details"));
assert.equal(UX.detailRows,undefined,"structured detail helper is not exposed as a mutation API");
console.log("Field UI checklist tests passed: four domains, tailored PM lists, family routing and distinct electrical summary.");
