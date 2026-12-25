"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

const scanStart = html.indexOf("function scan(inp){");
const scanEnd = html.indexOf("async function delUnit", scanStart);
assert(scanStart >= 0 && scanEnd > scanStart, "scan() must remain present");
const scanSource = html.slice(scanStart, scanEnd);
const clearFormMatch = html.match(/function clearForm\(preserveScanData\)\{[^\n]*\}/);
assert(clearFormMatch, "production clearForm() implementation must remain present");
const clearFormSource = clearFormMatch[0];

function makeHarness(load, prepare) {
  const keys = ["brand","model","serial","ref","chg","hp","clim","amb","v","a","am","ah","mca","rla","fla","lra","kwm","kwh","kwx","ip","wpm","wpx","ph","hz","notes","ctype"];
  const fields = {};
  keys.forEach(k => fields[k] = { value: "Existing " + k, classList: { remove() {} } });
  fields.name = { value: "Existing Asset Name", classList: { remove() {} } };
  const state = { FULL: "old-full", IMG: "old-img", PEND: true, HI: { old: true }, ocrCalls: 0 };
  const sc = { textContent: "", innerHTML: "" }, bc = { innerHTML: "old barcode" };
  const sandbox = {
    FULL: state.FULL, IMG: state.IMG, PEND: state.PEND, HI: state.HI, AN: "", EDIT_ID: "",
    navigator: { onLine: false },
    window: null,
    ls: function() { return ""; },
    Promise, setTimeout,
    $: function(id) {
      if (id === "sc") return sc;
      if (id === "bc") return bc;
      if (id === "f_name") return fields.name;
      if (id.indexOf("f_") === 0) return fields[id.slice(2)] || null;
      return null;
    },
    loadPhotoForScan: function() { return load(); },
    FieldKitImagePrep: { prepareNameplateCanvas: function() { return Promise.resolve({ enhanced: true }); } },
    prep: function(img) { return prepare(img, sandbox); },
    bcDecode: function() { return Promise.resolve([]); },
    showBC: function() {},
    ocr: function() { state.ocrCalls++; },
    esc: function(s) { return String(s); },
    input: { files: [{ name: "plate.jpg" }], value: "selected" }
  };
  sandbox.window = sandbox;
  return { sandbox, fields, state, sc, bc };
}
const values = fields => Object.fromEntries(Object.entries(fields).filter(([k]) => k !== "name").map(([k,v]) => [k,v.value]));
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function runFailureTests() {
  // A load/decode rejection must not clear any existing form values.
  {
    const h = makeHarness(() => Promise.reject(new Error("decoder unavailable")), () => {
      throw new Error("prep must not run after a failed image load");
    });
    const before = values(h.fields);
    vm.runInNewContext(clearFormSource + "\n" + scanSource + "\nscan(input);", h.sandbox);
    await tick();
    assert.deepStrictEqual(values(h.fields), before, "failed image loading must preserve every equipment field");
    assert.strictEqual(h.sc.innerHTML.includes("Image could not be prepared"), true);
  }

  // A preparation exception must preserve form values and all previous scan metadata.
  {
    let closed = false;
    const h = makeHarness(() => Promise.resolve({ close() { closed = true; } }), (img, s) => {
      s.FULL = "partial-new-full"; s.IMG = "partial-new-img"; s.PEND = false; s.HI = { partial: true };
      throw new Error("canvas preparation failed");
    });
    const before = values(h.fields);
    vm.runInNewContext(clearFormSource + "\n" + scanSource + "\nscan(input);", h.sandbox);
    await tick();
    assert.deepStrictEqual(values(h.fields), before, "prep failure must preserve every equipment field");
    assert.strictEqual(h.sandbox.FULL, "old-full");
    assert.strictEqual(h.sandbox.IMG, "old-img");
    assert.strictEqual(h.sandbox.PEND, true);
    assert.strictEqual(h.sandbox.HI.old, true);
    assert.strictEqual(closed, true, "decoded image resources must be closed after prep failure");
  }

  // A successful preparation clears old form fields for a NEW asset and keeps the new scan payload.
  {
    const h = makeHarness(() => Promise.resolve({ close() {} }), (img, s) => {
      s.FULL = "new-full"; s.IMG = "new-img"; s.HI = { new: true };
      return { canvas: true };
    });
    vm.runInNewContext(clearFormSource + "\n" + scanSource + "\nscan(input);", h.sandbox);
    await tick();
    assert(Object.values(values(h.fields)).every(v => v === ""), "successful scan must clear previous equipment values");
    assert.strictEqual(h.sandbox.FULL, "new-full");
    assert.strictEqual(h.sandbox.IMG, "new-img");
    assert.strictEqual(h.sandbox.PEND, false, "new scan must not inherit stale pending status from previous image");
    assert.strictEqual(h.sandbox.HI.new, true);
    assert.strictEqual(h.state.ocrCalls, 1);
  }
}

assert(clearFormSource.includes('if(!preserveScanData){FULL="";IMG="";PEND=false;') && clearFormSource.includes('window.LASTRAW=""'), "ordinary clearForm() resets scan metadata and transcript");
const liveCapture = html.match(/function captureLiveScan\(\)[\s\S]*?setTimeout\(_showInstBar/);
assert(liveCapture, "live camera capture path must remain present");
assert(!liveCapture[0].includes("clearForm()"), "live camera capture must not clear the form before image preparation succeeds");

runFailureTests().then(() => console.log("Scan failure equipment form-preservation behavior tests passed.")).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
