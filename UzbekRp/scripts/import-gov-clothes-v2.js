const fs = require('fs');
const path = require('path');

const HTML_FILE = path.join(__dirname, 'output', 'gov-doc-export.html');
const JSON_INDEX = path.join(__dirname, 'output', 'gov-faction-locker-clothes-full.json');
const OUTPUT_CS = path.join(__dirname, '..', 'dotnet', 'resources', 'NeptuneEvo', 'Fractions', 'Models', 'GovFactionLockerClothesData.cs');

const source = JSON.parse(fs.readFileSync(JSON_INDEX, 'utf8'));
const html = fs.readFileSync(HTML_FILE, 'utf8');

const FACTIONS = { 'FIB': 'FIB', 'LSSD': 'SHERIFF', 'LSPD': 'POLICE', 'ARMY': 'ARMY', 'SASPA': 'PRISON', 'EMS': 'EMS' };

const DEFAULT_COLUMN_MAP = [
    { name: 'Hat', dumpType: 0 },
    { name: 'Tops', dumpType: 11 },
    { name: 'Legs', dumpType: 4 },
    { name: 'Shoes', dumpType: 6 },
    { name: 'Torsos', dumpType: 3 },
    { name: 'Watches', dumpType: -6 },
    { name: 'Masks', dumpType: 1 },
];

const HEADER_MAP = {
    'голова': { name: 'Hat', dumpType: 0 },
    'верх': { name: 'Tops', dumpType: 11 },
    'низ': { name: 'Legs', dumpType: 4 },
    'ботинки': { name: 'Shoes', dumpType: 6 },
    'перчатки': { name: 'Torsos', dumpType: 3 },
    'часы': { name: 'Watches', dumpType: -6 },
    'маска': { name: 'Masks', dumpType: 1 },
};

function buildColumnMap(headerRow) {
    if (!headerRow || headerRow.length === 0) return DEFAULT_COLUMN_MAP;
    const map = [];
    for (const cell of headerRow) {
        const lower = (cell || '').toLowerCase().trim();
        let found = null;
        for (const key of Object.keys(HEADER_MAP)) {
            if (lower.includes(key)) { found = HEADER_MAP[key]; break; }
        }
        map.push(found || { name: 'Unknown', dumpType: -1 });
    }
    return map;
}

function indexBySlug(gender) {
    const result = new Map();
    for (const entries of Object.values(source)) {
        for (const item of entries[gender] || []) {
            if (!item.slug) continue;
            if (!result.has(item.slug)) result.set(item.slug, item);
        }
    }
    return result;
}
const slugIndex = { male: indexBySlug('male'), female: indexBySlug('female') };

function decodeEntities(text) {
    return text.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10))).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]+>/g, '').trim();
}

function extractSlugs(text, gender) {
    const rawMatches = text.match(/[a-z0-9]{8,}/gi) || [];
    const result = [];
    const knownSlugs = slugIndex[gender];
    for (const raw of rawMatches) {
        // Try to match known slugs by progressively shorter prefixes
        let pos = 0;
        while (pos < raw.length) {
            let found = false;
            // Try prefixes from longest to shortest (slugs are typically 8-14 chars)
            for (let len = Math.min(14, raw.length - pos); len >= 8; len--) {
                const candidate = raw.substring(pos, pos + len).toLowerCase();
                if (knownSlugs.has(candidate)) {
                    result.push(candidate);
                    pos += len;
                    found = true;
                    break;
                }
            }
            if (!found) {
                // No slug found at this position, skip to next possible start
                pos++;
            }
        }
    }
    return result;
}

function extractIds(text) {
    const results = [];
    const idRegex = /ID\s*(\d+)/gi;
    let m;
    while ((m = idRegex.exec(text)) !== null) {
        const drawable = parseInt(m[1], 10);
        const afterId = text.substring(m.index, m.index + 200);
        const texMatch = afterId.match(/\(\s*([\d,\s]+)\s*\)/);
        let textures = [0];
        if (texMatch) { const nums = texMatch[1].match(/\d+/g); if (nums && nums.length > 0) textures = nums.map(Number); }
        results.push({ drawable, textures });
    }
    return results;
}

