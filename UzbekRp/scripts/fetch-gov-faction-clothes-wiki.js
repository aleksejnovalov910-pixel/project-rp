const fs = require("fs");
const path = require("path");
const https = require("https");

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(d));
    }).on("error", reject);
  });
}

function slug(input, seed = 42983) {
  let e = 0xdeadbeef ^ seed;
  let i = 0x41c6ce57 ^ seed;
  for (let a = 0; a < input.length; a++) {
    const l = input.charCodeAt(a);
    e = Math.imul(e ^ l, 0x9e3779b1);
    i = Math.imul(i ^ l, 0x5f356495);
  }
  e = Math.imul(e ^ (e >>> 16), 0x85ebca6b) ^ Math.imul(i ^ (i >>> 13), 0xc2b2ae35);
  i = Math.imul(i ^ (i >>> 16), 0x85ebca6b) ^ Math.imul(e ^ (e >>> 13), 0xc2b2ae35);
  return (0x100000000n * BigInt(i & 2097151) + BigInt(e >>> 0)).toString(36);
}

function parsePayload(html) {
  const parts = html.split("self.__next_f.push([1,");
  let raw = "";
  for (const p of parts.slice(1)) {
    const end = p.indexOf("])");
    if (end < 0) continue;
    let chunk = p.slice(0, end);
    if (chunk.startsWith('"') && chunk.endsWith('"')) chunk = chunk.slice(1, -1);
    raw += chunk;
  }
  raw = raw.replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  const dataIdx = raw.indexOf('"data":{');
  function extractArray(key, startSearch) {
    const keyStr = '"' + key + '":[';
    const idx = raw.indexOf(keyStr, startSearch);
    const start = raw.indexOf("[", idx);
    let depth = 0;
    for (let n = start; n < raw.length; n++) {
      if (raw[n] === "[") depth++;
      else if (raw[n] === "]") {
        depth--;
        if (depth === 0) return JSON.parse(raw.slice(start, n + 1));
      }
    }
    throw new Error("Failed to parse " + key);
  }
  return { models: extractArray("models", raw.indexOf('"models":[', dataIdx)) };
}

const FACTIONS = [
  { key: "ARMY", patterns: [/national guard/i, /\barmy\b/i, /\bng\b/i, /арми/i, /нац.*гвар/i, /гварди/i] },
  { key: "POLICE", patterns: [/\blspd\b/i, /los santos police/i, /police department/i, /полици/i, /полиц/i, /pd uniform/i] },
  { key: "SHERIFF", patterns: [/\blssd\b/i, /los santos sheriff/i, /sheriff department/i, /шериф/i, /департамент шериф/i] },
  { key: "EMS", patterns: [/\bems\b/i, /emergency medical/i, /скор.*помощ/i, /медик/i, /paramedic/i, /фельдшер/i, /врач/i] },
  { key: "FIB", patterns: [/\bfib\b/i, /federal investigation/i, /федеральн.*бюро/i, /f\.?i\.?b/i] },
  { key: "PRISON", patterns: [/\bsaspa\b/i, /san andreas state prison/i, /prison authority/i, /тюрьм/i, /sasp/i, /заключ/i] },
];

const COMPONENT_NAMES = {
  11: "Tops", 8: "Undershirt", 4: "Legs", 6: "Shoes", 3: "Torsos",
  9: "BodyArmors", 10: "Decals", 1: "Masks", 7: "Accessories",
  p0: "Hat", p1: "Glasses", p2: "Ears", p6: "Watches", p7: "Bracelets", 16: "Rings",
};

function matchText(text, patterns) {
  return patterns.some((p) => p.test(text));
}

function matchModel(model) {
  const hay = [model.name, ...(model.marks || []), model.id].join(" ");
  const hits = [];
  for (const f of FACTIONS) {
    if (matchText(hay, f.patterns)) hits.push(f.key);
  }
  return hits;
}

function componentToDumpType(componentId) {
  if (String(componentId).startsWith("p")) {
    const map = { p0: 0, p1: 1, p2: 2, p6: 6, p7: 7 };
    return map[componentId] ?? componentId;
  }
  return Number(componentId);
}

function textureFromVariantBase(base) {
  const m = base.match(/_(\d+)$/);
  return m ? Number(m[1]) : 0;
}

(async () => {
  const outDir = path.join(__dirname, "output");
  const html = fs.existsSync(path.join(outDir, "wiki-clothes.html"))
    ? fs.readFileSync(path.join(outDir, "wiki-clothes.html"), "utf8")
    : await get("https://wiki.gta5rp.com/clothes");
  if (!fs.existsSync(path.join(outDir, "wiki-clothes.html"))) {
    fs.writeFileSync(path.join(outDir, "wiki-clothes.html"), html);
  }
  const { models } = parsePayload(html);

  const allMarks = new Set();
  for (const m of models) for (const mark of m.marks || []) allMarks.add(mark);
  console.log("Unique marks in models:", [...allMarks].sort().join(", "));

  const byFaction = {};
  for (const f of FACTIONS) byFaction[f.key] = { male: {}, female: {} };

  for (const model of models) {
    const factions = matchModel(model);
    if (!factions.length) continue;
    const gender = model.gender === "female" ? "female" : "male";
    const comp = String(model.componentId);
    const compName = COMPONENT_NAMES[comp] || comp;
    for (const faction of factions) {
      const bucket = byFaction[faction][gender];
      if (!bucket[compName]) bucket[compName] = [];
      for (const v of model.variants) {
        const base = v.id.replace(/\.[a-z0-9]+$/i, "");
        bucket[compName].push({
          name: model.name,
          component: componentToDumpType(comp),
          drawable: model.modelId,
          texture: textureFromVariantBase(base),
          slug: slug(base),
          wikiId: model.id,
          marks: model.marks || [],
        });
      }
    }
  }

  for (const faction of Object.keys(byFaction)) {
    for (const gender of ["male", "female"]) {
      for (const cat of Object.keys(byFaction[faction][gender])) {
        const seen = new Set();
        byFaction[faction][gender][cat] = byFaction[faction][gender][cat]
          .filter((item) => {
            const key = item.drawable + ":" + item.texture;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .sort((a, b) => a.drawable - b.drawable || a.texture - b.texture);
      }
    }
  }

  fs.writeFileSync(path.join(outDir, "gov-faction-clothes-from-wiki.json"), JSON.stringify(byFaction, null, 2));

  const titles = {
    ARMY: "National Guard",
    POLICE: "Los Santos Police Department",
    SHERIFF: "Los Santos Sheriff Department",
    EMS: "Emergency Medical Service",
    FIB: "Federal Investigation Bureau",
    PRISON: "San Andreas State Prison Authority",
  };

  for (const [faction, title] of Object.entries(titles)) {
    const m = Object.values(byFaction[faction].male).reduce((n, a) => n + a.length, 0);
    const f = Object.values(byFaction[faction].female).reduce((n, a) => n + a.length, 0);
    console.log("\n" + title + ": male=" + m + " female=" + f + " total=" + (m + f));
    for (const gender of ["male", "female"]) {
      for (const [cat, items] of Object.entries(byFaction[faction][gender])) {
        console.log("  " + gender + " " + cat + ": " + items.length);
      }
    }
  }

  // sample names per faction
  for (const [faction] of Object.entries(titles)) {
    const names = new Set();
    for (const gender of ["male", "female"]) {
      for (const items of Object.values(byFaction[faction][gender])) {
        for (const item of items) names.add(item.name);
      }
    }
    console.log("\nSample names for " + faction + ":");
    [...names].slice(0, 15).forEach((n) => console.log("  -", n));
  }
})();