// Smoke check: every faction (1..19) gets a distinct DLC body armor combo that
// exists in both male and female DLC catalogs; civilian/news stay vanilla.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const cs = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/TemichSystem/CustomBodyArmors.cs'), 'utf8');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));
const male = readJson(path.join(root, 'json/clothes_Male_BodyArmors.json'));
const female = readJson(path.join(root, 'json/clothes_Female_BodyArmors.json'));

const DLC = new Set([53, 54, 55, 62, 63, 64, 65]);
const texOk = (v, t) => [male, female].every((cat) => {
  const entry = Object.values(cat).find((e) => e.Variation === v);
  return entry && entry.Textures.includes(t);
});

const entries = [...cs.matchAll(/\((\d+),\s*(\d+)\),?\s*\/\/\s*(\d+)/g)]
  .map((m) => ({ idx: +m[3], v: +m[1], t: +m[2] }));

function assert(c, m) { if (!c) { console.error('FAIL:', m); process.exit(1); } }
assert(entries.length === 21, `expected 21 entries, got ${entries.length}`);

const seen = new Map();
for (const { idx, v, t } of entries) {
  const key = `${v}/${t}`;
  if (idx === 0 || idx === 15 || idx === 20) { assert(!seen.has(key) || idx === 15, `dup vanilla at ${idx}`); continue; }
  assert(DLC.has(v), `faction ${idx}: variation ${v} is not a DLC drawable`);
  assert(texOk(v, t), `faction ${idx}: texture ${t} missing for variation ${v} in male/female catalog`);
  assert(!seen.has(key), `faction ${idx}: combo ${key} already used by faction ${seen.get(key)}`);
  seen.set(key, idx);
}
assert(seen.size === 18, `expected 18 distinct faction combos, got ${seen.size}`);
assert(cs.includes('(28, 6), // 0'), 'civilian entry untouched');
console.log('OK faction DLC armors: 18 factions, distinct combos, valid for both genders');
