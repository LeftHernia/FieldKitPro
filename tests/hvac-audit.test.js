"use strict";
const assert = require("node:assert/strict");
const audit = require("../hvac-audit.js");

const families = audit.getFamilies();
assert.equal(families.length, 20, "all supported HVAC families are listed");
const expected = [
  "self-contained","mini-split","pacu","rtu","heat-pump","air-handler",
  "vrf","make-up-air","precision-ac","ptac","ducted-split","water-source-hp",
  "chiller","cooling-tower","boiler","fan-coil","ventilation-fan","doas","erv","evaporative-cooler"
];
expected.forEach(type => {
  const items = audit.getChecklist(type);
  assert.ok(items.length >= 15, type + " has common and equipment-specific checks");
  assert.equal(new Set(items.map(x => x.id)).size, items.length, type + " task IDs are unique");
  assert.ok(items.every(x => x.title && x.action && x.interval && x.acceptance), type + " tasks are complete");
});
assert.equal(audit.getChecklist("unknown").length, 0);
const sample = [
  {status:"pass"},{status:"attention"},{status:"na"},{status:"not_checked"},{status:"unexpected"}
];
assert.deepEqual(audit.summarize(sample), {total:5,pass:1,attention:1,na:1,not_checked:2});
assert.deepEqual(audit.validateAudit({}), [
  "Select a supported equipment family.",
  "Technician name is required.",
  "Inspection date is required.",
  "Site or asset location is required.",
  "Checklist items are missing."
]);
assert.deepEqual(audit.validateAudit({
  equipmentType:"rtu", technician:"Tech", date:"2026-12-22", site:"Roof A",
  items:audit.getChecklist("rtu")
}), []);
const html = audit.render({units:[{id:"u1",site:"Plant Room"}],hvacAudits:[]});
assert.match(html,/HVAC Audit/);
assert.match(html,/Rooftop unit/);
assert.match(html,/OEM/);
console.log("FieldKit HVAC Audit tests passed: 20 families, task integrity, summary, validation and rendering.");
