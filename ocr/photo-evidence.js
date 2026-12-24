/* FieldKit Pro photo evidence serialization; no external dependencies. */
(function(root){
 "use strict";
 function blobToDataURL(blob){
  if(!blob||typeof blob.arrayBuffer!=="function")return Promise.reject(new Error("Original photo Blob is unavailable."));
  return blob.arrayBuffer().then(function(buffer){
   var bytes=new Uint8Array(buffer),parts=[],step=0x8000;
   for(var i=0;i<bytes.length;i+=step)parts.push(String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+step,bytes.length))));
   var type=String(blob.type||"application/octet-stream").toLowerCase();
   return "data:"+type+";base64,"+btoa(parts.join(""));
  });
 }
 function dataURLToBlob(value,mimeType){
  if(typeof value!=="string")throw new Error("Original photo backup data must be a data URL.");
  var match=value.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/i);
  if(!match)throw new Error("Original photo backup data is malformed.");
  var declared=String(mimeType||"").toLowerCase(),transport=match[1].toLowerCase();
  if(declared&&declared!==transport)throw new Error("Original photo MIME type does not match its stored bytes.");
  if(!declared&&transport!=="application/octet-stream")throw new Error("Original photo MIME metadata is missing.");
  var type=declared;
  var binary=atob(match[2]),bytes=new Uint8Array(binary.length);
  for(var i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  return new Blob([bytes],{type:type});
 }
 function serializeEntries(entries){
  return Promise.all((entries||[]).map(function(entry){
   if(!entry||typeof entry.key!=="string")throw new Error("Photo storage entry is invalid.");
   if(entry.key.indexOf("original_")===0){
    if(!(typeof Blob!=="undefined"&&entry.value instanceof Blob))throw new Error("Original photo "+entry.key+" is not stored as an unmodified Blob.");
    return blobToDataURL(entry.value).then(function(data){return{key:entry.key,value:data,original:true,mimeType:entry.value.type||"",name:entry.value.name||"",lastModified:entry.value.lastModified||0};});
   }
   if(typeof entry.value!=="string")throw new Error("Stored preview/report photo "+entry.key+" is not a supported data URL.");
   return{key:entry.key,value:entry.value};
  }));
 }
 function restoreEntries(entries){
  return (entries||[]).map(function(entry){
   if(entry&&entry.original===true){
    if(typeof entry.key!=="string"||entry.key.indexOf("original_")!==0)throw new Error("Original photo key is invalid.");
    var blob=dataURLToBlob(entry.value,entry.mimeType);
    if(entry.name&&typeof File!=="undefined")return{key:entry.key,value:new File([blob],String(entry.name),{type:blob.type,lastModified:Number(entry.lastModified)||Date.now()})};
    return{key:entry.key,value:blob};
   }
   return entry;
  });
 }
 var api={blobToDataURL:blobToDataURL,dataURLToBlob:dataURLToBlob,serializeEntries:serializeEntries,restoreEntries:restoreEntries};
 root.FieldKitPhotoEvidence=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 return api;
})(typeof window!=="undefined"?window:globalThis);
