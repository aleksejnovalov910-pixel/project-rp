const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dotnet/resources/NeptuneEvo/Fractions/Models/GovFactionLockerClothesData.cs');
const DOC = path.join(__dirname, 'output/gov-doc-utf8.txt');
const WIKI_HTML = path.join(__dirname, 'output/wiki-clothes.html');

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

function parseWikiModels(html) {
  const parts = html.split('self.__next_f.push([1,');
  let raw = '';
  for (const p of parts.slice(1)) {
    const end = p.indexOf('])');
    if (end < 0) continue;
    let chunk = p.slice(0, end);
    if (chunk.startsWith('"') && chunk.endsWith('"')) chunk = chunk.slice(1, -1);
    raw += chunk;
  }
  raw = raw.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  const keyStr = '"models":[';
  const idx = raw.indexOf(keyStr);
  if (idx < 0) throw new Error('models array not found in wiki html');
  const start = raw.indexOf('[', idx);
  let depth = 0;
  for (let n = start; n < raw.length; n++) {
    if (raw[n] === '[') depth++;
    else if (raw[n] === ']') {
      depth--;
      if (depth === 0) return JSON.parse(raw.slice(start, n + 1));
    }
  }
  throw new Error('failed to parse models JSON');
}

const COMP_MAP = {
  11: { name: 'Tops', dump: 11 },
  8: { name: 'Undershort', dump: 8 },
  4: { name: 'Legs', dump: 4 },
  6: { name: 'Shoes', dump: 6 },
  3: { name: 'Torsos', dump: 3 },
  9: { name: 'BodyArmors', dump: 9 },
  10: { name: 'Decals', dump: 10 },
  1: { name: 'Masks', dump: 1 },
  7: { name: 'Accessories', dump: 7 },
  p0: { name: 'Hat', dump: 0 },
  p1: { name: 'Glasses', dump: -1 },
  p6: { name: 'Watches', dump: 6 },
};

function buildSlugIndex(models) {
  const byGender = { male: new Map(), female: new Map() };
  for (const model of models) {
    const gender = model.gender === 'female' ? 'female' : 'male';
    const comp = String(model.componentId);
    const mapped = COMP_MAP[comp];
    if (!mapped) continue;
    for (const v of model.variants || []) {
      const base = String(v.id || '').replace(/\.[a-z0-9]+$/i, '');
      if (!base) continue;
      const s = slug(base);
      const tex = Number((base.match(/_(\d+)$/) || [])[1] || 0);
      if (!byGender[gender].has(s)) {
        byGender[gender].set(s, {
          componentName: mapped.name,
          dumpType: mapped.dump,
          drawable: Number(model.modelId),
          texture: tex,
          name: model.name || '',
        });
      }
    }
  }
  return byGender;
}

const FACTIONS = {
  FIB: 'FIB',
  LSSD: 'SHERIFF',
  LSPD: 'POLICE',
  ARMY: 'ARMY',
  SASPA: 'PRISON',
  EMS: 'EMS',
};

const NAME_HINTS = [
  [/перчат|gloves|toros|торс|рукав/i, 'Torsos'],
  [/очки|glasses/i, 'Glasses'],
  [/маск|mask/i, 'Masks'],
  [/шлем|кепк|шапк|шляп|бандан|hat|голов/i, 'Hat'],
  [/брон|armor|жилет/i, 'BodyArmors'],
  [/декал|нашив|шеврон|decal/i, 'Decals'],
  [/майк|футболк|undershirt|под низ|водолазк.*под/i, 'Undershort'],
  [/поло|водолаз|свитер|рубаш|кофт|куртк|пиджак|жакет|жилетк|верх|top|накид|толстов/i, 'Tops'],
  [/джинс|брюк|штаны|бридж|хаки|слакс|карго|шорт|низ|leg/i, 'Legs'],
  [/берц|оксфорд|ботинк|кросс|туфл|кеды|обув|shoe/i, 'Shoes'],
  [/час|watch/i, 'Watches'],
  [/браслет|цепоч|галстук|access/i, 'Accessories'],
];

function guessComponent(name) {
  for (const [re, comp] of NAME_HINTS) if (re.test(name || '')) return comp;
  return null;
}

function addVariant(bucket, componentName, drawable, textures) {
  if (!componentName || !Number.isFinite(drawable)) return;
  if (!bucket[componentName]) bucket[componentName] = new Map();
  const key = String(drawable);
  if (!bucket[componentName].has(key)) bucket[componentName].set(key, new Set());
  const set = bucket[componentName].get(key);
  for (const t of textures.length ? textures : [0]) set.add(Number(t) || 0);
}

