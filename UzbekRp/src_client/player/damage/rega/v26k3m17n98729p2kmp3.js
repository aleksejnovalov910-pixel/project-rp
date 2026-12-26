'use strict';

let alcoholResistActive = false;
mp.events.add('setAlcoholResistStatus', (state) => { alcoholResistActive = !!state; });
let spankResistActive = false;
mp.events.add('setSpankResistStatus', (state) => { spankResistActive = !!state; });

function normWeaponHash(weapon) {
    const n = Number(weapon);
    return Number.isFinite(n) ? (n >>> 0) : 0;
}

const ignoreWeapons = {
    [normWeaponHash(mp.game.joaat('weapon_stungun'))]: true
};

const CONSUMABLE_RESIST = {
    none: { mult: 1 },
    alcohol: { mult: 0.6 },
    spank: { mult: 0.8 },
    both: { mult: 0.48 }
};

function resistStateKey(hasAlcohol, hasSpank) {
    if (hasAlcohol && hasSpank) return 'both';
    if (hasAlcohol) return 'alcohol';
    if (hasSpank) return 'spank';
    return 'none';
}

function applyConsumableResistToDamage(damage, hasAlcohol, hasSpank) {
    const mult = CONSUMABLE_RESIST[resistStateKey(hasAlcohol, hasSpank)].mult;
    return Math.max(1, Math.round(Number(damage) * mult));
}

function isHeadShotBone(boneIndex) {
    const bone = Number(boneIndex);
    return bone === 20 || bone === 16 || bone === 18;
}

function wikiBodyHead(body, head) {
    return { none: { body, head } };
}

const customRegProfilesRaw = {
    [mp.game.joaat('weapon_heavysniper')]: wikiBodyHead(101, 151),
    [mp.game.joaat('weapon_heavysniper_mk2')]: wikiBodyHead(151, 226),
    [mp.game.joaat('weapon_marksmanrifle')]: wikiBodyHead(32, 48),
    [mp.game.joaat('weapon_precisionrifle')]: wikiBodyHead(101, 151),
    [mp.game.joaat('weapon_gadgetpistol')]: wikiBodyHead(65, 98),
    [mp.game.joaat('weapon_navyrevolver')]: wikiBodyHead(56, 84),
    [mp.game.joaat('weapon_combatmg')]: wikiBodyHead(17, 23),
    [mp.game.joaat('weapon_combatmg_mk2')]: wikiBodyHead(17, 26),
    [mp.game.joaat('weapon_revolver_mk2')]: wikiBodyHead(65, 98),
    [mp.game.joaat('weapon_combatpdw')]: wikiBodyHead(11, 17),
    [mp.game.joaat('weapon_advancedrifle')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_pistol')]: wikiBodyHead(12, 18),
    [mp.game.joaat('weapon_pistol_mk2')]: wikiBodyHead(16, 24),
    [mp.game.joaat('weapon_combatpistol')]: wikiBodyHead(16, 24),
    [mp.game.joaat('weapon_appistol')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_heavypistol')]: wikiBodyHead(16, 24),
    [mp.game.joaat('weapon_vintagepistol')]: wikiBodyHead(12, 18),
    [mp.game.joaat('weapon_revolver')]: wikiBodyHead(45, 90),
    [mp.game.joaat('weapon_pistol50')]: wikiBodyHead(20, 40),
    [mp.game.joaat('weapon_machinepistol')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_minismg')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_microsmg')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_smg')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_smg_mk2')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_assaultsmg')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_assaultrifle')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_carbinerifle')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_carbinerifle_mk2')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_compactrifle')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_gusenberg')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_specialcarbine')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_specialcarbine_mk2')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_militaryrifle')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_pumpshotgun')]: wikiBodyHead(45, 45),
    [mp.game.joaat('weapon_pumpshotgun_mk2')]: wikiBodyHead(45, 45),
    [mp.game.joaat('weapon_sawnoffshotgun')]: wikiBodyHead(45, 45),
    [mp.game.joaat('weapon_dbshotgun')]: wikiBodyHead(40, 40),
    [mp.game.joaat('weapon_heavyshotgun')]: wikiBodyHead(35, 35),
    [mp.game.joaat('weapon_bullpupshotgun')]: wikiBodyHead(35, 35),
    [mp.game.joaat('weapon_assaultshotgun')]: wikiBodyHead(35, 35),
    [mp.game.joaat('weapon_combatshotgun')]: wikiBodyHead(35, 35),
    [mp.game.joaat('weapon_autoshotgun')]: wikiBodyHead(35, 35),
    [mp.game.joaat('weapon_sniperrifle')]: wikiBodyHead(50, 100),
    [mp.game.joaat('weapon_assaultrifle_mk2')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_bullpuprifle')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_bullpuprifle_mk2')]: wikiBodyHead(14, 21),
    [mp.game.joaat('weapon_mg')]: wikiBodyHead(17, 25),
    [mp.game.joaat('weapon_marksmanrifle_mk2')]: wikiBodyHead(32, 48),
    [mp.game.joaat('weapon_doubleaction')]: wikiBodyHead(45, 90),
    [mp.game.joaat('weapon_snspistol')]: wikiBodyHead(12, 18),
    [mp.game.joaat('weapon_snspistol_mk2')]: wikiBodyHead(16, 24)
};

