const {
    parseWeaponSlotFields,
    buildFastSlotAmmoOverlay,
} = require('./weaponItemUtils.js');
const inventoryItemsMeta = require('./inventoryItemsMeta.json');
const inventoryIconMap = require('./inventoryIconMap.json');

const MAX_INVENTORY_SLOTS = 20;
const MAX_FAST_SLOTS = 5;
const WEAPON_UI_SLOTS = 3;

const ACCESSORY_INDEX_TO_CLOTHES_KEY = {
    0: 'hat',
    1: 'mask',
    2: 'ears',
    3: 'glasses',
    4: 'accessories',
    5: 'top',
    6: 'under',
    7: 'armor',
    9: 'legs',
    10: 'bracelets',
    11: 'watch',
    12: 'gloves',
    13: 'foot',
};

const CLOTHES_KEY_TO_ACCESSORY_INDEX = Object.fromEntries(
    Object.entries(ACCESSORY_INDEX_TO_CLOTHES_KEY).map(([idx, key]) => [key, Number(idx)])
);

function getItemMeta(itemId) {
    const id = Number(itemId);
    if (id === 806) {
        return {
            name: 'Коробка (награбленное)',
            icon: 'meatBox.png',
            stack: 1,
            functionType: 0,
        };
    }
    return inventoryItemsMeta[String(id)] || null;
}

function isClothesItem(itemId, meta) {
    if (meta && meta.functionType === 1) return true;
    const id = Number(itemId);
    return id < 0 || id === 12 || id === 15;
}

function isAmmoItem(itemId, meta) {
    if (meta && meta.functionType === 4) return true;
    const id = Number(itemId);
    return id >= 200 && id <= 204;
}

function isWeaponItem(itemId, meta) {
    if (isAmmoItem(itemId, meta)) return false;
    if (meta) {
        if (meta.functionType === 2 || meta.functionType === 3) return true;
        if (meta.functionType !== undefined && meta.functionType !== null) return false;
    }
    const id = Number(itemId);
    return id >= 100 && id <= 263;
}

const META_ICON_FALLBACK = {
    'inv-item-medical-kit': 'item-firstaidkit.svg',
    'inv-item-gasoline': 'canister_fuel.png',
    'inv-item-Chips': 'item-chips.png',
    'inv-item-beer': 'item-beer.svg',
    'inv-item-pizza': 'pizza.png',
    'inv-item-burger': 'item-burger.svg',
    'inv-item-hot-dog': 'item-burger.svg',
    'inv-item-sandwich': 'item-burger.svg',
    'inv-item-eCola': 'cocacola.png',
    'inv-item-picklock': 'masterkey.png',
    'inv-item-briefcase': 'bag.png',
    'inv-item-fraction': 'material.png',
    'inv-item-marijuana': 'drugs.png',
    'inv-item-gift': 'present.png',
    'inv-item-bag': 'bag.png',
    'inv-item-stretching': 'sticks.png',
    'inv-item-key-2': 'keyholder.png',
    'inv-item-Note': 'note-shop.png',
    'inv-item-ChangeToken': 'paper.png',
    'inv-item-LoveNote': 'note-shop.png',
    'inv-item-SimCard': 'sim.png',
    'inv-item-umbrella': 'umbrella.png',
    'inv-item-camera': 'bodycamera.svg',
    'inv-item-Hammer': 'hammer.svg',
    'inv-item-crowbar': 'lom.png',
    'inv-item-Flashlight': 'torch.svg',
    'inv-item-Pipe-Wrench': 'wrench.svg',
    'inv-item-toolkit': 'toolkit.svg',
    'inv-item-chocolate': 'chocolate.png',
    'inv-item-meat': 'fresh-meat.png',
    'inv-item-wine': 'wine.svg',
    'inv-item-eggs': 'egg.svg',
    'inv-item-sugar': 'sugar.svg',
    'inv-item-rice': 'rice.svg',
    'inv-item-flour': 'flour.svg',
    'inv-item-ice': 'ice.svg',
    'inv-item-milk': 'milk.svg',
    'inv-item-vegetables': 'vegetables.svg',
    'inv-item-fruits': 'fruits.svg',
    'inv-item-cigarettes': 'ciggy.png',
    'inv-item-spray': 'spraypaint.png',
    'inv-item-medical-kit': 'item-firstaidkit.svg',
    'inv-item-bandage': 'item-bandage.svg',
    'inv-item-vodka': 'vodka.svg',
    'inv-item-samogon': 'samogon.svg',
    'inv-item-erofeich': 'erofeich.svg',
    'inv-item-medovukha': 'medovukha.svg',
    'inv-item-On-lemon-peel': 'vodka.svg',
    'inv-item-The-cranberries': 'medovukha.svg',
    'inv-item-Russian-standard': 'medovukha.svg',
    'inv-item-Asahi': 'beer.png',
    'inv-item-Midori': 'chinzaro.png',
    'inv-item-Yamazaki': 'vodka.png',
    'inv-item-Martini-Asti': 'asti.png',
    'inv-item-Sambuca': 'martini.png',
    'inv-item-Campari': 'barolo.png',
    'inv-item-ararat': 'ararat.png',
    'inv-item-Noyan-Tapan': 'barolo.png',
    'inv-item-ammo-pistol': 'ammo.png',
    'inv-item-ammo-small': 'ammo.png',
    'inv-item-ammo-average': 'ammo.png',
    'inv-item-ammo-sniper': 'ammo.png',
    'inv-item-ammo-shotgun': 'ammo.png',
    'inv-item-rod': 'fishingrod_1.png',
    'inv-item-bait': 'fishing-category-bait.png',
};

