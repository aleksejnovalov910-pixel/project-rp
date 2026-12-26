const WEAPON_MAX_HP = {
    100: 500, 101: 500, 102: 500, 103: 500, 104: 500, 105: 500, 106: 500, 107: 500, 107: 500,
    108: 500, 109: 500, 110: 500, 111: 500, 112: 600, 113: 600, 114: 600,
    115: 1500, 116: 1500, 117: 1500, 118: 1500, 119: 1500, 120: 2000, 121: 2000,
    122: 1500, 123: 1500, 124: 1800, 125: 2500,
    126: 3000, 127: 3000, 128: 3000, 129: 3000, 130: 3000, 131: 3000,
    132: 4000, 133: 4000, 134: 4000, 135: 4000, 265: 4000,
    136: 400, 137: 500, 138: 500, 139: 700, 140: 700,
    141: 400, 142: 400, 143: 400, 144: 400, 145: 400, 146: 400, 147: 400, 148: 400, 149: 500,
    384: 3500, 386: 600,
    180: 9999, 181: 9999, 182: 9999, 183: 9999, 184: 9999, 185: 9999, 186: 9999,
    187: 9999, 188: 9999, 189: 9999, 190: 9999, 191: 9999, 192: 9999, 193: 9999, 194: 9999, 195: 9999,
};

const WEAPON_ITEM_ID_TO_HASH = {
    100: 453432689, 101: 1593441988, 102: 2578377531, 103: 3218215474, 104: 3523564046,
    105: 137902532, 106: 3696079510, 107: 3249783761, 108: 584646201, 109: 911657153,
    110: 1198879012, 111: 2548703416, 112: 3219281620, 113: 2285322324, 114: 3415619887,
    115: 324215364, 116: 3675956304, 117: 736523883, 118: 4024951519, 119: 171789620,
    120: 2634544996, 121: 2144741730, 122: 1627465347, 123: 3173288789, 124: 2024373456,
    125: 3686625920, 126: 3220176749, 127: 2210333304, 128: 2937143193, 129: 3231910285,
    130: 2132975508, 131: 1649403952, 132: 961495388, 133: 4208062921, 134: 2526821735,
    135: 2228681469, 136: 100416529, 137: 205991906, 138: 3342088282, 139: 177293209,
    140: 1785463520, 141: 487013001, 142: 2017895192, 143: 2640438543, 144: 3800352039,
    145: 2828843422, 146: 984333226, 147: 4019527611, 148: 317205821, 149: 1432025498,
    384: 3520460075, 386: 94989220,
};

const FRACTION_SERIAL_PREFIX = {
    6: 'GOV',
    7: 'LSPD',
    8: 'EMS',
    9: 'FIB',
    14: 'ARMY',
    15: 'NEWS',
    17: 'SASPA',
    18: 'LSSD',
    19: 'MPRI',
};

const STUN_GUN_ITEM_IDS = new Set([109]);

// Mirrors dotnet WeaponRepository.WeaponsClipsMax
const WEAPON_CLIP_MAX = {
    100: 12, 101: 12, 102: 9, 103: 6, 104: 18, 105: 7, 106: 1, 107: 6, 108: 18,
    109: 0, 110: 1, 111: 6, 112: 12, 113: 6, 114: 6, 151: 12, 152: 6, 392: 12,
    115: 16, 116: 12, 117: 30, 118: 30, 119: 30, 120: 54, 121: 100, 122: 30, 123: 20,
    124: 30, 125: 100, 153: 9999,
    126: 30, 127: 30, 128: 30, 129: 30, 130: 30, 131: 30, 132: 30, 133: 30, 134: 30,
    135: 30, 266: 30, 385: 30, 391: 30, 387: 30,
    136: 10, 137: 6, 138: 8, 139: 6, 140: 8, 385: 5,
    154: 10, 155: 1, 156: 15000, 158: 1, 159: 1, 160: 10, 161: 1, 162: 15000,
    141: 8, 142: 8, 143: 14, 144: 8, 145: 1, 146: 6, 147: 2, 148: 10, 149: 8,
    386: 6, 205: 10,
};

function getWeaponClipMax(weaponHash, itemId) {
    const id = Number(itemId) || 0;
    if (WEAPON_CLIP_MAX[id] != null) return WEAPON_CLIP_MAX[id];

    try {
        const nativeSize = mp.game.weapon.getWeaponClipSize((Number(weaponHash) | 0));
        if (nativeSize > 0) return nativeSize;
    } catch (e) {}

    return 0;
}

function isWeaponComponentData(data) {
    return /^\d+_\d+_(True|False)$/i.test(String(data || '').trim());
}