const customRegProfiles = {};
(function buildRegProfileIndex() {
    for (const key of Object.keys(customRegProfilesRaw)) {
        customRegProfiles[normWeaponHash(key)] = customRegProfilesRaw[key];
    }
})();

function getRegProfile(weapon) {
    return customRegProfiles[normWeaponHash(weapon)] || null;
}

function getBaseRegDamage(weapon, boneIndex) {
    const profile = getRegProfile(weapon);
    if (!profile) return null;
    const values = profile.none || profile.alcohol || profile.spank || profile.both;
    if (!values) return null;
    const base = isHeadShotBone(boneIndex) ? Number(values.head) : Number(values.body);
    return Math.max(1, Math.round(base));
}

const huhuiWeaponDamageRaw = {
    [mp.game.joaat('weapon_unarmed')]: { damage: 9, shotCount: 1, melee: true },
    [mp.game.joaat('weapon_knife')]: { damage: 33, shotCount: 1, melee: true },
    [mp.game.joaat('weapon_nightstick')]: { damage: 33, shotCount: 1, melee: true },
    [mp.game.joaat('weapon_bat')]: { damage: 33, shotCount: 1, melee: true },
    [mp.game.joaat('weapon_pistol')]: { damage: 9, shotCount: 1 },
    [mp.game.joaat('weapon_pistol_mk2')]: { damage: 11, shotCount: 1 },
    [mp.game.joaat('weapon_combatpistol')]: { damage: 11, shotCount: 1 },
    [mp.game.joaat('weapon_appistol')]: { damage: 7, shotCount: 1 },
    [mp.game.joaat('weapon_pistol50')]: { damage: 15, shotCount: 1 },
    [mp.game.joaat('weapon_snspistol')]: { damage: 9, shotCount: 1 },
    [mp.game.joaat('weapon_snspistol_mk2')]: { damage: 11, shotCount: 1 },
    [mp.game.joaat('weapon_heavypistol')]: { damage: 12, shotCount: 1 },
    [mp.game.joaat('weapon_vintagepistol')]: { damage: 12, shotCount: 1 },
    [mp.game.joaat('weapon_revolver')]: { damage: 50, shotCount: 1 },
    [mp.game.joaat('weapon_revolver_mk2')]: { damage: 57, shotCount: 1 },
    [mp.game.joaat('weapon_doubleaction')]: { damage: 29, shotCount: 1 },
    [mp.game.joaat('weapon_microsmg')]: { damage: 6, shotCount: 1 },
    [mp.game.joaat('weapon_smg')]: { damage: 7.5, shotCount: 1 },
    [mp.game.joaat('weapon_smg_mk2')]: { damage: 8, shotCount: 1 },
    [mp.game.joaat('weapon_combatpdw')]: { damage: 7, shotCount: 1 },
    [mp.game.joaat('weapon_machinepistol')]: { damage: 7, shotCount: 1 },
    [mp.game.joaat('weapon_minismg')]: { damage: 7, shotCount: 1 },
    [mp.game.joaat('weapon_assaultsmg')]: { damage: 8, shotCount: 1 },
    [mp.game.joaat('weapon_assaultrifle')]: { damage: 9, shotCount: 1 },
    [mp.game.joaat('weapon_assaultrifle_mk2')]: { damage: 9.5, shotCount: 1 },
    [mp.game.joaat('weapon_carbinerifle')]: { damage: 9, shotCount: 1 },
    [mp.game.joaat('weapon_carbinerifle_mk2')]: { damage: 9.5, shotCount: 1 },
    [mp.game.joaat('weapon_advancedrifle')]: { damage: 8.5, shotCount: 1 },
    [mp.game.joaat('weapon_specialcarbine')]: { damage: 9.5, shotCount: 1 },
    [mp.game.joaat('weapon_specialcarbine_mk2')]: { damage: 10, shotCount: 1 },
    [mp.game.joaat('weapon_bullpuprifle')]: { damage: 8, shotCount: 1 },
    [mp.game.joaat('weapon_compactrifle')]: { damage: 8, shotCount: 1 },
    [mp.game.joaat('weapon_mg')]: { damage: 12, shotCount: 1 },
    [mp.game.joaat('weapon_combatmg')]: { damage: 13.5, shotCount: 1 },
    [mp.game.joaat('weapon_combatmg_mk2')]: { damage: 14.5, shotCount: 1 },
    [mp.game.joaat('weapon_gusenberg')]: { damage: 9.5, shotCount: 1 },
    [mp.game.joaat('weapon_pumpshotgun')]: { damage: 22, shotCount: 8 },
    [mp.game.joaat('weapon_pumpshotgun_mk2')]: { damage: 26, shotCount: 8 },
    [mp.game.joaat('weapon_sawnoffshotgun')]: { damage: 25, shotCount: 8 },
    [mp.game.joaat('weapon_bullpupshotgun')]: { damage: 28, shotCount: 8 },
    [mp.game.joaat('weapon_heavyshotgun')]: { damage: 22, shotCount: 1 },
    [mp.game.joaat('weapon_combatshotgun')]: { damage: 17, shotCount: 6 },
    [mp.game.joaat('weapon_sniperrifle')]: { damage: 50, shotCount: 1 },
    [mp.game.joaat('weapon_heavysniper')]: { damage: 70, shotCount: 1 },
    [mp.game.joaat('weapon_heavysniper_mk2')]: { damage: 91, shotCount: 1 },
    [mp.game.joaat('weapon_marksmanrifle')]: { damage: 30, shotCount: 1 },
    [mp.game.joaat('weapon_marksmanrifle_mk2')]: { damage: 35, shotCount: 1 },
    [mp.game.joaat('weapon_precisionrifle')]: { damage: 43, shotCount: 1 }
};

