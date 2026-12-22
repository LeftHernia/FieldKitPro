"use strict";
const assert = require("assert");
const fs = require("fs");
const html = fs.readFileSync(require("path").join(__dirname, "..", "index.html"), "utf8");

const scanStart = html.indexOf("function scan(inp){");
const scanEnd = html.indexOf("\nfunction delUnit", scanStart);
assert(scanStart >= 0 && scanEnd > scanStart, "scan() must remain present");
const scan = html.slice(scanStart, scanEnd);
const load = scan.indexOf("loadPhotoForScan(f).then(function(img){");
const prepare = scan.indexOf("c=prep(img)");
const clear = scan.indexOf("clearForm(true)");
const failure = scan.indexOf("Image could not be prepared:");
assert(load >= 0 && prepare > load, "image must load before preparation");
assert(clear > prepare, "existing equipment fields may only be cleared after image preparation succeeds");
assert(failure > clear, "decode/preparation failures must be handled after the non-destructive preparation phase");
assert(scan.includes("priorScanState={full:FULL,img:IMG,pend:PEND,hi:HI}"), "prior scan metadata must be snapshotted before prep()");
assert(scan.includes("FULL=priorScanState.full;IMG=priorScanState.img;PEND=priorScanState.pend;HI=priorScanState.hi"), "failed prep() must restore previous scan metadata");

const clearForm = html.match(/function clearForm\(preserveScanData\)\{[\s\S]*?\n/);
assert(clearForm, "clearForm() must support preserving prepared scan data");
assert(clearForm[0].includes("if(!preserveScanData){FULL=\"\";IMG=\"\";PEND=false}"), "ordinary clearForm() must still reset scan metadata");

const liveCapture = html.match(/function captureLiveScan\(\)[\s\S]*?setTimeout\(_showInstBar/);
assert(liveCapture, "live camera capture path must remain present");
assert(!liveCapture[0].includes("clearForm()"), "live camera capture must not clear the form before scan image preparation succeeds");

console.log("Scan failure form-preservation regression tests passed.");