function extractDrawables(text) {
    const results = [];
    const regex = /Drawable:\s*(\d+)/gi;
    let m;
    while ((m = regex.exec(text)) !== null) results.push({ drawable: parseInt(m[1], 10), textures: [0] });
    return results;
}

function parseTables(html) {
    const tables = [];
    const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
    let tm;
    while ((tm = tableRegex.exec(html)) !== null) {
        const tableHtml = tm[1];
        const rows = [];
        const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
        let rm;
        while ((rm = rowRegex.exec(tableHtml)) !== null) {
            const rowHtml = rm[1];
            const cells = [];
            const cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
            let cm;
            while ((cm = cellRegex.exec(rowHtml)) !== null) cells.push(decodeEntities(cm[1]));
            rows.push(cells);
        }
        tables.push(rows);
    }
    return tables;
}

function findContext(html, tableIndex, tablePositions) {
    const startPos = tableIndex === 0 ? 0 : (html.indexOf('</table>', tablePositions[tableIndex - 1]) + 8);
    const endPos = tablePositions[tableIndex];
    const between = decodeEntities(html.substring(startPos, endPos));
    let faction = null, gender = null;
    for (const line of between.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        for (const key of Object.keys(FACTIONS)) {
            if (trimmed.includes(key)) { faction = FACTIONS[key]; gender = 'male'; }
        }
        if (/женская/i.test(trimmed)) gender = 'female';
    }
    return { faction, gender };
}

const tables = parseTables(html);
const tablePositions = [];
{ const tRegex = /<table[^>]*>/gi; let m; while ((m = tRegex.exec(html)) !== null) tablePositions.push(m.index); }

const catalog = new Map();
let lastFaction = 'FIB', lastGender = 'male';
const lastColumnMapByKey = {};

for (let ti = 0; ti < tables.length; ti++) {
    const rows = tables[ti];
    let ctx = findContext(html, ti, tablePositions);
    if (ctx.faction) { lastFaction = ctx.faction; lastGender = ctx.gender || 'male'; }
    else { ctx.faction = lastFaction; ctx.gender = lastGender; }
    if (rows.length < 1) continue;

    // Strict header detection: first cell must be exactly "Голова"
    const row0First = ((rows[0] || [])[0] || '').toLowerCase().trim();
    const isHeader = row0First === '\u0433\u043e\u043b\u043e\u0432\u0430'; // "голова"
    const startRow = isHeader ? 1 : 0;

    let columnMap;
    if (isHeader) {
        columnMap = buildColumnMap(rows[0]);
        lastColumnMapByKey[ctx.faction + ':' + ctx.gender] = columnMap;
    } else {
        columnMap = lastColumnMapByKey[ctx.faction + ':' + ctx.gender] || DEFAULT_COLUMN_MAP;
    }

    const key = ctx.faction + ':' + ctx.gender;
    if (!catalog.has(key)) catalog.set(key, {});
    const numCols = Math.min((rows[startRow] || rows[0] || []).length, columnMap.length);

    if (process.env.DEBUG) console.log('Table ' + ti + ': ' + key + ' rows=' + rows.length + ' cols=' + numCols + ' isHeader=' + isHeader + ' startRow=' + startRow);

    for (let ri = startRow; ri < rows.length; ri++) {
        const cells = rows[ri];
        for (let ci = 0; ci < Math.min(cells.length, numCols); ci++) {
            const cellText = cells[ci];
            if (!cellText) continue;
            const colDef = columnMap[ci];
            if (!colDef || colDef.name === 'Unknown') continue;
            const componentName = colDef.name;
            if (!catalog.get(key)[componentName]) catalog.get(key)[componentName] = new Map();
            const compMap = catalog.get(key)[componentName];
            for (const slug of extractSlugs(cellText, ctx.gender)) {
                const item = slugIndex[ctx.gender].get(slug);
                if (item) {
                    if (!catalog.get(key)[componentName]) catalog.get(key)[componentName] = new Map();
                    const itemMap = catalog.get(key)[componentName];
                    const dKey = componentName + ':' + item.drawable;
                    if (!itemMap.has(dKey)) itemMap.set(dKey, new Set());
                    itemMap.get(dKey).add(Number(item.texture) || 0);
                }
            }
            for (const idEntry of extractIds(cellText)) {
                const dKey = componentName + ':' + idEntry.drawable;
                if (!compMap.has(dKey)) compMap.set(dKey, new Set());
                idEntry.textures.forEach(t => compMap.get(dKey).add(t));
            }
            for (const dEntry of extractDrawables(cellText)) {
                const dKey = componentName + ':' + dEntry.drawable;
                if (!compMap.has(dKey)) compMap.set(dKey, new Set());
                dEntry.textures.forEach(t => compMap.get(dKey).add(t));
            }
        }
    }
}

