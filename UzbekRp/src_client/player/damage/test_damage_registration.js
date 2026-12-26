global.mp = {
    game: {
        joaat(name) {
            let hash = 0;
            for (const byte of Buffer.from(name.toLowerCase())) {
                hash = (hash + byte) >>> 0;
                hash = (hash + (hash << 10)) >>> 0;
                hash ^= hash >>> 6;
            }
            hash = (hash + (hash << 3)) >>> 0;
            hash ^= hash >>> 11;
            return (hash + (hash << 15)) | 0;
        },
    },
};

const assert = require('node:assert/strict');
const { getBaseRegDamage, weaponIgnoresResist } = require('./customRegProfiles');

const body = 60734;
const head = 31086;
const limb = 11816;

assert.equal(getBaseRegDamage(mp.game.joaat('weapon_pistol'), head), 18, '9 mm head');
assert.equal(getBaseRegDamage(mp.game.joaat('weapon_smg'), limb, 30), 9, '5.56 falloff before limb coefficient');
assert.equal(getBaseRegDamage(mp.game.joaat('weapon_dbshotgun'), body, 50), 5, 'shotgun minimum');
assert.equal(weaponIgnoresResist(mp.game.joaat('weapon_dbshotgun')), true, 'shotgun ignores resist');

console.log('damage registration checks passed');
