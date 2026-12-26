let clothesShopOpen = false;
let lastClothesPreviewIndex = 0;
let clothesHudSavedVisible = null;
let clothesHudKeepAlive = null;

global.shopClothesCatalog = global.shopClothesCatalog || {};

const clothesDisplayNames = require('./clothesDisplayNames.json');

const DICT_NAME_KEYS = {
    Hat: 'Hats',
    Tops: 'Tops',
    Undershort: 'Undershort',
    Legs: 'Legs',
    Shoes: 'Shoes',
    Watches: 'Watches',
    Glasses: 'Glasses',
    Accessories: 'Accessories',
    Ears: 'Ears',
    Masks: 'Masks',
    Torsos: 'Torsos',
    BodyArmors: 'BodyArmors',
    Decals: 'Decals',
    Bug: 'Bugs',
};

const DICT_FALLBACK_NAMES = {
    Hat: '\u0413\u043e\u043b\u043e\u0432\u043d\u043e\u0439 \u0443\u0431\u043e\u0440',
    Tops: '\u0412\u0435\u0440\u0445\u043d\u044f\u044f \u043e\u0434\u0435\u0436\u0434\u0430',
    Undershort: '\u041d\u0438\u0436\u043d\u044f\u044f \u043e\u0434\u0435\u0436\u0434\u0430',
    Legs: '\u0411\u0440\u044e\u043a\u0438',
    Shoes: '\u041e\u0431\u0443\u0432\u044c',
    Accessories: '\u0410\u043a\u0441\u0435\u0441\u0441\u0443\u0430\u0440',
    Glasses: '\u041e\u0447\u043a\u0438',
    Ears: '\u0423\u043a\u0440\u0430\u0448\u0435\u043d\u0438\u0435',
    Masks: '\u041c\u0430\u0441\u043a\u0430',
    Watches: '\u0427\u0430\u0441\u044b',
    Bracelets: '\u0411\u0440\u0430\u0441\u043b\u0435\u0442',
    Torsos: '\u041f\u0435\u0440\u0447\u0430\u0442\u043a\u0438',
    Bug: '\u0421\u0443\u043c\u043a\u0430',
};

