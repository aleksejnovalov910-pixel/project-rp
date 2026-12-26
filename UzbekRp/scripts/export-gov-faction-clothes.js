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

const COMPONENT_TO_DUMP = {
  Tops: 11,
  Undershort: 8,
  Legs: 4,
  Shoes: 6,
  Torsos: 3,
  BodyArmors: 9,
  Decals: 10,
  Masks: 1,
  Hat: 0,
  Accessories: 7,
  Glasses: 1,
};

// Wiki file prefix uses componentName, not dumpType (Watches dumpType=6 is prop p6, not shoes).
const WIKI_COMP_BY_NAME = {
  Tops: "11",
  Undershort: "8",
  Legs: "4",
  Shoes: "6",
  Torsos: "3",
  BodyArmors: "9",
  Decals: "10",
  Masks: "1",
  Hat: "p0",
  Accessories: "7",
  Glasses: "p1",
  Watches: "p6",
  Ears: "p2",
  Bracelets: "p7",
};

function wikiCompFor(item) {
  return WIKI_COMP_BY_NAME[item.componentName] ?? String(item.dumpType);
}

function parseCatalog(csharp) {
  const result = {};
  const mapRe = /map\[\(Fractions\.(\w+),\s*(true|false)\)\]\s*=\s*new\[\]\s*\{([\s\S]*?)\n\s*\};/g;
  let m;
  while ((m = mapRe.exec(csharp)) !== null) {
    const faction = m[1];
    const gender = m[2] === "true" ? "male" : "female";
    const body = m[3];
    const key = faction + "/" + gender;
    result[key] = [];
    const catRe = /Cat\(ClothesComponent\.(\w+),\s*(-?\d+),\s*((?:V\(\d+[^)]*\),?\s*)+)\)/g;
    let c;
    while ((c = catRe.exec(body)) !== null) {
      const componentName = c[1];
      const dumpType = Number(c[2]);
      const variantsBlock = c[3];
      const vRe = /V\((\d+),\s*([^)]*)\)/g;
      let v;
      while ((v = vRe.exec(variantsBlock)) !== null) {
        const drawable = Number(v[1]);
        const textures = v[2].split(",").map((x) => Number(x.trim())).filter((x) => !Number.isNaN(x));
        for (const texture of textures) {
          result[key].push({ componentName, dumpType, drawable, texture });
        }
      }
    }
  }
  return result;
}

function makeVariantBase(gender, componentName, drawable, texture) {
  const g = gender === "male" ? "m" : "f";
  const comp = WIKI_COMP_BY_NAME[componentName] ?? componentName;
  return g + "_" + comp + "_" + drawable + "_" + texture;
}

