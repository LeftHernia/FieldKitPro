"use strict";
const assert = require("assert");
const U = require("../ocr/universal-nameplate.js");

function box(text, x, y, w, h) {
  return { t: text, p: [[x,y],[x+w,y],[x+w,y+h],[x,y+h]] };
}

// The fast OCR path must preserve PaddleOCR's text boxes so the universal
// interpreter can reconstruct label/value rows even when raw text is absent.
const items = [
  box("MODEL", 20, 20, 70, 18),
  box("AX-100", 110, 20, 82, 18),
  box("SERIAL", 20, 52, 72, 18),
  box("AB1234567", 110, 52, 112, 18),
  box("220-240 VAC", 20, 84, 150, 18),
  box("1 PH 50 HZ", 20, 116, 130, 18)
];
const result = U.extract("", items);
assert.strictEqual(result.model && result.model.value, "AX-100");
assert.strictEqual(result.serial && result.serial.value, "AB1234567");
assert.strictEqual(result.volts && result.volts.value, "220-240");
assert.strictEqual(result.phase && result.phase.value, "1");
assert.strictEqual(result.hz && result.hz.value, "50");
assert.ok(result.readableLines.length >= 4, "geometry-derived text rows should be retained");
console.log("Fast-path OCR geometry interpretation passed.");
