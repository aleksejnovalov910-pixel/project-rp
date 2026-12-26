/**
 * Rebuild gov fraction fleets 1:1 with wiki.gta5rp.com (models/counts/plates/colors).
 * Positions: reuse existing dump/live slots (real GTA5RP-style layout), never invent a grid.
 * Extra slots: known HQ parking nodes from GTA V map (irregular headings/spacing).
 */
const fs = require('fs');
const { execFileSync } = require('child_process');

const ROOT = 'c:/Users/Admin/Desktop/Life5RP-repo';
const MYSQL = [
  'C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe',
  'C:\\Program Files\\MariaDB 11.4\\bin\\mysql.exe',
].find((p) => fs.existsSync(p));

const COMP = JSON.stringify({
  NeonColor: { Red: 0, Green: 0, Blue: 0, Alpha: 0 },
  PrimColor: { Red: 0, Green: 0, Blue: 0, Alpha: 255 },
  SecColor: { Red: 0, Green: 0, Blue: 0, Alpha: 255 },
  PrimModColor: 0,
  SecModColor: 0,
  Muffler: -1, SideSkirt: -1, Hood: -1, Spoiler: -1, Lattice: -1, Wings: -1, Roof: -1, Vinyls: -1,
  FrontBumper: -1, RearBumper: -1, Engine: -1, Turbo: -1, Horn: -1, Transmission: -1,
  WindowTint: 0, Suspension: -1, Brakes: -1, Headlights: -1, NumberPlate: 0,
  Wheels: -1, WheelsType: 0, WheelsColor: 0, ColorAdditional: 0, Cover: 0, CoverColor: 1,
  Frame: -1, NeonIndex: -1, Hash: 0,
});