(async () => {
  const root = path.join(__dirname, "..");
  const catalogPath = path.join(root, "dotnet/resources/NeptuneEvo/Fractions/Models/GovFactionLockerClothesData.cs");
  const catalog = parseCatalog(fs.readFileSync(catalogPath, "utf8"));

  console.log("Fetching fresh wiki catalog...");
  const html = await get("https://wiki.gta5rp.com/clothes");
  fs.mkdirSync(path.join(__dirname, "output"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "output/wiki-clothes.html"), html);
  const { models } = parsePayload(html);

  const wikiLookup = new Map();
  for (const model of models) {
    const gender = model.gender === "female" ? "female" : "male";
    const comp = String(model.componentId);
    for (const v of model.variants) {
      const base = v.id.replace(/\.[a-z0-9]+$/i, "");
      const tex = Number((base.match(/_(\d+)$/) || [])[1] || 0);
      const key = gender + ":" + comp + ":" + model.modelId + ":" + tex;
      wikiLookup.set(key, {
        name: model.name,
        wikiId: model.id,
        slug: slug(base),
        variantFile: v.id,
      });
    }
  }

  const titles = {
    EMS: "Emergency Medical Service",
    FIB: "Federal Investigation Bureau",
    SHERIFF: "Los Santos Sheriff Department",
    POLICE: "Los Santos Police Department",
    PRISON: "San Andreas State Prison Authority",
    ARMY: "National Guard",
  };

  const enriched = {};
  const stats = {};

  for (const [key, items] of Object.entries(catalog)) {
    const [faction, gender] = key.split("/");
    if (!enriched[faction]) enriched[faction] = { male: [], female: [] };
    for (const item of items) {
      const wikiComp = wikiCompFor(item);
      const variantBase = makeVariantBase(gender, item.componentName, item.drawable, item.texture);
      const lookupKey = gender + ":" + wikiComp + ":" + item.drawable + ":" + item.texture;
      const wiki = wikiLookup.get(lookupKey) || null;
      enriched[faction][gender].push({
        ...item,
        component: item.dumpType,
        wikiComponent: wikiComp,
        variantBase,
        slug: slug(variantBase),
        wikiUrl: wiki ? "https://wiki.gta5rp.com/clothes?item=" + slug(variantBase) : null,
        wikiName: wiki ? wiki.name : null,
        wikiId: wiki ? wiki.wikiId : null,
        onPublicWiki: !!wiki,
      });
    }
    if (!stats[faction]) stats[faction] = { male: 0, female: 0, wikiMale: 0, wikiFemale: 0 };
    stats[faction][gender] = enriched[faction][gender].length;
    stats[faction]["wiki" + gender[0].toUpperCase() + gender.slice(1)] = enriched[faction][gender].filter((x) => x.onPublicWiki).length;
  }

  const outDir = path.join(__dirname, "output");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "gov-faction-locker-clothes-full.json"), JSON.stringify(enriched, null, 2));

  const lines = [];
  lines.push("GTA5RP Government faction locker clothing");
  lines.push("Source catalog: dotnet/resources/NeptuneEvo/Fractions/Models/GovFactionLockerClothesData.cs");
  lines.push("Wiki note: faction uniforms are NOT tagged on https://wiki.gta5rp.com/clothes");
  lines.push("Slug formula: base36 hash of m_<component>_<drawable>_<texture> (seed 42983)");
  lines.push("");

  for (const faction of ["ARMY", "POLICE", "SHERIFF", "EMS", "FIB", "PRISON"]) {
    lines.push("=".repeat(90));
    lines.push(titles[faction] + " (" + faction + ")");
    lines.push("Total variants: male " + stats[faction].male + ", female " + stats[faction].female + ", all " + (stats[faction].male + stats[faction].female));
    lines.push("Found on public wiki: male " + stats[faction].wikiMale + ", female " + stats[faction].wikiFemale);
    lines.push("=".repeat(90));

    for (const gender of ["male", "female"]) {
      lines.push("\n[" + gender.toUpperCase() + "]");
      const byCat = {};
      for (const item of enriched[faction][gender]) {
        if (!byCat[item.componentName]) byCat[item.componentName] = [];
        byCat[item.componentName].push(item);
      }
      for (const cat of Object.keys(byCat).sort()) {
        const items = byCat[cat];
        lines.push("\n" + cat + " (component " + items[0].component + ") - " + items.length + " texture entries");
        const byDrawable = new Map();
        for (const item of items) {
          if (!byDrawable.has(item.drawable)) byDrawable.set(item.drawable, { textures: [], slugSample: item.slug, wikiName: item.wikiName, onWiki: item.onPublicWiki });
          const d = byDrawable.get(item.drawable);
          d.textures.push(item.texture);
          if (item.onPublicWiki) { d.onWiki = true; d.wikiName = item.wikiName; d.slugSample = item.slug; }
        }
        for (const [drawable, info] of [...byDrawable.entries()].sort((a, b) => a[0] - b[0])) {
          const tex = [...new Set(info.textures)].sort((a, b) => a - b);
          const wikiNote = info.onWiki ? " | wiki: " + (info.wikiName || "?") + " | slug: " + info.slugSample : " | NOT on public wiki catalog";
          lines.push("  * Drawable: " + drawable + " | Textures: " + tex.join(", ") + wikiNote);
        }
      }
    }
    lines.push("");
  }

  const report = lines.join("\n");
  fs.writeFileSync(path.join(outDir, "gov-faction-locker-clothes-full.txt"), report);

  console.log(report.slice(0, 12000));
  console.log("\nSaved:");
  console.log(" - scripts/output/gov-faction-locker-clothes-full.json");
  console.log(" - scripts/output/gov-faction-locker-clothes-full.txt");

  for (const f of Object.keys(stats)) {
    console.log(f, JSON.stringify(stats[f]));
  }
})();