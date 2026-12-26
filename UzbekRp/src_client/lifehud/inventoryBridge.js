const {
    convertNeptuneInventoryToLifeHud,
    applyOtherPanelToLifeHudPayload,
    parseNeptuneOtherItemsList,
    mergeUpdateOtherItemsList,
    mergeUpdateSlot,
    applyCacheCrossPanelMove,
    applyCacheInventoryMove,
    applyCacheInventoryToFastSlot,
    applyCacheFastSlotToInventory,
    applyCacheFastSlotSwap,
    applyCacheAccessoryToInventory,
    CLOTHES_KEY_TO_ACCESSORY_INDEX,
    ACCESSORY_INDEX_TO_CLOTHES_KEY,
} = require('./inventoryConvert.js');
const { buildFastSlotAmmoOverlay } = require('./weaponItemUtils.js');

global.useLifeHudInventory = true;

let fastSlotAmmoSyncTimer = null;

function pushFastSlotAmmoToCef() {
    if (!global.lifeHudInventoryOpen || !lifeHudInventoryCache) return;
    try {
        const payload = buildLifeHudInventoryPayload();
        const ammoJson = JSON.stringify(payload.fastSlotAmmo || [null, null, null]);
        mp.gui.emmit(`window.lifeHud_applyFastSlotAmmo && window.lifeHud_applyFastSlotAmmo(${JSON.stringify(ammoJson)})`);
    } catch (e) {}
}

function setFastSlotAmmoSync(active) {
    if (!active) {
        if (fastSlotAmmoSyncTimer) {
            clearInterval(fastSlotAmmoSyncTimer);
            fastSlotAmmoSyncTimer = null;
        }
        return;
    }
    if (fastSlotAmmoSyncTimer) return;
    pushFastSlotAmmoToCef();
    fastSlotAmmoSyncTimer = setInterval(pushFastSlotAmmoToCef, 250);
}

function getEnableCenterInventory() {
    try {
        return !!global.enableCenterInventory;
    } catch (e) {
        return false;
    }
}

let lifeHudInventoryCache = null;
let lifeHudOtherMeta = null;
let lifeHudOtherPanelSession = false;
let lifeHudInventoryPendingOpen = false;
let refreshInventoryTimer = null;
let lifeHudInventoryClosing = false;
let inventorySyncToken = 0;
let awaitingInitDataToken = 0;
let inventoryFullSyncTimer = null;
let pendingInventoryRefreshAfterDrag = false;
let clothesUiBumpTimer = null;
let inventoryHudSavedVisible = null;

function hideInventoryHud() {
    if (inventoryHudSavedVisible === null) {
        inventoryHudSavedVisible = global.showhud !== false;
    }
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudKeepInventoryOpen = true;' +
        'window.__lifeHudForceHide = true;' +
        'window.__lifeHudForceShowNative = false;' +
        'window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}' +
        'if(typeof UI_showUI==="function"){UI_showUI(false);}'
    );
}

function restoreInventoryHud() {
    if (inventoryHudSavedVisible === null) return;

    const showHud = inventoryHudSavedVisible;
    inventoryHudSavedVisible = null;

    if (showHud) {
        mp.events.call('showHUD', true);
        mp.gui.emmit(
            'window.__lifeHudForceHide = false;' +
            'window.__lifeHudForceShowNative = true;' +
            'window.__lifeHudKeepInventoryOpen = false;' +
            'if(window.router&&window.router.setHud){window.router.setHud();}' +
            'window.hudStore.isHudVisible(true);' +
            'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(true);}' +
            'if(typeof UI_showUI==="function"){UI_showUI(true);}' +
            'if(typeof window.resyncLifeHudState==="function"){window.resyncLifeHudState();}'
        );
        try {
            if (typeof global.getMinimapAnchor === 'function') {
                global.getMinimapAnchor();
            }
        } catch (e) {}
        mp.gui.emmit('window.__lifeHudForceShowNative = false');
        return;
    }

    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudForceHide = false;' +
        'window.__lifeHudKeepInventoryOpen = false;' +
        'window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}'
    );
}

function setLifeHudInventoryOpen(value) {
    global.lifeHudInventoryOpen = !!value;
    setFastSlotAmmoSync(global.lifeHudInventoryOpen);
}

