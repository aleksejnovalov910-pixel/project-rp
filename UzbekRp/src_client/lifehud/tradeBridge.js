const {
    convertNeptuneInventoryToLifeHud,
    mergeUpdateSlot,
    applyCacheTradeMove,
    MAX_INVENTORY_WEIGHT_KG,
} = require('./inventoryConvert.js');

const TRADE_SLOT_COUNT = 6;

let tradeInventoryCache = null;
let tradePartnerName = '';
let tradeYourMoney = 0;
let tradeWithMoney = 0;
let tradeYourStatus = false;
let tradeWithStatus = false;
let tradeYourStatusChange = false;
let tradeClosing = false;
let tradeRenderBound = false;

function hideTradeHudPanels() {
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudKeepInventoryOpen = true;' +
        'window.__lifeHudForceHide = true;' +
        'window.__lifeHudForceShowNative = false;' +
        'window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}' +
        'if(typeof window.__lifeHudHidePanelsOnly==="function"){window.__lifeHudHidePanelsOnly();}' +
        'else if(typeof UI_showUI==="function"){UI_showUI(false);}'
    );
}

function restoreTradeHud() {
    mp.gui.emmit(
        'window.__lifeHudForceHide = false;' +
        'window.__lifeHudKeepInventoryOpen = false;'
    );
    if (typeof global.restoreLifeHudGameOverlay === 'function') {
        global.restoreLifeHudGameOverlay();
    } else {
        mp.events.call('showHUD', true);
        mp.gui.emmit(
            'window.hudStore.isHudVisible(true);' +
            'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(true);}' +
            'if(typeof UI_showUI==="function"){UI_showUI(true);}'
        );
    }
}

function bindTradeRenderLock() {
    if (tradeRenderBound) return;
    tradeRenderBound = true;
    gm.events.add('render', () => {
        if (!global.inventoryTradeActive) return;
        mp.game.controls.disableAllControlActions(0);
        mp.game.controls.disableAllControlActions(1);
        mp.game.controls.disableAllControlActions(2);
    });
}

function getPlayerMoney() {
    try {
        if (global._playerMenuCharData && global._playerMenuCharData.Money != null) {
            return Number(global._playerMenuCharData.Money) || 0;
        }
    } catch (e) {}
    try {
        if (global.localplayer && global.localplayer.getVariable) {
            const m = global.localplayer.getVariable('Money');
            if (m != null) return Number(m) || 0;
        }
    } catch (e2) {}
    try {
        if (typeof global.getPlayerMoney === 'function') return Number(global.getPlayerMoney()) || 0;
    } catch (e3) {}
    return 0;
}

function emptyTradeSlots() {
    const slots = [];
    for (let i = 0; i < TRADE_SLOT_COUNT; i++) {
        slots.push({
            id: 'E',
            name: '',
            ico: 'E',
            count: 0,
            weight: 0.1,
            _array: 'trade',
            _index: i,
        });
    }
    return slots;
}

function convertTradeSlotList(list, arrayName) {
    const slots = emptyTradeSlots();
    (list || []).forEach((item) => {
        if (!item || !item.ItemId || Number(item.ItemId) === 0) return;
        const idx = Number(item.Index);
        if (Number.isNaN(idx) || idx < 0 || idx >= TRADE_SLOT_COUNT) return;

        const converted = convertNeptuneInventoryToLifeHud(
            JSON.stringify({ inventory: [{ ...item, Index: 0 }], accessories: [], fastSlots: [] }),
            { enableCenterInventory: false, satiety: 100, mood: 100 }
        ).items[0];

        if (converted && converted.id !== 'E') {
            slots[idx] = {
                ...converted,
                _array: arrayName,
                _index: idx,
            };
        }
    });
    return slots;
}

function buildReceiveLines(withTradeList) {
    return convertTradeSlotList(withTradeList, 'with_trade')
        .filter((slot) => slot && slot.id !== 'E' && slot.count > 0)
        .map((slot) => {
            const name = slot.name || 'Предмет';
            return slot.count > 1 ? `${name} x${slot.count}` : name;
        });
}

function buildTradePayload() {
    let parsed = {};
    try {
        parsed = tradeInventoryCache ? JSON.parse(tradeInventoryCache) : {};
    } catch (e) {
        parsed = {};
    }
    if (!parsed || typeof parsed !== 'object') {
        parsed = {};
    }

    if (!parsed.trade) parsed.trade = [];
    if (!parsed.with_trade) parsed.with_trade = [];

    const cacheJson = tradeInventoryCache || JSON.stringify({
        accessories: [],
        inventory: [],
        fastSlots: [],
        trade: parsed.trade,
        with_trade: parsed.with_trade,
    });

    const base = convertNeptuneInventoryToLifeHud(cacheJson, {
        enableCenterInventory: false,
        satiety: global.lifeHudNeedsStats?.satiety ?? 100,
        mood: global.lifeHudNeedsStats?.mood ?? 100,
    });

    const tradeItems = convertTradeSlotList(parsed.trade, 'trade');
    const receiveLines = buildReceiveLines(parsed.with_trade);

    return {
        type: 'playerInventoryTrade',
        traderName: tradePartnerName,
        playerMoney: getPlayerMoney(),
        maxWeight: MAX_INVENTORY_WEIGHT_KG,
        weight: base.weight || 0,
        items: base.items || [],
        tradeItems,
        yourMoney: tradeYourMoney,
        withMoney: tradeWithMoney,
        yourStatus: tradeYourStatus,
        withStatus: tradeWithStatus,
        yourStatusChange: tradeYourStatusChange,
        receiveLines,
    };
}

