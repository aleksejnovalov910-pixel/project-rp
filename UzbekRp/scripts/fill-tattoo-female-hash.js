const fs = require("fs");
const path = require("path");
const roots = [
  path.join(__dirname, "..", "json"),
  path.join(__dirname, "..", "client_packages", "interface", "lifehud", "json", "clothes"),
  path.join(__dirname, "..", "src_cef", "src", "json", "clothes"),
];
function readJson(file) {
  let raw = fs.readFileSync(file, "utf8");
  if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1);
  return JSON.parse(raw);
}
let filled = 0;
for (const root of roots) {
  if (!fs.existsSync(root)) continue;
  for (const name of fs.readdirSync(root)) {
    if (!/^tattoo_.*\.json$/i.test(name)) continue;
    const file = path.join(root, name);
    let data;
    try { data = readJson(file); } catch (e) { console.error(file, e.message); continue; }
    let changed = false;
    for (const key of Object.keys(data)) {
      const item = data[key];
      if (!item || typeof item !== "object") continue;
      if (item.FemaleHash) continue;
      if (!item.MaleHash) continue;
      item.FemaleHash = String(item.MaleHash).replace(/_M$/i, "_F");
      changed = true;
      filled++;
    }
    if (changed) fs.writeFileSync(file, JSON.stringify(data, null, "\t") + "\n", "utf8");
  }
}
console.log("Filled FemaleHash:", filled);
