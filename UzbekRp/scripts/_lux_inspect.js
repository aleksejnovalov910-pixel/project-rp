const fs = require("fs");
const lines = fs.readFileSync("settings/_clothes_doc_utf8.txt", "utf8").split(/\r?\n/);
let lux = -1;
for (let i = 0; i < lines.length; i++) if (/люкс\s*магазин/i.test(lines[i])) { lux = i; break; }
console.log("lux at", lux);
let comp = "?", count = 0;
const counts = {};
for (let i = lux; i < lines.length; i++) {
  const t = lines[i].trim();
  if (!t) continue;
  if (/^(Grotti|Albany|Dinka|Karin|Pegassi|Bravado|Ubermacht|Benefactor|Enus|Progen|Vapid|Declasse|Maibatsu Sanchez|BMX|Fixter|Cruiser|Scorcher)\b/i.test(t)) {
    console.log("stop at", i, t); break;
  }
  if (/^(верхн|люкс\s*брюк|люкс\s*обув|люкс\s*шляп|люкс\s*очк|очки\s*на|перчат)/i.test(t) && !/^\d/.test(t) && t.length < 40) {
    if (count) counts[comp] = (counts[comp] || 0) + count;
    comp = t; count = 0; console.log("HDR", i, t); continue;
  }
  if (/^\d+\.\s+/.test(t)) count++;
}
counts[comp] = (counts[comp] || 0) + count;
console.log(JSON.stringify(counts,null,2));