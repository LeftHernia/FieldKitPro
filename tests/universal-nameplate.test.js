"use strict";
const assert = require("assert");
const U = require("../ocr/universal-nameplate.js");
function values(raw){const x=U.extract(raw,[]);const o={};Object.keys(x).forEach(k=>o[k]=x[k].value);return o;}
const tests=[
  {
    name:"Rice cooker: batch is not serial, capacity is not current, dual frequency preserved",
    raw:"prime Do no Do not immorse In any liquld\nRice Cooker 1.8 L IPX IPXO CE\nModel No.:RC-001\n220-240V~/50/60Hz/700W 700W\nBatch No:P0-000296\nUnited Electronics Co\nMade in China",
    expected:{model:"RC-001",volts:"220-240",hz:"50/60",country:"CHINA",batch:"P0-000296"}
  },

  {
    name:"Blodgett compact electrical table",
    raw:"G.S. BLODGETT CORP. ESSEX JUNCTION, VT - MADE IN USA\nMod. ZEPHAIRE-200-E\nSerial 010524CPS-00000000000000000048\n220/380 VAC 3 PH 60 HZ 11 kW Max 18 Amp",
    expected:{model:"ZEPHAIRE-200-E",serial:"010524CPS-00000000000000000048",volts:"220/380",phase:"3",hz:"60",maxAmp:"18 A",unclassifiedPowerKW:"11 kW",country:"USA"}
  },
  {
    name:"Conventional label value pairs",
    raw:"MODEL NO: ABC-123\nSERIAL NUMBER: SN1234567\nVOLTAGE: 230 VAC\nPHASE: 1 PH\nFREQUENCY: 50 HZ\nMCA: 12 A\nRLA: 8 A\nFLA: 7 A\nLRA: 42 A",
    expected:{model:"ABC-123",serial:"SN1234567",volts:"230",phase:"1",hz:"50",mca:"12",rla:"8",fla:"7",lra:"42"}
  },
  {
    name:"Alternate labels",
    raw:"M/N QX-450\nS/N A123456789\nSUPPLY 208/230 V\n3 PHASE\n60 HERTZ\nMAX CURRENT 18 A",
    expected:{model:"QX-450",serial:"A123456789",volts:"208/230",phase:"3",hz:"60",maxAmp:"18 A"}
  },
  {
    name:"Manufacturer and complete wattage range",
    raw:"ACME KITCHEN EQUIPMENT CO.\nMODEL NO: RC-001\nINPUT 1850W-2200W\n208-240V",
    expected:{brand:"ACME KITCHEN EQUIPMENT",model:"RC-001",volts:"208-240",powerKWRange:"1.85–2.20 kW"}
  },
  {
    name:"Kilowatt input range preserves decimal precision",
    raw:"INPUT POWER: 1.875 kW – 2.125 kW",
    expected:{powerKWRange:"1.875–2.125 kW"}
  },
  {
    name:"Explicit manufacturer label",
    raw:"MANUFACTURER: NORTHSTAR COMMERCIAL SYSTEMS\nMODEL: NS-400",
    expected:{brand:"NORTHSTAR COMMERCIAL SYSTEMS",model:"NS-400"}
  },
  {
    name:"Do not confuse max current with RLA",
    raw:"MODEL: X100\nMAX AMPS 18 A",
    expected:{maxAmp:"18 A"}
  }
];
tests.forEach(t=>{const got=values(t.raw);Object.keys(t.expected).forEach(k=>assert.strictEqual(got[k],t.expected[k],t.name+" / "+k));});
assert.strictEqual(values("MANUFACTURER:\nNORTHSTAR COMMERCIAL").brand,"NORTHSTAR COMMERCIAL","standalone manufacturer label");
assert.strictEqual(values("MANUFACTURER:\nMODEL NS-400").brand,undefined,"do not infer a brand from a model label");
assert.strictEqual(values("MANUFACTURER:\nNS400").brand,undefined,"do not infer a brand from an identifier");

const frequencyCases=[
  ["dual 50/60 Hz","MODEL: HVAC-5060-A\\nFREQUENCY: 50/60 HZ","50/60"],
  ["reverse dual 60/50 Hz","MODEL: HVAC-6050-A\\nFREQUENCY: 60/50 HZ","60/50"],
  ["400 Hz","MODEL: INDUSTRIAL-400\\nFREQUENCY: 400 HZ","400"],
  ["80 Hz","MODEL: INDUSTRIAL-80\\nFREQUENCY: 80 HZ","80"],
  ["VFD 30-400 Hz","MODEL: VFD-30-400\\nFREQUENCY: 30-400 HZ","30-400"]
];
frequencyCases.forEach(([name,raw,expected])=>assert.strictEqual(values(raw).hz,expected,name+" must preserve its printed frequency"));
assert.strictEqual(values("MODEL: VFD-30-400").hz,undefined,"model-number range alone must not be interpreted as frequency");
assert.strictEqual(values("MODEL: ABC-400 REV 2").hz,undefined,"bare model number digits must not be interpreted as frequency");

const rice=values("Rice Cooker 1.8 L\nModel No.:RC-001\n220-240V~/50/60Hz/700W\nBatch No:P0-000296");assert.strictEqual(rice.serial,undefined,"batch must not be serial");assert.strictEqual(rice.amps,undefined,"capacity must not be current");

const boxes=[
  ["220/380",10,100],["VAC",95,100],["3",180,100],["PH",205,100],
  ["60",260,100],["HZ",285,100],["11",335,100],["kW",360,100],
  ["Max",410,100],["18",450,100],["Amp",475,100]
].map(([t,x,y])=>({t,p:[[x,y],[x+35,y],[x+35,y+18],[x,y+18]],m:0.95}));
const geo=U.extract("",boxes);
assert.strictEqual(geo.volts.value,"220/380","geometry / voltage");
assert.strictEqual(geo.phase.value,"3","geometry / phase");
assert.strictEqual(geo.hz.value,"60","geometry / frequency");
assert.strictEqual(geo.maxAmp.value,"18 A","geometry / max current");
assert.strictEqual(geo.unclassifiedPowerKW.value,"11 kW","geometry / power");
assert(Array.isArray(geo.readableLines)&&geo.readableLines.length===1,"geometry should reconstruct a readable plate line");
assert(geo.readableLines[0].includes("220/380 VAC 3 PH 60 HZ"),"reconstructed line should preserve reading order");

console.log("Universal Nameplate Interpreter tests passed: "+tests.length+" text fixtures + geometry fixture");
