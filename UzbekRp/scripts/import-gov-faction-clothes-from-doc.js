const fs = require('fs');
const path = require('path');

const DOC_URL = 'https://docs.google.com/document/d/15OmED83frIOptWwumG-lHmioMPfHu-KBvL7qIf755js/export?format=txt';
const ROOT = path.resolve(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'output', 'gov-faction-locker-clothes-full.json'), 'utf8'));
const output = path.join(ROOT, 'dotnet', 'resources', 'NeptuneEvo', 'Fractions', 'Models', 'GovFactionLockerClothesData.cs');
const factions = { FIB: 'FIB', LSSD: 'SHERIFF', LSPD: 'POLICE', ARMY: 'ARMY', SASPA: 'PRISON', EMS: 'EMS' };

const componentNames = {
    Tops: 'Tops', Undershort: 'Undershort', Legs: 'Legs', Shoes: 'Shoes', BodyArmors: 'BodyArmors',
    Decals: 'Decals', Masks: 'Masks', Hat: 'Hat', Accessories: 'Accessories', Glasses: 'Glasses',
};

function addVariant(target, item) {
    if (!componentNames[item.componentName]) return;
    const component = item.componentName;
    const key = `${component}:${item.drawable}`;
    if (!target[component]) target[component] = new Map();
    if (!target[component].has(key)) target[component].set(key, new Set());
    target[component].get(key).add(Number(item.texture) || 0);
}

function indexBySlug(gender) {
    const result = new Map();
    for (const entries of Object.values(source)) {
        for (const item of entries[gender] || []) {
            if (!item.slug || !componentNames[item.componentName]) continue;
            if (!result.has(item.slug)) result.set(item.slug, item);
        }
    }
    return result;
}

function buildSource(entries) {
    const lines = [
        'using System.Collections.Generic;',
        'using NeptuneEvo.Chars;',
        '',
        'namespace NeptuneEvo.Fractions.Models',
        '{',
        '    // Generated from the current government-uniform document.',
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
    const order = [['Tops', 11], ['Undershort', 8], ['Legs', 4], ['Shoes', 6], ['BodyArmors', 9], ['Decals', 10], ['Masks', 1], ['Hat', 0], ['Accessories', 7], ['Glasses', -1]];
    for (const [fraction, gender, data] of entries) {
        const hasVariants = Object.values(data).some((variants) => variants.size > 0);
        if (!hasVariants) {
            lines.push(`            map[(Fractions.${fraction}, ${gender === 'male' ? 'true' : 'false'})] = System.Array.Empty<CategoryDef>();`);
            continue;
        }
        lines.push(`            map[(Fractions.${fraction}, ${gender === 'male' ? 'true' : 'false'})] = new[] {`);
        for (const [component, dumpType] of order) {
            const variants = data[component];
            if (!variants || !variants.size) continue;
            lines.push(`                Cat(ClothesComponent.${component}, ${dumpType},`);
            const values = [...variants.entries()];
            values.forEach(([key, textures], index) => {
                const drawable = key.split(':')[1];
                lines.push(`                    V(${drawable}, ${[...textures].sort((a, b) => a - b).join(', ')})${index === values.length - 1 ? '),' : ','}`);
            });
        }
        lines.push('            };');
    }
    lines.push('            return map;', '        }',
        '        private static CategoryDef Cat(ClothesComponent component, int dumpType, params VariantDef[] variants) => new CategoryDef { Component = component, DumpType = dumpType, Variants = variants };',
        '        private static VariantDef V(int drawable, params int[] textures) => new VariantDef(drawable, textures);',
        '    }', '}');
    return lines.join('\n') + '\n';
}

(async () => {
    const doc = await (await fetch(DOC_URL)).text();
    const indexes = { male: indexBySlug('male'), female: indexBySlug('female') };
    const parsed = new Map();
    let faction = null;
    let gender = 'male';
    for (const raw of doc.replace(/\r/g, '').split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        if (factions[line]) { faction = factions[line]; gender = 'male'; continue; }
        if (/^женская/i.test(line)) { gender = 'female'; continue; }
        if (!faction) continue;
        const idMatch = line.match(/(?:Вариант\s*№\d+\s*)?ID\s*(\d+)\s*(?:\(\s*([\d,\s]+)\s*\))?/i);
        const key = `${faction}:${gender}`;
        if (!parsed.has(key)) parsed.set(key, {});
        const target = parsed.get(key);
        if (idMatch) {
            const textures = (idMatch[2] || '0').match(/\d+/g).map(Number);
            for (const texture of textures) addVariant(target, { componentName: 'Tops', drawable: Number(idMatch[1]), texture });
        }
        for (const slug of line.match(/[a-z0-9]{8,}/gi) || []) {
            const item = indexes[gender].get(slug);
            if (item) addVariant(target, item);
        }
    }
    const entries = [];
    for (const fraction of ['FIB', 'SHERIFF', 'POLICE', 'ARMY', 'PRISON', 'EMS']) {
        for (const gender of ['male', 'female']) entries.push([fraction, gender, parsed.get(`${fraction}:${gender}`) || {}]);
    }
    fs.writeFileSync(output, buildSource(entries), 'utf8');
    const count = entries.reduce((sum, [, , data]) => sum + Object.values(data).reduce((n, variants) => n + variants.size, 0), 0);
    console.log(`Generated ${count} variants from the document.`);
})();
