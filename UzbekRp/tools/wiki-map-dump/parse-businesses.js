const fs = require("fs");
const p = "C:/Users/Admin/Desktop/Life5RP-full-backup-20260725-064512/DB/backups/pre_open_wipe_20260719_161946.sql";
const s = fs.readFileSync(p, "utf8");
const start = s.indexOf("INSERT INTO `businesses` VALUES");
const end = s.indexOf("UNLOCK TABLES", start);
const chunk = s.slice(start, end);
const rows = [];
const re = /\((\d+),'[^']*',\d+,(\d+),'[^']*','(\{[^']*\})'/g;
let m;
while ((m = re.exec(chunk))) {
  let ep;
  try { ep = JSON.parse(m[3].replace(/\\"/g, '"')); } catch { continue; }
  rows.push({ id: Number(m[1]), type: Number(m[2]), x: ep.x, y: ep.y, z: ep.z });
}
console.log("parsed", rows.length);
const byType = {};
for (const r of rows) byType[r.type] = (byType[r.type] || 0) + 1;
console.log(byType);
fs.writeFileSync("tools/wiki-map-dump/life5-businesses.json", JSON.stringify(rows, null, 2));