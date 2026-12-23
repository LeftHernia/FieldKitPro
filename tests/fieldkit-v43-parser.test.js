"use strict";
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const html = fs.readFileSync("index.html", "utf8");
const start = html.indexOf("function parsePlate(raw){");
const end = html.indexOf("\n\n\nvar IMG=", start);
assert(start >= 0 && end > start, "parsePlate function must be present");
const source = html.slice(start, end);
const sandbox = { spaceOut: s => String(s), BR: [], TYPES: [], lev: () => 100 };
vm.createContext(sandbox);
vm.runInContext(source + "\nthis.__parsePlate = parsePlate;", sandbox);
const parsed = sandbox.__parsePlate(
  "prime Do no Do not immorse In any liquld\n" +
  "Rice Cooker 1.8 L IPX IPXO CE\n" +
  "Model No.:RC-001\n" +
  "220-240V~/50/60Hz/700W 700W\n" +
  "Batch No:P0-000296\n" +
  "United Electronics Co\n" +
  "Made in China"
);
assert.strictEqual(parsed.model, "RC-001", "model number");
assert.strictEqual(parsed.serial || "", "", "batch number must not be interpreted as serial");
assert.strictEqual(parsed.volts, "220-240", "voltage");
assert.strictEqual(parsed.hz, "50/60", "dual frequency");
assert.strictEqual(parsed.amps || "", "", "capacity must not be inferred as current");
assert.strictEqual(parsed.kwx, "0.70", "700 W converted to 0.70 kW");
assert.strictEqual(parsed.type, "Rice cooker", "equipment type suggestion");
assert(/Batch number P0-000296/.test(parsed.notes || ""), "batch number preserved in notes");

assert.strictEqual(parsed.phase || "", "", "phase must remain unknown when absent from the plate");
const fixStart = html.indexOf("function fix(o){");
const fixEnd = html.indexOf("\nfunction formatPlateNotes", fixStart);
assert(fixStart >= 0 && fixEnd > fixStart, "fix normalizer must be present");
vm.runInContext(html.slice(fixStart, fixEnd) + "\nthis.__fix = fix;", sandbox);
const manufacturerFallback = sandbox.__fix({mfr:"Northstar Commercial"});
assert.strictEqual(manufacturerFallback.brand, "Northstar Commercial", "explicit manufacturer should populate empty brand field");
assert(manufacturerFallback.notes.includes("Manufacturer printed: Northstar Commercial"), "manufacturer provenance remains in notes");
const powerRange = sandbox.__fix({kwx:"1.85–2.20"});
assert.strictEqual(powerRange.kwx, "1.85–2.20", "maximum input power range must remain intact");
const powerRangeWithUnit = sandbox.__fix({kwx:"1.85–2.20 kW"});
assert.strictEqual(powerRangeWithUnit.kwx, "1.85–2.20", "explicit kW suffix should normalize without losing the range");

const noteStart = html.indexOf("function formatPlateNotes(raw){");
const noteEnd = html.indexOf("\nfunction organisePlateNotes", noteStart);
assert(noteStart >= 0 && noteEnd > noteStart, "formatPlateNotes function must be present");
vm.runInContext(html.slice(noteStart, noteEnd) + "\nthis.__formatPlateNotes = formatPlateNotes;", sandbox);
const organised = sandbox.__formatPlateNotes(
  "IDENTIFICATION / ORIGIN\nMade in China\n" +
  "IDENTIFICATION / ORIGIN\nMade in China\n" +
  "CERTIFICATION / WARNINGS\nCE\n" +
  "OTHER PRINTED DATA\nUnited Electronics Co"
);
assert.strictEqual((organised.match(/IDENTIFICATION \/ ORIGIN/g) || []).length, 1, "notes heading must not repeat");
assert.strictEqual((organised.match(/Made in China/g) || []).length, 1, "duplicate notes lines must be removed");
assert(organised.includes("United Electronics Co"), "manufacturer text must remain in notes");
const verbatim="  Line one  \n\nLine one  \n⚡\n";
const rawFormatted=sandbox.__formatPlateNotes("[EXTRACTED DETAILS]\n• Model: RC-001\n[RAW OFFLINE OCR — VERBATIM; VERIFY AGAINST PHOTO]\n"+verbatim);
const rawMarker="[RAW OFFLINE OCR — VERBATIM; VERIFY AGAINST PHOTO]\n";
assert(rawFormatted.includes(rawMarker), "raw OCR marker is explicit");
assert.strictEqual(rawFormatted.slice(rawFormatted.indexOf(rawMarker)+rawMarker.length),verbatim,"raw OCR whitespace, duplicate lines, blank lines and symbols remain verbatim");
const finishStart=html.indexOf("function finish(text,eng,codes,items){");
const finishEnd=html.indexOf("\nfunction ocr(c,why,bp)",finishStart);
const finishSource=html.slice(finishStart,finishEnd);
assert(finishSource.includes('var rawPlate=String(text==null?"":text);'),"finish retains the untrimmed OCR source");
assert(finishSource.includes('"[RAW OFFLINE OCR — VERBATIM; VERIFY AGAINST PHOTO]\\n"+rawPlate'),"finish persists exact OCR text in notes");

console.log("FieldKit v43 parser safety tests passed.");
