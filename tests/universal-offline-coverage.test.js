"use strict";
const assert = require("assert");
const U = require("../ocr/universal-nameplate.js");

function values(raw) {
  const result = U.extract(raw, []);
  const out = {};
  Object.keys(result).forEach(k => { if (result[k] && result[k].value !== undefined) out[k] = result[k].value; });
  return out;
}

// Unseen makes and different equipment categories. These fixtures exercise the
// same OCR-independent interpreter: no manufacturer template is loaded.
const fixtures = [
  {
    name: "unfamiliar HVAC condensing unit",
    raw: "MANUFACTURER: ARCTIC SYSTEMS\nMODEL NO: AXC-48H\nSERIAL NO: 26AXC004812\nVOLTAGE: 380/415 VAC\n3 PH 50 HZ\nMCA 18 A RLA 12.4 A\nREFRIGERANT R32\nCHARGE 1.25 KG\nMADE IN THAILAND",
    expected: { brand: "ARCTIC SYSTEMS", model: "AXC-48H", serial: "26AXC004812", volts: "380/415", phase: "3", hz: "50", mca: "18", rla: "12.4", refrigerant: "R32", charge: "1.25 KG", country: "THAILAND" }
  },
  {
    name: "unfamiliar commercial refrigerator",
    raw: "MANUFACTURER: POLAR MERCHANT EQUIPMENT\nMODEL: PRF-900X\nSERIAL: PME26004192\nSUPPLY 220-240 VAC 1 PH 50/60 HZ\nTOTAL CURRENT 8.5 A\nREFRIGERANT R290\nCHARGE 150 G\nINPUT POWER 0.72 KW\nMADE IN ITALY",
    expected: { brand: "POLAR MERCHANT EQUIPMENT", model: "PRF-900X", serial: "PME26004192", volts: "220-240", phase: "1", hz: "50/60", amps: "8.5 A", refrigerant: "R290", charge: "150 G", powerKW: "0.72 kW", country: "ITALY" }
  },
  {
    name: "unfamiliar commercial laundry washer",
    raw: "MANUFACTURER: NORTHWASH\nM/N WDX-11\nS/N NW2026123401\nVOLTAGE 220-240 V\n1 PHASE 50 HZ\nRATED POWER 2.2 KW\nMADE IN POLAND",
    expected: { brand: "NORTHWASH", model: "WDX-11", serial: "NW2026123401", volts: "220-240", phase: "1", hz: "50", powerKW: "2.2 kW", country: "POLAND" }
  },
  {
    name: "unfamiliar commercial cooking appliance",
    raw: "MANUFACTURER: KITCHENWORKS\nMODEL NO. KW-OVN-620\nSERIAL NO. KWO26009981\n208/240 VAC 1 PH 60 HZ\nMAXIMUM CURRENT 16 A\nINPUT POWER 3.6 KW\nMADE IN MEXICO",
    expected: { brand: "KITCHENWORKS", model: "KW-OVN-620", serial: "KWO26009981", volts: "208/240", phase: "1", hz: "60", maxAmp: "16 A", powerKW: "3.6 kW", country: "MEXICO" }
  }
];

fixtures.forEach(fixture => {
  const actual = values(fixture.raw);
  Object.keys(fixture.expected).forEach(key => {
    assert.strictEqual(actual[key], fixture.expected[key], fixture.name + " / " + key);
  });
});

// Missing data must stay missing; a plausible value elsewhere on the plate
// must not be promoted into an unrelated electrical field.
const incomplete = values("MANUFACTURER: FIELD TEST SYSTEMS\nMODEL: FT-100\nSERIAL: FT20260001\n220-240 VAC\n50 HZ\nINPUT POWER 1.2 KW");
assert.strictEqual(incomplete.phase, undefined, "phase must remain blank when absent");
assert.strictEqual(incomplete.amps, undefined, "current must remain blank when absent");
assert.strictEqual(incomplete.refrigerant, undefined, "refrigerant must remain blank when absent");
assert.strictEqual(incomplete.charge, undefined, "charge must remain blank when absent");

console.log("Universal offline OCR interpreter coverage passed: " + fixtures.length + " unseen equipment fixtures + missing-data safety.");
