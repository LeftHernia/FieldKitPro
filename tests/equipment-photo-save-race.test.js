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
const alerts = [];
const storage = { fkp1: "", fk_reports: "[]" };
const localStorage = {
  getItem: key => Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null,
  setItem: (key, value) => { storage[key] = String(value); },
  removeItem: key => { delete storage[key]; }
};
let sandbox;
sandbox = {
  DB: { units: [{ id: "unit-1", site: "Test site", img: "old-thumb" }] },
  KEY: "fkp1",
  localStorage,
  _getReports: () => JSON.parse(storage.fk_reports || "[]"),
  _saveReports: reports => { storage.fk_reports = JSON.stringify(reports); return true; },
  collectUnitReport: record => ({ id: "registration-report", equipmentId: record.id, unit: { brand: record.brand, model: record.model } }),
  EDIT_ID: "unit-1",
  LAST_SAVED_ASSET_ID: "",
  rawOcr: "",
  OCR_STATUS: "",
  window: { LASTRAW: "" },
  FULL: "photo-present-when-save-started",
  IMG: "thumb-present-when-save-started",
  PEND: false,
  ORIGINAL_FILE: null,
  ORIGINAL_MIME: "",
  ORIGINAL_NAME: "",
  $: id => id === "addUnitBtn" ? button :
    id === "f_pmIntervalVerified" ? { checked: true } :
    id.startsWith("f_") ? { value: fields[id.slice(2)] || "" } : null,
  uid: () => "new-unit",
  iget: () => { sandbox.FULL = "photo-from-a-second-scan"; return lookup; },
  iput: async (id, photo) => { assert.strictEqual(id, "unit-1"); writtenPhoto = photo; },
  idel: async () => {},
  save: () => { storage.fkp1 = JSON.stringify(sandbox.DB); return true; },
  view: () => {},
  alert: message => { alerts.push(message); },
  Promise
};
vm.runInNewContext(match[0], sandbox, { filename: "index.html:addUnit" });
storage.fkp1 = JSON.stringify(sandbox.DB);
const saving = sandbox.addUnit();
releaseLookup(null);
saving.then(() => {
  assert.strictEqual(writtenPhoto, "photo-present-when-save-started",
    "a scan arriving while the prior-photo lookup is pending must not replace the photo being saved");
  assert.ok(alerts.some(message => /New scan or form changes made during saving remain in the form/.test(message)),"the newer scan is retained for a separate record");
  assert.strictEqual(sandbox.FULL,"photo-from-a-second-scan","the newer scan is not cleared by the prior save");
  console.log("Equipment photo save race regression test passed.");
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
