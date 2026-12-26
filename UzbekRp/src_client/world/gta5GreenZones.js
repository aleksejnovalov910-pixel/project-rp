const clothesZones = require('../data/greenzones/clothes-greenzones.json');
const factionZones = require('../data/greenzones/faction-greenzones.json');
const shop247Zones = require('../data/greenzones/shop247-greenzones.json');
const tattooZones = require('../data/greenzones/tattoo-greenzones.json');

const ZONE_ID_BASE = 10000;
let zoneIdCounter = ZONE_ID_BASE;

const polyHeightFromRange = (range) => {
    const r = Number(range) || 40;
    return Math.max(25, Math.min(120, r * 0.85));
};

const polyVertices = (poly) => {
    if (!Array.isArray(poly) || poly.length < 3) return null;
    const points = poly.map((p) => new mp.Vector3(Number(p.x), Number(p.y), Number(p.z)));
    if (points.length > 1) {
        const first = points[0];
        const last = points[points.length - 1];
        if (first.x === last.x && first.y === last.y && first.z === last.z) points.pop();
    }
    return points.length >= 3 ? points : null;
};

const registerZone = (zone) => {
    const vertices = polyVertices(zone.poly);
    if (!vertices) return;

    const id = zoneIdCounter++;
    const height = polyHeightFromRange(zone.range);
    const dimension = Number(zone.dimension) || 0;
    mp.polygons.addGreenZone(id, vertices, height, { dimension });
};

const registerFileZones = (file) => {
    if (!file || !Array.isArray(file.zones)) return;

    file.zones.forEach((zone) => {
        registerZone(zone);
    });
};

registerFileZones(clothesZones);
registerFileZones(shop247Zones);
registerFileZones(tattooZones);
registerFileZones(factionZones);

// 5Vito / GoPostal territory. Polygon edges are closed automatically by the
// polygon service, so the final vertex connects back to the first one.
const fiveVitoVertices = [
    new mp.Vector3(90.36, 99.68, 78.01),
    new mp.Vector3(50.11, 113.86, 78.20),
    new mp.Vector3(40.64, 126.32, 80.83),
    new mp.Vector3(55.73, 166.78, 103.81),
];
mp.polygons.addGreenZone(zoneIdCounter++, fiveVitoVertices, 40, { dimension: 0 });

const impoundCenter = { x: 491.28543, y: -58.00342, z: 78.13411 };
const impoundRadius = 55;
const impoundVertices = [];
for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    impoundVertices.push(new mp.Vector3(
        impoundCenter.x + Math.cos(angle) * impoundRadius,
        impoundCenter.y + Math.sin(angle) * impoundRadius,
        impoundCenter.z
    ));
}
mp.polygons.addGreenZone(zoneIdCounter++, impoundVertices, 30, { dimension: 0 });

const impoundCenter2 = { x: 463.67065, y: -1070.8586, z: 29.211897 };
const impoundVertices2 = [];
for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    impoundVertices2.push(new mp.Vector3(
        impoundCenter2.x + Math.cos(angle) * 40,
        impoundCenter2.y + Math.sin(angle) * 40,
        impoundCenter2.z
    ));
}
mp.polygons.addGreenZone(zoneIdCounter++, impoundVertices2, 25, { dimension: 0 });
