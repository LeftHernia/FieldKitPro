"use strict";
const assert = require("assert");
const U = require("../ocr/universal-nameplate.js");
function values(raw){const x=U.extract(raw,[]);const o={};Object.keys(x).forEach(k=>o[k]=x[k].value);return o;}
const tests=[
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
    name:"Do not confuse max current with RLA",
    raw:"MODEL: X100\nMAX AMPS 18 A",
    expected:{maxAmp:"18 A"}
  }
];
tests.forEach(t=>{const got=values(t.raw);Object.keys(t.expected).forEach(k=>assert.strictEqual(got[k],t.expected[k],t.name+" / "+k));});
console.log("Universal Nameplate Interpreter tests passed: "+tests.length);
