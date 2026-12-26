const fs = require("fs");
const server = JSON.parse(fs.readFileSync("tools/wiki-map-dump/server-downtown.json", "utf8"));
const ours = [
  [1,"Eclipse Towers",-773.68,310.06,84.70,0],
  [2,"3 Alta Street",-261.90,-970.10,30.40,1],
  [3,"Del Perro Heights",-1443.09,-544.77,33.74,0],
  [4,"Weazel Plaza",-913.85,-455.14,38.60,1],
  [5,"4 Integrity Way",-47.31,-585.98,36.96,0],
  [6,"Richards Majestic",-932.83,-383.66,37.96,1],
  [7,"Tinsel Towers",-619.13,37.88,42.59,0],
  [8,"4401 Procopio Dr",-302.68,6327.53,31.89,4],
  [9,"4584 Procopio Dr",-104.98,6529.16,29.17,4],
  [10,"4 Hangman Ave",-1405.41,526.86,122.84,2],
  [11,"504 South Mo Milton Dr",-628.82,169.58,60.14,2],
  [12,"The Royale",-197.52,87.91,68.75,2],
  [13,"184 Milton Rd",-512.09,110.62,62.59,2],
  [14,"604 Las Lagunas Blvd",10.44,83.32,77.40,2],
  [15,"605 Spanish Ave",2.84,35.29,70.53,2],
  [16,"1162 Power St",284.60,-160.22,63.62,2],
  [17,"Dream Tower",-762.02,-753.72,26.87,0],
  [18,"325 South Rockford Dr",-831.46,-861.36,19.69,2],
  [19,"115 Bay City Ave",-970.46,-1431.55,6.68,2],
  [20,"12 Sustancia Rd",1336.90,-1578.74,53.44,4],
  [21,"232 Paleto Blvd",-14.89,6557.82,32.25,3],
  [22,"1893 Grapeseed Ave",1663.03,4776.30,41.01,3],
  [23,"140 Zancudo Ave",1898.91,3781.82,31.88,3],
  [24,"2143 Las Lagunas Blvd",-41.65,-58.44,62.51,3],
  [25,"1561 San Vitas St",-201.91,186.24,79.33,3],
  [26,"2057 Vespucci Blvd",-662.43,-853.61,23.46,3],
  [27,"112 South Rockford Dr",-813.14,-981.02,13.15,3],
  [28,"69 Cougar Ave",-1533.92,-326.44,46.91,3],
  [29,"1237 Prosperity St",-1562.95,-406.28,41.39,3],
  [30,"1115 Blvd Del Perro",-1606.78,-431.85,39.44,3],
];
const wiki = server.apartmentHouses;
function norm(s){ return s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim(); }
const nameAliases = {
  "eclipse towers": ["eclipse towers"],
  "del perro heights": ["del perro heights"],
  "weazel plaza": ["weazel plaza"],
  "tinsel towers": ["tinsel towers"],
  "dream tower": ["dream tower"],
  "the royale": ["the royale apts", "the royale"],
  "184 milton rd": ["milton road apts"],
  "604 las lagunas blvd": ["0604 laguna place"],
  "605 spanish ave": ["0605 laguna place", "spanish avenue apts"],
  "1561 san vitas st": ["1564 san vitus", "1563 san vitus"],
  "3 alta street": ["0601 alta street"],
  "4 integrity way": ["integrity apts"],
  "325 south rockford dr": ["seoul towers"], // nearby rockford/seoul area - check dist
};
// match by name first, else nearest
const usedWiki = new Set();
const updates = [];
for (const o of ours) {
  const on = norm(o[1]);
  let best = null;
  for (const w of wiki) {
    if (usedWiki.has(w.id)) continue;
    const wn = norm(w.name);
    if (wn === on || wn.includes(on) || on.includes(wn)) { best = w; break; }
    const aliases = nameAliases[on] || [];
    if (aliases.some((a) => wn === a || wn.includes(a))) { best = w; break; }
  }
  if (!best) {
    let bd = Infinity;
    for (const w of wiki) {
      if (usedWiki.has(w.id)) continue;
      const dx = o[2]-w.position.x, dy = o[3]-w.position.y;
      const d = dx*dx+dy*dy;
      if (d < bd) { bd = d; best = w; }
    }
    if (bd > 80*80) best = null;
  }
  if (best) {
    usedWiki.add(best.id);
    updates.push({ id: o[0], oldName: o[1], newName: best.name, template: o[5], pos: best.position, wikiId: best.id });
  } else {
    updates.push({ id: o[0], oldName: o[1], newName: o[1], template: o[5], pos: {x:o[2],y:o[3],z:o[4]}, wikiId: null });
  }
}
const extras = wiki.filter((w) => !usedWiki.has(w.id));
console.log("matched", updates.filter(u=>u.wikiId!=null).length, "extras", extras.length);
console.log(updates.map(u => `${u.id}: ${u.oldName} -> ${u.newName} (${u.wikiId})`).join("\n"));
console.log("EXTRAS", extras.map(e => e.id+" "+e.name).join("\n"));
fs.writeFileSync("tools/wiki-map-dump/apartment-match.json", JSON.stringify({ updates, extras }, null, 2));