const huhuiWeaponDamage = {};
(function buildHuhuiIndex() {
    for (const key of Object.keys(huhuiWeaponDamageRaw)) {
        huhuiWeaponDamage[normWeaponHash(key)] = huhuiWeaponDamageRaw[key];
    }
})();

function getHuhuiDamage(weapon) {
    const data = huhuiWeaponDamage[normWeaponHash(weapon)];
    if (!data) return null;
    const shotCount = Math.max(1, Number(data.shotCount) || 1);
    return {
        damage: Math.max(1, Math.round(Number(data.damage) / shotCount)),
        melee: !!data.melee
    };
}

function isEntityInGreenZone(entity) {
    try {
        return !!(entity && typeof entity.getVariable === 'function' && entity.getVariable('isGreenZone') === true);
    } catch (_e) {
        return false;
    }
}

function isTargetDamageImmune(targetEntity) {
    if (!targetEntity || targetEntity.type !== 'player') return false;
    if (targetEntity.getVariable('gm') === true) return true;
    if (targetEntity.getVariable('godMode') === true) return true;
    if (targetEntity.getVariable('isFlying') === true) return true;
    if (isEntityInGreenZone(targetEntity)) return true;
    if (targetEntity.getVariable('spawnProtection') === true) return true;
    if (targetEntity.getVariable('isDead') === true) return true;
    if (targetEntity.getVariable('Invincibility') === true) return true;
    return false;
}

function isSameFraction(a, b) {
    const fa = Number(a && a.getVariable('fraction')) || 0;
    const fb = Number(b && b.getVariable('fraction')) || 0;
    return fa !== 0 && fb !== 0 && fa === fb;
}

const ASSAULT_SHOTGUN_HASH = normWeaponHash(mp.game.joaat('weapon_assaultshotgun'));
const ASSAULT_SHOTGUN_PELLET_MERGE_MS = 200;
const assaultShotgunPelletMergeUntilByShooter = new Map();

function shouldSuppressAssaultShotgunPellet(sourcePlayer, weaponHash) {
    if (normWeaponHash(weaponHash) !== ASSAULT_SHOTGUN_HASH) return false;
    if (!sourcePlayer || typeof sourcePlayer.remoteId !== 'number') return false;
    const id = sourcePlayer.remoteId;
    const now = Date.now();
    const until = assaultShotgunPelletMergeUntilByShooter.get(id);
    if (until != null && now < until) return true;
    assaultShotgunPelletMergeUntilByShooter.set(id, now + ASSAULT_SHOTGUN_PELLET_MERGE_MS);
    return false;
}

