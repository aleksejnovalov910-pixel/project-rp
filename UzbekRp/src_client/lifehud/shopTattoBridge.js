let tattooShopOpen = false;
let tattooHudSavedVisible = null;
let tattooHudKeepAlive = null;

global.shopTattoCatalog = global.shopTattoCatalog || {};

function parseCatalogJson(json) {
    try {
        const parsed = typeof json === 'string' ? JSON.parse(json || '{}') : (json || {});
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
        return {};
    }
}

function captureTattooHudVisibleState() {
    if (tattooHudSavedVisible !== null) return;

    if (typeof global.shopHudWasVisible === 'boolean') {
        tattooHudSavedVisible = global.shopHudWasVisible;
        return;
    }

    tattooHudSavedVisible = global.showhud !== false;
}

function pushTattooHudHidden() {
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudForceHide=true;' +
        'window.__lifeHudForceShowNative=false;' +
        'document.body.classList.add("shop-tatto-open");' +
        'if(typeof window.hideNotifyHelpBlock==="function"){window.hideNotifyHelpBlock();}' +
        'else if(typeof window.__lifeHudEnterHint==="function"){window.__lifeHudEnterHint(-1);}' +
        '["logoBlock","bonus-block","hudRightColumn","infoPanelBlock","infoPanelTop","serverOnlineInfo","bottomInfoPanel","minimapInfoPanel","playerIcoStatusPanel","notifyHelpBlock"].forEach(function(id){var el=document.getElementById(id);if(el){el.classList.remove("notify-help-visible");el.style.display="none";el.style.visibility="hidden";el.style.opacity="0";}});' +
        'window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}' +
        'if(typeof UI_showUI==="function"){UI_showUI(false);}'
    );
}

function hideTattooShopHud() {
    captureTattooHudVisibleState();
    pushTattooHudHidden();
    if (tattooHudKeepAlive) clearInterval(tattooHudKeepAlive);
    tattooHudKeepAlive = setInterval(() => {
        if (!tattooShopOpen) return;
        pushTattooHudHidden();
    }, 50);
}

function restoreTattooShopHud() {
    if (tattooHudKeepAlive) {
        clearInterval(tattooHudKeepAlive);
        tattooHudKeepAlive = null;
    }
    const showHud = tattooHudSavedVisible !== null ? tattooHudSavedVisible : true;
    tattooHudSavedVisible = null;
    global.shopHudWasVisible = undefined;

    mp.gui.emmit('document.body.classList.remove("shop-tatto-open");window.__lifeHudForceHide=false;');

    if (!showHud) {
        mp.events.call('showHUD', false);
        mp.gui.emmit(
            'window.hudStore.isHudVisible(false);' +
            'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}'
        );
        return;
    }

    if (typeof global.lifeHudRestoreGameHud === 'function') {
        global.lifeHudRestoreGameHud();
    } else {
        mp.events.call('showHUD', true);
        mp.gui.emmit(
            'window.hudStore.isHudVisible(true);' +
            'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(true);}'
        );
    }
}

function bindShopTrigger(name, handler) {
    gm.events.add(name, handler);
    mp.events.add(name, handler);
    if (global.rpc && typeof global.rpc.register === 'function') {
        global.rpc.register(name, handler);
    }
}

bindShopTrigger('__shopTatto_setCatalog', (json) => {
    global.shopTattoCatalog = parseCatalogJson(json);
});

bindShopTrigger('__client_tattoSalon_setCamera', (zoneId) => {
    mp.events.call('client.shop.tattooCamera', Number(zoneId));
});

bindShopTrigger('__client_tattoSalon_setTatto', (collection, hash) => {
    const entry = Object.values(global.shopTattoCatalog || {}).find(
        (item) => item.collection === collection && item.hash === hash
    );
    const tattooId = entry ? entry.tattooId : 0;
    const slots = entry && entry.slots ? entry.slots : [];
    mp.events.call('client.clothes.setDecoration', tattooId, JSON.stringify(slots), collection, hash);
});

// rotate: shopClothesBridge already owns __shopClotehs_rotatePlayer

bindShopTrigger('__shopTatto_buy', (payType, dictionary, id) => {
    if (Array.isArray(payType)) {
        dictionary = payType[1];
        id = payType[2];
        payType = payType[0];
    }
    if (!dictionary || id == null) return;
    mp.events.call('client.tattoo.buy', String(dictionary), Number(id), Number(payType) || 0);
});

function closeTattooShopMenu() {
    if (!tattooShopOpen) return;
    tattooShopOpen = false;
    global.shopTattoCatalog = {};
    restoreTattooShopHud();
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('shop_tatto');
    }
    mp.events.call('client.shop.close');
}

global.closeTattooShopMenu = closeTattooShopMenu;
global.hideTattooShopHud = hideTattooShopHud;
global.restoreTattooShopHud = restoreTattooShopHud;
global.markTattooShopOpen = () => {
    tattooShopOpen = true;
    hideTattooShopHud();
};
global.resetTattooShopOpenState = () => {
    tattooShopOpen = false;
};
