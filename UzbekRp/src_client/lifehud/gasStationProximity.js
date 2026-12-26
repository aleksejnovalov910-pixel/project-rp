const wiki = require('../data/greenzones/wiki-greenzones.json');

const gasZones = [];
const raw = wiki && Array.isArray(wiki.zones) ? wiki.zones : [];
for (let i = 0; i < raw.length; i++) {
    const zone = raw[i];
    if (!zone || !zone.uId || String(zone.uId).indexOf('GAS_STATION') === -1) continue;
    gasZones.push({
        x: Number(zone.x) || 0,
        y: Number(zone.y) || 0,
        range: Math.max(28, Number(zone.range) || 40),
    });
}

const dist2 = (ax, ay, bx, by) => {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
};

const isNearGasStationZone = () => {
    try {
        const pos = mp.players.local && mp.players.local.position;
        if (!pos) return false;
        for (let i = 0; i < gasZones.length; i++) {
            const zone = gasZones[i];
            if (dist2(pos.x, pos.y, zone.x, zone.y) <= zone.range * zone.range) return true;
        }
    } catch (e) {}
    return false;
};

global.isNearGasStationZone = isNearGasStationZone;
module.exports = { isNearGasStationZone };