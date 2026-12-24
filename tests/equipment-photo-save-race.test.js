"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const match = html.match(/async function addUnit\(\)\{[\s\S]*?\n\}/);
assert(match, "production addUnit() must remain present");

let releaseLookup;
const lookup = new Promise(resolve => { releaseLookup = resolve; });
let writtenPhoto = null;
const fields = {
  site: "Test site", brand: "Test brand", model: "Test model", serial: "",
  notes: "", type: "Other equipment", ctype: "", ref: "", chg: "", hp: "",
  clim: "", amb: "", v: "", a: "", am: "", ah: "", mca: "", rla: "",
  fla: "", lra: "", kwm: "", kwh: "", kwx: "", ip: "", wpm: "", wpx: "",
  ph: "", hz: "", int: "90"
};
const button = { disabled: false, textContent: "" };
const sandbox = {
  DB: { units: [{ id: "unit-1", site: "Test site", img: "old-thumb" }] },
  EDIT_ID: "unit-1",
  FULL: "photo-present-when-save-started",
  IMG: "thumb-present-when-save-started",
  PEND: false,
  $: id => id === "addUnitBtn" ? button :
    id.startsWith("f_") ? { value: fields[id.slice(2)] || "" } : null,
  uid: () => "new-unit",
  iget: () => lookup,
  iput: async (id, photo) => { assert.strictEqual(id, "unit-1"); writtenPhoto = photo; },
  idel: async () => {},
  save: () => true,
  view: () => {},
  alert: message => { throw new Error(message); },
  Promise
};
vm.runInNewContext(match[0], sandbox, { filename: "index.html:addUnit" });
const saving = sandbox.addUnit();
sandbox.FULL = "photo-from-a-second-scan";
releaseLookup(null);
saving.then(() => {
  assert.strictEqual(writtenPhoto, "photo-present-when-save-started",
    "a scan arriving while the prior-photo lookup is pending must not replace the photo being saved");
  console.log("Equipment photo save race regression test passed.");
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