function getLocalConsumableResistState() {
    const lp = mp.players.local;
    const hasAlcohol = alcoholResistActive
        || lp.getVariable('meadActive') === true
        || lp.getVariable('alcoResist') === true;
    const hasSpank = spankResistActive
        || lp.getVariable('spankActive') === true
        || lp.getVariable('spankResist') === true;
    return { hasAlcohol, hasSpank };
}

const MP_DIM_ALLOWED = new Set([
    normWeaponHash(mp.game.joaat('weapon_specialcarbine')),
    normWeaponHash(mp.game.joaat('weapon_revolver')),
    normWeaponHash(mp.game.joaat('weapon_combatpdw'))
]);

function isMpDimensionWeaponAllowed(weaponHash) {
    const dim = Number(mp.players.local.dimension) || 0;
    if (dim < 2000 || dim >= 2100) return true;
    return MP_DIM_ALLOWED.has(normWeaponHash(weaponHash));
}

let customIncomingDamageGuard = false;

function applyIncomingPlayerDamage(targetEntity, sourcePlayer, damageAmount, boneIndex) {
    let dmg = Math.max(1, Math.round(Number(damageAmount)));
    if (!Number.isFinite(dmg)) dmg = 1;
    if (targetEntity === mp.players.local) {
        const { hasAlcohol, hasSpank } = getLocalConsumableResistState();
        dmg = applyConsumableResistToDamage(dmg, hasAlcohol, hasSpank);
        mp.events.callRemote('damage:customRegIncoming');
    }
    targetEntity.applyDamageTo(dmg, true);
    if (targetEntity === mp.players.local && sourcePlayer && typeof sourcePlayer.remoteId === 'number') {
        mp.events.callRemote(
            'hitmarker:notify',
            sourcePlayer.remoteId,
            dmg,
            isHeadShotBone(boneIndex) ? 1 : 0
        );
    }
}

mp.events.add('incomingDamage', (sourceEntity, sourcePlayer, targetEntity, weapon, boneIndex, damage) => {
    if (targetEntity.type !== 'player' || ignoreWeapons[normWeaponHash(weapon)]) return;

    if (customIncomingDamageGuard) return true;

    if (isTargetDamageImmune(targetEntity)) return true;

    if (targetEntity.getVariable('isAdmin') === true && targetEntity.getVariable('Invincibility') === true) {
        return true;
    }

    if (sourcePlayer && isEntityInGreenZone(sourcePlayer)) return true;

    if (sourcePlayer && isSameFraction(sourcePlayer, targetEntity)) return true;

    if (
        sourcePlayer &&
        typeof sourcePlayer.getVariable === 'function' &&
        sourcePlayer.getVariable('spawnProtection') === true
    ) {
        return true;
    }

    if (!sourcePlayer) return;

    if (sourcePlayer === mp.players.local && !isMpDimensionWeaponAllowed(weapon)) {
        return true;
    }

    if (shouldSuppressAssaultShotgunPellet(sourcePlayer, weapon)) {
        return true;
    }

    customIncomingDamageGuard = true;
    try {
        let finalDamage = getBaseRegDamage(weapon, boneIndex);
        if (finalDamage !== null) {
            applyIncomingPlayerDamage(targetEntity, sourcePlayer, finalDamage, boneIndex);
            return true;
        }

        const customWeaponDamage = getHuhuiDamage(weapon);
        if (customWeaponDamage && customWeaponDamage.melee) {
            applyIncomingPlayerDamage(targetEntity, sourcePlayer, customWeaponDamage.damage, boneIndex);
            return true;
        }

        finalDamage = isHeadShotBone(boneIndex) ? 21 : 14;

        try {
            const srcPos = sourcePlayer.position;
            const trgPos = targetEntity.position;
            const dx = srcPos.x - trgPos.x;
            const dy = srcPos.y - trgPos.y;
            const dz = srcPos.z - trgPos.z;
            const dist = Math.sqrt((dx * dx) + (dy * dy) + (dz * dz));
            if (dist <= 2.8 && !isHeadShotBone(boneIndex) && Number(finalDamage) >= 50) {
                finalDamage = 35;
            }
        } catch (_e) {}

        applyIncomingPlayerDamage(targetEntity, sourcePlayer, finalDamage, boneIndex);
    } finally {
        customIncomingDamageGuard = false;
    }
    return true;
});
