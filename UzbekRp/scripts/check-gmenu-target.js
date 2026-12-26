// Self-check for getGMenuAimTarget fallbacks (G menu): seated -> own vehicle,
// on foot without a crosshair hit -> nearest vehicle within 3m.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'src_client', 'player', 'render.js'), 'utf8');

const slice = (startMarker, endMarker) => {
    const from = src.indexOf(startMarker);
    const to = src.indexOf(endMarker, from);
    assert.ok(from !== -1 && to !== -1, `not found in render.js: ${startMarker}`);
    return src.slice(from, to);
};

const code =
    slice('const getNearestVehicle =', '/** Crosshair target for G') +
    slice('const getGMenuAimTarget =', '\nglobal.clearScript');

const makeVehicle = (name, x) => ({
    name,
    type: 'vehicle',
    position: { x, y: 0, z: 0 },
    doesExist: () => true,
    getVariable: () => null,
});

function run({ ownVehicle, streamed, aimed }) {
    const global = {
        localplayer: { vehicle: ownVehicle, hasClearLosTo: () => true },
        RAYCASTING_FLAGS: { vehicles: 1, players: 2, players2: 4, objects: 8 },
        GetGender: () => 0,
    };
    const mp = {
        players: { local: { position: { x: 0, y: 0, z: 0 } } },
        vehicles: {
            exists: (v) => !!v,
            forEachInStreamRange: (fn) => streamed.forEach(fn),
        },
        game: { system: { vdist: (x1, y1, z1, x2) => Math.abs(x2 - x1) } },
        events: { callRemote: () => {} },
    };
    const getLookingAtEntity = () => aimed;
    const getNearestLookingObject = () => null;

    return new Function(
        'global', 'mp', 'getLookingAtEntity', 'getNearestLookingObject',
        `${code}\nreturn getGMenuAimTarget();`,
    )(global, mp, getLookingAtEntity, getNearestLookingObject);
}

const own = makeVehicle('own', 0);
const near = makeVehicle('near', 2);
const far = makeVehicle('far', 5);

assert.strictEqual(run({ ownVehicle: own, streamed: [own], aimed: null }), own, 'seated: own vehicle');
assert.strictEqual(run({ ownVehicle: null, streamed: [near, far], aimed: null }), near, 'on foot: nearest car');
assert.strictEqual(run({ ownVehicle: null, streamed: [far], aimed: null }), null, 'on foot: car out of reach');
assert.strictEqual(run({ ownVehicle: null, streamed: [near], aimed: far }), far, 'crosshair wins over proximity');

console.log('check-gmenu-target: OK');