function syncMainInventoryFromTradeCache() {
    if (!tradeInventoryCache) return;
    try {
        const parsed = JSON.parse(tradeInventoryCache);
        const cache = JSON.stringify({
            accessories: parsed.accessories || [],
            inventory: parsed.inventory || [],
            fastSlots: parsed.fastSlots || [],
        });
        if (typeof global.syncLifeHudInventoryCache === 'function') {
            global.syncLifeHudInventoryCache(cache);
        }
    } catch (e) {}
}

function pushTradeUi() {
    if (!global.inventoryTradeActive) return false;
    syncMainInventoryFromTradeCache();
    const payload = buildTradePayload();
    try {
        const json = JSON.stringify(payload);
        mp.gui.emmit(`window.lifeHud_applyPlayerTradePayload && window.lifeHud_applyPlayerTradePayload(${JSON.stringify(json)})`);
    } catch (e) {}
    return true;
}

function resetTradeState() {
    tradeInventoryCache = null;
    tradePartnerName = '';
    tradeYourMoney = 0;
    tradeWithMoney = 0;
    tradeYourStatus = false;
    tradeWithStatus = false;
    tradeYourStatusChange = false;
}

function openPlayerTrade(partnerName) {
    if (tradeClosing) return;

    global.inventoryTradeActive = true;
    tradePartnerName = String(partnerName || '').trim();
    tradeYourMoney = 0;
    tradeWithMoney = 0;
    tradeYourStatus = false;
    tradeWithStatus = false;
    tradeYourStatusChange = false;

    if (typeof global.hideLifeHudInventoryUiForTrade === 'function') {
        global.hideLifeHudInventoryUiForTrade();
    } else if (global.lifeHudInventoryOpen && typeof global.closeLifeHudInventory === 'function') {
        global.closeLifeHudInventory();
    }

    if (!global.myStats) mp.events.callRemote('server.gamemenu.updatestats');

    bindTradeRenderLock();

    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }

    global.menuOpen(false);

    const payload = buildTradePayload();
    const payloadJson = JSON.stringify(payload);

    try {
        mp.gui.emmit(
            `(async function(){
                try {
                    if (typeof window.ensureMenusLoaded === 'function') await window.ensureMenusLoaded();
                    if (typeof window.lifeHud_openEmbeddedMenu === 'function') {
                        window.lifeHud_openEmbeddedMenu('playerTrade', ${JSON.stringify(payloadJson)});
                    } else if (typeof window.lifeHud_applyPlayerTradePayload === 'function') {
                        window.lifeHud_applyPlayerTradePayload(${JSON.stringify(payloadJson)});
                    }
                } catch (e) {
                    console.error('[playerTrade] CEF open failed', e);
                }
            })();`
        );

        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('playerTrade', payload);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/tradeBridge', 'openPlayerTrade', e.toString());
    }

    setTimeout(() => {
        if (!global.inventoryTradeActive) return;
        if (typeof global.hideLifeHudGameOverlay === 'function') {
            global.hideLifeHudGameOverlay();
        } else {
            hideTradeHudPanels();
        }
    }, 250);

    mp.events.callRemote('server.lifehud.inventory.request');
}

function closePlayerTrade(fromServer) {
    if (tradeClosing) return;
    tradeClosing = true;

    syncMainInventoryFromTradeCache();
    global.inventoryTradeActive = false;
    resetTradeState();

    mp.gui.emmit('document.body.classList.remove("lifehud-embedded-menu-front");');
    restoreTradeHud();

    if (typeof global.lifeHudSetActiveMenu === 'function') {
        global.lifeHudSetActiveMenu(null);
    }

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('playerTrade');
    }

    if (!fromServer) {
        mp.events.callRemote('server.gamemenu.inventory.close');
    }

    global.menuClose();
    mp.events.callRemote('server.lifehud.inventory.request');
    tradeClosing = false;
}

global.closePlayerTradeMenu = closePlayerTrade;

mp.events.add('client.lifehud.trade.initData', (json) => {
    if (!global.inventoryTradeActive) return;
    tradeInventoryCache = json;
    if (!parsedHasTradeLists(tradeInventoryCache)) {
        try {
            const parsed = JSON.parse(tradeInventoryCache);
            parsed.trade = parsed.trade || [];
            parsed.with_trade = parsed.with_trade || [];
            tradeInventoryCache = JSON.stringify(parsed);
        } catch (e) {}
    }
    pushTradeUi();
});

function parsedHasTradeLists(cacheJson) {
    try {
        const parsed = JSON.parse(cacheJson);
        return Array.isArray(parsed.trade) && Array.isArray(parsed.with_trade);
    } catch (e) {
        return false;
    }
}

