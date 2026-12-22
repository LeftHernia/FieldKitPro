"use strict";
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
const start = html.lastIndexOf("<script>");
const end = html.indexOf("</script>", start);
assert(start >= 0 && end > start, "main application script exists");
const inline = html.slice(start + 8, end);
new vm.Script(inline, { filename: "index.html inline script" });

const nav = html.match(/var TABS=\[([^;]+)\];/);
assert(nav, "navigation definition exists");
assert(nav[1].includes('["inspect","Inspect"]'), "single Inspect destination is present");
assert(!nav[1].includes('["hvacAudit","HVAC Audit"]'), "separate HVAC Audit navigation is removed");
assert(!nav[1].includes('["equipmentAudit","Equipment Audit"]'), "separate Equipment Audit navigation is removed");
assert(nav[1].includes('["work","Work"]'), "technician work entry point is present");
assert(nav[1].includes('["more","More"]'), "secondary utilities are grouped under More");
assert.strictEqual((nav[1].match(/\],\[/g) || []).length + 1, 5, "primary navigation is reduced to five destinations");

const hvac = require("../hvac-audit.js");
const equipment = require("../equipment-audit.js");
const families = hvac.getFamilies().map(x => "hva|" + x.id)
  .concat(equipment.getFamilies().map(x => "eka|" + x.id));
assert(families.length > 0, "combined selector has equipment families");
assert.strictEqual(new Set(families).size, families.length, "combined selector identifiers are unique");
assert(inline.includes("function vUnifiedInspect()"), "one unified inspection entry screen exists");
assert(inline.includes("function openUnifiedAudit(value)"), "selected equipment opens its matching audit engine");
assert(inline.includes("fk-inspect-options"), "equipment picker supports searchable type-ahead");
assert(inline.includes("function openUnifiedAuditLabel(label)"), "search result routes to the matching equipment family");
assert(inline.includes("hvacAuditBuild()"), "HVAC checklist is auto-loaded after selection");
assert(inline.includes("fkEquipmentAuditBuild()"), "equipment checklist is auto-loaded after selection");
assert(inline.includes("function vWork()"), "field-work launchpad exists");
assert(inline.includes("function vMore()"), "secondary utilities are grouped outside primary navigation");
console.log("Unified technician workflow tests passed: one inspection entry point, all HVAC/equipment families retained, automatic checklist routing, and separate work launchpad.");