function parseDoc(doc, slugIndex) {
  const parsed = new Map();
  let faction = null;
  let gender = 'male';
  let lastName = '';
  let lastComponent = 'Tops';
  const unresolved = new Set();

  const ensure = () => {
    if (!faction) return null;
    const key = `${faction}:${gender}`;
    if (!parsed.has(key)) parsed.set(key, {});
    return parsed.get(key);
  };

  for (const raw of doc.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;

    if (/^женская/i.test(line)) {
      gender = 'female';
      lastName = '';
      lastComponent = 'Tops';
      continue;
    }

    const factionHit = Object.keys(FACTIONS).find((k) => new RegExp(`^${k}\\b`, 'i').test(line));
    if (factionHit && (line === factionHit || /^[A-Z]+(\s|$)/.test(line))) {
      // "женская FIB" already handled; bare FIB/LSSD/...
      if (!/^женская/i.test(line)) {
        faction = FACTIONS[factionHit];
        gender = 'male';
        lastName = '';
        lastComponent = 'Tops';
      } else {
        faction = FACTIONS[factionHit] || faction;
        gender = 'female';
      }
      continue;
    }

    // "женская FIB" style
    const femFaction = line.match(/^женская\s+(FIB|LSSD|LSPD|ARMY|SASPA|EMS)/i);
    if (femFaction) {
      faction = FACTIONS[femFaction[1].toUpperCase()];
      gender = 'female';
      lastName = '';
      lastComponent = 'Tops';
      continue;
    }

    const bucket = ensure();
    if (!bucket) continue;

    // skip pure section headers
    if (/^(голова|верх|низ|ботинки|перчатки|часы)$/i.test(line)) {
      const map = { голова: 'Hat', верх: 'Tops', низ: 'Legs', ботинки: 'Shoes', перчатки: 'Torsos', часы: 'Accessories' };
      lastComponent = map[line.toLowerCase()] || lastComponent;
      continue;
    }

    const idMatch = line.match(/(?:Вариант\s*№?\s*\d+\s*)?ID\s*(\d+)\s*(?:[^(]*)?(?:\(([^)]*)\))?/i);
    const drawableMatch = line.match(/^Drawable:\s*(\d+)/i);

    if (idMatch) {
      const drawable = Number(idMatch[1]);
      const textures = (idMatch[2] || '0').match(/\d+/g)?.map(Number) || [0];
      // "Вариант ID" in this doc are tops/undershirts; default Tops, override by nearby name
      const comp = guessComponent(line) || guessComponent(lastName) || 'Tops';
      addVariant(bucket, comp, drawable, textures);
      lastComponent = comp;
      continue;
    }

    if (drawableMatch) {
      const drawable = Number(drawableMatch[1]);
      const comp = guessComponent(lastName) || lastComponent || 'Tops';
      addVariant(bucket, comp, drawable, [0]);
      continue;
    }

    // slugs on their own line
    if (/^[a-z0-9]{8,}$/i.test(line) && line.toLowerCase() !== 'drawable') {
      const s = line.toLowerCase();
      const item = resolveSlug(slugIndex, gender, s);
      if (item) {
        addVariant(bucket, item.componentName, item.drawable, [item.texture]);
        lastComponent = item.componentName;
        if (item.name) lastName = item.name;
      } else {
        unresolved.add(`${gender}:${s}`);
      }
      continue;
    }

    // clothing name line (may contain trailing slugs)
    const slugParts = line.match(/[a-z0-9]{8,}/gi) || [];
    const namePart = line.replace(/[a-z0-9]{8,}/gi, '').trim();
    if (namePart && !/^\\+$/.test(namePart)) {
      lastName = namePart;
      const guessed = guessComponent(namePart);
      if (guessed) lastComponent = guessed;
    }
    for (const part of slugParts) {
      const s = part.toLowerCase();
      if (s === 'drawable') continue;
      const item = resolveSlug(slugIndex, gender, s);
      if (item) {
        addVariant(bucket, item.componentName, item.drawable, [item.texture]);
        lastComponent = item.componentName;
      } else unresolved.add(`${gender}:${s}`);
    }
  }

  return { parsed, unresolved };
}

function resolveSlug(slugIndex, gender, s) {
  return (
    slugIndex[gender].get(s) ||
    slugIndex.male.get(s) ||
    slugIndex.female.get(s) ||
    // doc typo: niedh1e51 -> eniedh1e51
    slugIndex[gender].get('e' + s) ||
    slugIndex.male.get('e' + s) ||
    slugIndex.female.get('e' + s) ||
    null
  );
}

