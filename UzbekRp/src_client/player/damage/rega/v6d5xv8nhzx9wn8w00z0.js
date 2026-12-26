'use strict';

// Таблица урона из Shadow RP (weaponDamage.js)
const SHADOW_WEAPON_DAMAGE = {
    "100416529": {
        "head": 55,
        "body": 35
    },
    "137902532": {
        "head": 55,
        "body": 15
    },
    "171789620": {
        "head": 55,
        "body": 18
    },
    "177293209": {
        "head": 200,
        "body": 100
    },
    "205991906": {
        "head": 100,
        "body": 90
    },
    "317205821": {
        "head": 55,
        "body": 25
    },
    "324215364": {
        "head": 55,
        "body": 25
    },
    "419712736": {
        "head": 101,
        "body": 20
    },
    "453432689": {
        "head": 55,
        "body": 15
    },
    "487013001": {
        "head": 55,
        "body": 25
    },
    "584646201": {
        "head": 55,
        "body": 25
    },
    "736523883": {
        "head": 55,
        "body": 25
    },
    "911657153": {
        "ignore": true
    },
    "961495388": {
        "head": 55,
        "body": 25
    },
    "984333226": {
        "head": 55,
        "body": 25
    },
    "1141786504": {
        "head": 101,
        "body": 20
    },
    "1432025498": {
        "head": 65,
        "body": 35
    },
    "1593441988": {
        "head": 55,
        "body": 15
    },
    "1627465347": {
        "head": 55,
        "body": 25
    },
    "1649403952": {
        "head": 55,
        "body": 25
    },
    "1785463520": {
        "head": 60,
        "body": 50
    },
    "2017895192": {
        "head": 55,
        "body": 22
    },
    "2024373456": {
        "head": 65,
        "body": 35
    },
    "2132975508": {
        "head": 55,
        "body": 25
    },
    "2144741730": {
        "head": 55,
        "body": 15
    },
    "2210333304": {
        "head": 55,
        "body": 25
    },
    "2227010557": {
        "head": 101,
        "body": 20
    },
    "2228681469": {
        "head": 65,
        "body": 25
    },
    "2285322324": {
        "head": 65,
        "body": 25
    },
    "2460120199": {
        "head": 55,
        "body": 20
    },
    "2484171525": {
        "head": 55,
        "body": 20
    },
    "2508868239": {
        "head": 55,
        "body": 20
    },
    "2526821735": {
        "head": 65,
        "body": 25
    },
    "2548703416": {
        "head": 55,
        "body": 15
    },
    "2578377531": {
        "head": 55,
        "body": 15
    },
    "2578778090": {
        "head": 55,
        "body": 33
    },
    "2634544996": {
        "head": 55,
        "body": 15
    },
    "2640438543": {
        "head": 55,
        "body": 15
    },
    "2725352035": {
        "head": 18,
        "body": 5
    },
    "2828843422": {
        "head": 42,
        "body": 22
    },
    "2937143193": {
        "head": 55,
        "body": 15
    },
    "3173288789": {
        "head": 55,
        "body": 15
    },
    "3218215474": {
        "head": 55,
        "body": 12
    },
    "3219281620": {
        "head": 55,
        "body": 25
    },
    "3220176749": {
        "head": 55,
        "body": 15
    },
    "3231910285": {
        "head": 55,
        "body": 15
    },
    "3249783761": {
        "head": 75,
        "body": 35
    },
    "3342088282": {
        "head": 55,
        "body": 35
    },
    "3415619887": {
        "head": 87,
        "body": 60
    },
    "3441901897": {
        "head": 55,
        "body": 20
    },
    "3523564046": {
        "head": 55,
        "body": 15
    },
    "3638508604": {
        "head": 55,
        "body": 20
    },
    "3675956304": {
        "head": 55,
        "body": 15
    },
    "3686625920": {
        "head": 55,
        "body": 15
    },
    "3696079510": {
        "head": 100,
        "body": 75
    },
    "3713923289": {
        "head": 55,
        "body": 20
    },
    "3756226112": {
        "head": 55,
        "body": 20
    },
    "3800352039": {
        "head": 55,
        "body": 25
    },
    "4019527611": {
        "head": 55,
        "body": 22
    },
    "4024951519": {
        "head": 55,
        "body": 26
    },
    "4191993645": {
        "head": 55,
        "body": 20
    },
    "4192643659": {
        "head": 55,
        "body": 20
    },
    "4208062921": {
        "head": 55,
        "body": 25
    }
};

const STUN_GUN_HASH = 911657153;

function getShadowWeaponDamage(weaponHash, isHead) {
    const h = (Number(weaponHash) >>> 0) || 0;
    const row = SHADOW_WEAPON_DAMAGE[h];
    if (!row) return null;
    if (row.ignore) return -1;
    return isHead ? row.head : row.body;
}

function getShadowFallbackDamage(nativeDamage, isHead) {
    const dmg = Math.max(1, Number(nativeDamage) || 1);
    return isHead ? Math.max(1, Math.floor(dmg / 55)) : Math.max(1, Math.floor(dmg / 25));
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        SHADOW_WEAPON_DAMAGE,
        STUN_GUN_HASH,
        getShadowWeaponDamage,
        getShadowFallbackDamage
    };
}