const NON_STACKABLE_FUNCTION_TYPES = new Set([1, 2, 3, 8, 9]);

const STACKABLE_ITEM_MAX = {
    1: 10,
    11: 10,
    13: 25000,
    14: 50,
    18: 32,
    32: 999,
    200: 100,
    201: 300,
    202: 250,
    203: 48,
    204: 50,
    273: 10,
    280: 100,
    800: 40,
    801: 20,
    802: 5,
    803: 100,
    804: 200,
    805: 30,
};

const MAX_INVENTORY_WEIGHT_KG = 10;
const DEFAULT_ITEM_WEIGHT_KG = 0.1;
const CLOTHES_ITEM_WEIGHT_KG = 0.2;
const WEAPON_ITEM_WEIGHT_KG = 1.5;
const AMMO_UNIT_WEIGHT_KG = 1 / 200;

const ALCO_ITEM_WEIGHT_KG = 0.5;

const ORG_CONTRACT_WEIGHT_KG = {
    800: 4.9,   // OrgJunkBag
    801: 9,     // OrgMeatBox
    802: 2,     // OrgFabricBox
    803: 1,     // OrgScheme
    804: 0.01,  // OrgUniform
    805: 99.5,  // OrgBnbHeavy
};

function getItemUnitWeightKg(itemId, meta) {
    const id = Number(itemId);
    if (ORG_CONTRACT_WEIGHT_KG[id] !== undefined) return ORG_CONTRACT_WEIGHT_KG[id];
    if (isClothesItem(itemId, meta)) return CLOTHES_ITEM_WEIGHT_KG;
    if (isWeaponItem(itemId, meta)) return WEAPON_ITEM_WEIGHT_KG;
    if (isAmmoItem(itemId, meta)) return AMMO_UNIT_WEIGHT_KG;
    if (id === 32) return 1 / 100;
    if (id === 788) return 1.5;
    if (meta && meta.functionType === 5) return ALCO_ITEM_WEIGHT_KG;
    if (id === 4) return ALCO_ITEM_WEIGHT_KG;
    return DEFAULT_ITEM_WEIGHT_KG;
}

function getInventoryItemWeightKg(item, itemId, meta) {
    if (Number(itemId) === 806) {
        const match = /^jacobLootWeight:(\d+)$/.exec(String(item.Data || ''));
        if (match) return Math.max(5, Math.min(40, Number(match[1])));
        return 20;
    }
    return getItemUnitWeightKg(itemId, meta);
}

function isStackableItem(itemId, meta) {
    if (isClothesItem(itemId, meta)) return false;
    // weapons never stack (ammo is not a weapon)
    if (isWeaponItem(itemId, meta)) return false;
    // ItemsInfo.Stack is source of truth for everything else
    if (meta && Number(meta.stack) > 1) return true;
    if (meta) {
        if (meta.functionType === 4) return true;
        if ([5, 6, 7].includes(meta.functionType)) return true;
    }
    return Object.prototype.hasOwnProperty.call(STACKABLE_ITEM_MAX, Number(itemId));
}

function getStackableMax(itemId, meta) {
    const id = Number(itemId);
    if (meta && meta.stack && Number(meta.stack) > 1) return Number(meta.stack);
    if (STACKABLE_ITEM_MAX[id]) return STACKABLE_ITEM_MAX[id];
    if (meta && meta.functionType === 4) return 300;
    if (meta && [5, 6, 7].includes(meta.functionType)) return 4;
    return 1;
}

function localItemIcon(fileName) {
    if (!fileName) return '';
    return `Inventory/UI/Items/${fileName}`;
}

function getItemIconUrl(item, meta) {
    const itemId = Number(item.ItemId);
    const mapped = inventoryIconMap[String(itemId)];
    if (mapped) {
        return localItemIcon(mapped);
    }

    if (meta && meta.icon) {
        if (/\.(png|svg|jpg|webp)$/i.test(meta.icon)) {
            return localItemIcon(meta.icon.replace(/^.*[\\/]/, ''));
        }
        if (meta.icon.indexOf('inv-item-') === 0) {
            const fallbackFile = META_ICON_FALLBACK[meta.icon];
            if (fallbackFile) {
                return localItemIcon(fallbackFile);
            }
            return meta.icon;
        }
    }

    return localItemIcon(`${itemId}.png`);
}

function getLifeHudItemId(item, meta) {
    const itemId = Number(item.ItemId);
    if (isClothesItem(itemId, meta)) return 'I_CLOTHES';
    if (isWeaponItem(itemId, meta)) return 'I_WEAPON';
    return String(itemId);
}

