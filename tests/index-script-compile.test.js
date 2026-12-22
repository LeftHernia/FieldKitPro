"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map(x=>x[1]).filter(x=>x.trim());
assert.ok(scripts.length>0,"inline application script exists");
scripts.forEach((source,index)=>new vm.Script(source,{filename:"index.inline."+index+".js"}));
console.log("Inline FieldKit Pro application scripts compile successfully.");
