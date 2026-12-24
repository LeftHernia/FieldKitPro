"use strict";
const assert=require("node:assert/strict"),S=require("../ocr/spatial-lines.js");
assert.deepEqual(S.reconstructLines(null),[]);assert.deepEqual(S.reconstructLines("  MODEL: X1  \n\n SERIAL: S12345 "),["MODEL: X1","SERIAL: S12345"]);
const boxes=[{text:"220/380",box:[[10,100],[80,100],[80,120],[10,120]]},{text:"VAC",box:[[90,100],[125,100],[125,120],[90,120]]},{text:"3",box:[[140,100],[150,100],[150,120],[140,120]]},{text:"PH",box:[[160,100],[190,100],[190,120],[160,120]]},{text:"60",box:[[10,140],[30,140],[30,160],[10,160]]},{text:"HZ",box:[[40,140],[65,140],[65,160],[40,160]]}];
assert.deepEqual(S.reconstructLines(boxes),["220/380 VAC 3 PH","60 HZ"]);console.log("Spatial OCR line reconstruction tests passed.");