function formatWeaponSerialDisplay(rawSerial) {
    if (rawSerial == null) return '';
    const s = String(rawSerial).trim();
    if (!s) return '';

    if (/^[A-Z]{2,6}\d{4}$/i.test(s)) return s.toUpperCase();
    if (/^[A-Z0-9]{4,8}$/i.test(s) && !/^\d+$/.test(s)) return s.toUpperCase();
    if (/^AIR\d+$/i.test(s) || /^MW\d+$/i.test(s) || /^HELI\d+$/i.test(s)) return s.toUpperCase();

    if (/^\d{9,10}$/.test(s)) {
        const num = Number(s);
        if (num >= 100000000 && num < 200000000) {
            const fracId = Math.floor((num - 100000000) / 100000);
            const counter = num % 100000;
            const prefix = FRACTION_SERIAL_PREFIX[fracId];
            if (prefix) return prefix + String(counter % 10000).padStart(4, '0');
        }
    }

    if (/xxxxx/i.test(s)) {
        return generateCrimeSerialSeed(s);
    }

    return s;
}

function generateCrimeSerialSeed(seed) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let hash = 0;
    const str = String(seed);
    for (let i = 0; i < str.length; i++) hash = ((hash << 5) - hash) + str.charCodeAt(i);
    let out = '';
    let n = Math.abs(hash) || 1;
    for (let i = 0; i < 6; i++) {
        out += chars[n % chars.length];
        n = Math.floor(n / chars.length) + (i + 1) * 17;
    }
    return out;
}

function getWeaponMaxHp(itemId) {
    const id = Number(itemId);
    return WEAPON_MAX_HP[String(id)] || WEAPON_MAX_HP[id] || 100;
}

function calcWeaponWearPercent(hp, itemId) {
    const maxHp = getWeaponMaxHp(itemId);
    const value = Number(hp);
    if (!maxHp || Number.isNaN(value)) return null;
    return Math.max(0, Math.min(100, Math.floor((value / maxHp) * 100)));
}

function parseWeaponSlotFields(data, itemId) {
    if (isWeaponComponentData(data)) {
        return { serial: '', wearPercent: null, ammo: null };
    }

    const raw = String(data || '').trim();
    if (!raw) {
        return { serial: '', wearPercent: null, ammo: null };
    }

    const parts = raw.split('_');
    const serialRaw = parts[0] || '';
    const hpPart = parts.length > 1 ? parts[1] : null;
    const wearPercent = hpPart != null ? calcWeaponWearPercent(hpPart, itemId) : null;

    return {
        serial: formatWeaponSerialDisplay(serialRaw),
        wearPercent,
        ammo: null,
    };
}

function getWeaponHashByItemId(itemId) {
    const id = Number(itemId);
    const hash = WEAPON_ITEM_ID_TO_HASH[id];
    return hash != null ? (hash >>> 0) : 0;
}

// Last clip count per fast slot (sqlId-keyed). Holster dumps ammo to inventory;
// UI still shows the magazine that was in that gun when it was last drawn.
const lastClipBySlot = [null, null, null];
const lastSqlBySlot = [0, 0, 0];

function buildFastSlotAmmoOverlay(weapons) {
    const overlay = [null, null, null];
    if (!Array.isArray(weapons)) return overlay;

    const activeItemId = Number(global.weaponData?.itemId) || 0;
    const activeHash = global.weaponData?.weapon != null ? (global.weaponData.weapon >>> 0) : 0;
    const activeAmmo = global.pInt ? global.pInt(global.weaponData?.ammo) : Number(global.weaponData?.ammo) || 0;
    const isMelee = !!global.weaponData?.isMelee;

    for (let i = 0; i < weapons.length && i < overlay.length; i++) {
        const slot = weapons[i];
        if (!slot || slot.id === 'E') {
            lastClipBySlot[i] = null;
            lastSqlBySlot[i] = 0;
            continue;
        }

        const itemId = Number(slot._itemId);
        const sqlId = Number(slot._sqlId) || 0;
        if (STUN_GUN_ITEM_IDS.has(itemId)) {
            overlay[i] = '∞';
            lastClipBySlot[i] = '∞';
            lastSqlBySlot[i] = sqlId;
            continue;
        }

        const slotHash = getWeaponHashByItemId(itemId);
        const isActive = (activeItemId && itemId === activeItemId)
            || (activeHash && slotHash && slotHash === activeHash);

        if (isActive) {
            const ammo = isMelee ? '' : activeAmmo;
            overlay[i] = ammo;
            lastClipBySlot[i] = ammo;
            lastSqlBySlot[i] = sqlId;
            continue;
        }

        if (sqlId && sqlId === lastSqlBySlot[i] && lastClipBySlot[i] != null && lastClipBySlot[i] !== '') {
            overlay[i] = lastClipBySlot[i];
        } else {
            overlay[i] = 0;
            if (!sqlId || sqlId !== lastSqlBySlot[i]) {
                lastClipBySlot[i] = 0;
                lastSqlBySlot[i] = sqlId;
            }
        }
    }

    return overlay;
}

module.exports = {
    WEAPON_MAX_HP,
    WEAPON_ITEM_ID_TO_HASH,
    WEAPON_CLIP_MAX,
    formatWeaponSerialDisplay,
    parseWeaponSlotFields,
    getWeaponMaxHp,
    calcWeaponWearPercent,
    getWeaponHashByItemId,
    getWeaponClipMax,
    buildFastSlotAmmoOverlay,
    isWeaponComponentData,
};