function buildLifeHudInventoryPayload() {
    const needs = global.lifeHudNeedsStats || { satiety: 100, mood: 100 };
    const base = convertNeptuneInventoryToLifeHud(lifeHudInventoryCache, {
        enableCenterInventory: getEnableCenterInventory(),
        satiety: needs.satiety,
        mood: needs.mood,
    });
    if (lifeHudOtherMeta && lifeHudOtherMeta.otherId) {
        return applyOtherPanelToLifeHudPayload(base, lifeHudOtherMeta);
    }
    return base;
}

function clearLifeHudOtherPanel() {
    lifeHudOtherMeta = null;
}

global.lifeHudHasOtherPanel = () => !!(lifeHudOtherMeta && lifeHudOtherMeta.otherId);

function openLifeHudInventoryWithOther() {
    if (!global.myStats) mp.events.callRemote('server.gamemenu.updatestats');
    global.myStats = true;

    if (global.lifeHudInventoryOpen) {
        pushInventoryUiImmediate();
        return true;
    }

    if (openLifeHudInventoryFromCache()) {
        return true;
    }

    lifeHudInventoryPendingOpen = true;
    if (!lifeHudInventoryCache) {
        requestInventoryRefresh();
    } else {
        openLifeHudInventoryFromCache();
    }
    return true;
}

function pushLifeHudInventoryData() {
    if (!lifeHudInventoryCache || typeof global.lifeHudPushMenuData !== 'function') return false;
    return global.lifeHudPushMenuData('playerInventory', buildLifeHudInventoryPayload());
}

function lifeHudSlotIsEmpty(slot) {
    return !slot || slot.id === 'E' || slot.id === '' || (slot.count != null && Number(slot.count) <= 0);
}

function resolveLifeHudInventorySlot(arrayName, index) {
    if (!lifeHudInventoryCache) return null;

    const payload = buildLifeHudInventoryPayload();
    const serverIndex = global.pInt(index);
    const arr = String(arrayName);

    if (arr === 'fastSlots') {
        const weapons = payload.weapons || [];
        if (serverIndex < 0 || serverIndex >= weapons.length) return null;
        const slot = weapons[serverIndex];
        if (lifeHudSlotIsEmpty(slot)) return null;
        return {
            slot,
            itemId: slot._itemId,
            serverIndex: slot._index != null ? slot._index : serverIndex,
        };
    }

    if (arr === 'accessories') {
        const key = ACCESSORY_INDEX_TO_CLOTHES_KEY[serverIndex];
        if (!key) return null;
        const slot = (payload.clothes || {})[key];
        if (lifeHudSlotIsEmpty(slot)) return null;
        return { slot, itemId: slot._itemId, serverIndex };
    }

    if (arr === 'inventory') {
        const items = payload.items || [];
        for (let i = 0; i < items.length; i++) {
            const slot = items[i];
            if (lifeHudSlotIsEmpty(slot)) continue;
            const slotIndex = slot._index != null ? slot._index : i;
            if (slotIndex === serverIndex) {
                return { slot, itemId: slot._itemId, serverIndex: slotIndex };
            }
        }
        if (serverIndex >= 0 && serverIndex < items.length) {
            const slot = items[serverIndex];
            if (!lifeHudSlotIsEmpty(slot)) {
                return {
                    slot,
                    itemId: slot._itemId,
                    serverIndex: slot._index != null ? slot._index : serverIndex,
                };
            }
        }
    }

    return null;
}

function shouldBlockConsumableInventoryUse(itemId) {
    if (typeof global.isSpankOrAlcoConsumableItem !== 'function') return false;
    if (!global.isSpankOrAlcoConsumableItem(itemId)) return false;
    return typeof global.canUseSpankOrAlcoConsumable === 'function' && !global.canUseSpankOrAlcoConsumable();
}

function tryUseInventoryItem(arrayName, index, itemId) {
    if (typeof global.isConsumableAnimInProgress === 'function' && global.isConsumableAnimInProgress()) return false;

    const resolved = resolveLifeHudInventorySlot(arrayName, index);
    if (!resolved) return false;

    const useItemId = itemId != null ? itemId : resolved.itemId;
    if (useItemId == null) return false;

    if (shouldBlockConsumableInventoryUse(useItemId)) return false;
    if (typeof global.armConsumableUsePending === 'function' && typeof global.isSpankOrAlcoConsumableItem === 'function' && global.isSpankOrAlcoConsumableItem(useItemId)) {
        if (!global.armConsumableUsePending(useItemId)) return false;
    }

    mp.events.callRemote('server.gamemenu.inventory.use', String(arrayName), global.pInt(resolved.serverIndex));
    return true;
}

