const fs = require("node:fs");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.trim());
if (!scripts.length) throw new Error("No inline application script found");
scripts.forEach((code, i) => new vm.Script(code, { filename: "index.html:inline-script-" + i }));
new vm.Script(sw, { filename: "sw.js" });
if (!manifest.name || !manifest.start_url) throw new Error("PWA manifest missing required fields");
const electrical = html.slice(html.indexOf("Electrical Ratings"), html.indexOf("Refrigeration Circuit"));
for (const id of ["mca", "rla", "fla", "lra", "am", "ah"]) {
  if (electrical.includes('F("' + id + '"')) throw new Error("Separate current-rating input remains: " + id);
}
if (!electrical.includes('id="f_a"') || !electrical.includes("Total current")) throw new Error("Consolidated Total Current field missing");
if (!html.includes("function collectUnitReport()") || !html.includes("nameplateImageDataUrl:FULL")) throw new Error("Complete report payload or image missing");
if (!html.includes('id="reportConsent"') || !html.includes('function sendUnitReport()')) throw new Error("Report consent/send flow missing");
if (!html.includes("fkCloudLogin") || !html.includes("submit-equipment-report")) throw new Error("Cloud sign-in or report endpoint wiring missing");
if (!html.includes("formatPlateNotes") || !html.includes("IDENTIFICATION / ORIGIN")) throw new Error("Nameplate notes organiser missing");
console.log("FieldKit v39 static checks passed");