function emptySlot(index, arrayName) {
    return {
        id: 'E',
        name: '',
        ico: 'E',
        count: 0,
        weight: 0.1,
        _array: arrayName,
        _index: index,
    };
}

function getWeaponSerialFromData(data, itemId) {
    return parseWeaponSlotFields(data, itemId).serial;
}

function convertItemSlot(item, index, arrayName) {
    if (!item || item.ItemId === undefined || Number(item.ItemId) === 0) {
        return emptySlot(index, arrayName);
    }

    const meta = getItemMeta(item.ItemId);
    const itemId = Number(item.ItemId);
    const slot = {
        id: getLifeHudItemId(item, meta),
        name: (meta && meta.name) || item.Name || `Предмет ${itemId}`,
        ico: getItemIconUrl(item, meta),
        count: Number(item.Count) || 1,
        weight: getInventoryItemWeightKg(item, itemId, meta),
        _array: arrayName,
        _index: Number(item.Index != null ? item.Index : index),
        _sqlId: item.SqlId || 0,
        _itemId: itemId,
        _data: item.Data || '',
    };

    if (slot.id === 'I_CLOTHES') {
        slot.slot = slot._index;
    }
    if (slot.id === 'I_WEAPON') {
        slot.weapon = itemId;
        const weaponFields = parseWeaponSlotFields(item.Data, itemId);
        slot.ammo = weaponFields.ammo;
        slot.serial = weaponFields.serial;
        slot.wearPercent = weaponFields.wearPercent;
    }

    slot._stackable = isStackableItem(itemId, meta);
    if (slot._stackable) {
        slot._maxStack = getStackableMax(itemId, meta);
    }

    if (item.remoteId != null && item.remoteId !== undefined) {
        slot.remoteId = Number(item.remoteId);
    }

    return slot;
}

function getEquippedIdentityKeys(accessoriesList) {
    const keys = new Set();
    (accessoriesList || []).forEach((item) => {
        if (!item || !item.ItemId || Number(item.ItemId) === 0) return;
        const sqlId = Number(item.SqlId);
        if (sqlId) keys.add(`sql:${sqlId}`);
    });
    return keys;
}

function isInventoryDuplicateOfEquipped(item, equippedKeys) {
    if (!item || !item.ItemId || Number(item.ItemId) === 0) return false;
    const meta = getItemMeta(item.ItemId);
    if (!isClothesItem(item.ItemId, meta)) return false;
    const sqlId = Number(item.SqlId);
    return !!(sqlId && equippedKeys.has(`sql:${sqlId}`));
}

function filterInventoryNotEquipped(inventoryList, accessoriesList) {
    const equippedKeys = getEquippedIdentityKeys(accessoriesList);
    return (inventoryList || []).filter((item) => !isInventoryDuplicateOfEquipped(item, equippedKeys));
}

function removeEquippedFromLocationList(list, equippedItem) {
    if (!list || !equippedItem || !equippedItem.ItemId) return list;
    const sqlId = Number(equippedItem.SqlId);
    if (sqlId) {
        return list.filter((row) => {
            if (!row || !row.ItemId || Number(row.ItemId) === 0) return true;
            return Number(row.SqlId) !== sqlId;
        });
    }
    const sig = `${Number(equippedItem.ItemId)}:${String(equippedItem.Data || '')}`;
    let removed = false;
    return list.filter((row) => {
        if (!row || !row.ItemId || Number(row.ItemId) === 0) return true;
        const meta = getItemMeta(row.ItemId);
        if (!isClothesItem(row.ItemId, meta)) return true;
        if (removed) return true;
        if (`${Number(row.ItemId)}:${String(row.Data || '')}` === sig) {
            removed = true;
            return false;
        }
        return true;
    });
}

function fillArraySlots(list, maxSlot, arrayName) {
    const slots = [];
    for (let i = 0; i < maxSlot; i++) slots.push(emptySlot(i, arrayName));
    (list || []).forEach((item) => {
        const idx = Number(item.Index);
        if (idx >= 0 && idx < maxSlot) slots[idx] = convertItemSlot(item, idx, arrayName);
    });
    return slots;
}

/** Показывает до maxSlot предметов в сетке, сохраняя серверный Index в _index. */
function fillInventorySlotsCompact(list, maxSlot, arrayName) {
    const slots = [];
    for (let i = 0; i < maxSlot; i++) slots.push(emptySlot(i, arrayName));
    const sorted = (list || [])
        .filter((item) => item && Number(item.ItemId) !== 0)
        .sort((a, b) => Number(a.Index) - Number(b.Index));
    for (let grid = 0; grid < sorted.length && grid < maxSlot; grid++) {
        const item = sorted[grid];
        const serverIdx = Number(item.Index);
        slots[grid] = convertItemSlot(item, serverIdx, arrayName);
    }
    return slots;
}

function calcInventoryListWeightKg(inventoryList) {
    let weight = 0;
    (inventoryList || []).forEach((item) => {
        if (!item || !item.ItemId || Number(item.ItemId) === 0) return;
        const itemId = Number(item.ItemId);
        const meta = getItemMeta(itemId);
        const count = Number(item.Count) > 0 ? Number(item.Count) : 1;
        weight += getItemUnitWeightKg(itemId, meta) * count;
    });
    return Math.round(weight * 100) / 100;
}