function emitCsharp(parsed) {
  const order = [
    ['Tops', 11], ['Undershort', 8], ['Legs', 4], ['Shoes', 6], ['Torsos', 3],
    ['BodyArmors', 9], ['Decals', 10], ['Masks', 1], ['Hat', 0], ['Accessories', 7], ['Glasses', -1], ['Watches', 6],
  ];
  const lines = [
    'using System.Collections.Generic;',
    'using NeptuneEvo.Chars;',
    '',
    'namespace NeptuneEvo.Fractions.Models',
    '{',
    '    // Generated from https://docs.google.com/document/d/15OmED83frIOptWwumG-lHmioMPfHu-KBvL7qIf755js/',
    '    public static class GovFactionLockerClothesData',
    '    {',
    '        public class VariantDef',
    '        {',
    '            public int Drawable;',
    '            public int[] Textures;',
    '            public VariantDef(int drawable, params int[] textures)',
    '            {',
    '                Drawable = drawable;',
    '                Textures = textures != null && textures.Length > 0 ? textures : new[] { 0 };',
    '            }',
    '        }',
    '',
    '        public class CategoryDef',
    '        {',
    '            public ClothesComponent Component;',
    '            public int DumpType;',
    '            public VariantDef[] Variants;',
    '        }',
    '',
    '        private static readonly Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]> Catalog = BuildCatalog();',
    '',
    '        public static bool TryGetCategories(Fractions fraction, bool gender, out CategoryDef[] categories)',
    '        {',
    '            categories = null;',
    '            if (!Catalog.TryGetValue((fraction, gender), out var cats) || cats == null || cats.Length == 0)',
    '                return false;',
    '            categories = cats;',
    '            return true;',
    '        }',
    '',
    '        private static Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]> BuildCatalog()',
    '        {',
    '            var map = new Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]>();',
    '',
  ];

  let variantCount = 0;
  let categoryCount = 0;
  for (const fraction of ['FIB', 'SHERIFF', 'POLICE', 'ARMY', 'PRISON', 'EMS']) {
    for (const gender of ['male', 'female']) {
      const data = parsed.get(`${fraction}:${gender}`) || {};
      const cats = order.filter(([c]) => data[c] && data[c].size);
      lines.push(`            map[(Fractions.${fraction}, ${gender === 'male' ? 'true' : 'false'})] = new[]`);
      lines.push('            {');
      if (!cats.length) {
        // keep empty array valid
        lines[lines.length - 2] = `            map[(Fractions.${fraction}, ${gender === 'male' ? 'true' : 'false'})] = new CategoryDef[]`;
        lines.push('            };');
        lines.push('');
        continue;
      }
      for (const [component, dumpType] of cats) {
        const variants = [...data[component].entries()]
          .map(([drawable, textures]) => [Number(drawable), [...textures].sort((a, b) => a - b)])
          .sort((a, b) => a[0] - b[0]);
        categoryCount++;
        lines.push(`                Cat(ClothesComponent.${component}, ${dumpType},`);
        variants.forEach(([drawable, textures], index) => {
          variantCount++;
          const ending = index === variants.length - 1 ? '),' : ',';
          lines.push(`                    V(${drawable}, ${textures.join(', ')})${ending}`);
        });
      }
      lines.push('            };');
      lines.push('');
    }
  }

  lines.push(
    '            return map;',
    '        }',
    '',
    '        private static CategoryDef Cat(ClothesComponent component, int dumpType, params VariantDef[] variants) =>',
    '            new CategoryDef { Component = component, DumpType = dumpType, Variants = variants };',
    '',
    '        private static VariantDef V(int drawable, params int[] textures) => new VariantDef(drawable, textures);',
    '    }',
    '}',
    ''
  );

  return { source: lines.join('\n'), variantCount, categoryCount };
}

const html = fs.readFileSync(WIKI_HTML, 'utf8');
const models = parseWikiModels(html);
const slugIndex = buildSlugIndex(models);
console.log(`wiki models=${models.length} maleSlugs=${slugIndex.male.size} femaleSlugs=${slugIndex.female.size}`);

const doc = fs.readFileSync(DOC, 'utf8');
const { parsed, unresolved } = parseDoc(doc, slugIndex);
const { source, variantCount, categoryCount } = emitCsharp(parsed);
fs.writeFileSync(OUT, source, 'utf8');

const report = [];
for (const fraction of ['FIB', 'SHERIFF', 'POLICE', 'ARMY', 'PRISON', 'EMS']) {
  for (const gender of ['male', 'female']) {
    const data = parsed.get(`${fraction}:${gender}`) || {};
    const n = Object.values(data).reduce((sum, m) => sum + m.size, 0);
    report.push(`${fraction}/${gender}=${n}`);
  }
}
fs.writeFileSync(path.join(__dirname, 'output/gov-doc-unresolved-slugs.txt'), [...unresolved].sort().join('\n') + '\n', 'utf8');
console.log(report.join(' '));
console.log(`Wrote ${variantCount} variants in ${categoryCount} categories`);
console.log(`Unresolved slugs: ${unresolved.size}`);
