(function(root,factory){
 var api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.FieldKitAIReview=api;
})(typeof window!=="undefined"?window:typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
var FIELDS=["brand","model","serial","ref","chg","v","a","mca","rla","fla","lra","ph","hz","kwm","kwh","kwx","hp","clim","amb","ip","wpm","wpx","type"];
var LABELS={brand:"Brand",model:"Model",serial:"Serial",ref:"Refrigerant",chg:"Charge",v:"Voltage",a:"Total current",mca:"MCA",rla:"RLA",fla:"FLA",lra:"LRA",ph:"Phase",hz:"Frequency",kwm:"Motor/compressor power",kwh:"Heater power",kwx:"Total/max power",hp:"Horsepower",clim:"Climate class",amb:"Ambient rating",ip:"IP rating",wpm:"Water pressure min",wpx:"Water pressure max",type:"Equipment type"};
function scalar(v){if(v===null||v===undefined||typeof v==="object"||typeof v==="function")return"";return String(v).trim()}
function norm(v){return scalar(v).replace(/\s+/g," ").toUpperCase()}
function merge(current,suggestion){
 current=current&&typeof current==="object"?current:{};
 suggestion=suggestion&&typeof suggestion==="object"?suggestion:{};
 var record=Object.assign({},current),filled={},conflicts=[],notes=[];
 FIELDS.forEach(function(k){
  var value=scalar(suggestion[k]);if(!value)return;
  var old=scalar(current[k]);
  if(k==="type"&&scalar(current.ctype)){if(norm(old)!==norm(value))conflicts.push({field:k,current:old,suggested:value});return}
  if(k==="type"&&norm(old)==="OTHER"){record[k]=value;filled[k]=value;return}
  if(!old){record[k]=value;filled[k]=value;return}
  if(norm(old)!==norm(value))conflicts.push({field:k,current:old,suggested:value});
 });
 var suggestedNotes=scalar(suggestion.notes),existingNotes=scalar(current.notes);
 if(suggestedNotes&&norm(existingNotes).indexOf(norm(suggestedNotes))<0){record.notes=(existingNotes?existingNotes+"\n":"")+suggestedNotes;notes.push(suggestedNotes)}
 if(conflicts.length){
  var block="[AI REVIEW SUGGESTIONS — NOT APPLIED]\n"+conflicts.map(function(c){return"- "+(LABELS[c.field]||c.field)+": current = \""+c.current+"\"; AI suggestion = \""+c.suggested+"\""}).join("\n");
  if(norm(record.notes).indexOf(norm(block))<0)record.notes=(record.notes?record.notes+"\n":"")+block;
 }
 return{record:record,filled:filled,conflicts:conflicts,notesAdded:notes,conflictCount:conflicts.length};
}
return{version:"47.0.0",fields:FIELDS.slice(),merge:merge,normalize:norm};
});