const OTHER_PANEL_TITLES = [
    '',
    'Багажник',
    'Сейф',
    'Шкаф',
    'Шифонер',
    'Склад фракции',
    'Семья',
    'Связка',
    'Рядом',
    'Модификации',
    'Хранилище',
    'Палатка',
    'Ящик',
    'Склад аренды',
    'Сдача нелегала',
    'Лаборатория',
];

function getOtherPanelTitle(otherId, fallbackName) {
    const id = Number(otherId);
    if (OTHER_PANEL_TITLES[id]) return OTHER_PANEL_TITLES[id];
    if (fallbackName && String(fallbackName).trim()) return String(fallbackName);
    return 'Хранилище';
}

function parseNeptuneOtherItemsList(jsonStr) {
    try {
        const parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function convertNeptuneOtherItemsToSlots(itemsList, maxSlot) {
    const max = Number(maxSlot) > 0 ? Number(maxSlot) : MAX_INVENTORY_SLOTS;
    return fillArraySlots(itemsList, max, 'other');
}

function calcSlotsWeight(slots) {
    let weight = 0;
    (slots || []).forEach((slot) => {
        if (slot && slot.id !== 'E') {
            weight += (slot.weight || 0) * (slot.count || 1);
        }
    });
    return Math.round(weight * 100) / 100;
}

function applyOtherPanelToLifeHudPayload(basePayload, otherMeta) {
    if (!otherMeta || !otherMeta.otherId) {
        return {
            ...basePayload,
            type: 'playerInventory',
        };
    }

    const maxSlot = Number(otherMeta.maxSlot) > 0 ? Number(otherMeta.maxSlot) : MAX_INVENTORY_SLOTS;
    const inventoryItems = convertNeptuneOtherItemsToSlots(otherMeta.items || [], maxSlot);
    const inventoryWeight = calcSlotsWeight(inventoryItems);
    const otherId = Number(otherMeta.otherId);
    const warehouseOtherIds = new Set([5, 6, 13]);
    let inventoryMaxWeight = Number(otherMeta.maxWeight) > 0 ? Number(otherMeta.maxWeight) : Math.max(maxSlot * 5, 30);
    if (warehouseOtherIds.has(otherId)) {
        inventoryMaxWeight = 1000000;
    }

    return {
        ...basePayload,
        type: 'playerOpenInventory',
        inventoryItems,
        inventoryWeight,
        inventoryMaxWeight,
        inventoryName: getOtherPanelTitle(otherMeta.otherId, otherMeta.otherName).toUpperCase(),
        otherId,
    };
}

function mergeUpdateOtherItemsList(itemsList, slotId, slotJson) {
    const list = Array.isArray(itemsList) ? [...itemsList] : [];
    const idx = Number(slotId);
    let item = null;
    try {
        item = typeof slotJson === 'string' ? JSON.parse(slotJson) : slotJson;
    } catch (e) {
        item = null;
    }

    const pos = list.findIndex((row) => Number(row.Index) === idx);
    const itemId = item ? Number(item.ItemId) : 0;
    if (!item || !itemId || Number.isNaN(itemId)) {
        if (pos >= 0) list.splice(pos, 1);
    } else if (pos >= 0) {
        list[pos] = item;
    } else {
        list.push(item);
    }
    return list;
}

function convertNeptuneInventoryToLifeHud(jsonStr, options = {}) {
    let parsed = {};
    try {
        parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    } catch (e) {
        parsed = {};
    }
    if (!parsed || typeof parsed !== 'object') {
        parsed = {};
    }

    const clothesKeys = ['glasses', 'hat', 'mask', 'ears', 'top', 'armor', 'under', 'legs', 'foot', 'watch', 'accessories', 'bracelets', 'gloves'];
    const clothes = {};
    clothesKeys.forEach((key) => {
        clothes[key] = emptySlot(-1, 'accessories');
    });

    (parsed.accessories || []).forEach((item) => {
        if (!item || !item.ItemId) return;
        const idx = Number(item.Index);
        const key = ACCESSORY_INDEX_TO_CLOTHES_KEY[idx];
        if (!key) return;
        const slot = convertItemSlot(item, idx, 'accessories');
        slot.slot = idx;
        clothes[key] = slot;
    });

    const inventoryFiltered = filterInventoryNotEquipped(parsed.inventory, parsed.accessories);
    const items = fillArraySlots(inventoryFiltered, MAX_INVENTORY_SLOTS, 'inventory');
    const weapons = [];
    for (let i = 0; i < WEAPON_UI_SLOTS; i++) weapons.push(emptySlot(i, 'fastSlots'));
    (parsed.fastSlots || []).forEach((item) => {
        const idx = Number(item.Index);
        if (idx >= 0 && idx < WEAPON_UI_SLOTS) {
            weapons[idx] = convertItemSlot(item, idx, 'fastSlots');
        }
    });

    const weight = calcInventoryListWeightKg(inventoryFiltered);

    return {
        type: 'playerInventory',
        enableCenterInventory: !!options.enableCenterInventory,
        weight: weight,
        maxWeight: MAX_INVENTORY_WEIGHT_KG,
        fastSlotAmmo: buildFastSlotAmmoOverlay(weapons),
        player: {
            mood: Number(options.mood) || 0,
            satiety: Number(options.satiety) || 0,
        },
        clothes,
        weapons,
        items,
    };
}

function mergeUpdateSlot(cacheJson, location, slotId, slotJson) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    const locationKey = String(location || '').toLowerCase();
    if (!parsed[locationKey]) parsed[locationKey] = [];
    const list = parsed[locationKey];
    const idx = Number(slotId);
    let item = null;
    try {
        item = typeof slotJson === 'string' ? JSON.parse(slotJson) : slotJson;
    } catch (e) {
        item = null;
    }

    const pos = list.findIndex((row) => Number(row.Index) === idx);
    const itemId = item ? Number(item.ItemId) : 0;
    if (!item || !itemId || Number.isNaN(itemId)) {
        if (pos >= 0) list.splice(pos, 1);
    } else if (pos >= 0) {
        list[pos] = item;
    } else {
        list.push(item);
    }

    if (locationKey === 'accessories' && item && itemId) {
        if (parsed.inventory) {
            parsed.inventory = removeEquippedFromLocationList(parsed.inventory, item);
        }
    } else if (locationKey === 'inventory' && item && itemId && isClothesItem(itemId, getItemMeta(itemId))) {
        if (parsed.accessories) {
            parsed.accessories = removeEquippedFromLocationList(parsed.accessories, item);
        }
    }

    return JSON.stringify(parsed);
}

function applyCacheInventoryMove(cacheJson, fromSlotId, toSlotId) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.inventory) parsed.inventory = [];

    const fromIdx = Number(fromSlotId);
    const toIdx = Number(toSlotId);
    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx) || fromIdx === toIdx) {
        return JSON.stringify(parsed);
    }

    const list = parsed.inventory;
    let fromItem = null;
    let toItem = null;

    for (let i = 0; i < list.length; i++) {
        const row = list[i];
        if (!row) continue;
        const idx = Number(row.Index);
        if (idx === fromIdx) fromItem = row;
        if (idx === toIdx) toItem = row;
    }

    if (!fromItem || !fromItem.ItemId || Number(fromItem.ItemId) === 0) {
        return JSON.stringify(parsed);
    }

    const toHasItem = toItem && toItem.ItemId && Number(toItem.ItemId) !== 0;
    const next = list.filter((row) => {
        if (!row) return false;
        const idx = Number(row.Index);
        return idx !== fromIdx && idx !== toIdx;
    });

    if (toHasItem) {
        const fromId = Number(fromItem.ItemId);
        const toId = Number(toItem.ItemId);
        if (fromId === toId && fromId !== 0) {
            const fromCount = Number(fromItem.Count) || 1;
            const toCount = Number(toItem.Count) || 1;
            next.push({ ...toItem, Count: toCount + fromCount, Index: toIdx });
            parsed.inventory = next;
            return JSON.stringify(parsed);
        }
        next.push({ ...toItem, Index: fromIdx });
    }
    next.push({ ...fromItem, Index: toIdx });

    parsed.inventory = next;
    return JSON.stringify(parsed);
}