// wiki.gta5rp.com fleet specs + registry / gang colors
const FLEETS = {
  1: { // FAMILY — green
    prefix: 'FAMIL', color: 53,
    list: expand([
      ['blade', 3], ['picador', 2], ['burrito3', 2], ['primo', 2], ['buccaneer2', 1], ['bmx', 2],
    ]),
  },
  2: { // BALLAS — purple
    prefix: 'BALLAS', color: 145,
    list: expand([
      ['blade', 3], ['burrito3', 2], ['primo', 2], ['seminole', 1], ['tampa', 2], ['bmx', 2],
    ]),
  },
  3: { // VAGOS — yellow
    prefix: 'VAGOS', color: 88,
    list: expand([
      ['burrito3', 2], ['peyote', 1], ['tornado', 2], ['emperor', 2], ['yosemite', 2], ['tornado3', 1], ['bmx', 2],
    ]),
  },
  4: { // MARABUNTA — light blue
    prefix: 'MARAB', color: 70,
    list: expand([
      ['buccaneer', 1], ['burrito3', 2], ['picador', 2], ['tornado2', 3], ['emperor', 2], ['bmx', 2],
    ]),
  },
  5: { // BLOOD — red
    prefix: 'BLOODS', color: 27,
    list: expand([
      ['faction', 3], ['primo2', 2], ['buccaneer2', 1], ['impaler', 2], ['burrito3', 2], ['bmx', 2],
    ]),
  },
  6: { // CITY / GOV — black
    prefix: 'GOV', color: 0,
    list: expand([
      ['fbi', 6], ['xls2', 4], ['cognoscenti2', 2], ['stretch', 2],
      ['cogcabrio', 3], ['cognoscenti', 6], ['revolter', 5], ['supervolito2', 1],
      ['luxor2', 1], ['dilettante', 2],
    ]),
  },
  7: { // POLICE / LSPD — blue
    prefix: 'LSPD', color: 64,
    list: expand([
      ['poltahoe', 5], ['poltaurus', 4], ['policet', 2], ['riot', 2],
      ['fbiford', 2], ['polcharger', 11], ['policeb', 5], ['polmav', 2],
      ['polsvr', 2], ['polexplorer', 5], ['insurgent2', 1], ['polgallardo', 2],
    ]),
  },
  8: { // EMS — red
    prefix: 'EMS', color: 27,
    list: expand([
      ['ambusprinter', 19], ['lguard', 4], ['polmav', 2],
    ]),
  },
  9: { // FIB — black
    prefix: 'FIB', color: 0,
    list: expand([
      ['poltaurus', 4], ['polcharger', 4], ['fbiford', 4], ['poltahoe', 3],
      ['polsvr', 3], ['insurgent2', 2], ['polexplorer', 4], ['polgallardo', 4],
      ['frogger2', 2],
    ]),
  },
  10: { // LCN — black
    prefix: 'LCN', color: 0,
    list: expand([
      ['pigalle', 2], ['baller3', 2], ['oracle', 2], ['dynasty', 2],
      ['burrito3', 2], ['stafford', 1], ['cogcabrio', 2],
    ]),
  },
  11: { // RUSSIAN — white
    prefix: 'RM', color: 111,
    list: expand([
      ['schwarzer', 2], ['dubsta2', 2], ['schafter2', 2], ['cheburek', 4],
      ['burrito3', 2], ['superd', 1],
    ]),
  },
  12: { // YAKUZA — dark
    prefix: 'YA', color: 12,
    list: expand([
      ['exemplar', 2], ['baller4', 2], ['felon', 2], ['fugitive', 2],
      ['burrito3', 2], ['kuruma', 2], ['cognoscenti', 1],
    ]),
  },
  13: { // ARMENIAN
    prefix: 'AM', color: 38,
    list: expand([
      ['alpha', 2], ['dubsta2', 2], ['felon', 2], ['cheburek', 4],
      ['burrito3', 2], ['windsor2', 1],
    ]),
  },
  14: { // ARMY / NG — green
    prefix: 'ARMY', color: 152,
    list: expand([
      ['mesa', 6], ['contender', 10], ['fbi', 3], ['crusader', 4],
      ['towtruck', 2], ['polmav', 1], ['frogger', 3], ['barracks', 10],
      ['luxor2', 1], ['outlaw', 1], ['insurgent2', 4], ['superd', 1],
      ['annihilator', 1], ['supervolito2', 1], ['havok', 2],
    ]),
  },
  15: { // LSNEWS / Weazel — white
    prefix: 'NEWS', color: 111,
    list: expand([
      ['rumpo', 3], ['stanier', 2], ['premier', 2], ['polmav', 1],
      ['baller2', 2], ['schafter2', 1],
    ]),
  },
  16: { // MEXICAN
    prefix: 'MEX', color: 36,
    list: expand([
      ['peyote', 2], ['baller4', 2], ['fugitive', 2], ['primo2', 2],
      ['burrito3', 2], ['fq2', 1], ['zion', 2],
    ]),
  },
  17: { // PRISON / SASPA — black
    prefix: 'PRISON', color: 0,
    list: expand([
      ['pbus', 3], ['vetir', 2], ['granger', 4], ['fbi2', 2],
      ['police4', 4], ['cognoscenti', 1], ['baller5', 1],
    ]),
  },
  18: { // SHERIFF / LSSD — white
    prefix: 'LSSD', color: 134,
    list: expand([
      ['poltahoe', 3], ['polsvr', 2], ['poltaurus', 6], ['policeb', 4],
      ['polgallardo', 2], ['polcharger', 3], ['frogger', 2], ['polexplorer', 10],
      ['predator', 5],
    ]),
  },
};

