(function(root,factory){
 var api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.FieldKitAIReview=api;
})(typeof window!=="undefined"?window:typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
var FIELDS=["brand","model","serial","ref","chg","v","a","mca","mop","rla","fla","lra","am","ah","ph","hz","kwm","kwh","kwx","hp","clim","amb","ip","wpm","wpx","type","notes"];
function value(v){return v==null?"":String(v).trim()}
function stage(unit,candidate,createdAt){
 if(!unit||typeof unit!=="object")throw new Error("An equipment record is required.");
 var list=Array.isArray(unit.aiSuggestions)?unit.aiSuggestions.slice():[],added=0;
 FIELDS.forEach(function(field){
  var proposed=value(candidate&&candidate[field]);
  if(!proposed)return;
  var existing=value(unit[field]);
  if(existing===proposed)return;
  var status=existing?"conflict":"pending";
  if(list.some(function(s){return s&&s.field===field&&s.value===proposed&&s.status===status}))return;
  list.push({field:field,value:proposed,existingValue:existing,source:"AI second opinion",status:status,createdAt:createdAt||new Date().toISOString()});
  added++;
 });
 unit.aiSuggestions=list.slice(-100);
 return added;
}
function accept(unit,index){
 if(!unit||!Array.isArray(unit.aiSuggestions))return{ok:false,reason:"Suggestion is unavailable."};
 var s=unit.aiSuggestions[index];if(!s||s.status!=="pending"||FIELDS.indexOf(s.field)<0)return{ok:false,reason:"Only suggestions for blank fields can be accepted."};
 if(value(unit[s.field])!==value(s.existingValue))return{ok:false,reason:"The equipment field changed after this suggestion was created. Compare the physical plate and update the field manually."};
 if(value(unit[s.field]))return{ok:false,reason:"A technician value is already present. AI suggestions cannot replace it; verify the physical plate and edit manually if required."};
 if(s.field==="notes"){
  var current=value(unit.notes);
  if(current.indexOf(value(s.value))<0)unit.notes=(current?current+"\\n":"")+s.value;
 }else unit[s.field]=s.value;
 s.status="accepted";s.acceptedAt=new Date().toISOString();
 return{ok:true,field:s.field,value:s.value};
}

function dismiss(unit,index){
 if(!unit||!Array.isArray(unit.aiSuggestions))return false;
 var s=unit.aiSuggestions[index];if(!s||["pending","conflict"].indexOf(s.status)<0)return false;
 s.status="dismissed";s.dismissedAt=new Date().toISOString();return true;
}
function pending(unit){return(unit&&Array.isArray(unit.aiSuggestions)?unit.aiSuggestions:[]).filter(function(s){return s&&s.status==="pending"&&!value(s.existingValue)&&FIELDS.indexOf(s.field)>=0})}
return{version:"1.0.0",fields:FIELDS,stage:stage,accept:accept,dismiss:dismiss,pending:pending};
});