function applyCacheInventoryToFastSlot(cacheJson, invSlotId, fastSlotId) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.inventory) parsed.inventory = [];
    if (!parsed.fastSlots) parsed.fastSlots = [];

    const invIdx = Number(invSlotId);
    const fastIdx = Number(fastSlotId);
    if (Number.isNaN(invIdx) || Number.isNaN(fastIdx)) {
        return JSON.stringify(parsed);
    }

    const fromInv = findListRowByIndex(parsed.inventory, invIdx);
    if (!fromInv || !fromInv.item.ItemId || Number(fromInv.item.ItemId) === 0) {
        return JSON.stringify(parsed);
    }

    const fromMeta = getItemMeta(fromInv.item.ItemId);
    if (!isWeaponItem(fromInv.item.ItemId, fromMeta)) {
        return JSON.stringify(parsed);
    }

    const toFast = findListRowByIndex(parsed.fastSlots, fastIdx);
    const toHasItem = toFast && toFast.item.ItemId && Number(toFast.item.ItemId) !== 0;

    parsed.inventory.splice(fromInv.pos, 1);
    if (toFast) {
        parsed.fastSlots.splice(toFast.pos, 1);
    }

    parsed.fastSlots.push({ ...fromInv.item, Index: fastIdx });
    if (toHasItem) {
        parsed.inventory.push({ ...toFast.item, Index: invIdx });
    }

    return JSON.stringify(parsed);
}

