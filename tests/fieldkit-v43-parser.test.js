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
console.log("FieldKit v43 parser safety tests passed.");
