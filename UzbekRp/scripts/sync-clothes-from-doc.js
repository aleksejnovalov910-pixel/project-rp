/**
 * Sync Classic / Premium / Lux clothes from Google Doc into ConfigDB + allowlists.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DOC = path.join(ROOT, "settings/_clothes_doc_utf8.txt");
const NAMES_PATH = path.join(ROOT, "src_client/lifehud/clothesDisplayNames.json");
const MYSQL = "C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe";

function q(sql) {
  const r = spawnSync(MYSQL, ["--default-character-set=utf8mb4", "-uroot", "-proot", "-N", "-B", "nextconfig", "-e", sql], {
    encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(r.stderr || "mysql fail");
  return r.stdout.split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
}

function parsePrice(raw) {
  const s = String(raw || "").trim().replace(/\$/g, "").replace(/\s/g, "");
  if (!s) return 0;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
  if (/^\d{1,3}(,\d{3})+$/.test(s)) return Number(s.replace(/,/g, ""));
  const n = Number(s.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/['"`«»]/g, "")
    .replace(/n[oº°]/gi, "№")
    .replace(/#/g, "№")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s) {
  return norm(s).split(" ").filter((t) => t.length > 1);
}

function scoreName(a, b) {
  const na = norm(a), nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 100;
  if (na.includes(nb) || nb.includes(na)) return 80;
  const ta = new Set(tokens(a)), tb = new Set(tokens(b));
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  if (!union) return 0;
  return Math.round((inter / union) * 70);
}

function isVehicleSection(l) {
  return /автосалон|транспорт|\bмото\b/i.test(String(l).trim()) && !/куртк|футбол|худи|кепк|очк|обув|брюк/i.test(l);
}
function isVehicleLine(l) {
  // Only after Автосалон — brand names alone appear in clothes too (Fixter bike ≠ clothing).
  return /^(Grotti|Albany|Dinka|Karin|Pegassi|Bravado|Ubermacht|Benefactor|Enus|Progen|Truffade|Ocelot|Pfister|Vapid|Declasse|Imponte|Coil|Maxwell|Annis|Gallivanter|Maibatsu|Nagasaki|Shitzu|Western|BMX|Fixter|Cruiser|Scorcher|Whippet|Endurex|Tri-Cycles|Principe|LCC)\b/i.test(String(l).trim());
}

function hintFromHeader(t) {
  if (/брюк|шорт|джоггер|джинс|бридж/i.test(t)) return "Legs";
  if (/обув|тапк|кросс|кед|ботин|туфл/i.test(t)) return "Shoes";
  if (/шляп|кепк|голов|бандан|шапк/i.test(t)) return "Hats";
  if (/маск/i.test(t)) return "Masks";
  if (/очк/i.test(t)) return "Glasses";
  if (/час/i.test(t)) return "Watches";
  if (/браслет/i.test(t)) return "Bracelets";
  if (/аксесс|цепоч|бабочк|галстук/i.test(t)) return "Accessories";
  if (/перчат/i.test(t)) return "Torsos";
  if (/сумк/i.test(t)) return "Bugs";
  if (/верхн|майк/i.test(t)) return "Tops";
  return null;
}

function parseDoc(text) {
  const lines = text.split(/\r?\n/);
  let premiumStart = -1, luxStart = -1, vehStart = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (premiumStart < 0 && /премиум\s*верхн/i.test(t)) premiumStart = i;
    if (luxStart < 0 && /люкс\s*магазин/i.test(t)) luxStart = i;
  }
  if (premiumStart < 0) premiumStart = 1060;
  if (luxStart < 0) luxStart = 1673;
  for (let i = luxStart; i < lines.length; i++) {
    if (isVehicleSection(lines[i])) { vehStart = i; break; }
  }

  function parseRange(from, to, tier) {
    const items = [];
    let pending = null;
    let componentHint = "Tops";
    for (let i = from; i < to; i++) {
      let l = lines[i].trim();
      if (!l) continue;
      if (isVehicleSection(l)) break;

      // Section headers only (exact short labels). \w is ASCII-only — use \p{L}.
      if (!/^\d+\./.test(l) && l.length < 36 && !/\$/.test(l) && !/^\d/.test(l) &&
          /^(верхн\p{L}*|брюки?|обувь|шляпа|аксессуары?|часы|очки|перчатки?|браслеты?|люкс\s*брюк\p{L}*|брюки?\s*премиум|люкс\s*обув\p{L}*|обувь\s*премиум|люкс\s*шляп\p{L}*|шляпа\s*премиум|люкс\s*очк\p{L}*|очки\s*премиум|аксессуары?\s*премиум|часы\s*премиум|браслет\p{L}*|перчатки?\s*премиум|майки\s*премиум|классич\p{L}*|премиум\s*верхн\p{L}*|люкс\s*магазин)$/iu.test(l)) {
        componentHint = hintFromHeader(l) || componentHint;
        pending = null;
        continue;
      }

      // "1. Name" — require a letter after the number so "1.500.000" stays a price.
      const numbered = l.match(/^\d+\.\s*(.*[A-Za-zА-Яа-яЁё].*)$/);
      if (numbered) l = numbered[1].trim();

      const priceOnly = /^[\d.\s,]+\$?$/.test(l) ? parsePrice(l) : 0;
      if (priceOnly > 0 && pending) {
        items.push({ name: pending, price: priceOnly, componentHint, tier });
        pending = null;
        continue;
      }

      // Same-line "Name 1.500.000" — trailing price must look like money (≥3 digits), not "Sport 2".
      const m = l.match(/^(.+?)\s+([\d.\s,]{3,})\s*\$?$/);
      if (m && /[A-Za-zА-Яа-яЁё]/.test(m[1]) && m[1].trim().length > 2) {
        const price = parsePrice(m[2]);
        if (price >= 100 && !/^[\d.\s,]+$/.test(m[1].trim())) {
          items.push({ name: m[1].trim(), price, componentHint, tier });
          pending = null;
          continue;
        }
      }

      if (!/^[\d.\s,]+\$?$/.test(l) && l.length > 2) pending = l;
    }
    return items;
  }

  return {
    classic: parseRange(0, premiumStart, "classic"),
    premium: parseRange(premiumStart, luxStart, "premium"),
    lux: parseRange(luxStart, vehStart, "lux"),
    meta: { premiumStart, luxStart, vehStart },
  };
}

function loadNameEntries() {
  const raw = JSON.parse(fs.readFileSync(NAMES_PATH, "utf8").replace(/^\uFEFF/, ""));
  const entries = [];
  for (const [key, name] of Object.entries(raw)) {
    const m = key.match(/^([A-Za-z]+)_(\d+)(?:_(M|F))?$/);
    if (!m) continue;
    let component = m[1] === "Hat" ? "Hats" : m[1] === "Bug" ? "Bugs" : m[1];
    entries.push({
      key, name: String(name), component, id: Number(m[2]),
      gender: m[3] === "F" ? false : m[3] === "M" ? true : null,
    });
  }
  return { raw, entries };
}

function loadIdsByComponent() {
  const specs = [
    ["clothes_male_tops", "Tops", true, " AND type != -1"],
    ["clothes_female_tops", "Tops", false, " AND type != -1"],
    ["clothes_male_legs", "Legs", true, ""],
    ["clothes_female_legs", "Legs", false, ""],
    ["clothes_male_shoes", "Shoes", true, ""],
    ["clothes_female_shoes", "Shoes", false, ""],
    ["clothes_male_hats", "Hats", true, ""],
    ["clothes_female_hats", "Hats", false, ""],
    ["clothes_male_masks", "Masks", true, ""],
    ["clothes_female_masks", "Masks", false, ""],
    ["clothes_male_glasses", "Glasses", true, ""],
    ["clothes_female_glasses", "Glasses", false, ""],
    ["clothes_male_accessories", "Accessories", true, ""],
    ["clothes_female_accessories", "Accessories", false, ""],
    ["clothes_male_ears", "Ears", true, ""],
    ["clothes_female_ears", "Ears", false, ""],
    ["clothes_male_watches", "Watches", true, ""],
    ["clothes_female_watches", "Watches", false, ""],
    ["clothes_male_bracelets", "Bracelets", true, ""],
    ["clothes_female_bracelets", "Bracelets", false, ""],
    ["clothes_bugs", "Bugs", null, ""],
  ];
  const dlc = {}; // comp|gender -> [ids]
  const vanilla = {};
  for (const [table, comp, gender, extra] of specs) {
    const g = gender === false ? "F" : gender === true ? "M" : "A";
    const key = `${comp}|${g}`;
    dlc[key] = [];
    vanilla[key] = [];
    const rows = q(`SELECT id, MAX(variation) v FROM ${table} WHERE 1=1${extra} GROUP BY id ORDER BY id`);
    for (const [id, v] of rows) {
      if (Number(v) === -1) dlc[key].push(Number(id));
      else vanilla[key].push(Number(id));
    }
  }
  return { dlc, vanilla, specs };
}

function tableFor(component, gender) {
  if (component === "Bugs") return "clothes_bugs";
  const g = gender === false ? "female" : "male";
  const map = {
    Tops: `clothes_${g}_tops`, Legs: `clothes_${g}_legs`, Shoes: `clothes_${g}_shoes`,
    Hats: `clothes_${g}_hats`, Masks: `clothes_${g}_masks`, Glasses: `clothes_${g}_glasses`,
    Accessories: `clothes_${g}_accessories`, Ears: `clothes_${g}_ears`, Watches: `clothes_${g}_watches`,
    Bracelets: `clothes_${g}_bracelets`, Torsos: `clothes_${g}_torsos`,
  };
  return map[component];
}

function findBestName(item, entries, preferDlc, dlcIdSet) {
  let best = null, bestScore = 0;
  for (const e of entries) {
    if (item.componentHint && e.component !== item.componentHint) continue;
    const s = scoreName(item.name, e.name);
    if (s < 55) continue;
    let score = s;
    const isDlc = dlcIdSet.has(`${e.component}|${e.id}`);
    if (preferDlc && isDlc) score += 5;
    if (!preferDlc && !isDlc) score += 5;
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return bestScore >= 55 ? best : null;
}

function main() {
  const text = fs.readFileSync(DOC, "utf8");
  const parsed = parseDoc(text);
  const { raw: nameRaw, entries } = loadNameEntries();
  const { dlc, vanilla } = loadIdsByComponent();
  const dlcIdSet = new Set();
  for (const [k, ids] of Object.entries(dlc)) {
    const comp = k.split("|")[0];
    for (const id of ids) dlcIdSet.add(`${comp}|${id}`);
  }

  const allowlists = { classic: {}, premium: {}, lux: {} };
  const matched = { classic: [], premium: [], lux: [] };
  const unmatched = { classic: [], premium: [], lux: [] };
  const sql = ["-- Clothes shops from Google Doc", "SET NAMES utf8mb4;"];
  const usedOrdinal = {}; // key comp|tier|g -> next index

  function addAllow(tier, component, id) {
    if (!allowlists[tier][component]) allowlists[tier][component] = [];
    if (!allowlists[tier][component].includes(id)) allowlists[tier][component].push(id);
  }

  function applyMatch(tier, item, hit, genderForce) {
    const gender = genderForce != null ? genderForce : (hit.gender != null ? hit.gender : true);
    const component = hit.component;
    const id = hit.id;
    matched[tier].push({ name: item.name, price: item.price, component, id, gender, via: hit.via || "name" });
    addAllow(tier, component, id);

    // display name for this gender key
    const gSuffix = gender === false ? "F" : "M";
    const nameKey = `${component === "Hats" ? "Hats" : component}_${id}_${gSuffix}`;
    const nameKeyAlt = component === "Hats" ? `Hat_${id}_${gSuffix}` : null;
    nameRaw[nameKey] = item.name;
    if (nameKeyAlt) nameRaw[nameKeyAlt] = item.name;
    nameRaw[`${component}_${id}`] = item.name;

    const table = tableFor(component, gender);
    if (!table) return;
    if (tier === "lux") {
      sql.push(`UPDATE ${table} SET donate = ${item.price}, price = 0 WHERE id = ${id} AND variation = -1;`);
    } else {
      sql.push(`UPDATE ${table} SET price = ${item.price} WHERE id = ${id} AND (variation != -1 OR variation IS NULL);`);
    }
  }

  function ordinalIds(tier, component) {
    const preferDlc = tier === "lux";
    const poolM = preferDlc ? (dlc[`${component}|M`] || []) : (vanilla[`${component}|M`] || []);
    const poolF = preferDlc ? (dlc[`${component}|F`] || []) : (vanilla[`${component}|F`] || []);
    return { poolM, poolF };
  }

  for (const tier of ["classic", "premium", "lux"]) {
    const preferDlc = tier === "lux";
    for (const item of parsed[tier]) {
      let hit = findBestName(item, entries, preferDlc, dlcIdSet);
      if (!hit && item.componentHint)
        hit = findBestName({ ...item, componentHint: null }, entries, preferDlc, dlcIdSet);
      if (hit) {
        hit = { ...hit, via: "fuzzy" };
        applyMatch(tier, item, hit, hit.gender);
        continue;
      }

      // ponytail: lux doc brands ≠ DB display names — ordinal within DLC pool per component.
      // Upgrade: real name map from pack. Classic/Premium: no invent — report only.
      if (tier !== "lux") {
        unmatched[tier].push(item);
        continue;
      }
      const { poolM, poolF } = ordinalIds(tier, item.componentHint || "Tops");
      const ordKey = `${tier}|${item.componentHint || "Tops"}`;
      const idx = usedOrdinal[ordKey] || 0;
      usedOrdinal[ordKey] = idx + 1;

      if (poolM[idx] != null) {
        applyMatch(tier, item, { component: item.componentHint || "Tops", id: poolM[idx], gender: true, via: "ordinal" }, true);
        if (poolF[idx] != null) {
          applyMatch(tier, item, { component: item.componentHint || "Tops", id: poolF[idx], gender: false, via: "ordinal-f" }, false);
        }
      } else if (poolF[idx] != null) {
        applyMatch(tier, item, { component: item.componentHint || "Tops", id: poolF[idx], gender: false, via: "ordinal-f" }, false);
      } else {
        unmatched[tier].push(item);
      }
    }
    for (const c of Object.keys(allowlists[tier])) allowlists[tier][c].sort((a, b) => a - b);
  }

  const out = {
    generatedAt: new Date().toISOString(),
    meta: parsed.meta,
    counts: {
      classicDoc: parsed.classic.length,
      premiumDoc: parsed.premium.length,
      luxDoc: parsed.lux.length,
      matchedClassic: matched.classic.length,
      matchedPremium: matched.premium.length,
      matchedLux: matched.lux.length,
      unmatchedClassic: unmatched.classic.length,
      unmatchedPremium: unmatched.premium.length,
      unmatchedLux: unmatched.lux.length,
    },
    matched,
    unmatched,
  };

  fs.writeFileSync(path.join(ROOT, "settings/clothes_shops_from_doc.json"), JSON.stringify({
    generatedAt: out.generatedAt, meta: out.meta, counts: out.counts,
    classic: parsed.classic, premium: parsed.premium, lux: parsed.lux, matched,
  }, null, 2));
  fs.writeFileSync(path.join(ROOT, "settings/clothes_shop_allowlists.json"), JSON.stringify({
    generatedAt: out.generatedAt,
    tiers: allowlists,
    // zone mapping for server
    zoneTiers: {
      lux: ["PLATINUMCLOTHES"],
      premium: ["CLOTHES_SHOP_PREMIUM_1", "CLOTHES_SHOP_PREMIUM_2"],
      classic: "sport", // greenzone type sport + default clothes shops
    },
  }, null, 2));
  fs.writeFileSync(path.join(ROOT, "settings/clothes_shops_unmatched.json"), JSON.stringify(unmatched, null, 2));
  fs.writeFileSync(path.join(ROOT, "DB/migrations/2026-07-27_clothes_shops_from_doc.sql"), sql.join("\n") + "\n");
  fs.writeFileSync(NAMES_PATH, JSON.stringify(nameRaw));
  // mirror to lifehud client path if present
  const lifehudNames = path.join(ROOT, "client_packages/interface/lifehud/json/clothes/../clothesDisplayNames.json");
  const alt = path.join(ROOT, "client_packages/interface/lifehud/clothesDisplayNames.json");
  try { fs.writeFileSync(alt, JSON.stringify(nameRaw)); } catch (e) {}
  // also src_cef if exists
  const cefNames = path.join(ROOT, "src_cef/src/lifehud/clothesDisplayNames.json");
  if (fs.existsSync(path.dirname(cefNames))) {
    try { fs.writeFileSync(cefNames, JSON.stringify(nameRaw)); } catch (e) {}
  }

  console.log(JSON.stringify(out.counts, null, 2));
  console.log("sql lines", sql.length);
}

main();