function applyCacheFastSlotToInventory(cacheJson, fastSlotId, invSlotId) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.inventory) parsed.inventory = [];
    if (!parsed.fastSlots) parsed.fastSlots = [];

    const fastIdx = Number(fastSlotId);
    const invIdx = Number(invSlotId);
    if (Number.isNaN(fastIdx) || Number.isNaN(invIdx)) {
        return JSON.stringify(parsed);
    }

    const fromFast = findListRowByIndex(parsed.fastSlots, fastIdx);
    if (!fromFast || !fromFast.item.ItemId || Number(fromFast.item.ItemId) === 0) {
        return JSON.stringify(parsed);
    }

    const toInv = findListRowByIndex(parsed.inventory, invIdx);
    const toHasItem = toInv && toInv.item.ItemId && Number(toInv.item.ItemId) !== 0;

    parsed.fastSlots.splice(fromFast.pos, 1);
    if (toInv) {
        parsed.inventory.splice(toInv.pos, 1);
    }

    parsed.inventory.push({ ...fromFast.item, Index: invIdx });
    if (toHasItem) {
        parsed.fastSlots.push({ ...toInv.item, Index: fastIdx });
    }

    return JSON.stringify(parsed);
}

function applyCacheFastSlotSwap(cacheJson, fromSlotId, toSlotId) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.fastSlots) parsed.fastSlots = [];

    const fromIdx = Number(fromSlotId);
    const toIdx = Number(toSlotId);
    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx) || fromIdx === toIdx) {
        return JSON.stringify(parsed);
    }

    const fromFast = findListRowByIndex(parsed.fastSlots, fromIdx);
    if (!fromFast || !fromFast.item.ItemId || Number(fromFast.item.ItemId) === 0) {
        return JSON.stringify(parsed);
    }

    const toFast = findListRowByIndex(parsed.fastSlots, toIdx);
    const toHasItem = toFast && toFast.item.ItemId && Number(toFast.item.ItemId) !== 0;

    parsed.fastSlots.splice(fromFast.pos, 1);
    if (toFast) {
        parsed.fastSlots.splice(toFast.pos, 1);
    }

    parsed.fastSlots.push({ ...fromFast.item, Index: toIdx });
    if (toHasItem) {
        parsed.fastSlots.push({ ...toFast.item, Index: fromIdx });
    }

    return JSON.stringify(parsed);
}

const ITEM_ID_TO_ACCESSORY_INDEX = {
    '-1': 1,
    '-2': 2,
    '-3': 12,
    '-4': 9,
    '-5': 8,
    '-6': 13,
    '-7': 4,
    '-8': 6,
    '-9': 7,
    '-10': 14,
    '-11': 5,
    '-12': 0,
    '-13': 3,
    '-14': 11,
    '-15': 10,
    12: 8,
    15: 8,
};

function getAccessoryIndexForItemId(itemId) {
    const key = String(itemId);
    if (Object.prototype.hasOwnProperty.call(ITEM_ID_TO_ACCESSORY_INDEX, key)) {
        return ITEM_ID_TO_ACCESSORY_INDEX[key];
    }
    return null;
}

function findListRowByIndex(list, index) {
    const idx = Number(index);
    for (let i = 0; i < (list || []).length; i++) {
        if (Number(list[i].Index) === idx) {
            return { item: list[i], pos: i };
        }
    }
    return null;
}

function findFirstFreeInventoryIndex(invList, maxSlots = MAX_INVENTORY_SLOTS) {
    const used = new Set();
    (invList || []).forEach((row) => {
        if (!row) return;
        const i = Number(row.Index);
        if (i >= 0 && i < maxSlots) used.add(i);
    });
    for (let i = 0; i < maxSlots; i++) {
        if (!used.has(i)) return i;
    }
    return -1;
}

function applyCacheInventoryUse(cacheJson, arrayName, index) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    const arr = String(arrayName);
    const slotIdx = Number(index);
    if (Number.isNaN(slotIdx)) {
        return JSON.stringify(parsed);
    }

    if (arr === 'accessories') {
        if (!parsed.accessories) parsed.accessories = [];
        if (!parsed.inventory) parsed.inventory = [];

        const found = findListRowByIndex(parsed.accessories, slotIdx);
        if (!found || !found.item.ItemId || Number(found.item.ItemId) === 0) {
            return JSON.stringify(parsed);
        }

        const freeIdx = findFirstFreeInventoryIndex(parsed.inventory);
        if (freeIdx < 0) {
            return JSON.stringify(parsed);
        }

        parsed.accessories.splice(found.pos, 1);
        parsed.inventory.push({ ...found.item, Index: freeIdx });
        return JSON.stringify(parsed);
    }

    if (arr === 'inventory') {
        if (!parsed.inventory) parsed.inventory = [];
        if (!parsed.accessories) parsed.accessories = [];

        const found = findListRowByIndex(parsed.inventory, slotIdx);
        if (!found || !found.item.ItemId || Number(found.item.ItemId) === 0) {
            return JSON.stringify(parsed);
        }

        const accIndex = getAccessoryIndexForItemId(found.item.ItemId);
        if (accIndex == null) {
            return JSON.stringify(parsed);
        }

        const equipped = findListRowByIndex(parsed.accessories, accIndex);
        parsed.inventory.splice(found.pos, 1);

        if (equipped) {
            parsed.accessories.splice(equipped.pos, 1);
            parsed.inventory.push({ ...equipped.item, Index: slotIdx });
        }

        parsed.accessories.push({ ...found.item, Index: accIndex });
        parsed.inventory = removeEquippedFromLocationList(parsed.inventory, found.item);
        return JSON.stringify(parsed);
    }

    return JSON.stringify(parsed);
}

