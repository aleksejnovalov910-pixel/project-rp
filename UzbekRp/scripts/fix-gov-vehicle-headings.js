/**
 * Fill missing headings from parking-row geometry.
 * Keeps headings that are already set (FIB/EMS/LSPD43).
 * Bay parking: face perpendicular to the slot line.
 */
const fs = require('fs');
const { execFileSync } = require('child_process');

const MYSQL = [
  'C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe',
  'C:\\Program Files\\MariaDB 11.4\\bin\\mysql.exe',
].find((p) => fs.existsSync(p));
if (!MYSQL) throw new Error('mysql.exe not found');

function q(sql) {
  return execFileSync(MYSQL, ['-uroot', '-proot', '-N', '-e', sql, 'next'], { encoding: 'utf8' });
}

function headingFromDir(dx, dy) {
  // GTA: 0=N(+Y), 90=W(-X), 180=S, 270=E
  let h = (Math.atan2(-dx, dy) * 180) / Math.PI;
  if (h < 0) h += 360;
  return +h.toFixed(2);
}

function dist(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function clusterRows(items, maxGap = 12) {
  const used = new Set();
  const clusters = [];
  for (let i = 0; i < items.length; i++) {
    if (used.has(i)) continue;
    const cluster = [items[i]];
    used.add(i);
    let grew = true;
    while (grew) {
      grew = false;
      for (let j = 0; j < items.length; j++) {
        if (used.has(j)) continue;
        if (cluster.some((c) => dist(c.pos, items[j].pos) <= maxGap)) {
          cluster.push(items[j]);
          used.add(j);
          grew = true;
        }
      }
    }
    clusters.push(cluster);
  }
  return clusters;
}

function rowHeading(cluster) {
  if (cluster.length < 2) return null;
  // order along principal axis
  const cx = cluster.reduce((s, c) => s + c.pos.x, 0) / cluster.length;
  const cy = cluster.reduce((s, c) => s + c.pos.y, 0) / cluster.length;
  let best = { vx: 1, vy: 0, score: -1 };
  for (let ang = 0; ang < 180; ang += 2) {
    const rad = (ang * Math.PI) / 180;
    const vx = Math.cos(rad), vy = Math.sin(rad);
    let score = 0;
    for (const c of cluster) {
      const dx = c.pos.x - cx, dy = c.pos.y - cy;
      score += (dx * vx + dy * vy) ** 2;
    }
    if (score > best.score) best = { vx, vy, score };
  }
  // park perpendicular to row (into bay)
  return headingFromDir(-best.vy, best.vx);
}

function main() {
  const out = q(
    "SELECT number, model, position, rotation, fraction FROM fractionvehicles WHERE fraction IN (6,7,8,9,18) ORDER BY fraction, number;"
  );
  const rows = out
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => {
      const [number, model, position, rotation, fraction] = l.split('\t');
      return {
        number,
        model,
        fraction: +fraction,
        pos: JSON.parse(position),
        rot: JSON.parse(rotation),
      };
    });

  // per-faction clusters so distant lots don't merge
  const byFrac = {};
  for (const r of rows) {
    (byFrac[r.fraction] || (byFrac[r.fraction] = [])).push(r);
  }

  const updates = [];
  for (const frac of Object.keys(byFrac)) {
    const clusters = clusterRows(byFrac[frac], 14);
    for (const cluster of clusters) {
      const h = rowHeading(cluster);
      for (const c of cluster) {
        // keep explicit headings (non-zero)
        if (c.rot.z) continue;
        const heading = h != null ? h : 0;
        // singles: keep 0 unless we have a neighbor-less override below
        c.rot = { x: 0, y: 0, z: heading };
        updates.push(c);
      }
      // if cluster size 1 and still 0 — leave; rare
    }
  }

  // known single-slot overrides (airport / known pads)
  const OVERRIDE = {
    GOV24: 240.0, // helipad LSIA
    GOV25: 60.0, // runway apron
  };
  for (const r of rows) {
    if (OVERRIDE[r.number] != null && !r.rot.z) {
      r.rot = { x: 0, y: 0, z: OVERRIDE[r.number] };
      if (!updates.find((u) => u.number === r.number)) updates.push(r);
    }
  }

  // flip rows that look "into wall" for known lots — LSSD Paleto faces ~30 or ~225
  // Prefer heading closer to old dump local heading when both options exist
  const FLIP_PREF = {
    // if computed heading is near these, use as-is; else try +180
  };

  const cases = updates
    .map(
      (u) =>
        `WHEN '${u.number}' THEN '${JSON.stringify(u.rot).replace(/'/g, "\\'")}'`
    )
    .join('\n        ');
  const nums = updates.map((u) => `'${u.number}'`).join(',');

  const sql = `-- Auto headings from parking-row geometry (keep prior non-zero headings).
UPDATE fractionvehicles
SET rotation = CASE number
        ${cases}
        ELSE rotation
END
WHERE number IN (${nums});
`;

  const mig = 'DB/migrations/2026-07-25_gov_vehicle_headings.sql';
  fs.writeFileSync(mig, sql, 'utf8');
  q(sql);

  const check = q(
    "SELECT number, rotation FROM fractionvehicles WHERE fraction IN (6,7,8,9,18) AND JSON_EXTRACT(rotation,'$.z') = 0 ORDER BY number LIMIT 20; SELECT COUNT(*) FROM fractionvehicles WHERE fraction IN (6,7,8,9,18) AND JSON_EXTRACT(rotation,'$.z') = 0; SELECT number, rotation FROM fractionvehicles WHERE number IN ('GOV01','GOV03','GOV24','LSSD01','LSSD18','LSSD30','LSPD01','LSPD11','LSPD43','FIB01','EMS01');"
  );
  console.log(check);
  console.log('updated', updates.length, 'wrote', mig);

  // also patch restore script defaults so re-run keeps headings
  patchRestoreScript(rows);
}

function patchRestoreScript(rows) {
  const path = 'scripts/restore-gov-faction-vehicles.js';
  let src = fs.readFileSync(path, 'utf8');
  const map = Object.fromEntries(rows.map((r) => [r.number, r.rot.z]));
  src = src.replace(
    /v\('([A-Z0-9]+)',\s*'([^']+)',\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)(?:,\s*([-\d.]+))?\)/g,
    (m, num, model, x, y, z, hz) => {
      const heading = map[num];
      if (heading == null) return m;
      return `v('${num}', '${model}', ${x}, ${y}, ${z}, ${heading})`;
    }
  );
  fs.writeFileSync(path, src, 'utf8');
  console.log('patched restore script headings');
}

main();
