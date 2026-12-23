"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const getStart = html.lastIndexOf("function _getReports(){");
const saveStart = html.indexOf("function _saveReports(", getStart);
const saveEnd = html.indexOf("\nfunction collectUnitReport", saveStart);
assert(getStart >= 0 && saveStart > getStart && saveEnd > saveStart, "report storage helpers must be present");
const helpers = html.slice(getStart, saveEnd);

function makeStorage(initial, failWrites) {
  const values = new Map(Object.entries(initial || {}));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) {
      if (failWrites) throw new Error("storage write blocked");
      values.set(key, String(value));
    },
    removeItem(key) { values.delete(key); },
    value(key) { return values.has(key) ? values.get(key) : null; }
  };
}
function load(storage) {
  const sandbox = { localStorage: storage };
  sandbox.window = sandbox;
  vm.runInNewContext(helpers + "\nthis.readReports = _getReports; this.saveReports = _saveReports;", sandbox);
  return sandbox;
}

// Malformed JSON must be preserved and must never be silently replaced by [].
const malformedRaw = "{\\"reports\\":[";
const corruptStorage = makeStorage({ fk_reports: malformedRaw });
const corrupt = load(corruptStorage);
assert.deepEqual(Array.from(corrupt.readReports()), []);
assert.equal(corruptStorage.value("fk_reports_corrupt"), "1");
assert.equal(corruptStorage.value("fk_reports_corrupt_raw"), malformedRaw);
assert.equal(corrupt.saveReports([]), false, "writes are blocked while the queue is corrupt");
assert.equal(corruptStorage.value("fk_reports"), malformedRaw, "original corrupt bytes remain untouched");

// Valid queues continue to load and save normally.
const validStorage = makeStorage({ fk_reports: '[{"id":"rep-1","status":"queued"}]' });
const valid = load(validStorage);
assert.equal(valid.readReports()[0].id, "rep-1");
assert.equal(valid.saveReports([{ id: "rep-2", status: "queued" }]), true);
assert.equal(JSON.parse(validStorage.value("fk_reports"))[0].id, "rep-2");

// A valid manually restored queue clears the corruption lock on the next read.
const restoredStorage = makeStorage({
  fk_reports: '[{"id":"rep-restored","status":"queued"}]',
  fk_reports_corrupt: "1",
  fk_reports_corrupt_raw: malformedRaw
});
const restored = load(restoredStorage);
assert.equal(restored.readReports()[0].id, "rep-restored");
assert.equal(restoredStorage.value("fk_reports_corrupt"), null);
assert.equal(restoredStorage.value("fk_reports_corrupt_raw"), null);
assert.equal(restored.saveReports([{ id: "rep-after-restore" }]), true);

// If browser storage refuses the quarantine copy, the in-memory lock still blocks writes.
const blockedStorage = makeStorage({ fk_reports: malformedRaw }, true);
const blocked = load(blockedStorage);
blocked.readReports();
assert.equal(blocked.FK_REPORT_QUEUE_CORRUPT, true);
assert.equal(blocked.saveReports([]), false);

console.log("Report queue corruption tests passed: raw preservation, fail-closed writes, valid queue compatibility and recovery.");
