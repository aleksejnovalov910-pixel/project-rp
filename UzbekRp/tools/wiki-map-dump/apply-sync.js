/**
 * Apply wiki.gta5rp.com/map sync into Life5RP.
 * Excludes: commercial_transport, influence, black_market, postop_warehouse, weapon_mods, family_yacht, truck
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "../..");
const dump = __dirname;

const blips = JSON.parse(fs.readFileSync(path.join(dump, "blips-sync.json"), "utf8"));
const cats = JSON.parse(fs.readFileSync(path.join(dump, "blip-categories.json"), "utf8"));
const server = JSON.parse(fs.readFileSync(path.join(dump, "server-downtown.json"), "utf8"));
const lifeBiz = JSON.parse(fs.readFileSync(path.join(dump, "life5-businesses.json"), "utf8"));
const greenZones = JSON.parse(fs.readFileSync(path.join(dump, "green-zones.json"), "utf8"));

const EXCLUDE = new Set([
  "commercial_transport", "influence", "black_market", "postop_warehouse",
  "weapon_mods", "family_yacht", "truck",
]);

function dist2(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return dx * dx + dy * dy;
}

// --- type map Life5 <-> wiki category ---
const TYPE_TO_CATS = {
  0: ["shop"],
  1: ["gas"],
  2: ["car_classic"],
  3: ["car_classic"],
  4: ["car_classic"],
  5: ["moto"],
  6: ["weapon"],
  7: ["clothing", "clothing_premium", "clothing_lux"],
  9: ["tattoo"],
  10: ["barber"],
  11: ["mask"],
  12: ["ls_custom", "auto_workshop", "mech"],
  13: ["car_wash"],
  15: ["car_platinum"],
};

function wikiPointsForType(type) {
  const catsFor = TYPE_TO_CATS[type] || [];
  const fromBlips = blips.filter((b) => catsFor.includes(b.category));
  // also API businesses by id prefix
  const PREFIX = {
    0: /^PRODUCT_SHOP_/,
    1: /^GAS_STATION_/,
    5: /^CARSHOP_MOTO_/,
    6: /^SHOP_AMMO_/,
    7: /^CLOTHES_SHOP_/,
    9: /^TATTO_SALON_/,
    10: /^BARBER_SHOP_/,
    11: /^MASK_SHOP_/,
    12: /^(LS_CUSTOM_|CAR_SERVICE_)/,
    15: /^CARSHOP_(LUXE|PREMIUM)_/,
    2: /^CARSHOP_ECONOMY_/,
    3: /^CARSHOP_ECONOMY_/,
    4: /^CARSHOP_ECONOMY_/,
  };
  const re = PREFIX[type];
  const fromApi = (server.business || [])
    .filter((b) => re && re.test(b.id))
    .map((b) => ({ id: b.id, x: b.position.x, y: b.position.y, z: b.position.z, category: "api" }));
  // prefer API (has z) then static
  const map = new Map();
  for (const p of fromBlips) map.set(`${p.x.toFixed(2)},${p.y.toFixed(2)}`, { ...p, z: p.z ?? 30 });
  for (const p of fromApi) map.set(`${p.x.toFixed(2)},${p.y.toFixed(2)}`, p);
  return [...map.values()];
}

// nearest matching for businesses
const sql = ["-- Wiki map sync business enterpoints", "-- Generated from wiki.gta5rp.com/map?server=downtown", ""];
const matched = [];
const byType = {};
for (const b of lifeBiz) (byType[b.type] = byType[b.type] || []).push(b);

for (const [typeStr, bizList] of Object.entries(byType)) {
  const type = Number(typeStr);
  const points = wikiPointsForType(type);
  if (!points.length) continue;
  const used = new Set();
  for (const biz of bizList) {
    let best = null, bestD = Infinity, bestI = -1;
    for (let i = 0; i < points.length; i++) {
      if (used.has(i)) continue;
      const d = dist2(biz, points[i]);
      if (d < bestD) { bestD = d; best = points[i]; bestI = i; }
    }
    if (!best || bestD > 150 * 150) continue; // skip far mismatches
    used.add(bestI);
    const z = best.z != null ? best.z : biz.z;
    const ep = JSON.stringify({ x: +best.x.toFixed(2), y: +best.y.toFixed(2), z: +Number(z).toFixed(2) });
    sql.push(`UPDATE businesses SET enterpoint = '${ep}' WHERE id = ${biz.id};`);
    matched.push({ id: biz.id, type, from: biz, to: best, dist: Math.sqrt(bestD) });
  }
}
fs.writeFileSync(path.join(root, "DB/migrations/2026-07-25_wiki_map_business_enterpoints.sql"), sql.join("\n") + "\n");
fs.writeFileSync(path.join(dump, "business-match-report.json"), JSON.stringify(matched, null, 2));
console.log("business SQL rows", matched.length);

// --- apartments ---
const apts = [...(server.apartmentHouses || [])].sort((a, b) => a.id - b.id);
function pickTemplate(name, id) {
  const n = name.toLowerCase();
  if (/eclipse|del perro|tinsel|dream|weazel|integrity|seoul|wiwang|celltowa|hedera|crastenburg/.test(n)) return 0;
  if (/elgin|royale|milton|laguna|spanish|san vitus|alta|galileo|lady|vespucci|trident/.test(n)) return 2;
  if (/south seas/.test(n)) return 3;
  if (/la puerta/.test(n)) return 2;
  return id < 10 ? 0 : id < 20 ? 2 : 3;
}
const defaultPrices = [75000, 120000, 175000, 250000, 350000];
const midPrices = [95000, 150000, 220000, 310000, 420000];
const highPrices = [120000, 190000, 280000, 390000, 520000];
const premiumPrices = [150000, 240000, 350000, 480000, 650000];
function pickPrices(tid) {
  if (tid === 0 || tid === 1) return "premiumPrices";
  if (tid === 4) return "highPrices";
  if (tid === 2) return "midPrices";
  return "defaultPrices";
}
const aptLines = apts.map((a, i) => {
  const id = a.id + 1; // Life5 1-based
  const tid = pickTemplate(a.name, a.id);
  const prices = pickPrices(tid);
  const street = a.name;
  const img = String((i % 30) + 1);
  const p = a.position;
  return `                ("${a.name.replace(/"/g, '\\"')}", "${street.replace(/"/g, '\\"')}", "${img}", new Vector3(${p.x}f, ${p.y}f, ${p.z}f), ${tid}, ${prices}), // wikiId=${a.id}`;
});
fs.writeFileSync(path.join(dump, "apartments-buildings.snippet.txt"), aptLines.join("\n"));
console.log("apartments", apts.length);

// --- greenzones ---
function normalizePoly(zone) {
  const poly = zone.poly;
  if (!Array.isArray(poly) || !poly.length) return null;
  // wiki: poly:[[[x,y],...]] or [[x,y],...] or [{x,y,z}]
  let ring = poly;
  if (Array.isArray(poly[0]) && Array.isArray(poly[0][0])) ring = poly[0];
  const out = [];
  for (const p of ring) {
    if (Array.isArray(p)) out.push({ x: p[0], y: p[1], z: zone.center?.[2] ?? 30 });
    else if (p && typeof p === "object") out.push({ x: p.x, y: p.y, z: p.z ?? 30 });
  }
  if (out.length >= 3) {
    const f = out[0], l = out[out.length - 1];
    if (f.x !== l.x || f.y !== l.y) out.push({ ...f });
  }
  return out.length >= 3 ? out : null;
}
const gzOut = {
  source: "wiki.gta5rp.com/map",
  count: 0,
  zones: [],
};
for (const z of greenZones) {
  const poly = normalizePoly(z);
  if (!poly) continue;
  const cx = z.center?.[0] ?? poly.reduce((s, p) => s + p.x, 0) / poly.length;
  const cy = z.center?.[1] ?? poly.reduce((s, p) => s + p.y, 0) / poly.length;
  gzOut.zones.push({
    uId: z.uId,
    name: z.name,
    blipId: null,
    x: +Number(cx).toFixed(2),
    y: +Number(cy).toFixed(2),
    z: 30,
    range: z.range ?? 40,
    dimension: z.dimension ?? 0,
    isHard: !!z.isHard,
    poly,
  });
}
gzOut.count = gzOut.zones.length;
const gzJson = JSON.stringify(gzOut, null, 2);
fs.writeFileSync(path.join(root, "settings/greenzones/wiki-greenzones.json"), gzJson);
fs.writeFileSync(path.join(root, "src_client/data/greenzones/wiki-greenzones.json"), gzJson);
console.log("greenzones", gzOut.count);

// --- static client blips (non-business) ---
const STATIC_CATS = new Set([
  "atm","bank","metro_station","taxi_park","bus_station","driving_school","real_estate",
  "government","mafia","street_gang","club","night_club","office","parking","impound",
  "casino","arena","farm","mine","port","construction","mechanics","fire_station",
  "gym","amusement_park","wedding_church","post","id_photo","heists","dealer",
  "secret_shop","furniture_shop","bag_shop","fishing_shop","jewelry","heli","boat",
  "rent","commercial_rent","container_auction","license_plate_sale","cayo_perico",
  "amphitheater","auction","vet_clinic","divers","drift_track","cash_in_transit",
  "karting","film_studio","cinema","dock_manager","training_complex",
  "beach_volleyball","basketball","football","tennis","table_tennis","contraband",
  "hall_of_fame","mobile_home",
]);
const staticBlips = blips.filter((b) => STATIC_CATS.has(b.category) && !EXCLUDE.has(b.category));
fs.writeFileSync(path.join(root, "client_packages/blip/wikiMapBlips.json"), JSON.stringify(staticBlips));
console.log("static blips", staticBlips.length);

// --- blip sprite map for C# ---
const spriteMap = {
  shop: cats.shop?.blipId ?? 11,
  gas: cats.gas?.blipId ?? 152,
  car_classic: cats.car_classic?.blipId ?? 101,
  moto: cats.moto?.blipId ?? 262,
  car_platinum: cats.car_platinum?.blipId ?? 296,
  weapon: cats.weapon?.blipId ?? 45,
  clothing: cats.clothing?.blipId ?? 20,
  tattoo: cats.tattoo?.blipId ?? 21,
  barber: cats.barber?.blipId ?? 18,
  mask: cats.mask?.blipId ?? 209,
  ls_custom: cats.ls_custom?.blipId ?? 19,
  car_wash: cats.car_wash?.blipId ?? 36,
  apartments: cats.apartments?.blipId ?? 231,
};
fs.writeFileSync(path.join(dump, "sprite-map.json"), JSON.stringify(spriteMap, null, 2));
console.log("sprite map", spriteMap);
console.log("done");