"use strict";
const assert = require("assert");
const HEIC = require("../ocr/heic-image.js");

assert.strictEqual(
  HEIC.validateLibrary({ HeifDecoder: function () {}, heif_get_version: () => "1.23.7" }, "1.23.7"),
  "1.23.7",
  "the exact pinned decoder API and version must be accepted"
);
assert.throws(
  () => HEIC.validateLibrary({ HeifDecoder: function () {} }, "1.23.7"),
  /version API is missing/,
  "a library without the version API must be rejected"
);
assert.throws(
  () => HEIC.validateLibrary({ HeifDecoder: function () {}, heif_get_version: () => "1.23.5" }, "1.23.7"),
  /version mismatch/,
  "a different decoder build must be rejected"
);
assert.throws(
  () => HEIC.validateLibrary({ heif_get_version: () => "1.23.7" }, "1.23.7"),
  /HeifDecoder/,
  "a library without the decoder constructor must be rejected"
);
console.log("HEIC decoder runtime API and exact-version validation tests passed.");
