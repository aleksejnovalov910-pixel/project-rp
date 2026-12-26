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
  return {
    models: extractArray("models", raw.indexOf('"models":[', dataIdx)),
    clotheMarks: extractArray("clotheMarks", raw.indexOf('"clotheMarks":[', dataIdx)),
  };
}

const FACTIONS = [
  {
    key: "ARMY",
    title: "National Guard",
    namePatterns: [/national guard/i, /\barmy\b/i, /\bng\b/i, /арми/i, /нац.*гвард/i, /гварди/i],
    markPatterns: [/C_ARMY/i, /C_NG/i, /C_GUARD/i],
  },
  {
    key: "POLICE",
    title: "Los Santos Police Department",
    namePatterns: [/los santos police/i, /\blspd\b/i, /police department/i, /полици/i, /полиц/i, /l\.?s\.?p\.?d/i],
    markPatterns: [/C_LSPD/i, /C_POLICE/i, /C_PD/i],
  },
  {
    key: "SHERIFF",
    title: "Los Santos Sheriff Department",
    namePatterns: [/los santos sheriff/i, /\blssd\b/i, /sheriff department/i, /шериф/i, /l\.?s\.?s\.?d/i],
    markPatterns: [/C_LSSD/i, /C_SHERIFF/i, /C_SD/i],
  },
  {
    key: "EMS",
    title: "Emergency Medical Service",
    namePatterns: [/emergency medical/i, /\bems\b/i, /скор.*помощ/i, /медиц/i, /paramedic/i, /para\s*med/i],
    markPatterns: [/C_EMS/i, /C_MED/i],
  },
  {
    key: "FIB",
    title: "Federal Investigation Bureau",
    namePatterns: [/federal investigation/i, /\bfib\b/i, /федеральн.*бюро/i, /f\.?i\.?b/i, /agent/i],
    markPatterns: [/C_FIB/i, /C_FBI/i],
  },
  {
    key: "PRISON",
    title: "San Andreas State Prison Authority",
    namePatterns: [/san andreas state prison/i, /\bsaspa\b/i, /prison authority/i, /тюрьм/i, /saspa/i, /correction/i, /doc\b/i],
    markPatterns: [/C_SASPA/i, /C_PRISON/i, /C_DOC/i],
  },
];

const COMPONENT_NAMES = {
  11: "Tops", 8: "Undershirt", 4: "Legs", 6: "Shoes", 3: "Torsos",
  9: "BodyArmors", 10: "Decals", 1: "Masks", 7: "Accessories",
  p0: "Hat", p1: "Glasses", p2: "Ears", p6: "Watches", p7: "Bracelets", 16: "Rings",
};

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

function matchModel(model, faction) {
  const nameHit = faction.namePatterns.some((p) => p.test(model.name));
  const markHit = (model.marks || []).some((mark) => faction.markPatterns.some((p) => p.test(mark)));
  return nameHit || markHit;
}

(async () => {
  const outDir = path.join(__dirname, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const html = await get("https://wiki.gta5rp.com/clothes");
  const { models } = parsePayload(html);

  const allMarks = new Set();
  for (const m of models) for (const mark of m.marks || []) allMarks.add(mark);
  console.log("Unique model marks:", [...allMarks].sort().join(", "));

  const factionMarks = [...allMarks].filter((mark) => /C_(LSPD|LSSD|EMS|FIB|ARMY|NG|SASPA|PRISON|POLICE|SHERIFF|MED|DOC|GUARD|PD|FBI)/i.test(mark));
  console.log("Faction-like marks:", factionMarks.join(", ") || "(none)");

  const samples = models.filter((m) => /police|sheriff|ems|fib|army|prison|saspa|lspd|lssd|guard|medical|agent|doc/i.test(m.name));
  console.log("\nName keyword hits:", samples.length);
  for (const s of samples.slice(0, 40)) console.log(" -", s.gender, s.componentId, s.modelId, s.name, (s.marks || []).join(","));

  const byFaction = {};
  for (const f of FACTIONS) byFaction[f.key] = { male: {}, female: {} };

  for (const model of models) {
    const matched = FACTIONS.filter((f) => matchModel(model, f));
    if (!matched.length) continue;
    const gender = model.gender === "female" ? "female" : "male";
    const comp = String(model.componentId);
    const compName = COMPONENT_NAMES[comp] || comp;
    for (const faction of matched) {
      const bucket = byFaction[faction.key][gender];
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

  for (const f of FACTIONS) {
    const m = Object.values(byFaction[f.key].male).reduce((n, a) => n + a.length, 0);
    const fe = Object.values(byFaction[f.key].female).reduce((n, a) => n + a.length, 0);
    console.log("\n" + f.title + ": male " + m + ", female " + fe + ", total " + (m + fe));
  }
})();