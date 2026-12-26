const fs = require("fs");
const path = require("path");
const body = fs.readFileSync(path.join(__dirname, "9978.js"), "utf8");
function parseValue(s, idx) {
  while (/\s/.test(s[idx])) idx++;
  if (s[idx] === "[") {
    const arr = []; idx++;
    while (true) {
      while (/\s/.test(s[idx]) || s[idx] === ",") idx++;
      if (s[idx] === "]") return { val: arr, idx: idx + 1 };
      const r = parseValue(s, idx); arr.push(r.val); idx = r.idx;
    }
  }
  if (s[idx] === "{") {
    const obj = {}; idx++;
    while (true) {
      while (/\s/.test(s[idx]) || s[idx] === ",") idx++;
      if (s[idx] === "}") return { val: obj, idx: idx + 1 };
      let key; const q = s[idx];
      if (q === '"' || q === "'") {
        let j = idx + 1, k = "";
        while (s[j] !== q) { if (s[j] === "\\") { k += s[j + 1]; j += 2; } else { k += s[j]; j++; } }
        key = k; idx = j + 1;
      } else { let j = idx; while (/[A-Za-z0-9_]/.test(s[j])) j++; key = s.slice(idx, j); idx = j; }
      while (/\s/.test(s[idx])) idx++; idx++;
      const r = parseValue(s, idx); obj[key] = r.val; idx = r.idx;
    }
  }
  if (s[idx] === '"' || s[idx] === "'") {
    const q = s[idx]; let j = idx + 1, k = "";
    while (s[j] !== q) { if (s[j] === "\\") { k += s[j + 1]; j += 2; } else { k += s[j]; j++; } }
    return { val: k, idx: j + 1 };
  }
  if (s.slice(idx, idx + 4) === "true") return { val: true, idx: idx + 4 };
  if (s.slice(idx, idx + 5) === "false") return { val: false, idx: idx + 5 };
  if (s.slice(idx, idx + 4) === "null") return { val: null, idx: idx + 4 };
  if (s.slice(idx, idx + 9) === "undefined") return { val: undefined, idx: idx + 9 };
  let j = idx; if (s[j] === "-") j++; while (/[0-9.]/.test(s[j])) j++;
  if (j > idx && (s[j] === "e" || s[j] === "E")) { j++; if (s[j] === "+" || s[j] === "-") j++; while (/[0-9]/.test(s[j])) j++; }
  if (j > idx) return { val: Number(s.slice(idx, j)), idx: j };
  throw new Error("fail " + s.slice(idx, idx + 40));
}
const nested = parseValue(body, body.indexOf("let r=[[[") + "let r=".length).val;
const meta = parseValue(body, body.indexOf('{shop:{label:"')).val;
function guessCat(sampleId) {
  if (sampleId.startsWith("shop_247")) return "shop";
  if (sampleId.startsWith("gas_")) return "gas";
  if (sampleId.startsWith("rent_")) return "rent";
  if (sampleId.startsWith("office_")) return "office";
  if (sampleId.startsWith("night_club_")) return "night_club";
  if (sampleId.startsWith("club_")) return "club";
  if (sampleId.startsWith("hall_of_fame_")) return "hall_of_fame";
  if (sampleId.startsWith("street_gang_")) return "street_gang";
  if (sampleId.startsWith("mafia_")) return "mafia";
  if (sampleId.startsWith("gov_")) return "government";
  if (sampleId.startsWith("dealer_")) return "dealer";
  const keys = Object.keys(meta);
  const hit = keys.find((k) => sampleId === k || sampleId.startsWith(k + "_"));
  return hit || sampleId.replace(/_\d+$/, "").replace(/\d+$/, "");
}
const enriched = [];
for (const group of nested) {
  const items = group.flat(Infinity).filter((x) => x && x.id);
  const cat = guessCat(items[0]?.id || "");
  const catMeta = meta[cat] || {};
  for (const b of items) {
    enriched.push({
      id: b.id, x: b.x, y: b.y, z: b.z,
      category: cat, group: b.group || catMeta.group || cat,
      blipId: b.blipId ?? catMeta.blipId,
      color: b.color !== undefined ? b.color : catMeta.color,
      name: typeof b.label === "string" ? b.label : (catMeta.label || cat),
      label: b.label, sizeScale: b.sizeScale ?? catMeta.sizeScale ?? 1,
      factionId: b.factionId, link: b.link || catMeta.link, description: b.description || catMeta.description
    });
  }
}
const EXCLUDE = new Set(["commercial_transport","influence","black_market","postop_warehouse","weapon_mods","family_yacht","truck"]);
const filtered = enriched.filter((b) => !EXCLUDE.has(b.category) && !EXCLUDE.has(b.group));
fs.writeFileSync(path.join(__dirname, "blip-categories.json"), JSON.stringify(meta, null, 2));
fs.writeFileSync(path.join(__dirname, "blips-sync.json"), JSON.stringify(filtered, null, 2));
const byCat = {};
for (const b of filtered) byCat[b.category] = (byCat[b.category] || 0) + 1;
console.log("sync", filtered.length, byCat);