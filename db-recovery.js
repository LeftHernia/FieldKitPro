(function(root,factory){
 var api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.FieldKitDBRecovery=api;
})(typeof window!=="undefined"?window:typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
var COLLECTIONS=["units","calls","hvacAudits","equipmentAudits","jobs"];
function parse(raw){
 if(raw==null||raw==="")return{ok:true,value:{units:[],calls:[],hvacAudits:[],equipmentAudits:[]},raw:null,error:""};
 if(typeof raw!=="string")return{ok:false,value:null,raw:null,error:"Stored database is not text."};
 var value;
 try{value=JSON.parse(raw)}catch(e){return{ok:false,value:null,raw:raw,error:"Stored database JSON is invalid: "+(e&&e.message||"parse error")}}
 if(!value||typeof value!=="object"||Array.isArray(value))return{ok:false,value:null,raw:raw,error:"Stored database root must be an object."};
 for(var i=0;i<COLLECTIONS.length;i++){var key=COLLECTIONS[i];if(value[key]!==undefined&&!Array.isArray(value[key]))return{ok:false,value:null,raw:raw,error:"Stored database collection '"+key+"' is not an array."}}
 return{ok:true,value:value,raw:null,error:""};
}
return{parse:parse,collections:COLLECTIONS.slice()};
});