const order = [['Tops', 11], ['Undershort', 8], ['Legs', 4], ['Shoes', 6], ['Torsos', 3], ['Masks', 1], ['Hat', 0], ['Watches', -6]];
const lines = [
    'using System.Collections.Generic;',
    'using NeptuneEvo.Chars;',
    '',
    'namespace NeptuneEvo.Fractions.Models',
    '{',
    '    // Generated from Google Doc gov-faction-locker-clothes',
    '    public static class GovFactionLockerClothesData',
    '    {',
    '        public class VariantDef { public int Drawable; public int[] Textures; public VariantDef(int drawable, params int[] textures) { Drawable = drawable; Textures = textures?.Length > 0 ? textures : new[] { 0 }; } }',
    '        public class CategoryDef { public ClothesComponent Component; public int DumpType; public VariantDef[] Variants; }',
    '        private static readonly Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]> Catalog = BuildCatalog();',
    '        public static bool TryGetCategories(Fractions fraction, bool gender, out CategoryDef[] categories) => Catalog.TryGetValue((fraction, gender), out categories) && categories?.Length > 0;',
    '        private static Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]> BuildCatalog()',
    '        {',
    '            var map = new Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]>();',
];

let totalVariants = 0;
for (const fraction of ['FIB', 'SHERIFF', 'POLICE', 'ARMY', 'PRISON', 'EMS']) {
    for (const gender of ['male', 'female']) {
        const key = fraction + ':' + gender;
        const data = catalog.get(key) || {};
        const hasVariants = Object.values(data).some(m => m && m.size > 0);
        if (!hasVariants) { lines.push('            map[(Fractions.' + fraction + ', ' + (gender === 'male' ? 'true' : 'false') + ')] = System.Array.Empty<CategoryDef>();'); continue; }
        lines.push('            map[(Fractions.' + fraction + ', ' + (gender === 'male' ? 'true' : 'false') + ')] = new[] {');
        for (const [component, dumpType] of order) {
            const variants = data[component];
            if (!variants || !variants.size) continue;
            lines.push('                Cat(ClothesComponent.' + component + ', ' + dumpType + ',');
            const values = [...variants.entries()];
            values.forEach(([key2, textures], index) => {
                const drawable = key2.split(':')[1];
                const sortedTextures = [...textures].sort((a, b) => a - b);
                totalVariants++;
                lines.push('                    V(' + drawable + ', ' + sortedTextures.join(', ') + ')' + (index === values.length - 1 ? '),' : ','));
            });
        }
        lines.push('            };');
    }
}
lines.push('            return map;', '        }', '        private static CategoryDef Cat(ClothesComponent component, int dumpType, params VariantDef[] variants) => new CategoryDef { Component = component, DumpType = dumpType, Variants = variants };', '        private static VariantDef V(int drawable, params int[] textures) => new VariantDef(drawable, textures);', '    }', '}');
fs.writeFileSync(OUTPUT_CS, lines.join('\n') + '\n', 'utf8');
console.log('Generated ' + totalVariants + ' variants for ' + catalog.size + ' faction/gender combos.');