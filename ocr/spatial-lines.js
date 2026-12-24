/* ocr/spatial-lines.js — Reconstructs raw OCR boxes into reading-order lines */
(function(root){
 "use strict";
 function normalizeBox(item){
  if(!item||!item.text)return null;const text=String(item.text).replace(/\s+/g," ").trim();if(!text)return null;
  const b=item.box||item.bbox||[[0,0],[0,0],[0,0],[0,0]];let xMin,yMin,yMax;
  if(Array.isArray(b)&&Array.isArray(b[0])){xMin=Math.min(b[0][0],b[3][0]);yMin=Math.min(b[0][1],b[1][1]);yMax=Math.max(b[2][1],b[3][1]);}
  else{xMin=Number(b.x||0);yMin=Number(b.y||0);yMax=yMin+Number(b.height||16);}
  return{text,confidence:typeof item.confidence==="number"?item.confidence:1,xMin,yCenter:(yMin+yMax)/2,height:Math.max(8,yMax-yMin)};
 }
 function reconstructLines(ocrItems){
  if(typeof ocrItems==="string")return ocrItems.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);
  if(!Array.isArray(ocrItems))return[];const boxes=ocrItems.map(normalizeBox).filter(Boolean);boxes.sort(function(a,b){return a.yCenter-b.yCenter;});const rows=[];
  boxes.forEach(function(item){const tol=item.height*.55,target=rows.find(function(row){return Math.abs(row.yCenter-item.yCenter)<=tol;});if(target){target.items.push(item);target.yCenter=target.items.reduce(function(s,x){return s+x.yCenter;},0)/target.items.length;}else rows.push({yCenter:item.yCenter,items:[item]});});
  rows.sort(function(a,b){return a.yCenter-b.yCenter;});return rows.map(function(row){row.items.sort(function(a,b){return a.xMin-b.xMin;});return row.items.map(function(i){return i.text;}).join(" ");});
 }
 const api={reconstructLines};if(typeof module!=="undefined"&&module.exports)module.exports=api;root.FieldKitSpatialLines=api;
})(typeof window!=="undefined"?window:globalThis);