function decodeClothesName(value) {
    return String(value || '')
        .replace(/&quot;|&#34;/gi, '"')
        .replace(/&amp;|&#38;/gi, '&')
        .replace(/&apos;|&#39;|&#x27;/gi, "'")
        .replace(/&lt;|&#60;/gi, '<')
        .replace(/&gt;|&#62;/gi, '>')
        .trim();
}

function parseCatalogJson(json) {
    try {
        const parsed = typeof json === 'string' ? JSON.parse(json || '[]') : (json || []);
        if (Array.isArray(parsed)) return parsed;
        if (parsed && typeof parsed === 'object') {
            return Object.keys(parsed)
                .sort((a, b) => Number(a) - Number(b))
                .map((key) => parsed[key]);
        }
        return [];
    } catch (e) {
        return [];
    }
}

function getIndexToTextureName(Name, TName, Index, Id) {
    try {
        if (TName && TName.length > 1) {
            const name = mp.game.ui.getLabelText(`${TName}${Index}`);
            if (name && name.toLowerCase() !== 'null' && name.length > 3 && !/^[A-Z0-9_]+$/.test(name)) {
                return decodeClothesName(name);
            }
        }
        if (Name && Name.length > 1) {
            return decodeClothesName(Name);
        }
    } catch (e) {}
    return null;
}

function lookupClothesName(dictionary, id, isMan) {
    const dictKey = DICT_NAME_KEYS[dictionary] || dictionary;
    const genderSuffix = isMan ? '_M' : '_F';
    return clothesDisplayNames[`${dictKey}_${id}${genderSuffix}`]
        || clothesDisplayNames[`${dictKey}_${id}`]
        || clothesDisplayNames[`${dictKey}_${id}_${isMan}`]
        || null;
}

function resolveClothesDisplayName(entry, colorIndex) {
    if (!entry) return '';
    const id = Number(entry.id);
    const labelIndex = Number(colorIndex) || 0;
    const nativeName = getIndexToTextureName(entry.name || '', entry.tName || '', labelIndex, id);
    if (nativeName) {
            const cleaned = decodeClothesName(String(nativeName).replace(/\[\d+\]$/, ''));
        if (cleaned
            && !/^\d+$/.test(cleaned)
            && !/^(?:variant|вариант)\s*#?\s*\d+$/i.test(cleaned)) {
            return cleaned;
        }
    }
    const fallback = lookupClothesName(entry.dictionary, id, !!entry.isMan);
    if (fallback && fallback !== '-') return decodeClothesName(fallback);
    return `${DICT_FALLBACK_NAMES[entry.dictionary] || '\u041e\u0434\u0435\u0436\u0434\u0430'} #${id}`;
}

function resolveClothesColorNames(entry) {
    const textures = entry && Array.isArray(entry.textures) && entry.textures.length
        ? entry.textures
        : [0];
    return textures.map((_, colorIndex) => resolveClothesDisplayName(entry, colorIndex));
}

function storeShopClothesCatalog(rawCatalog) {
    const catalog = parseCatalogJson(rawCatalog);
    const map = {};
    catalog.forEach((entry, idx) => {
        if (!entry) return;
        const key = entry.index != null ? Number(entry.index) : idx;
        map[key] = entry;
    });
    global.shopClothesCatalog = map;
    return map;
}

function getShopClothesCatalogEntry(index) {
    const key = Number(index);
    if (!Number.isFinite(key)) return null;
    return global.shopClothesCatalog[key] || null;
}

function pushClothesNamesToCef(names, colorNames) {
    const namesJson = JSON.stringify(names || {});
    const colorNamesJson = JSON.stringify(colorNames || {});
    mp.gui.emmit(
        'window.__shopClothesApplyNames && window.__shopClothesApplyNames(' +
        JSON.stringify(namesJson) + ',' + JSON.stringify(colorNamesJson) + ')'
    );
}

function captureClothesHudVisibleState() {
    if (clothesHudSavedVisible !== null) return;

    if (typeof global.shopHudWasVisible === 'boolean') {
        clothesHudSavedVisible = global.shopHudWasVisible;
        return;
    }

    clothesHudSavedVisible = global.showhud !== false;
}

function pushClothesHudHidden() {
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudForceHide=true;' +
        'window.__lifeHudForceShowNative=false;' +
        'document.body.classList.add("shop-clothes-open");' +
        'if(typeof window.hideNotifyHelpBlock==="function"){window.hideNotifyHelpBlock();}' +
        'else if(typeof window.__lifeHudEnterHint==="function"){window.__lifeHudEnterHint(-1);}' +
        '["logoBlock","bonus-block","hudRightColumn","infoPanelBlock","infoPanelTop","serverOnlineInfo","bottomInfoPanel","minimapInfoPanel","playerIcoStatusPanel","notifyHelpBlock"].forEach(function(id){var el=document.getElementById(id);if(el){el.classList.remove("notify-help-visible");el.style.display="none";el.style.visibility="hidden";el.style.opacity="0";}});' +
        'window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}' +
        'if(typeof UI_showUI==="function"){UI_showUI(false);}'
    );
}

function hideClothesShopHud() {
    captureClothesHudVisibleState();
    pushClothesHudHidden();
    if (clothesHudKeepAlive) clearInterval(clothesHudKeepAlive);
    clothesHudKeepAlive = setInterval(() => {
        if (!clothesShopOpen) return;
        pushClothesHudHidden();
    }, 50);
}

function restoreClothesShopHud() {
    if (clothesHudKeepAlive) {
        clearInterval(clothesHudKeepAlive);
        clothesHudKeepAlive = null;
    }
    const showHud = clothesHudSavedVisible !== null ? clothesHudSavedVisible : true;
    clothesHudSavedVisible = null;
    global.shopHudWasVisible = undefined;

    mp.gui.emmit('document.body.classList.remove("shop-clothes-open");window.__lifeHudForceHide=false;');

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
    mp.gui.emmit('window.__lifeHudEnterHint && window.__lifeHudEnterHint(-1); window.hudEnter(-1);');
}

function unwrapShopArg(value) {
    if (Array.isArray(value)) return value[0];
    return value;
}

function applyClothesPreview(index, colorIndex) {
    const entry = typeof index === 'object' ? index : getShopClothesCatalogEntry(index);
    if (!entry || !entry.meta) return;

    const textures = entry.textures || [0];
    const resolvedColorIndex = Number(colorIndex) || 0;
    const texture = textures[resolvedColorIndex] != null ? textures[resolvedColorIndex] : (textures[0] || 0);
    const meta = entry.meta;
    const variation = entry.variation != null ? entry.variation : entry.id;

    if (entry.dictionary) {
        mp.events.call('client.shop.clothesCameraByDictionary', entry.dictionary);
        gm.events.call('client.shop.clothesCameraByDictionary', entry.dictionary);
    }

    gm.events.call('client.clothes.' + meta.event, meta.componentId, variation, texture);

    // Undershirts: strip top so майки are visible
    if (entry.dictionary === 'Undershort' || meta.componentId === 8) {
        const emptyTop = global.localplayer.model === mp.game.joaat('mp_f_freemode_01') ? 18 : 15;
        gm.events.call('client.clothes.setComponentVariation', 11, emptyTop, 0);
    }

    if (entry.dictionary === 'Tops' && entry.torso != null) {
        gm.events.call('client.clothes.setComponentVariation', 3, entry.torso, 0);
    }

    if (entry.index != null) {
        const names = {};
        const colorNames = {};
        names[entry.index] = resolveClothesDisplayName(entry, resolvedColorIndex);
        colorNames[entry.index] = resolveClothesColorNames(entry);
        pushClothesNamesToCef(names, colorNames);
    }
}

function syncShopClothesCatalogFromClient(rawCatalog) {
    const map = storeShopClothesCatalog(rawCatalog);
    const names = {};
    const colorNames = {};

    Object.keys(map).forEach((key) => {
        const entry = map[key];
        if (!entry) return;
        names[key] = resolveClothesDisplayName(entry, 0);
        colorNames[key] = resolveClothesColorNames(entry);
    });

    pushClothesNamesToCef(names, colorNames);
}

function bindShopTrigger(name, handler) {
    // gm.events.add already wraps mp._events; registering on both fires the handler
    // twice per CEF emit, causing double-buy. One registration is enough.
    gm.events.add(name, handler);
    if (global.rpc && typeof global.rpc.register === 'function') {
        global.rpc.register(name, handler);
    }
}

bindShopTrigger('__shopClothes_setCatalog', (json) => {
    syncShopClothesCatalogFromClient(unwrapShopArg(json));
});

bindShopTrigger('__shopClothes_select', (index) => {
    index = Number(unwrapShopArg(index));
    lastClothesPreviewIndex = index;
    applyClothesPreview(index, 0);
});

bindShopTrigger('__shopClothes_selectColor', (colorIndex) => {
    applyClothesPreview(lastClothesPreviewIndex, Number(unwrapShopArg(colorIndex)) || 0);
});

bindShopTrigger('__shopClothes_preview', (payload) => {
    try {
        payload = unwrapShopArg(payload);
        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
        if (!data || !data.entry) return;
        applyClothesPreview(data.entry, Number(data.colorIndex) || 0);
    } catch (e) {}
});

bindShopTrigger('__shopClotehs_cam', (bodyPart) => {
    const part = Number(unwrapShopArg(bodyPart));
    if (typeof global.setClothesShopCameraFromUi === 'function') {
        global.setClothesShopCameraFromUi(part);
        return;
    }
    mp.events.call('client.shop.clothesCamera', part);
    gm.events.call('client.shop.clothesCamera', part);
});

bindShopTrigger('__shopClotehs_rotatePlayer', (delta) => {
    const d = Number(unwrapShopArg(delta)) || 0;
    if (typeof global.rotateShopPedFromUi === 'function') {
        global.rotateShopPedFromUi(d);
        return;
    }
    mp.events.call('client.shop.rotatePed', d);
    gm.events.call('client.shop.rotatePed', d);
});

bindShopTrigger('__shopClothes_buy', (payload) => {
    payload = unwrapShopArg(payload);
    try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
        if (!data || !data.dictionary) return;
        gm.events.call(
            'client.clothes.buy',
            String(data.dictionary),
            Number(data.id),
            Number(data.texture) || 0,
            false, // cash shop only — server also forces isDonate=false
            Number(data.payType) || 0,
        );
    } catch (e) {}
});

function closeClothesShopMenu() {
    if (!clothesShopOpen) return;
    clothesShopOpen = false;
    global.shopClothesCatalog = {};
    restoreClothesShopHud();
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('shop_clothes');
    }
    gm.events.call('client.shop.close');
}

global.closeClothesShopMenu = closeClothesShopMenu;
global.syncShopClothesCatalogFromClient = syncShopClothesCatalogFromClient;
global.hideClothesShopHud = hideClothesShopHud;
global.restoreClothesShopHud = restoreClothesShopHud;
global.markClothesShopOpen = () => {
    clothesShopOpen = true;
    hideClothesShopHud();
};
global.resetClothesShopOpenState = () => {
    clothesShopOpen = false;
};
