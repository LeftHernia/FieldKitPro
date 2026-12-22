"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

const scanStart = html.indexOf("function scan(inp){");
const scanEnd = html.indexOf("\nfunction delUnit", scanStart);
assert(scanStart >= 0 && scanEnd > scanStart, "scan() must remain present");
const scanSource = html.slice(scanStart, scanEnd);

function makeHarness(load, prepare) {
  const fields = { brand: "Existing Brand", model: "Existing Model", serial: "EXISTING-001" };
  const state = { FULL: "old-full", IMG: "old-img", PEND: true, HI: { old: true }, clearCalls: 0, ocrCalls: 0, closed: 0 };
  const sc = { textContent: "", innerHTML: "" };
  const sandbox = {
    FULL: state.FULL, IMG: state.IMG, PEND: state.PEND, HI: state.HI,
    navigator: { onLine: false },
    ls: function() { return ""; },
    Promise,
    setTimeout,
    $: function(id) { return id === "sc" ? sc : null; },
    loadPhotoForScan: function() { return load(); },
    prep: function(img) { return prepare(img, sandbox); },
    clearForm: function(preserveScanData) {
      state.clearCalls++;
      assert.strictEqual(preserveScanData, true, "scan must preserve newly prepared image data while clearing old form fields");
      Object.keys(fields).forEach(k => fields[k] = "");
    },
    bcDecode: function() { return Promise.resolve([]); },
    showBC: function() {},
    ocr: function() { state.ocrCalls++; },
    esc: function(s) { return String(s); },
    input: { files: [{ name: "plate.jpg" }], value: "selected" }
  };
  return { sandbox, fields, state, sc };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function runFailureTests() {
  // A load/decode rejection must not clear any existing form values.
  {
    const h = makeHarness(() => Promise.reject(new Error("decoder unavailable")), () => {
      throw new Error("prep must not run after a failed image load");
    });
    vm.runInNewContext(scanSource + "\nscan(input);", h.sandbox);
    await tick();
    assert.deepStrictEqual(h.fields, { brand: "Existing Brand", model: "Existing Model", serial: "EXISTING-001" });
    assert.strictEqual(h.state.clearCalls, 0);
    assert.strictEqual(h.sc.innerHTML.includes("Image could not be prepared"), true);
  }

  // A preparation exception must preserve both form values and every previous scan global.
  {
    let closed = false;
    const h = makeHarness(() => Promise.resolve({ close() { closed = true; } }), (img, s) => {
      s.FULL = "partial-new-full"; s.IMG = "partial-new-img"; s.PEND = false; s.HI = { partial: true };
      throw new Error("canvas preparation failed");
    });
    vm.runInNewContext(scanSource + "\nscan(input);", h.sandbox);
    await tick();
    assert.deepStrictEqual(h.fields, { brand: "Existing Brand", model: "Existing Model", serial: "EXISTING-001" });
    assert.strictEqual(h.state.clearCalls, 0);
    assert.strictEqual(h.sandbox.FULL, "old-full");
    assert.strictEqual(h.sandbox.IMG, "old-img");
    assert.strictEqual(h.sandbox.PEND, true);
    assert.deepStrictEqual(h.sandbox.HI, { old: true });
    assert.strictEqual(closed, true, "decoded image resources must be closed after prep failure");
  }

  // A successful preparation should clear the old form and retain the new scan payload.
  {
    const h = makeHarness(() => Promise.resolve({ close() {} }), (img, s) => {
      s.FULL = "new-full"; s.IMG = "new-img"; s.PEND = false; s.HI = { new: true };
      return { canvas: true };
    });
    vm.runInNewContext(scanSource + "\nscan(input);", h.sandbox);
    await tick();
    assert.deepStrictEqual(h.fields, { brand: "", model: "", serial: "" });
    assert.strictEqual(h.state.clearCalls, 1);
    assert.strictEqual(h.sandbox.FULL, "new-full");
    assert.strictEqual(h.sandbox.IMG, "new-img");
    assert.deepStrictEqual(h.sandbox.HI, { new: true });
    assert.strictEqual(h.state.ocrCalls, 1);
  }
}

const clearForm = html.match(/function clearForm\(preserveScanData\)\{[\s\S]*?\n/);
assert(clearForm, "clearForm() must support preserving prepared scan data");
assert(clearForm[0].includes('if(!preserveScanData){FULL="";IMG="";PEND=false}'), "ordinary clearForm() must still reset scan metadata");

const liveCapture = html.match(/function captureLiveScan\(\)[\s\S]*?setTimeout\(_showInstBar/);
assert(liveCapture, "live camera capture path must remain present");
assert(!liveCapture[0].includes("clearForm()"), "live camera capture must not clear the form before scan image preparation succeeds");

runFailureTests().then(() => console.log("Scan failure equipment form-preservation behavior tests passed.")).catch(e => {
  console.error(e);
  process.exitCode = 1;
});