function applyCacheAccessoryToInventory(cacheJson, accSlotId, invSlotId) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.accessories) parsed.accessories = [];
    if (!parsed.inventory) parsed.inventory = [];

    const accIdx = Number(accSlotId);
    const invIdx = Number(invSlotId);
    if (Number.isNaN(accIdx) || Number.isNaN(invIdx)) {
        return JSON.stringify(parsed);
    }

    const fromAcc = findListRowByIndex(parsed.accessories, accIdx);
    if (!fromAcc || !fromAcc.item.ItemId || Number(fromAcc.item.ItemId) === 0) {
        return JSON.stringify(parsed);
    }

    const toInv = findListRowByIndex(parsed.inventory, invIdx);
    const toHasItem = toInv && toInv.item.ItemId && Number(toInv.item.ItemId) !== 0;

    parsed.accessories.splice(fromAcc.pos, 1);
    if (toInv) {
        parsed.inventory.splice(toInv.pos, 1);
    }

    parsed.inventory.push({ ...fromAcc.item, Index: invIdx });
    if (toHasItem) {
        parsed.accessories.push({ ...toInv.item, Index: accIdx });
    }

    return JSON.stringify(parsed);
}

function applyNeptuneListMove(list, fromSlotId, toSlotId) {
    const fromIdx = Number(fromSlotId);
    const toIdx = Number(toSlotId);
    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx) || fromIdx === toIdx) {
        return Array.isArray(list) ? [...list] : [];
    }

    const source = Array.isArray(list) ? list : [];
    let fromItem = null;
    let toItem = null;

    for (let i = 0; i < source.length; i++) {
        const row = source[i];
        if (!row) continue;
        const idx = Number(row.Index);
        if (idx === fromIdx) fromItem = row;
        if (idx === toIdx) toItem = row;
    }

    if (!fromItem || !fromItem.ItemId || Number(fromItem.ItemId) === 0) {
        return [...source];
    }

    const toHasItem = toItem && toItem.ItemId && Number(toItem.ItemId) !== 0;
    const next = source.filter((row) => {
        if (!row) return false;
        const idx = Number(row.Index);
        return idx !== fromIdx && idx !== toIdx;
    });

    if (toHasItem) {
        next.push({ ...toItem, Index: fromIdx });
    }
    next.push({ ...fromItem, Index: toIdx });
    return next;
}

function applyNeptuneListCrossMove(fromList, toList, fromSlotId, toSlotId) {
    const fromIdx = Number(fromSlotId);
    const toIdx = Number(toSlotId);
    const srcList = Array.isArray(fromList) ? [...fromList] : [];
    const dstList = Array.isArray(toList) ? [...toList] : [];

    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx)) {
        return { fromList: srcList, toList: dstList };
    }

    let fromItem = null;
    let toItem = null;

    srcList.forEach((row) => {
        if (row && Number(row.Index) === fromIdx) fromItem = row;
    });
    dstList.forEach((row) => {
        if (row && Number(row.Index) === toIdx) toItem = row;
    });

    if (!fromItem || !fromItem.ItemId || Number(fromItem.ItemId) === 0) {
        return { fromList: srcList, toList: dstList };
    }

    const toHasItem = toItem && toItem.ItemId && Number(toItem.ItemId) !== 0;
    const nextFrom = srcList.filter((row) => !row || Number(row.Index) !== fromIdx);
    let nextTo = dstList.filter((row) => !row || Number(row.Index) !== toIdx);

    if (toHasItem) {
        nextFrom.push({ ...toItem, Index: fromIdx });
    }
    nextTo.push({ ...fromItem, Index: toIdx });

    return { fromList: nextFrom, toList: nextTo };
}

function applyNeptuneListCrossMoveStack(fromList, toList, fromSlotId, toSlotId, splitCount) {
    const fromIdx = Number(fromSlotId);
    const toIdx = Number(toSlotId);
    const srcList = Array.isArray(fromList) ? [...fromList] : [];
    const dstList = Array.isArray(toList) ? [...toList] : [];

    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx)) {
        return { fromList: srcList, toList: dstList };
    }

    let fromItem = null;
    let toItem = null;
    srcList.forEach((row) => {
        if (row && Number(row.Index) === fromIdx) fromItem = row;
    });
    dstList.forEach((row) => {
        if (row && Number(row.Index) === toIdx) toItem = row;
    });

    if (!fromItem || !fromItem.ItemId || Number(fromItem.ItemId) === 0) {
        return { fromList: srcList, toList: dstList };
    }

    const fromCount = Number(fromItem.Count) || 1;
    const moveAmount = splitCount != null && splitCount > 0 ? Math.min(splitCount, fromCount) : fromCount;

    if (toItem && toItem.ItemId && Number(toItem.ItemId) !== 0
        && Number(toItem.ItemId) !== Number(fromItem.ItemId)) {
        return { fromList: srcList, toList: dstList };
    }

    let nextFrom = srcList.filter((row) => !row || Number(row.Index) !== fromIdx);
    const leftCount = fromCount - moveAmount;
    if (leftCount > 0) {
        nextFrom.push({ ...fromItem, Count: leftCount, Index: fromIdx });
    }

    let nextTo = dstList.filter((row) => !row || Number(row.Index) !== toIdx);
    if (toItem && toItem.ItemId && Number(toItem.ItemId) === Number(fromItem.ItemId)) {
        nextTo.push({
            ...toItem,
            Count: (Number(toItem.Count) || 1) + moveAmount,
            Index: toIdx,
        });
    } else {
        nextTo.push({ ...fromItem, Count: moveAmount, Index: toIdx });
    }

    return { fromList: nextFrom, toList: nextTo };
}