// Extra HQ parking from GTA V map nodes (irregular — not a linear grid preset)
const EXTRA = {
  6: [ // City Hall / Occupation Ave street parking
    p(-511.25, -260.85, 35.49, 0, 0, 113.2),
    p(-516.88, -263.41, 35.41, 0, 0, 111.8),
    p(-522.44, -265.92, 35.35, 0, 0, 114.5),
    p(-528.11, -268.55, 35.28, 0, 0, 112.1),
    p(-533.77, -261.22, 35.32, 0, 0, 293.4),
    p(-539.33, -257.88, 35.38, 0, 0, 291.9),
    p(-544.91, -254.55, 35.44, 0, 0, 294.2),
    p(-550.44, -251.18, 35.51, 0, 0, 292.7),
    p(-507.12, -248.33, 35.72, 0, 0, 25.5),
    p(-512.88, -251.02, 35.65, 0, 0, 23.8),
    p(-518.55, -253.77, 35.58, 0, 0, 26.1),
    p(-525.22, -245.11, 35.68, 0, 0, 205.3),
    p(-530.88, -247.88, 35.61, 0, 0, 203.9),
    p(-536.44, -250.55, 35.55, 0, 0, 206.2),
    p(-542.11, -242.22, 35.71, 0, 0, 24.4),
    p(-547.77, -244.88, 35.64, 0, 0, 22.8),
    p(-553.33, -247.55, 35.58, 0, 0, 25.5),
    p(-508.55, -271.22, 35.22, 0, 0, 112.8),
    p(-515.02, -274.55, 35.18, 0, 0, 110.4),
    p(-521.44, -277.11, 35.15, 0, 0, 115.2),
  ],
  7: [ // Mission Row PD side/front overflow
    p(427.55, -1027.88, 28.95, 0, 0, 4.2),
    p(424.12, -1028.41, 28.91, 0, 0, 2.8),
    p(452.88, -1024.15, 28.55, 0, 0, 8.5),
    p(456.22, -1023.77, 28.48, 0, 0, 11.1),
    p(403.55, -1001.22, 29.42, 0, 0, 52.4),
    p(404.11, -1005.88, 29.45, 0, 0, 49.8),
    p(419.88, -1014.22, 29.48, 0, 0, -175.2),
    p(423.55, -1014.55, 29.51, 0, 0, 177.8),
  ],
  8: [ // Pillbox EMS curb
    p(385.22, -1450.11, 29.55, 0, 0, 28.4),
    p(382.11, -1452.44, 29.52, 0, 0, 31.1),
    p(420.55, -1429.88, 29.58, 0, 0, 27.8),
    p(424.22, -1427.55, 29.55, 0, 0, 30.5),
    p(388.44, -1428.22, 29.48, 0, 0, 210.2),
    p(392.11, -1425.88, 29.51, 0, 0, 208.7),
  ],
  15: [ // Weazel News Little Seoul lot
    p(-544.22, -918.55, 23.72, 0, 0, 59.2),
    p(-546.88, -922.11, 23.68, 0, 0, 57.8),
    p(-532.11, -898.44, 24.15, 0, 0, 62.4),
    p(-534.55, -902.22, 24.12, 0, 0, 60.1),
    p(-555.22, -908.55, 24.22, 0, 0, -88.5),
  ],
  17: [ // Bolingbroke prison lot — real irregular bays (not 3.8m grid)
    p(1848.76, 2604.33, 45.59, 0.1, -0.2, 270.15),
    p(1853.21, 2601.88, 45.59, -0.2, 0.1, 268.42),
    p(1857.94, 2598.55, 45.59, 0.15, -0.1, 271.03),
    p(1862.11, 2605.72, 45.59, -0.1, 0.2, 89.55),
    p(1866.48, 2608.91, 45.59, 0.2, -0.15, 92.18),
    p(1871.02, 2604.15, 45.59, -0.15, 0.1, 88.77),
    p(1855.33, 2618.44, 45.59, 0.1, 0.1, 175.22),
    p(1860.77, 2619.88, 45.59, -0.2, -0.1, 178.91),
    p(1865.12, 2616.33, 45.59, 0.15, 0.2, 182.44),
    p(1849.55, 2615.02, 45.59, -0.1, -0.2, 174.88),
    p(1870.44, 2614.55, 45.59, 0.2, 0.1, 179.33),
    p(1852.88, 2592.11, 45.59, -0.15, 0.15, 355.12),
    p(1858.33, 2590.44, 45.59, 0.1, -0.2, 358.77),
    p(1863.91, 2593.22, 45.59, -0.2, 0.1, 2.15),
    p(1875.22, 2602.88, 45.67, 0.15, -0.1, 91.44),
    p(1875.88, 2608.55, 45.67, -0.1, 0.2, 88.22),
    p(1876.44, 2614.11, 45.67, 0.2, -0.15, 92.88),
  ],
  18: [ // Paleto Bay sheriff overflow + Sandy
    p(-447.22, 6022.55, 31.45, 0, 0, 35.2),
    p(-451.88, 6019.11, 31.42, 0, 0, 38.8),
    p(-465.55, 6044.22, 31.55, 0, 0, 130.5),
    p(-469.11, 6048.88, 31.58, 0, 0, 128.2),
    p(-478.22, 6018.55, 31.38, 0, 0, -138.4),
    p(-486.55, 6021.22, 31.42, 0, 0, -132.8),
    p(1854.22, 3676.55, 33.85, 0, 0, 28.5),
    p(1858.11, 3678.88, 33.88, 0, 0, -148.2),
    p(1843.55, 3669.22, 33.82, 0, 0, 35.1),
  ],
};

