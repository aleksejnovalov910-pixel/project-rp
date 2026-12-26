'use strict';

// Регистрация урона из дампа `рега` + таблицы 9mm / 5.56 / 7.62 / 11.43 / 12mm / .50

function normWeaponHash(weapon) {
    const n = Number(weapon);
    // ponytail: signed >>0 как в Life5RP damage pipeline (не >>>0)
    return Number.isFinite(n) ? (n >> 0) : 0;
}

function joaat(name) {
    return normWeaponHash(mp.game.joaat(name));
}

/** @typedef {{ base: number, headMult: number, limbMult: number, falloffStart?: number, falloffPerMeter?: number, minDamage?: number, ignoreResist?: boolean }} RegCfg */

const PISTOL_9_12 = { base: 12, headMult: 1.5, limbMult: 0.75 };
const PISTOL_9_16 = { base: 16, headMult: 1.5, limbMult: 0.75 };
const SMALL_ARMS_556 = { base: 14, headMult: 1.5, limbMult: 0.75, falloffStart: 10, falloffPerMeter: 0.1, minDamage: 10 };
const MICRO_SMG_556 = { base: 14, headMult: 1.5, limbMult: 0.75, falloffStart: 10, falloffPerMeter: 0.2, minDamage: 10 };
const RIFLE_762 = { base: 14, headMult: 1.5, limbMult: 0.75 };
const REVOLVER_1143 = { base: 45, headMult: 2, limbMult: 0.75 };
const COLT_1143 = { base: 20, headMult: 2, limbMult: 0.75 };
const SHOTGUN_45 = { base: 45, headMult: 1, limbMult: 0.75, falloffStart: 0, falloffPerMeter: 1, minDamage: 5, ignoreResist: true };
const SHOTGUN_40 = { base: 40, headMult: 1, limbMult: 0.75, falloffStart: 0, falloffPerMeter: 1, minDamage: 5, ignoreResist: true };
const SHOTGUN_35 = { base: 35, headMult: 1, limbMult: 0.75, falloffStart: 0, falloffPerMeter: 1, minDamage: 5, ignoreResist: true };
const MUSKET_HUNT = { base: 30, headMult: 1.5, limbMult: 0.75, ignoreResist: true };
const SNIPER_50 = { base: 50, headMult: 2, limbMult: 1 };

/** @type {Record<number, RegCfg>} */
const customRegProfiles = {};

function reg(name, cfg) {
    customRegProfiles[joaat(name)] = cfg;
}

// 9 мм
['weapon_pistol', 'weapon_vintagepistol', 'weapon_snspistol'].forEach((n) => reg(n, PISTOL_9_12));
['weapon_heavypistol', 'weapon_pistol_mk2', 'weapon_combatpistol'].forEach((n) => reg(n, PISTOL_9_16));

// 5.56 мм — падение с 10 м
[
    'weapon_machinepistol',
    'weapon_advancedrifle',
    'weapon_minismg',
    'weapon_smg_mk2',
    'weapon_assaultsmg',
    'weapon_smg',
    'weapon_appistol',
    'weapon_tacticalsmg',
    'weapon_tacticalrifle',
].forEach((n) => reg(n, SMALL_ARMS_556));
reg('weapon_microsmg', MICRO_SMG_556);

// 7.62 мм
[
    'weapon_carbinerifle',
    'weapon_assaultrifle',
    'weapon_compactrifle',
    'weapon_gusenberg',
    'weapon_specialcarbine',
    'weapon_militaryrifle',
    'weapon_battlerifle',
].forEach((n) => reg(n, RIFLE_762));
customRegProfiles[normWeaponHash(-621661739)] = RIFLE_762; // Combat Rifle alias
customRegProfiles[2636060646 >> 0] = RIFLE_762;
customRegProfiles[1415744902 >> 0] = RIFLE_762;
customRegProfiles[1924557585 >> 0] = RIFLE_762;
customRegProfiles[3673305557 >> 0] = RIFLE_762;
customRegProfiles[3520460075 >> 0] = SMALL_ARMS_556;
customRegProfiles[951184880 >> 0] = SMALL_ARMS_556;

// 11.43 мм
reg('weapon_revolver', REVOLVER_1143);
reg('weapon_pistol50', COLT_1143);

// 12 мм
['weapon_pumpshotgun', 'weapon_sawnoffshotgun', 'weapon_pumpshotgun_mk2'].forEach((n) => reg(n, SHOTGUN_45));
reg('weapon_dbshotgun', SHOTGUN_40);
['weapon_heavyshotgun', 'weapon_bullpupshotgun', 'weapon_assaultshotgun', 'weapon_combatshotgun'].forEach((n) => reg(n, SHOTGUN_35));
reg('weapon_musket', MUSKET_HUNT);

// .50
reg('weapon_sniperrifle', SNIPER_50);

const HEAD_BONES = new Set([34414, 24806, 31086, 39317, 12844]);
const LIMB_BONES = new Set([
    11816, 58271, 63931, 14201, 2108, 65245,
    46078, 50201, 24589, 51826, 36864, 52301, 20781, 35502,
]);

function getRegProfile(weapon) {
    return customRegProfiles[normWeaponHash(weapon)] || null;
}

function getZoneMult(cfg, rageBoneId) {
    if (HEAD_BONES.has(rageBoneId)) return cfg.headMult;
    if (LIMB_BONES.has(rageBoneId)) return cfg.limbMult;
    return 1;
}

function applyFalloff(damage, cfg, distanceMeters) {
    const falloffDistance = Number(distanceMeters) - (cfg.falloffStart || 0);
    if (!cfg.falloffPerMeter || falloffDistance <= 0) return damage;
    const reduced = damage - Math.floor(falloffDistance * cfg.falloffPerMeter);
    const minDamage = cfg.minDamage != null ? cfg.minDamage : 1;
    return Math.max(minDamage, reduced);
}

function getBaseRegDamage(weapon, rageBoneId, distanceMeters = 0) {
    const cfg = getRegProfile(weapon);
    if (!cfg) return null;
    return Math.round(applyFalloff(cfg.base, cfg, distanceMeters) * getZoneMult(cfg, rageBoneId));
}

function weaponIgnoresResist(weapon) {
    const cfg = getRegProfile(weapon);
    return !!(cfg && cfg.ignoreResist);
}

export {
    customRegProfiles,
    getRegProfile,
    getBaseRegDamage,
    weaponIgnoresResist,
    normWeaponHash,
    HEAD_BONES,
    LIMB_BONES,
};
