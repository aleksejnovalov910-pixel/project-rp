const fs = require("fs");
const { execFileSync } = require("child_process");
const MYSQL = [
  "C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe",
  "C:\\Program Files\\MariaDB 11.4\\bin\\mysql.exe",
].find((p) => fs.existsSync(p));

function norm(h) {
  h = h % 360;
  if (h < 0) h += 360;
  return +h.toFixed(2);
}
function headingFromDir(dx, dy) {
  return norm((Math.atan2(-dx, dy) * 180) / Math.PI);
}
function angDiff(a, b) {
  let d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
function pickCloser(h, prefer) {
  const a = norm(h), b = norm(h + 180);
  return angDiff(a, prefer) <= angDiff(b, prefer) ? a : b;
}

// --- load live fleet ---
const liveOut = execFileSync(
  MYSQL,
  ["-uroot", "-proot", "-N", "-e",
   "SELECT number, model, position, rotation, fraction FROM next.fractionvehicles WHERE fraction IN (6,7,8,9,18) ORDER BY fraction, number;",
   "next"],
  { encoding: "utf8" }
);
const live = liveOut.trim().split(/\r?\n/).map((l) => {
  const [number, model, position, rotation, fraction] = l.split("\t");
  return { number, model, fraction: +fraction, pos: JSON.parse(position), rot: JSON.parse(rotation) };
});

// --- load old dump neighbors (open-world only, z > 0 or boats) ---
const dumpSrc = fs.readFileSync("DB/migrations/2026-07-15_gta5rp_fraction_vehicle_layout.sql", "utf8");
const rx = /\((\d+),\s*(\d+),\s*'([^']+)',\s*'([^']+)',\s*'(\{[^']+\})',\s*'(\{[^']+\})'/g;
const dump = [];
let m;
while ((m = rx.exec(dumpSrc))) {
  const pos = JSON.parse(m[5]);
  const rot = JSON.parse(m[6]);
  // skip interior (negative z deep)
  if (pos.z < -10) continue;
  dump.push({ number: m[3], fraction: +m[2], pos, hz: rot.z });
}

function nearestDump(pos, maxDist = 12) {
  let best = null;
  for (const d of dump) {
    const dist = Math.hypot(d.pos.x - pos.x, d.pos.y - pos.y);
    if (dist <= maxDist && (!best || dist < best.dist)) best = { dist, hz: d.hz, number: d.number };
  }
  return best;
}

// Preferred "exit" facing per lot (degrees) — used to choose between h and h+180
const LOT_PREFER = [
  // GOV City Hall — face toward street / driveway exit
  { x: -570, y: -150, r: 50, prefer: 200 },
  { x: -490, y: -190, r: 40, prefer: 120 },
  // GOV Paleto overflow
  { x: -140, y: 6300, r: 40, prefer: 135 },
  // LSSD Paleto
  { x: -450, y: 6035, r: 80, prefer: 45 },
  { x: -480, y: 6010, r: 40, prefer: 225 },
  { x: -780, y: 6260, r: 40, prefer: 45 }, // boats toward open water NE
  // LSPD MRPD
  { x: 440, y: -1025, r: 30, prefer: 5 }, // garage nose out north
  { x: 409, y: -990, r: 25, prefer: 50 }, // side curb
  { x: 470, y: -1095, r: 50, prefer: 270 }, // rear lot face west/exit
  { x: 457, y: -1090, r: 25, prefer: 270 },
];

function preferNear(pos) {
  let best = null;
  for (const l of LOT_PREFER) {
    const d = Math.hypot(pos.x - l.x, pos.y - l.y);
    if (d <= l.r && (!best || d < best.d)) best = { d, prefer: l.prefer };
  }
  return best ? best.prefer : null;
}

// Manual curated headings (map-correct) — override everything for these plates
const MANUAL = {
  // GOV city hall street/plaza — nose into bay toward plaza/street
  GOV01: 200, GOV02: 200,
  GOV03: 202, GOV04: 202, GOV05: 202, GOV06: 202, GOV07: 202, GOV08: 202,
  GOV09: 200, GOV10: 200, GOV11: 200, GOV12: 200,
  GOV13: 121, GOV14: 121, GOV15: 121, GOV16: 121, GOV17: 121,
  GOV18: 121, GOV19: 121, GOV20: 121, GOV21: 121, GOV22: 121, GOV23: 121,
  GOV24: 330, // heli pad LSIA
  GOV25: 60,  // plane apron
  GOV26: 135, GOV27: 135, GOV28: 135,
  GOV29: 42, GOV30: 42, GOV31: 42, GOV32: 42,

  // LSSD — from dump neighbors + lot layout
  LSSD01: 32, LSSD02: 32, LSSD03: 32,
  LSSD04: 135, LSSD05: 135,
  LSSD06: 225, LSSD07: 225, LSSD08: 225, LSSD09: 225,
  LSSD10: 225, LSSD11: 225, LSSD12: 225, LSSD13: 225, LSSD14: 225,
  LSSD15: 225, LSSD16: 225, LSSD17: 225,
  LSSD18: 135, LSSD19: 135, LSSD20: 135, LSSD21: 135, LSSD22: 135,
  LSSD23: 315, LSSD24: 315, // helis face open SW yard
  LSSD25: 45, LSSD26: 45, LSSD27: 45, LSSD28: 45, // bikes along curb
  LSSD30: 45, LSSD31: 45, LSSD32: 45, LSSD33: 45, LSSD34: 45, // boats
  LSSD35: 135, LSSD36: 135, LSSD37: 135,

  // LSPD — dump + MRPD layout
  LSPD01: 270, // rear lot row
  LSPD02: 50, LSPD03: 50, LSPD04: 50, LSPD05: 50, // side street
  LSPD06: 5, LSPD07: 5, // transporters garage
  LSPD08: 5, LSPD09: 5, // riot
  LSPD10: 5, LSPD40: 5, // fbiford garage line
  LSPD11: 5, LSPD12: 5, LSPD13: 5, LSPD14: 5, // chargers garage nose north
  LSPD15: 180, LSPD16: 180, // bikes
  LSPD17: 90, LSPD18: 90, // roof mav
  LSPD19: 270, LSPD20: 270,
  LSPD21: 270, LSPD22: 270, LSPD23: 270,
  LSPD24: 270, LSPD25: 270, LSPD26: 270, LSPD27: 270, LSPD28: 270,
  LSPD29: 270, LSPD30: 270, LSPD31: 270,
  LSPD32: 270, LSPD33: 270, LSPD34: 270, LSPD35: 270,
  LSPD36: 270,
  LSPD37: 270, LSPD38: 270, LSPD39: 270,
  LSPD41: 270, LSPD42: 270,
  LSPD43: 268.45, // user
};

// FIB/EMS: keep user headings (already correct) — do not put in MANUAL

const headings = {};
for (const v of live) {
  if (MANUAL[v.number] != null) {
    headings[v.number] = MANUAL[v.number];
    continue;
  }
  // keep FIB/EMS measured
  if (v.fraction === 8 || v.fraction === 9) {
    headings[v.number] = v.rot.z;
    continue;
  }
  const near = nearestDump(v.pos, 10);
  if (near) {
    const pref = preferNear(v.pos);
    headings[v.number] = pref != null ? pickCloser(near.hz, pref) : norm(near.hz);
  } else {
    headings[v.number] = v.rot.z || 0;
  }
}

const cases = Object.entries(headings)
  .map(([n, h]) => `WHEN '${n}' THEN '{"x":0,"y":0,"z":${h}}'`)
  .join("\n        ");
const nums = Object.keys(headings).map((n) => `'${n}'`).join(",");
const sql = `-- Parking headings: dump neighbors + lot-correct facing.
UPDATE fractionvehicles
SET rotation = CASE number
        ${cases}
        ELSE rotation
END
WHERE number IN (${nums});
`;

fs.writeFileSync("DB/migrations/2026-07-25_gov_vehicle_headings.sql", sql, "utf8");
execFileSync(MYSQL, ["-uroot", "-proot", "-e", sql, "next"]);

// patch restore script
let src = fs.readFileSync("scripts/restore-gov-faction-vehicles.js", "utf8");
src = src.replace(
  /v\('([A-Z0-9]+)',\s*'([^']+)',\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)(?:,\s*[-\d.]+)?\)/g,
  (m, num, model, x, y, z) => {
    const h = headings[num];
    if (h == null) return m;
    return `v('${num}', '${model}', ${x}, ${y}, ${z}, ${h})`;
  }
);
fs.writeFileSync("scripts/restore-gov-faction-vehicles.js", src, "utf8");

// report
const sample = ["GOV01","GOV03","GOV13","GOV24","LSSD01","LSSD10","LSSD18","LSSD23","LSSD30","LSPD02","LSPD11","LSPD24","LSPD43","FIB01","EMS01"];
const check = execFileSync(
  MYSQL,
  ["-uroot", "-proot", "-N", "-e",
   `SELECT number, CAST(JSON_EXTRACT(rotation,'$.z') AS DECIMAL(10,2)) hz FROM fractionvehicles WHERE number IN (${sample.map(s=>"'"+s+"'").join(",")}) ORDER BY number;`,
   "next"],
  { encoding: "utf8" }
);
console.log(check);
console.log("set", Object.keys(headings).length);
