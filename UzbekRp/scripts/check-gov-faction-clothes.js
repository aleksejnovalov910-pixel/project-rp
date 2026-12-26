const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const catalog = read('dotnet/resources/NeptuneEvo/Fractions/Models/GovFactionLockerClothesData.cs');
const menu = read('dotnet/resources/NeptuneEvo/Fractions/FactionClothesMenu.cs');
const locker = read('dotnet/resources/NeptuneEvo/Fractions/FactionLockerDimension.cs');
const client = read('src_client/lifehud/factionClothesBridge.js');

const assert = (condition, message) => {
    if (!condition) throw new Error(message);
};

const factions = ['EMS', 'FIB', 'SHERIFF', 'POLICE', 'PRISON', 'ARMY'];
for (const faction of factions) {
    assert(catalog.includes(`map[(Fractions.${faction}, true)]`), `${faction} male catalog is missing`);
    assert(catalog.includes(`map[(Fractions.${faction}, false)]`), `${faction} female catalog is missing`);
}

assert((catalog.match(/^\s*map\[/gm) || []).length === 12, 'Expected 12 faction/gender catalogs');
const categoryCount = (catalog.match(/^\s*Cat\(/gm) || []).length;
const variantCount = (catalog.match(/^\s*V\(/gm) || []).length;
assert(categoryCount >= 12, 'Every catalog must contain at least one clothing category');
assert(variantCount >= 12, 'Every catalog must contain at least one clothing variant');
const textureCount = [...catalog.matchAll(/^\s*V\(([^)]+)\)/gm)]
    .reduce((total, match) => total + match[1].split(',').length - 1, 0);
assert(textureCount >= variantCount, 'Every clothing variant must have a texture');
assert(catalog.includes('Catalog.TryGetValue((fraction, gender)'), 'Catalog lookup must include gender');
assert(menu.includes('directCatalog: true'), 'Government catalog values must use direct GTA drawables');
assert(menu.includes('new object[] { 8, name, -1, drawable, 0, texture }'), 'Undershirts must use the legacy preview payload shape');
assert(client.includes('Number.isFinite(Number(t[2]))'), 'Client direct torso preview is missing');
assert(client.includes("global.setClothesShopCameraPreset(entity, type)"), 'Locker must reuse the clothing shop camera');
assert(client.includes('hideFactionClothesMarkers()'), 'Locker entrance markers are not hidden');
assert(client.includes('restoreFactionClothesMarkers()'), 'Locker entrance markers are not restored');
assert(!client.includes('mp.peds.new('), 'Locker must preview the actual player, not an offset clone');

for (const forbidden of ['RequestPrivateDimension', 'SetEntityPosition', 'SetEntityRotation', 'Trigger.Dimension']) {
    assert(!locker.includes(forbidden), `Locker still moves players through ${forbidden}`);
}
assert(!client.includes('setCoordsNoOffset'), 'Locker client still teleports the player');

console.log(`Government faction clothes check passed: 12 catalogs, ${categoryCount} categories, ${variantCount} variants, no locker teleport.`);
