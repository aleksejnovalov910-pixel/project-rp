const fs = require("fs");
const path = require("path");
const assert = require("assert");
const fix = fs.readFileSync(path.join(__dirname, "../client_packages/characterCameraFix.js"), "utf8");
assert.ok(fix.includes("CHAR_CREATOR_SPIN_DEG"));
assert.ok(fix.includes("setHeading(ped.getHeading() + CHAR_CREATOR_SPIN_DEG)"));
assert.ok(fix.includes("global.inCharCreator"));
console.log("ok: char creator auto-spin present");