function applyNeptuneListStackMove(list, fromSlotId, toSlotId, splitCount) {
    const fromIdx = Number(fromSlotId);
    const toIdx = Number(toSlotId);
    const count = Number(splitCount);
    const moved = applyNeptuneListCrossMoveStack(list, list, fromIdx, toIdx, count);
    return moved.toList;
}

function applyCacheTradeMove(cacheJson, fromArray, fromIndex, toArray, toIndex, moveCount) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.inventory) parsed.inventory = [];
    if (!parsed.trade) parsed.trade = [];
    if (!parsed.with_trade) parsed.with_trade = [];

    const fromArr = String(fromArray || '').toLowerCase();
    const toArr = String(toArray || '').toLowerCase();
    const fromIdx = Number(fromIndex);
    const toIdx = Number(toIndex);
    const count = Number(moveCount);

    if (fromArr === toArr && fromArr === 'inventory') {
        if (count > 0) {
            parsed.inventory = applyNeptuneListStackMove(parsed.inventory, fromIdx, toIdx, count);
        } else {
            parsed.inventory = applyNeptuneListMove(parsed.inventory, fromIdx, toIdx);
        }
        return JSON.stringify(parsed);
    }

    if (fromArr === toArr && fromArr === 'trade') {
        parsed.trade = applyNeptuneListMove(parsed.trade, fromIdx, toIdx);
        return JSON.stringify(parsed);
    }

    if (fromArr === 'inventory' && toArr === 'trade') {
        const moved = applyNeptuneListCrossMoveStack(
            parsed.inventory,
            parsed.trade,
            fromIdx,
            toIdx,
            count > 0 ? count : null
        );
        parsed.inventory = moved.fromList;
        parsed.trade = moved.toList;
        return JSON.stringify(parsed);
    }

    if (fromArr === 'trade' && toArr === 'inventory') {
        const moved = applyNeptuneListCrossMoveStack(
            parsed.trade,
            parsed.inventory,
            fromIdx,
            toIdx,
            count > 0 ? count : null
        );
        parsed.trade = moved.fromList;
        parsed.inventory = moved.toList;
        return JSON.stringify(parsed);
    }

    return JSON.stringify(parsed);
}

function applyCacheCrossPanelMove(cacheJson, otherItems, fromArray, fromIndex, toArray, toIndex) {
    let parsed = {};
    try {
        parsed = typeof cacheJson === 'string' ? JSON.parse(cacheJson) : cacheJson;
    } catch (e) {
        parsed = {};
    }

    if (!parsed.inventory) parsed.inventory = [];

    const fromArr = String(fromArray);
    const toArr = String(toArray);
    const fromIdx = Number(fromIndex);
    const toIdx = Number(toIndex);
    let other = Array.isArray(otherItems) ? otherItems : [];

    if (fromArr === toArr && fromArr === 'inventory') {
        parsed.inventory = applyNeptuneListMove(parsed.inventory, fromIdx, toIdx);
    } else if (fromArr === toArr && fromArr === 'other') {
        other = applyNeptuneListMove(other, fromIdx, toIdx);
    } else if (fromArr === 'inventory' && toArr === 'other') {
        const moved = applyNeptuneListCrossMove(parsed.inventory, other, fromIdx, toIdx);
        parsed.inventory = moved.fromList;
        other = moved.toList;
    } else if (fromArr === 'other' && toArr === 'inventory') {
        const moved = applyNeptuneListCrossMove(other, parsed.inventory, fromIdx, toIdx);
        other = moved.fromList;
        parsed.inventory = moved.toList;
    }

    return {
        cache: JSON.stringify(parsed),
        otherItems: other,
    };
}

module.exports = {
    convertNeptuneInventoryToLifeHud,
    applyOtherPanelToLifeHudPayload,
    parseNeptuneOtherItemsList,
    mergeUpdateOtherItemsList,
    getOtherPanelTitle,
    mergeUpdateSlot,
    applyCacheTradeMove,
    applyCacheCrossPanelMove,
    applyCacheInventoryMove,
    applyCacheInventoryToFastSlot,
    applyCacheFastSlotToInventory,
    applyCacheFastSlotSwap,
    applyCacheInventoryUse,
    applyCacheAccessoryToInventory,
    isStackableItem,
    getItemUnitWeightKg,
    isWeaponItem,
    MAX_INVENTORY_WEIGHT_KG,
    CLOTHES_KEY_TO_ACCESSORY_INDEX,
    ACCESSORY_INDEX_TO_CLOTHES_KEY,
};
