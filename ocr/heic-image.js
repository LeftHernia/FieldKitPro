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
function validateLibrary(lib,expectedVersion){
 if(!lib||typeof lib.HeifDecoder!=="function")throw new Error("HEIC decoder API is missing HeifDecoder.");
 if(typeof lib.heif_get_version!=="function")throw new Error("HEIC decoder version API is missing.");
 var version=String(lib.heif_get_version());
 if(expectedVersion&&version!==expectedVersion)throw new Error("HEIC decoder version mismatch: expected "+expectedVersion+", received "+version+".");
 return version;
}
function releaseImages(images){
 (images||[]).forEach(function(image){
  if(image&&typeof image.free==="function")try{image.free()}catch(e){}
 });
}
function decode(file,lib,env){
 env=env||root;
 if(!file||typeof file.arrayBuffer!=="function")return Promise.reject(new Error("Invalid HEIC/HEIF file."));
 if(file.size>MAX_FILE_BYTES)return Promise.reject(new Error("HEIC/HEIF photo exceeds the 50 MiB safety limit."));
 lib=lib||env.libheif;
 try{validateLibrary(lib)}catch(e){return Promise.reject(e)}
 return file.arrayBuffer().then(function(buffer){
  var images;
  try{
   images=new lib.HeifDecoder().decode(new Uint8Array(buffer));
   if(!images||!images.length)throw new Error("No decodable primary image was found in this HEIC/HEIF file.");
   var image=images[0],width=Number(image.get_width()),height=Number(image.get_height());
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw new Error("HEIC/HEIF image dimensions are invalid.");
   if(width*height>MAX_PIXELS)throw new Error("HEIC/HEIF image exceeds the 24-megapixel processing limit. Resize it and retry.");
   var canvas=env.document.createElement("canvas");
   canvas.width=width;canvas.height=height;
   var ctx=canvas.getContext("2d");
   if(!ctx)throw new Error("Canvas is unavailable for HEIC/HEIF conversion.");
   var pixels=ctx.createImageData(width,height);
  }catch(e){
   releaseImages(images);
   throw e;
  }
  return new Promise(function(resolve,reject){
   var settled=false,timer=env.setTimeout(function(){finish(new Error("HEIC/HEIF decoder timed out."))},45000);
   function finish(error){
    if(settled)return;settled=true;env.clearTimeout(timer);
    releaseImages(images);
    if(error)reject(error);else resolve(canvas);
   }
   try{
    image.display(pixels,function(result){
     if(settled)return;
     if(!result){finish(new Error("HEIC/HEIF decoder could not render the primary image."));return}
     try{ctx.putImageData(pixels,0,0);finish()}catch(e){finish(new Error("Could not convert HEIC/HEIF pixels to a browser image: "+((e&&e.message)||String(e))))}
    });
   }catch(e){finish(new Error("HEIC/HEIF rendering failed: "+((e&&e.message)||String(e))))}
  });
 });
}
var api={isHeif:isHeif,decode:decode,validateLibrary:validateLibrary,maxFileBytes:MAX_FILE_BYTES,maxPixels:MAX_PIXELS};
root.FieldKitHEIC=api;
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