global.tryUseLifeHudInventorySlot = (arrayName, index) => tryUseInventoryItem(arrayName, index, null);

global.useInventoryCellByGridIndex = (gridIndex) => {
    try {
        if (!lifeHudInventoryCache) return;
        if (typeof global.isConsumableAnimInProgress === 'function' && global.isConsumableAnimInProgress()) return;
        const payload = buildLifeHudInventoryPayload();
        const idx = global.pInt(gridIndex);
        const items = payload.items || [];
        if (idx < 0 || idx >= items.length) return;
        const slot = items[idx];
        if (lifeHudSlotIsEmpty(slot)) return;
        if (shouldBlockConsumableInventoryUse(slot._itemId)) return;
        const serverIndex = slot._index != null ? slot._index : idx;
        tryUseInventoryItem('inventory', serverIndex, slot._itemId);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/inventoryBridge', 'useInventoryCellByGridIndex', e.toString());
    }
};

function emitInventoryBindsToCef() {
    if (typeof global.pushInventoryBindsToCef === 'function') {
        global.pushInventoryBindsToCef();
    }
}

function pushInventoryUiImmediate() {
    if (!global.lifeHudInventoryOpen || !lifeHudInventoryCache) return false;

    const payload = buildLifeHudInventoryPayload();
    let pushed = false;

    if (typeof global.lifeHudPushMenuData === 'function') {
        pushed = global.lifeHudPushMenuData('playerInventory', payload);
    }

    try {
        const payloadJson = JSON.stringify(payload);
        mp.gui.emmit(
            `window.lifeHud_applyInventoryPayload && window.lifeHud_applyInventoryPayload(${JSON.stringify(payloadJson)})`
        );
    } catch (e) {}

    emitInventoryBindsToCef();
    return pushed;
}

global.refreshLifeHudNeedsUi = function () {
    if (global.lifeHudInventoryOpen) {
        pushInventoryUiImmediate();
    }
    if (typeof global.refreshPlayerMenuNeeds === 'function') {
        global.refreshPlayerMenuNeeds();
    }
};

function scheduleClothesActionResync() {
    schedulePostClothesUiBump();
    if (typeof global.scheduleDebouncedFullInventorySync === 'function') {
        global.scheduleDebouncedFullInventorySync();
    }
}

function schedulePostClothesUiBump() {
    if (!global.lifeHudInventoryOpen || !lifeHudInventoryCache) return;

    if (clothesUiBumpTimer) {
        clearTimeout(clothesUiBumpTimer);
    }

    clothesUiBumpTimer = setTimeout(() => {
        clothesUiBumpTimer = null;
        if (!global.lifeHudInventoryOpen) return;
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
    }, 180);
}

function scheduleInventoryUiRefresh() {
    if (!global.lifeHudInventoryOpen) return;

    if (global.lifeHudInventoryDragging) {
        pendingInventoryRefreshAfterDrag = true;
        return;
    }

    if (refreshInventoryTimer) {
        clearTimeout(refreshInventoryTimer);
        refreshInventoryTimer = null;
    }

    refreshInventoryTimer = setTimeout(() => {
        refreshInventoryTimer = null;
        if (!global.lifeHudInventoryOpen) return;
        pushInventoryUiImmediate();
    }, 40);
}

function refreshLifeHudInventoryFromCache() {
    if (!lifeHudInventoryCache) return false;
    if (global.lifeHudInventoryOpen) {
        pushInventoryUiImmediate();
        return true;
    }
    if (pushLifeHudInventoryData()) return true;
    return openLifeHudInventoryFromCache();
}

function openLifeHudInventoryFromCache() {
    if (!lifeHudInventoryCache || typeof global.lifeHudOpenMenu !== 'function') return false;

    if (global.lifeHudInventoryOpen && pushLifeHudInventoryData()) {
        return true;
    }

    const data = buildLifeHudInventoryPayload();

    mp.gui.emmit('document.body.classList.add("lifehud-embedded-menu-front")');
    hideInventoryHud();
    global.lifeHudOpenMenu('playerInventory', data);
    global.menuOpen(true);
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);
    setLifeHudInventoryOpen(true);
    gm.discord(translateText('Смотрит в сумку'));
    return true;
}

