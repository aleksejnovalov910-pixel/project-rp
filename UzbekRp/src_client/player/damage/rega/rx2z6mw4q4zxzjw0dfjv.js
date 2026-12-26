'use strict';

const { getShadowWeaponDamage } = require('./shadowWeaponTable');

const SPECIAL_CARBINE_HASH = mp.joaat('weapon_specialcarbine');

function getFixedWeaponDamage(weaponHash, target, isHead) {
    const shadow = getShadowWeaponDamage(weaponHash, !!isHead);
    if (shadow === -1) return 0;
    if (shadow != null) return shadow;
    return null;
}

module.exports = {
    SPECIAL_CARBINE_HASH,
    getFixedWeaponDamage
};
