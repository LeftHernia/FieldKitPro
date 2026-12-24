/* ocr/image-prep.js — Native browser JPEG/PNG/WebP preprocessing (Zero External Libs) */
(function (root) {
 "use strict";
 const SUPPORTED_TYPES=["image/jpeg","image/jpg","image/png","image/webp"];
 function isSupportedImage(file){if(!file)return false;const type=String(file.type||"").toLowerCase();if(SUPPORTED_TYPES.includes(type))return true;return /\.(jpe?g|png|webp)$/.test(String(file.name||"").toLowerCase());}
 async function prepareNameplateCanvas(file,maxDim){
  maxDim=maxDim||1800;
  if(!isSupportedImage(file)){const ext=(file&&file.name?file.name.split(".").pop():"unknown").toUpperCase();throw new Error("Unsupported image format ("+ext+"). Please capture or convert the photo to JPEG or PNG.");}
  const bitmap=typeof createImageBitmap==="function"?await createImageBitmap(file,{imageOrientation:"from-image"}):await loadViaImageElement(file);
  try{
   const scale=Math.min(1,maxDim/Math.max(bitmap.width,bitmap.height)),w=Math.max(1,Math.round(bitmap.width*scale)),h=Math.max(1,Math.round(bitmap.height*scale));
   const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas 2D context is unavailable.");
   ctx.drawImage(bitmap,0,0,w,h);const img=ctx.getImageData(0,0,w,h),d=img.data,contrast=1.25,intercept=128*(1-contrast);
   for(let i=0;i<d.length;i+=4){const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2],adj=Math.max(0,Math.min(255,lum*contrast+intercept));d[i]=d[i+1]=d[i+2]=adj;}
   ctx.putImageData(img,0,0);return canvas;
  }finally{if(bitmap&&typeof bitmap.close==="function")bitmap.close();}
 }
 function loadViaImageElement(file){return new Promise(function(resolve,reject){const url=URL.createObjectURL(file),img=new Image();img.onload=function(){URL.revokeObjectURL(url);resolve(img);};img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("Could not decode image file."));};img.src=url;});}
 const api={SUPPORTED_TYPES,isSupportedImage,prepareNameplateCanvas};if(typeof module!=="undefined"&&module.exports)module.exports=api;root.FieldKitImagePrep=api;
})(typeof window!=="undefined"?window:globalThis);