function requestInventoryRefresh() {
    inventorySyncToken += 1;
    awaitingInitDataToken = inventorySyncToken;
    mp.events.callRemote('server.lifehud.inventory.request');
}

function scheduleDebouncedFullInventorySync() {
    if (!global.lifeHudInventoryOpen) return;
    if (inventoryFullSyncTimer) {
        clearTimeout(inventoryFullSyncTimer);
    }
    inventoryFullSyncTimer = setTimeout(() => {
        inventoryFullSyncTimer = null;
        if (!global.lifeHudInventoryOpen) return;
        requestInventoryRefresh();
    }, 400);
}

global.requestLifeHudInventoryRefresh = requestInventoryRefresh;
global.scheduleDebouncedFullInventorySync = scheduleDebouncedFullInventorySync;

global.syncLifeHudInventoryCache = (json) => {
    if (!json) return;
    lifeHudInventoryCache = typeof json === 'string' ? json : JSON.stringify(json);
};

global.openLifeHudInventoryFromCache = openLifeHudInventoryFromCache;
global.scheduleLifeHudInventoryRefresh = scheduleInventoryUiRefresh;

function forceLifeHudInventoryUiRefresh() {
    global.lifeHudInventoryDragging = false;
    if (refreshInventoryTimer) {
        clearTimeout(refreshInventoryTimer);
        refreshInventoryTimer = null;
    }
    refreshLifeHudInventoryFromCache();
}

global.forceLifeHudInventoryUiRefresh = forceLifeHudInventoryUiRefresh;

mp.events.add('client.lifehud.inventory.refreshUi', () => {
    if (!global.lifeHudInventoryOpen) return;
    global.lifeHudInventoryDragging = false;
    pushInventoryUiImmediate();
});

mp.events.add('client.lifehud.inventory.afterClothesDrag', () => {
    if (!global.lifeHudInventoryOpen) return;
    global.lifeHudInventoryDragging = false;
    schedulePostClothesUiBump();
});

function applyOptimisticInventoryMove(fromArray, fromIndex, toArray, toIndex) {
    if (String(fromArray) !== 'inventory' || String(toArray) !== 'inventory') return false;
    if (!lifeHudInventoryCache) return false;

    lifeHudInventoryCache = applyCacheInventoryMove(
        lifeHudInventoryCache,
        global.pInt(fromIndex),
        global.pInt(toIndex)
    );

    if (global.lifeHudInventoryOpen) {
        if (refreshInventoryTimer) {
            clearTimeout(refreshInventoryTimer);
            refreshInventoryTimer = null;
        }
        refreshLifeHudInventoryFromCache();
    }
    return true;
}

function applyOptimisticTrunkMove(fromArray, fromIndex, toArray, toIndex) {
    if (!lifeHudInventoryCache || !lifeHudOtherMeta) return false;

    const result = applyCacheCrossPanelMove(
        lifeHudInventoryCache,
        lifeHudOtherMeta.items,
        fromArray,
        fromIndex,
        toArray,
        toIndex
    );

    lifeHudInventoryCache = result.cache;
    lifeHudOtherMeta.items = result.otherItems;
    return true;
}

function sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack) {
    const stackMove = isStack === true || isStack === 1 || isStack === '1' || isStack === 'true';
    if (stackMove) {
        mp.events.callRemote(
            'server.gamemenu.inventory.move.stack',
            String(fromArray),
            global.pInt(fromIndex),
            String(toArray),
            global.pInt(toIndex),
            1
        );
    } else {
        mp.events.callRemote(
            'server.gamemenu.inventory.move',
            String(fromArray),
            global.pInt(fromIndex),
            String(toArray),
            global.pInt(toIndex)
        );
    }
}

