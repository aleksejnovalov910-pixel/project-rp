const fs = require("fs");
const t = fs.readFileSync("settings/_clothes_doc_utf8.txt", "utf8");
const lines = t.split(/\r?\n/);
function isHeader(l) {
  return /магазин|верхн|брюк|обув|шляп|очк|аксесс|перчат|майк|часы|браслет|премиум|люкс|классич/i.test(l)
    && !/\$/.test(l) && l.length < 60 && !/^\d+\./.test(l);
}
function parseSection(from, to) {
  const items = [];
  let pending = null;
  for (let i = from; i < to; i++) {
    let l = lines[i].trim();
    if (!l) continue;
    if (isHeader(l)) { pending = null; continue; }
    l = l.replace(/^\d+\.\s*/, "");
    const m = l.match(/^(.+?)\s+([\d\s]+)\s*\$?$/);
    if (m && /[A-Za-zА-Яа-я]/.test(m[1]) && m[1].length > 2) {
      const price = Number(m[2].replace(/\s/g, ""));
      if (price > 0) { items.push({ name: m[1].trim(), price }); pending = null; continue; }
    }
    if (/^[\d\s]+\$?$/.test(l) && pending) {
      items.push({ name: pending, price: Number(l.replace(/[^\d]/g, "")) });
      pending = null;
      continue;
    }
    if (!/\$/.test(l) && !/^[\d\s]+$/.test(l) && l.length > 2) pending = l;
  }
  return items;
}
let veh = 3251;
for (let i = 1673; i < lines.length; i++) {
  if (/^(Grotti|Albany|Dinka|Karin|Pegassi|Bravado|Ubermacht|Benefactor|Enus)\b/.test(lines[i].trim())) { veh = i; break; }
}
const classic = parseSection(0, 1060);
const premium = parseSection(1060, 1673);
const lux = parseSection(1673, veh);
console.log(JSON.stringify({ classic: classic.length, premium: premium.length, lux: lux.length, vehStart: veh, luxSample: lux.slice(0, 15), luxTail: lux.slice(-8) }, null, 2));
fs.writeFileSync("settings/_clothes_doc_parsed_preview.json", JSON.stringify({ classic, premium, lux }, null, 2));