mp.events.add('client.lifehud.trade.updateSlot', (location, slotId, json) => {
    if (!global.inventoryTradeActive || !tradeInventoryCache) return;

    let parsed = {};
    try {
        parsed = JSON.parse(tradeInventoryCache);
    } catch (e) {
        parsed = {};
    }

    if (!parsed.trade) parsed.trade = [];
    if (!parsed.with_trade) parsed.with_trade = [];

    const loc = String(location || '').toLowerCase();
    if (loc === 'trade' || loc === 'with_trade' || loc === 'inventory') {
        tradeInventoryCache = mergeUpdateSlot(JSON.stringify(parsed), loc, slotId, json);
        if (loc === 'trade' || loc === 'with_trade') {
            tradeYourStatus = false;
            tradeYourStatusChange = false;
        }
        pushTradeUi();
    }
});

mp.events.add('client.lifehud.trade.money', (name, value) => {
    if (!global.inventoryTradeActive) return;
    const amount = Number(value) || 0;
    if (name === 'YourMoney') {
        tradeYourMoney = amount;
        tradeYourStatus = false;
        tradeYourStatusChange = false;
    } else if (name === 'WithMoney') {
        tradeWithMoney = amount;
    }
    pushTradeUi();
});

// Optimistic money so UI doesn't flash 0 before server echo
mp.events.add('client.gamemenu.inventory.tradeMoney', (value) => {
    if (!global.inventoryTradeActive) return;
    tradeYourMoney = Math.max(0, Math.floor(Number(value) || 0));
});

mp.events.add('client.lifehud.trade.status', (status) => {
    if (!global.inventoryTradeActive) return;
    const code = Number(status);

    if (code === -1) {
        tradeYourStatus = true;
        return pushTradeUi();
    }
    if (code === -2) {
        tradeYourStatusChange = true;
        return pushTradeUi();
    }
    if (code === -3) {
        tradeYourStatus = false;
        tradeYourStatusChange = false;
        return pushTradeUi();
    }

    const lastWithStatus = tradeWithStatus;
    if (code === 3 || code === 0) {
        // Partner unchecked ready (3) or legacy full reset (0)
        tradeWithStatus = false;
        if (code === 0) {
            tradeYourStatus = false;
            tradeYourStatusChange = false;
        }
    } else if (code === 1) {
        tradeWithStatus = true;
    } else if (code === 2) {
        tradeWithStatus = true;
        // partner confirmed — keep withStatus ready
    }

    if (code === 1 && !tradeYourStatus && !lastWithStatus) {
        mp.gui.emmit(`window.UI_notify_send && window.UI_notify_send('info', '${tradePartnerName} выбрал предметы для трейда!')`);
    }

    pushTradeUi();
});

let lastTradeMoveSig = '';
let lastTradeMoveAt = 0;

mp.events.add('client.lifehud.trade.move', (fromArray, fromIndex, toArray, toIndex, count) => {
    const sig = [fromArray, fromIndex, toArray, toIndex, count].join(':');
    const now = Date.now();
    if (sig === lastTradeMoveSig && now - lastTradeMoveAt < 200) return;
    lastTradeMoveSig = sig;
    lastTradeMoveAt = now;

    const stackCount = global.pInt(count);

    // count<=1 → whole-item move (weapons/clothes/taser); stack path rejects Stack<=1
    if (stackCount > 1) {
        mp.events.callRemote(
            'server.gamemenu.inventory.move.stack',
            String(fromArray),
            global.pInt(fromIndex),
            String(toArray),
            global.pInt(toIndex),
            stackCount
        );
        return;
    }
    mp.events.callRemote(
        'server.gamemenu.inventory.move',
        String(fromArray),
        global.pInt(fromIndex),
        String(toArray),
        global.pInt(toIndex)
    );
});

gm.events.add('client.inventory.InitTradeData', (name) => {
    if (!global.useLifeHudInventory) return;
    openPlayerTrade(name);
});

gm.events.add('client.inventory.InitData', (json) => {
    if (!global.useLifeHudInventory || !global.inventoryTradeActive) return;
    mp.events.call('client.lifehud.trade.initData', json);
});

gm.events.add('client.inventory.UpdateSlot', (location, slotId, json) => {
    if (!global.inventoryTradeActive) return;
    mp.events.call('client.lifehud.trade.updateSlot', location, slotId, json);
});

gm.events.add('client.inventory.tradeMoney', (name, value) => {
    if (!global.inventoryTradeActive) return;
    mp.events.call('client.lifehud.trade.money', name, value);
});

gm.events.add('client.inventory.TradeUpdate', (status) => {
    if (!global.inventoryTradeActive) return;
    mp.events.call('client.lifehud.trade.status', status);
});

gm.events.add('client.inventory.Close', () => {
    if (global.inventoryTradeActive) {
        closePlayerTrade(true);
    }
});

mp.keys.bind(global.Keys.VK_ESCAPE, false, () => {
    if (!global.inventoryTradeActive) return;
    if (typeof global.closePlayerTradeMenu === 'function') {
        global.closePlayerTradeMenu(false);
    }
});
