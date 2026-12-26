"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
const start = html.indexOf("function runFieldMath(){");
const end = html.indexOf("function vDevices(){", start);
assert(start >= 0 && end > start, "calculator implementation is present");
const fields = Object.create(null);
const $ = id => fields[id] || null;
["fm_sh","fm_sc","fm_dt","fm_imbalance","fm_heater","fm_air","fm_cap","fm_ohm"].forEach(id => { fields[id] = { textContent: "" }; });
const runFieldMath = new Function("$", html.slice(start, end) + "; return runFieldMath;")($);
function input(id, value) { fields[id] = { value: value === null ? "" : String(value), textContent: "" }; }
function output(id) { return fields[id] && fields[id].textContent; }

input("fm_suction", 20); input("fm_satsh", 10);
input("fm_satsc", 15); input("fm_liquid", 5);
input("fm_return", 22); input("fm_supply", 14);
input("fm_ia", 10); input("fm_ib", 12); input("fm_ic", 11);
input("fm_hv", 240); input("fm_hr", 24);
input("fm_v", 240); input("fm_i", 10); input("fm_r", null); input("fm_w", null);
runFieldMath();
assert.match(output("fm_sh"), /^10\.00/);
assert.match(output("fm_sc"), /^10\.00/);
assert.match(output("fm_dt"), /^8\.00/);
assert.match(output("fm_imbalance"), /^9\.09 %/);
assert.match(output("fm_heater"), /10\.00 A.*2400\.0 W/);
assert.match(output("fm_ohm"), /V 240\.00 V.*I 10\.00 A.*R 24\.00 Ω.*P 2400\.00 W/);
assert.equal(fields.fm_r.value, "24.00");
assert.equal(fields.fm_w.value, "2400.00");

input("fm_r", 20);
runFieldMath();
assert.match(output("fm_ohm"), /conflict/);

input("fm_ia", 0); input("fm_ib", 0); input("fm_ic", 0);
input("fm_hr", 0);
runFieldMath();
assert.match(output("fm_imbalance"), /Average current must be greater than zero/);
assert.match(output("fm_heater"), /must both be greater than zero/);

["fm_ia","fm_ib","fm_ic","fm_hv","fm_hr","fm_v","fm_i","fm_r","fm_w"].forEach(id => input(id, null));
runFieldMath();
assert.match(output("fm_imbalance"), /Enter all three/);
assert.match(output("fm_heater"), /Enter voltage and resistance/);
assert.match(output("fm_ohm"), /Enter at least two/);
console.log("FieldKit v55 calculator math and edge-case tests passed.");
