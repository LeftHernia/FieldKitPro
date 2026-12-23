(function(root){
"use strict";
var MAX_FILE_BYTES=50*1024*1024;
var MAX_PIXELS=24000000;
var BRANDS=["heic","heix","hevc","hevx","mif1","msf1","heif","heis","hevm","hevs"];
function isHeif(file){
 if(!file)return Promise.resolve(false);
 var name=String(file.name||"").toLowerCase(),type=String(file.type||"").toLowerCase();
 if(/\.(?:heic|heif|heic-sequence|heif-sequence)$/.test(name)||/^image\/(?:heic|heif)(?:-sequence)?$/.test(type))return Promise.resolve(true);
 if(!file.slice)return Promise.resolve(false);
 return file.slice(0,32).arrayBuffer().then(function(buf){
  var b=new Uint8Array(buf);
  if(b.length<12||String.fromCharCode(b[4],b[5],b[6],b[7])!=="ftyp")return false;
  var brands=[];
  for(var i=8;i+4<=Math.min(b.length,32);i+=4)brands.push(String.fromCharCode(b[i],b[i+1],b[i+2],b[i+3]).toLowerCase());
  return brands.some(function(x){return BRANDS.indexOf(x)>=0});
 }).catch(function(){return false});
}
var api={isHeif:isHeif};
root.FieldKitHEIC=api;
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