const handleLifeHudInventoryMove = (fromArray, fromIndex, toArray, toIndex, isStack) => {
    const stackMove = isStack === true || isStack === 1 || isStack === '1' || isStack === 'true';
    const fromArr = String(fromArray);
    const toArr = String(toArray);

    if (fromArr === 'other' || toArr === 'other') {
        const optimisticOk = applyOptimisticTrunkMove(fromArray, fromIndex, toArray, toIndex);
        global.lifeHudInventoryDragging = false;
        if (optimisticOk) pushInventoryUiImmediate();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    if (!stackMove && fromArr === 'inventory' && toArr === 'inventory') {
        applyOptimisticInventoryMove(fromArray, fromIndex, toArray, toIndex);
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    if (!stackMove && fromArr === 'inventory' && toArr === 'fastSlots' && lifeHudInventoryCache) {
        lifeHudInventoryCache = applyCacheInventoryToFastSlot(
            lifeHudInventoryCache,
            global.pInt(fromIndex),
            global.pInt(toIndex)
        );
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    if (!stackMove && fromArr === 'fastSlots' && toArr === 'inventory' && lifeHudInventoryCache) {
        lifeHudInventoryCache = applyCacheFastSlotToInventory(
            lifeHudInventoryCache,
            global.pInt(fromIndex),
            global.pInt(toIndex)
        );
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    if (!stackMove && fromArr === 'fastSlots' && toArr === 'fastSlots' && lifeHudInventoryCache) {
        lifeHudInventoryCache = applyCacheFastSlotSwap(
            lifeHudInventoryCache,
            global.pInt(fromIndex),
            global.pInt(toIndex)
        );
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    if (!stackMove && fromArr === 'accessories' && toArr === 'inventory' && lifeHudInventoryCache) {
        lifeHudInventoryCache = applyCacheAccessoryToInventory(
            lifeHudInventoryCache,
            global.pInt(fromIndex),
            global.pInt(toIndex)
        );
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    if (!stackMove && (fromArr === 'accessories' || toArr === 'accessories')) {
        scheduleClothesActionResync();
        sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
        return;
    }

    sendInventoryMoveToServer(fromArray, fromIndex, toArray, toIndex, isStack);
};

mp.events.add('client.lifehud.inventory.move', handleLifeHudInventoryMove);

const handleLifeHudInventoryMoveStack = (fromArray, fromIndex, toArray, toIndex, count) => {
    const fromArr = String(fromArray);
    const toArr = String(toArray);
    const moveCount = global.pInt(count);

    if ((fromArr === 'other' || toArr === 'other') && moveCount === 1) {
        const optimisticOk = applyOptimisticTrunkMove(fromArray, fromIndex, toArray, toIndex);
        global.lifeHudInventoryDragging = false;
        if (optimisticOk) {
            pushInventoryUiImmediate();
        }
    }

    mp.events.callRemote(
        'server.gamemenu.inventory.move.stack',
        String(fromArray),
        global.pInt(fromIndex),
        String(toArray),
        global.pInt(toIndex),
        moveCount
    );
    global.lifeHudInventoryDragging = false;
};

mp.events.add('client.lifehud.inventory.move.stack', handleLifeHudInventoryMoveStack);

function scheduleInventoryActionResync() {
    global.lifeHudInventoryDragging = false;
    if (typeof global.scheduleDebouncedFullInventorySync === 'function') {
        global.scheduleDebouncedFullInventorySync();
        return;
    }
    if (global.lifeHudInventoryOpen) {
        pushInventoryUiImmediate();
    }
}

function sendInventoryDropToServer(arrayName, index, count) {
    let position = global.localplayer.position;
    position.z = mp.game.gameplay.getGroundZFor3dCoord(position.x, position.y, position.z, 0.0, false);
    const dropCount = Math.max(1, global.pInt(count));
    mp.events.callRemote(
        'server.gamemenu.inventory.stack',
        String(arrayName),
        global.pInt(index),
        1,
        dropCount
    );
}

function bindLifeHudInvClientEvent(name, handler) {
    gm.events.add(name, handler);
}

bindLifeHudInvClientEvent('client.lifehud.inventory.holsterWeapon', () => {
    if (typeof global.lifeHudHolsterWeapon === 'function') {
        global.lifeHudHolsterWeapon();
        return;
    }
    mp.events.callRemote('server.weapon.holsterHands');
});

bindLifeHudInvClientEvent('client.lifehud.inventory.use', (arrayName, index) => {
    if (!tryUseInventoryItem(arrayName, index, null)) return;
    const arr = String(arrayName);
    if (arr === 'accessories') {
        scheduleClothesActionResync();
    } else {
        scheduleInventoryActionResync();
    }
});

bindLifeHudInvClientEvent('client.lifehud.inventory.drop', (arrayName, index, count) => {
    sendInventoryDropToServer(arrayName, index, count);
    scheduleInventoryActionResync();
});

bindLifeHudInvClientEvent('client.lifehud.inventory.stack', (arrayName, index, stackId, value) => {
    mp.events.callRemote(
        'server.gamemenu.inventory.stack',
        String(arrayName),
        global.pInt(index),
        global.pInt(stackId),
        global.pInt(value)
    );
    scheduleInventoryActionResync();
});

let lifeHudDragSafetyTimer = null;

mp.events.add('client.lifehud.inventory.drag', (active) => {
    const isActive = active === true || active === 1 || active === '1' || active === 'true';
    global.lifeHudInventoryDragging = isActive;

    if (lifeHudDragSafetyTimer) {
        clearTimeout(lifeHudDragSafetyTimer);
        lifeHudDragSafetyTimer = null;
    }

    if (isActive) {
        lifeHudDragSafetyTimer = setTimeout(() => {
            global.lifeHudInventoryDragging = false;
            lifeHudDragSafetyTimer = null;
        }, 4000);
        return;
    }

    global.lifeHudInventoryDragging = false;

    if (pendingInventoryRefreshAfterDrag && global.lifeHudInventoryOpen) {
        pendingInventoryRefreshAfterDrag = false;
        pushInventoryUiImmediate();
    }
});

const _InitDataHandler = (json) => {
    if (global.inventoryTradeActive) return;
    if (awaitingInitDataToken > 0 && awaitingInitDataToken !== inventorySyncToken) {
        return;
    }
    awaitingInitDataToken = 0;

    lifeHudInventoryCache = json;

    if (!global.useLifeHudInventory) return;

    if (lifeHudInventoryPendingOpen) {
        lifeHudInventoryPendingOpen = false;
        if (!openLifeHudInventoryFromCache()) {
            lifeHudInventoryPendingOpen = true;
            requestInventoryRefresh();
        }
        return;
    }

    if (global.lifeHudInventoryOpen) {
        if (global.lifeHudInventoryDragging) {
            pendingInventoryRefreshAfterDrag = true;
            return;
        }
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
    }
};

gm.events.add('client.inventory.InitData', _InitDataHandler);

function handleInventoryUpdateSlot(location, slotId, json) {
    if (global.inventoryTradeActive) return;
    if (!lifeHudInventoryCache && !lifeHudOtherMeta) return;

    const loc = String(location || '').toLowerCase();
    const trunkOpen = global.lifeHudInventoryOpen && lifeHudOtherMeta;

    if (loc === 'other' || loc === 'vehicle') {
        if (lifeHudOtherMeta) {
            lifeHudOtherMeta.items = mergeUpdateOtherItemsList(lifeHudOtherMeta.items, slotId, json);
        }
        if (!global.lifeHudInventoryOpen) return;
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        if (trunkOpen) scheduleDebouncedFullInventorySync();
        return;
    }

    if (!lifeHudInventoryCache) return;

    lifeHudInventoryCache = mergeUpdateSlot(lifeHudInventoryCache, location, slotId, json);

    if (!global.lifeHudInventoryOpen) return;

    if (trunkOpen && (loc === 'inventory' || loc === 'accessories' || loc === 'fastslots')) {
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        scheduleDebouncedFullInventorySync();
        return;
    }

    if (loc === 'accessories' || loc === 'inventory' || loc === 'fastslots') {
        if (global.lifeHudInventoryDragging) {
            pendingInventoryRefreshAfterDrag = true;
            return;
        }
        global.lifeHudInventoryDragging = false;
        pushInventoryUiImmediate();
        return;
    }

    scheduleInventoryUiRefresh();
}

gm.events.add('client.inventory.UpdateSlot', handleInventoryUpdateSlot);

mp.events.add('client.lifehud.inventory.initOther', (otherId, otherName, json, maxSlot, itemId, isArmyCar, isMyTent, maxWeight) => {
    const id = Number(otherId);

    if (!id) {
        clearLifeHudOtherPanel();
        if (global.lifeHudInventoryOpen) {
            pushInventoryUiImmediate();
        }
        return;
    }

    lifeHudOtherPanelSession = true;
    lifeHudOtherMeta = {
        otherId: id,
        otherName: String(otherName || ''),
        maxSlot: global.pInt(maxSlot) || 20,
        maxWeight: global.pInt(maxWeight) || 0,
        items: parseNeptuneOtherItemsList(json),
        selectItemId: String(itemId || ''),
        isArmyCar: !!isArmyCar,
        isMyTent: !!isMyTent,
    };

    openLifeHudInventoryWithOther();
});

mp.events.add('client.lifehud.inventory.clearOther', () => {
    clearLifeHudOtherPanel();
    if (global.lifeHudInventoryOpen) {
        pushInventoryUiImmediate();
    }
});

function closeLifeHudInventory() {
    if (lifeHudInventoryClosing || !global.lifeHudInventoryOpen) return;
    try { mp.events.callRemote("client_trycatch", "inventoryBridge", "closeLifeHudInventory_trace", new Error().stack || "no stack"); } catch(e) {}

    lifeHudInventoryClosing = true;

    if (refreshInventoryTimer) {
        clearTimeout(refreshInventoryTimer);
        refreshInventoryTimer = null;
    }
    if (clothesUiBumpTimer) {
        clearTimeout(clothesUiBumpTimer);
        clothesUiBumpTimer = null;
    }

    global.lifeHudInventoryDragging = false;
    if (lifeHudDragSafetyTimer) {
        clearTimeout(lifeHudDragSafetyTimer);
        lifeHudDragSafetyTimer = null;
    }

    setLifeHudInventoryOpen(false);
    lifeHudInventoryPendingOpen = false;
    global.myStats = false;

    mp.gui.emmit('document.body.classList.remove("lifehud-embedded-menu-front"); window.__lifeHudKeepInventoryOpen = false;');

    mp.events.callRemote('server.gamemenu.inventory.close');

    if (lifeHudOtherMeta || lifeHudOtherPanelSession) {
        mp.events.callRemote('server.gamemenu.inventory.otherclose');
        lifeHudOtherPanelSession = false;
        clearLifeHudOtherPanel();
    }

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('playerInventory');
    }

    mp.gui.emmit('window.lifeHud_resetInventoryDrag && window.lifeHud_resetInventoryDrag()');
    restoreInventoryHud();
    global.menuClose();
    lifeHudInventoryClosing = false;
}

function hideLifeHudInventoryUiForTrade() {
    if (!global.lifeHudInventoryOpen) return;
    setLifeHudInventoryOpen(false);
    lifeHudInventoryPendingOpen = false;
    mp.gui.emmit('document.body.classList.remove("lifehud-embedded-menu-front"); window.__lifeHudKeepInventoryOpen = false;');
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('playerInventory');
    }
    mp.gui.emmit('window.lifeHud_resetInventoryDrag && window.lifeHud_resetInventoryDrag()');
}

global.closeLifeHudInventory = closeLifeHudInventory;
global.hideLifeHudInventoryUiForTrade = hideLifeHudInventoryUiForTrade;
global.hideLifeHudGameOverlay = hideInventoryHud;
global.restoreLifeHudGameOverlay = restoreInventoryHud;

gm.events.add('client.inventory.Close', () => {
    if (global.useLifeHudInventory && global.lifeHudInventoryOpen) {
        closeLifeHudInventory();
    }
});

global.binderFunctions.open_LifeHudInventory = () => {
    if (!global.loggedin || global.chatActive || global.editing || global.cuffed || global.isDeath === true || global.isDemorgan === true || global.attachedtotrunk) return;

    if (global.menuCheck && global.menuCheck() && !global.lifeHudInventoryOpen) return;

    if (global.lifeHudInventoryOpen) {
        closeLifeHudInventory();
        return;
    }

    if (!global.myStats) mp.events.callRemote('server.gamemenu.updatestats');
    global.myStats = true;

    if (openLifeHudInventoryFromCache()) {
        return;
    }

    lifeHudInventoryPendingOpen = true;
    requestInventoryRefresh();
};

global.lifeHudInventoryUnequipClothes = (clothesKey) => {
    const index = CLOTHES_KEY_TO_ACCESSORY_INDEX[clothesKey];
    if (index == null) return;
    mp.events.call('client.lifehud.inventory.use', 'accessories', global.pInt(index));
};
