import {
    getBaseRegDamage,
    weaponIgnoresResist as regIgnoresResist,
    HEAD_BONES,
    LIMB_BONES,
} from './customRegProfiles.js';

export const ZONE_BODY_DAMAGE = 14;
export const ZONE_HEAD_DAMAGE = 21;
export const ZONE_LIMB_DAMAGE = 11;

export function isHeadBone(rageBoneId) {
    return HEAD_BONES.has(rageBoneId);
}

export function isLimbBone(rageBoneId) {
    return LIMB_BONES.has(rageBoneId);
}

export function getZoneDamage(rageBoneId) {
    if (HEAD_BONES.has(rageBoneId)) return ZONE_HEAD_DAMAGE;
    if (LIMB_BONES.has(rageBoneId)) return ZONE_LIMB_DAMAGE;
    return ZONE_BODY_DAMAGE;
}

export function getWeaponZoneDamage(weaponHash, rageBoneId, distanceMeters = 0) {
    const reg = getBaseRegDamage(weaponHash, rageBoneId, distanceMeters);
    if (reg != null) return reg;
    return getZoneDamage(rageBoneId);
}

export function getTargetResistPercent(targetEntity) {
    if (!targetEntity || targetEntity.type !== 'player') return 0;

    const boost = targetEntity.getVariable('alcohol.boost');
    if (boost === undefined || boost === null) return 0;

    const resist = Number(boost);
    return Number.isFinite(resist) && resist > 0 ? Math.min(100, Math.floor(resist)) : 0;
}

export function applyResistDamage(baseDamage, resistPercent) {
    const damage = Math.round(Number(baseDamage) || 0);
    if (damage <= 0) return 0;

    const resist = Math.max(0, Math.min(100, Math.floor(Number(resistPercent) || 0)));
    if (resist <= 0) return damage;

    return Math.max(1, Math.round(damage * (1 - resist / 100)));
}

export function weaponIgnoresResist(weaponHash) {
    return regIgnoresResist(weaponHash);
}

export function getHitmarkerDamage(rageBoneId, targetEntity, weaponHash = 0, distanceMeters = 0) {
    const baseDamage = weaponHash
        ? getWeaponZoneDamage(weaponHash, rageBoneId, distanceMeters)
        : getZoneDamage(rageBoneId);
    if (weaponIgnoresResist(weaponHash)) return baseDamage;
    return applyResistDamage(baseDamage, getTargetResistPercent(targetEntity));
}
