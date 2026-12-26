/**
 * Self-check: markers, shared catalog, camera orbit, Paleto hidden.
 * Run: node scripts/check-autoshop-interiors.js
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const root = path.join(__dirname, "..");
const biz = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/Businesses.cs"), "utf8");
const carroom = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/Carroom.cs"), "utf8");
const ctrl = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/EternalDev/Businesses/Info/Controller.cs"), "utf8");
const autoshop = fs.readFileSync(path.join(root, "src_client/vehicle/autoshop.js"), "utf8");
const cef = fs.readFileSync(path.join(root, "src_cef/src/views/business/autoshop/index.svelte"), "utf8");
const mainJs = fs.readFileSync(path.join(root, "client_packages/main.js"), "utf8");
const sql = fs.readFileSync(path.join(root, "DB/migrations/2026-07-27_autosalon_markers_catalog.sql"), "utf8");

assert.ok(biz.includes("-640.06f") && biz.includes("297.26f"), "#3 enter place");
assert.ok(biz.includes("8.40f") && biz.includes("36.22f"), "#5/#6 enter Z-1m");
assert.ok(biz.includes("36.73f"), "#6 preview car Z-1m");
assert.ok(/HiddenBusinessIds\s*=\s*new HashSet<int>\s*\{\s*16,\s*50,\s*64,\s*108\s*\}/.test(biz), "Paleto 64 hidden");
assert.ok(biz.includes("-214.676f") && biz.includes("6218.299f"), "Paleto enterpoint hidden");
assert.ok(carroom.includes("CarsNames[0]") && carroom.includes("OpenCarromMenuGos"), "shared catalog in OpenCarromMenu");
assert.ok(!/biztype == 15/.test(carroom) || carroom.includes("catalog = BusinessManager.CarsNames[0]"), "no elite catalog for public");
assert.ok(ctrl.includes("-645.49f") && ctrl.includes("293.73f"), "#3 info marker");
assert.ok(ctrl.includes("8.43f") && ctrl.includes("36.19f"), "#5/#6 info Z-1m");
assert.ok(autoshop.includes("polarAngleDeg") && !autoshop.includes("setHeading(nextH)"), "camera orbit not car spin");
assert.ok(cef.includes("executeClient('auto', 'rotate'"), "CEF rotate drag");
assert.ok(mainJs.includes("polarAngleDeg") && mainJs.includes("vehicle/autoshop"), "built client has orbit");
assert.ok(sql.includes("id = 59") && sql.includes("id = 64") && sql.includes("WHERE b.id IN"), "SQL migration");

console.log("check-autoshop-interiors: ok");
