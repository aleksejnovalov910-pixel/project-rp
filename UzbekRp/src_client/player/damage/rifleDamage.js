const RIFLE_BODY_DAMAGE = 14;
const RIFLE_HEAD_DAMAGE = 21;
const RIFLE_LIMB_DAMAGE = 11;

export const rifleWeaponHashes = new Set([
    mp.game.joaat('weapon_carbinerifle'),
    mp.game.joaat('weapon_assaultrifle'),
    mp.game.joaat('weapon_compactrifle'),
    mp.game.joaat('weapon_gusenberg'),
    mp.game.joaat('weapon_specialcarbine'),
    mp.game.joaat('weapon_tacticalrifle'),
    mp.game.joaat('weapon_militaryrifle'),
]);

const rifleHeadBones = new Set([34414, 24806]);

const rifleLimbBones = new Set([
    11816, 58271, 63931, 14201, 2108, 65245,
    46078, 50201, 24589, 51826, 36864, 52301, 20781, 35502,
]);

export function isRifleWeapon(weaponHash) {
    return rifleWeaponHashes.has(weaponHash >> 0);
}

export function getRifleDamage(rageBoneId) {
    if (rifleHeadBones.has(rageBoneId)) return RIFLE_HEAD_DAMAGE;
    if (rifleLimbBones.has(rageBoneId)) return RIFLE_LIMB_DAMAGE;
    return RIFLE_BODY_DAMAGE;
}
