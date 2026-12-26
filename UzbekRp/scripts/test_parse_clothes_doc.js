const fs = require("fs");
const path = require("path");
const code = fs.readFileSync(path.join(__dirname, "sync-clothes-from-doc.js"), "utf8");
const start = code.indexOf("function parsePrice");
const end = code.indexOf("function loadNameEntries");
const modPath = path.join(__dirname, "_parse_chunk.js");
fs.writeFileSync(modPath, code.slice(start, end) + "\nmodule.exports={parseDoc};\n");
delete require.cache[require.resolve("./_parse_chunk.js")];
const { parseDoc } = require("./_parse_chunk.js");
const d = parseDoc(fs.readFileSync(path.join(__dirname, "../settings/_clothes_doc_utf8.txt"), "utf8"));
const by = {};
for (const it of d.lux) by[it.componentHint] = (by[it.componentHint] || 0) + 1;
const cBy = {};
for (const it of d.classic) cBy[it.componentHint] = (cBy[it.componentHint] || 0) + 1;
function assert(cond, msg) {
  if (!cond) { console.error("FAIL", msg); process.exit(1); }
}
assert(d.lux[0].price === 1500000, "lux[0] price " + d.lux[0].price);
assert(by.Tops === 222, "lux tops " + by.Tops);
assert(by.Legs >= 70, "lux legs " + by.Legs);
assert(by.Shoes >= 50, "lux shoes " + by.Shoes);
assert(cBy.Legs >= 40, "classic legs " + cBy.Legs);
assert(cBy.Shoes >= 40, "classic shoes " + cBy.Shoes);
assert(d.meta.vehStart === 2488, "vehStart " + d.meta.vehStart);
console.log("ok", { lux: by, classic: cBy });