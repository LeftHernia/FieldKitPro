(function(root){
"use strict";
var VERSION=1;
function isRecord(value){return value!==null&&typeof value==="object"&&!Array.isArray(value)}
function migrateDatabase(database){
 if(!isRecord(database))throw new TypeError("FieldKit database must be an object");
 ["units","calls","hvacAudits","equipmentAudits"].forEach(function(key){
  if(database[key]!==undefined&&!Array.isArray(database[key]))throw new TypeError("FieldKit database collection "+key+" must be an array");
 });
 if(database.jobs!==undefined&&!Array.isArray(database.jobs))throw new TypeError("FieldKit database collection jobs must be an array");
 if(database.dataSchemaVersion!==undefined&&(!Number.isInteger(database.dataSchemaVersion)||database.dataSchemaVersion<1||database.dataSchemaVersion>VERSION)){
  throw new Error("Unsupported FieldKit data schema version: "+database.dataSchemaVersion);
 }
 if(!Array.isArray(database.jobs))database.jobs=[];
 if(database.dataSchemaVersion===undefined)database.dataSchemaVersion=VERSION;
 return database;
}
var api={VERSION:VERSION,migrateDatabase:migrateDatabase};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
root.FieldKitJobSchema=api;
})(typeof globalThis!=="undefined"?globalThis:this);
