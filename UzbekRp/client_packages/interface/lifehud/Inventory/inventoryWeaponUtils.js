(function (global) {
    const WEAPON_MAX_HP = {
        100: 500, 101: 500, 102: 500, 103: 500, 104: 500, 105: 500, 106: 500, 107: 500,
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
        6: 'GOV', 7: 'LSPD', 8: 'EMS', 9: 'FIB', 14: 'ARMY', 15: 'NEWS', 17: 'SASPA', 18: 'LSSD', 19: 'MPRI',
    };

    function isWeaponComponentData(data) {
        return /^\d+_\d+_(True|False)$/i.test(String(data || '').trim());
    }

    function formatWeaponSerialDisplay(rawSerial) {
        if (rawSerial == null) return '';
        var s = String(rawSerial).trim();
        if (!s) return '';
        if (/^[A-Z]{2,6}\d{4}$/i.test(s)) return s.toUpperCase();
        if (/^[A-Z0-9]{4,8}$/i.test(s) && !/^\d+$/.test(s)) return s.toUpperCase();
        if (/^AIR\d+$/i.test(s) || /^MW\d+$/i.test(s) || /^HELI\d+$/i.test(s)) return s.toUpperCase();
        if (/^\d{9,10}$/.test(s)) {
            var num = Number(s);
            if (num >= 100000000 && num < 200000000) {
                var fracId = Math.floor((num - 100000000) / 100000);
                var counter = num % 100000;
                var prefix = FRACTION_SERIAL_PREFIX[fracId];
                if (prefix) return prefix + String(counter % 10000).padStart(4, '0');
            }
        }
        if (/xxxxx/i.test(s)) return generateCrimeSerialSeed(s);
        return s;
    }

    function generateCrimeSerialSeed(seed) {
        var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        var hash = 0;
        var str = String(seed);
        for (var i = 0; i < str.length; i++) hash = ((hash << 5) - hash) + str.charCodeAt(i);
        var out = '';
        var n = Math.abs(hash) || 1;
        for (var j = 0; j < 6; j++) {
            out += chars[n % chars.length];
            n = Math.floor(n / chars.length) + (j + 1) * 17;
        }
        return out;
    }

    function getWeaponMaxHp(itemId) {
        var id = Number(itemId);
        return WEAPON_MAX_HP[id] || 100;
    }

    function calcWeaponWearPercent(hp, itemId) {
        var maxHp = getWeaponMaxHp(itemId);
        var value = Number(hp);
        if (!maxHp || isNaN(value)) return null;
        return Math.max(0, Math.min(100, Math.floor((value / maxHp) * 100)));
    }

    var WEAPON_CALIBER = {
        100: 200, 101: 200, 102: 200, 103: 200, 104: 200, 105: 200, 106: 200, 107: 200, 108: 200,
        110: 200, 111: 200, 112: 200, 113: 200, 114: 200,
        115: 201, 116: 201, 117: 201, 118: 201, 119: 201, 120: 201, 121: 201, 122: 201, 123: 201, 124: 201, 125: 201,
        126: 202, 127: 202, 128: 202, 129: 202, 130: 202, 131: 202, 132: 202, 133: 202, 134: 202, 135: 202,
        136: 203, 137: 203, 138: 203, 139: 203, 140: 203,
        141: 204, 142: 204, 143: 204, 144: 204, 145: 204, 146: 204, 147: 204, 148: 204, 149: 204,
        384: 202, 385: 203, 386: 204, 387: 202, 391: 202
    };

    function getWeaponCaliber(itemId) {
        return WEAPON_CALIBER[Number(itemId)] || null;
    }

    function wouldDuplicateCaliberInFastSlots(weapons, selectArray, selectSlot, hoverSlot, movingItem, displacedItem) {
        if (!movingItem || !getWeaponCaliber(movingItem._itemId)) {
            return false;
        }
        var movingCaliber = getWeaponCaliber(movingItem._itemId);
        var count = 0;
        var i;
        for (i = 0; i < weapons.length; i++) {
            var cell = weapons[i];
            if (selectArray === "fastSlots" && selectSlot === i) {
                cell = displacedItem;
            }
            if (hoverSlot === i) {
                cell = movingItem;
            }
            if (!cell || cell.id === "E" || invIsEmptyCell(cell)) {
                continue;
            }
            if (getWeaponCaliber(cell._itemId) === movingCaliber) {
                count++;
            }
        }
        return count > 1;
    }

    function invIsEmptyCell(cell) {
        return !cell || cell.id === "E" || cell.id === "" || (cell.count != null && cell.count <= 0);
    }

    function parseWeaponSlotFields(data, itemId) {
        if (isWeaponComponentData(data)) {
            return { serial: '', wearPercent: null };
        }
        var raw = String(data || '').trim();
        if (!raw) return { serial: '', wearPercent: null };
        var parts = raw.split('_');
        var serialRaw = parts[0] || '';
        var hpPart = parts.length > 1 ? parts[1] : null;
        return {
            serial: formatWeaponSerialDisplay(serialRaw),
            wearPercent: hpPart != null ? calcWeaponWearPercent(hpPart, itemId) : null,
        };
    }

    global.InventoryWeaponUtils = {
        formatWeaponSerialDisplay: formatWeaponSerialDisplay,
        parseWeaponSlotFields: parseWeaponSlotFields,
        calcWeaponWearPercent: calcWeaponWearPercent,
        getWeaponCaliber: getWeaponCaliber,
        wouldDuplicateCaliberInFastSlots: wouldDuplicateCaliberInFastSlots
    };
})(typeof window !== 'undefined' ? window : this);
