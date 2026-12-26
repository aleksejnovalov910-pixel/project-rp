const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const MYSQL = "C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe";

function q(sql) {
  const r = spawnSync(MYSQL, ["--default-character-set=utf8mb4","-uroot","-proot","-N","-B","nextconfig","-e",sql], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
}

const tables = [
  ["clothes_male_tops","Male","Tops", true],
  ["clothes_female_tops","Female","Tops", true],
  ["clothes_male_legs","Male","Legs", false],
  ["clothes_female_legs","Female","Legs", false],
  ["clothes_male_shoes","Male","Shoes", false],
  ["clothes_female_shoes","Female","Shoes", false],
  ["clothes_male_hats","Male","Hats", false],
  ["clothes_female_hats","Female","Hats", false],
  ["clothes_male_masks","Male","Masks", false],
  ["clothes_female_masks","Female","Masks", false],
  ["clothes_male_glasses","Male","Glasses", false],
  ["clothes_female_glasses","Female","Glasses", false],
  ["clothes_male_accessories","Male","Accessories", false],
  ["clothes_female_accessories","Female","Accessories", false],
  ["clothes_male_ears","Male","Ears", false],
  ["clothes_female_ears","Female","Ears", false],
  ["clothes_male_watches","Male","Watches", false],
  ["clothes_female_watches","Female","Watches", false],
  ["clothes_male_bracelets","Male","Bracelets", false],
  ["clothes_female_bracelets","Female","Bracelets", false],
  ["clothes_bugs","Bugs","Bugs", false],
];

const CEIL = {
  "Male|Tops":575,"Female|Tops":618,"Male|Legs":216,"Female|Legs":229,
  "Male|Shoes":156,"Female|Shoes":164,"Male|Hats":238,"Female|Hats":237,
  "Male|Masks":245,"Female|Masks":246,"Male|Accessories":199,"Female|Accessories":169,
  "Male|Glasses":59,"Female|Glasses":61,"Male|Ears":42,"Female|Ears":23,
  "Male|Watches":49,"Female|Watches":38,"Male|Bracelets":16,"Female|Bracelets":23,"Bugs|Bugs":111
};

const all = [];
const missing = [];
for (const [table, g, c, isTop] of tables) {
  const typeFilter = isTop ? " AND type != -1" : "";
  const rows = q(`SELECT id, cvariation, price, donate FROM ${table} WHERE variation=-1${typeFilter} GROUP BY id ORDER BY id`);
  const jsonName = c === "Bugs" ? "clothes_Bugs.json" : `clothes_${g}_${c}.json`;
  const jp = path.join("json", jsonName);
  let j = {};
  if (fs.existsSync(jp)) j = JSON.parse(fs.readFileSync(jp,"utf8").replace(/^\uFEFF/, ""));
  let miss = 0;
  for (const [id, cv, price, donate] of rows) {
    const ceiling = CEIL[`${g}|${c}`] || 0;
    const drawable = ceiling + Number(cv) - 1;
    const entry = { gender:g, component:c, id:Number(id), cvariation:Number(cv), drawable, price:Number(price), donate:Number(donate), sellPrice: Number(price)>0?Number(price):Number(donate) };
    all.push(entry);
    if (!j[String(id)] && !j[id]) { miss++; missing.push(entry); }
  }
  console.log(table, "dlc", rows.length, "missingJson", miss);
}
fs.mkdirSync("settings", { recursive: true });
fs.writeFileSync("settings/dlc_clothes_list.json", JSON.stringify({ generatedAt: new Date().toISOString(), total: all.length, missingInJson: missing.length, items: all }, null, 2));
fs.writeFileSync("settings/dlc_clothes_missing_json.json", JSON.stringify(missing, null, 2));
console.log("TOTAL", all.length, "MISSING_JSON", missing.length);