"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
const line = html.split("\n").find(x => x.startsWith("function put0("));
assert(line, "form mapping function exists");
const fields = {};
for (const key of ["brand","model","a","type"]) fields["f_"+key] = {
  value: key === "brand" ? "Confirmed brand" : key === "a" ? "MCA: 12 A" : "",
  classList: { add() {}, remove() {} }
};
const ctx = { $: key => fields[key], formatPlateNotes: String, CHK: {}, OTH: "Other", AN: "" };
vm.runInNewContext(line, ctx);
ctx.put0({brand:"OCR brand",model:"ABC-123",mca:"14 A"});
assert.equal(fields.f_brand.value,"Confirmed brand");
assert.equal(fields.f_a.value,"MCA: 12 A");
assert.equal(fields.f_model.value,"ABC-123");
console.log("Existing form values and current labels preserved.");