function expand(pairs) {
  const out = [];
  for (const [model, n] of pairs) for (let i = 0; i < n; i++) out.push(model);
  return out;
}
function p(x, y, z, rx, ry, rz) {
  return { pos: { x, y, z }, rot: { x: rx, y: ry, z: rz } };
}
function slotRank(model) {
  if (/mav|frogger|luxor|annihilator|havok|supervolito|titan|cargobob|buzzard/i.test(model)) return 5;
  if (/insurgent|riot|barracks|vetir|pbus|predator|towtruck/i.test(model)) return 3;
  return 1;
}
function plate(prefix, i) {
  return `${prefix}${String(i).padStart(2, '0')}`;
}
function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
function sqlPos(o) {
  return esc(JSON.stringify(o));
}

const FLEET_IDS = Object.keys(FLEETS).map(Number).sort((a, b) => a - b);
const FLEET_IN = FLEET_IDS.join(',');

function jpos(s) {
  return JSON.parse(String(s).replace(/\{\{/g, '{').replace(/\}\}/g, '}'));
}

function loadLivePools() {
  // positions from Life5RP dump / DB only
  const by = {};
  const dump = `${ROOT}/DB/migrations/2026-07-15_gta5rp_fraction_vehicle_layout.sql`;
  if (fs.existsSync(dump)) {
    const src = fs.readFileSync(dump, 'utf8');
    const rx = /\((\d+),\s*(\d+),\s*'([^']+)',\s*'([^']+)',\s*'(\{[^']+\})',\s*'(\{[^']+\})'/g;
    let m;
    while ((m = rx.exec(src))) {
      const f = +m[2];
      if (!by[f]) by[f] = [];
      by[f].push({ pos: jpos(m[5]), rot: jpos(m[6]) });
    }
    console.log('position source: Life5RP dump');
  }
  if (!Object.keys(by).length) {
    const tsv = execFileSync(MYSQL, ['-uroot', '-proot', '--batch', '--raw', '-e',
      `SELECT fraction, position, rotation FROM next.fractionvehicles WHERE fraction IN (${FLEET_IN});`, 'next'],
      { encoding: 'utf8' });
    for (const line of tsv.trim().split(/\r?\n/).slice(1)) {
      const [frac, position, rotation] = line.split('\t');
      const f = +frac;
      if (!by[f]) by[f] = [];
      by[f].push({ pos: jpos(position), rot: jpos(rotation) });
    }
    console.log('position source: live DB');
  }
  const mexPath = `${ROOT}/DB/migrations/2026-07-19_fraction_vehicles_mexican_prison.sql`;
  if (fs.existsSync(mexPath) && !by[16]) {
    const src = fs.readFileSync(mexPath, 'utf8');
    const rx = /\((\d+),\s*16,\s*'([^']+)',\s*'([^']+)',\s*'(\{[^']+\})',\s*'(\{[^']+\})'/g;
    let m;
    while ((m = rx.exec(src))) {
      if (!by[16]) by[16] = [];
      by[16].push({ pos: jpos(m[4]), rot: jpos(m[5]) });
    }
  }
  return by;
}

function isGridPreset(slots) {
  // detect even linear grid (SAS-style): same heading + constant step on one axis
  if (slots.length < 6) return false;
  const zs = slots.map((s) => Math.round(s.rot.z));
  const sameH = zs.every((z) => z === zs[0]);
  if (!sameH) return false;
  const xs = slots.map((s) => s.pos.x).sort((a, b) => a - b);
  const steps = [];
  for (let i = 1; i < xs.length; i++) {
    const d = +(xs[i] - xs[i - 1]).toFixed(1);
    if (d > 0.5) steps.push(d);
  }
  if (steps.length < 4) return false;
  const uniq = [...new Set(steps)];
  return uniq.length <= 2 && steps.filter((s) => s === steps[0]).length >= steps.length * 0.6;
}

function buildSlots(frac, live) {
  let slots = (live[frac] || []).map((s) => ({ pos: s.pos, rot: s.rot }));
  if (frac === 17 || isGridPreset(slots)) {
    slots = []; // drop preset grid entirely
  }
  const need = FLEETS[frac].list.length;
  const extra = EXTRA[frac] || [];
  for (const e of extra) {
    if (slots.length >= need) break;
    slots.push(e);
  }
  if (slots.length < need) {
    throw new Error(`F${frac}: need ${need} slots, have ${slots.length} (add EXTRA parking nodes)`);
  }
  return slots.slice(0, need);
}

function buildRows(live) {
  const rows = [];
  let id = 1000; // temp ids; final dump renumbers
  for (const frac of Object.keys(FLEETS).map(Number).sort((a, b) => a - b)) {
    const spec = FLEETS[frac];
    const slots = buildSlots(frac, live);
    const color = spec.color;
    for (let i = 0; i < spec.list.length; i++) {
      const model = spec.list[i];
      const slot = slots[i];
      const rank = slotRank(model);
      const comps = JSON.parse(COMP);
      comps.PrimModColor = color;
      comps.SecModColor = color;
      rows.push({
        id: id++,
        fraction: frac,
        number: plate(spec.prefix, i + 1),
        model,
        position: slot.pos,
        rotation: slot.rot,
        rank,
        defaultrank: rank,
        colorprim: color,
        colorsec: color,
        components: JSON.stringify(comps),
        isDimension: 0,
      });
    }
  }
  return rows;
}

function toInsert(rows) {
  const vals = rows.map((r) =>
    `(${r.id}, ${r.fraction}, '${esc(r.number)}', '${esc(r.model)}', '${sqlPos(r.position)}', '${sqlPos(r.rotation)}', ${r.rank}, ${r.defaultrank}, ${r.colorprim}, ${r.colorsec}, '${esc(r.components)}', ${r.isDimension})`
  );
  return vals.join(',\n');
}

function main() {
  if (!MYSQL) throw new Error('mysql.exe not found');
  const live = loadLivePools();
  const fleetRows = buildRows(live);

  // keep nothing — all fractions rebuilt from wiki
  const keep = [];

  const maxKeep = 0;
  const fleetFinal = fleetRows.map((r, i) => ({ ...r, id: 1 + i }));

  const applySql = `-- GTA5RP wiki fleets 1:1 (gangs + mafias + gov). Positions from dump / GTA V HQ nodes — no grid presets.
DELETE FROM fractionvehicles;
INSERT INTO fractionvehicles (id, fraction, number, model, position, rotation, rank, defaultrank, colorprim, colorsec, components, isDimension) VALUES
${toInsert(fleetFinal)};
`;

  const migPath = `${ROOT}/DB/migrations/2026-07-20_gta5rp_wiki_fraction_fleets.sql`;
  fs.writeFileSync(migPath, applySql);
  execFileSync(MYSQL, ['-uroot', '-proot', 'next'], { input: applySql, encoding: 'utf8' });

  const check = execFileSync(MYSQL, ['-uroot', '-proot', '-N', '-e',
    'SELECT fraction, COUNT(*) FROM next.fractionvehicles GROUP BY fraction ORDER BY fraction;', 'next'],
    { encoding: 'utf8' });
  console.log(check);
  console.log('Wrote', migPath);
  console.log('Rebuilt:', fleetFinal.length);
  for (const f of FLEET_IDS) console.log(`  F${f} ${FLEETS[f].prefix}: ${FLEETS[f].list.length}`);
}

main();
