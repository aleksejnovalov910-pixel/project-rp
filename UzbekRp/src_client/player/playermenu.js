const callRemote = mp.events.callRemote;
const call = mp.events.call;

let playerMenuState = false;
global.isPlayerMenuOpen = false;
global._pendingConvertCash = 0;
let playerMenuBrowser = null;

// Voice chat block list (muted player IDs)
let _voiceChatBlockList = [];

const PLAYER_MENU_STORAGE_KEY = 'life5rpPlayerMenuSettings';

// In-memory + mp.storage (client) + server MenuStorage
const _playerMenuStorage = {
    settings: {
        enableHelpBox: true,
        enableQuestBox: true,
        enableTimerBox: true,
        enableNametags: true,
        enableHitmarker: true,
        enableLocalName: true,
        enableCenterInventory: false,
        disableScreenEffect: false,
        disableDocumentPhoto: false,
        enableSpeedometer: true,
        maxVolume3dSound: 100,
        speedometerColor: [255, 255, 255],
        speedometerBackgroundColor: [0, 0, 0],
        enable3dSound: true,
        enableTargetMenuRender: true,
        showUI: true,
        disableVoice: false,
        enableCompass: false,
        reticle: null,
    },
    chat: {
        width: 1050,
        height: 240,
        lineHeight: 24,
        fontSize: 16,
        shadow: true,
        timestamp: false,
        opacity: 40,
        replicas: false,
        radioEffect: false,
        noiseSuppression: true,
    }
};

function loadPlayerMenuSettingsFromClientStorage() {
    try {
        if (!mp.storage || !mp.storage.data) return;
        const raw = mp.storage.data[PLAYER_MENU_STORAGE_KEY];
        if (!raw || typeof raw !== 'object') return;
        if (raw.settings && typeof raw.settings === 'object') {
            Object.assign(_playerMenuStorage.settings, raw.settings);
        }
        if (raw.chat && typeof raw.chat === 'object') {
            Object.assign(_playerMenuStorage.chat, raw.chat);
        }
    } catch (e) {}
}

function persistPlayerMenuSettingsToClientStorage() {
    try {
        if (!mp.storage || !mp.storage.data) return;
        mp.storage.data[PLAYER_MENU_STORAGE_KEY] = {
            settings: _playerMenuStorage.settings,
            chat: _playerMenuStorage.chat,
        };
        mp.storage.flush();
    } catch (e) {}
}

loadPlayerMenuSettingsFromClientStorage();

function persistPlayerMenuSettingsToServer() {
    try {
        persistPlayerMenuSettingsToClientStorage();
        const payload = JSON.stringify({
            settings: _playerMenuStorage.settings,
            chat: _playerMenuStorage.chat,
            enableCenterInventory: !!_playerMenuStorage.settings.enableCenterInventory,
        });
        callRemote('server.playermenu.settings.save', payload);
    } catch (e) {}
}

function applyFlatPlayerMenuSettings(parsed) {
    if (!parsed || typeof parsed !== 'object') return;

    const settings = { ...parsed };
    const chatPatch = {};

    const chatFieldMap = {
        chatWidth: 'width',
        chatHeight: 'height',
        chatLineHeight: 'lineHeight',
        chatFontSize: 'fontSize',
        chatShadow: 'shadow',
        chatTimestamp: 'timestamp',
        chatReplicas: 'replicas',
    };

    for (const [flatKey, chatKey] of Object.entries(chatFieldMap)) {
        if (parsed[flatKey] !== undefined) {
            chatPatch[chatKey] = parsed[flatKey];
            delete settings[flatKey];
        }
    }

    if (parsed.radioEffect !== undefined) {
        chatPatch.radioEffect = parsed.radioEffect;
        delete settings.radioEffect;
    }
    if (parsed.noiseSuppression !== undefined) {
        chatPatch.noiseSuppression = parsed.noiseSuppression;
        delete settings.noiseSuppression;
    }

    Object.assign(_playerMenuStorage.settings, settings);
    if (Object.keys(chatPatch).length) {
        Object.assign(_playerMenuStorage.chat, chatPatch);
    }
}

function applyPlayerMenuSettingsPayload(json) {
    try {
        const parsed = typeof json === 'string' ? JSON.parse(json) : (json || {});
        if (!parsed || typeof parsed !== 'object') return;

        if (parsed.settings || parsed.chat) {
            if (parsed.settings && typeof parsed.settings === 'object') {
                Object.assign(_playerMenuStorage.settings, parsed.settings);
            }
            if (parsed.chat && typeof parsed.chat === 'object') {
                Object.assign(_playerMenuStorage.chat, parsed.chat);
            }
        } else {
            applyFlatPlayerMenuSettings(parsed);
        }

        applyPlayerMenuInterfaceSettings();
        persistPlayerMenuSettingsToServer();
    } catch (e) {}
}

function applyMenuStorageFromPayload(payload) {
    try {
        let data = payload;
        if (typeof payload === 'string') {
            if (!payload || payload === '{}') return;
            data = JSON.parse(payload);
        }
        if (!data || typeof data !== 'object') return;

        if (data.settings && typeof data.settings === 'object') {
            Object.assign(_playerMenuStorage.settings, data.settings);
        }
        if (data.chat && typeof data.chat === 'object') {
            Object.assign(_playerMenuStorage.chat, data.chat);
        }
        applyPlayerMenuInterfaceSettings();
        applyPlayerMenuChatSettings();
    } catch (e) {}
}

global.applyMenuStorageFromPayload = applyMenuStorageFromPayload;

const PAYDAY_CYCLE_MINUTES = 60;

function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
}

function applyPlayerMenuChatSettings(chatSettings) {
    try {
        const c = chatSettings || _playerMenuStorage.chat;
        c.width = clampNumber(c.width, 300, 1200, 1050);
        c.height = clampNumber(c.height, 120, 520, 240);
        c.lineHeight = clampNumber(c.lineHeight, 14, 32, 24);
        c.fontSize = clampNumber(c.fontSize, 10, 26, 16);
        c.opacity = clampNumber(c.opacity, 0, 100, 40);

        const payload = {
            width: c.width,
            height: c.height,
            lineHeight: c.lineHeight,
            fontSize: c.fontSize,
            shadow: !!c.shadow,
            timestamp: !!c.timestamp,
            opacity: c.opacity,
            replicas: !!c.replicas,
        };

        mp.gui.emmit(
            `if (typeof UI_setChatSettings === 'function') { UI_setChatSettings(${payload.height}, ${payload.lineHeight}, ${payload.fontSize}, ${payload.shadow}, ${payload.timestamp}); }`
        );
        mp.gui.emmit(
            `document.documentElement.style.setProperty("--ui-chat-width","${payload.width}px");` +
            `document.documentElement.style.setProperty("--ui-chat-messages-height","${payload.height}px");` +
            `document.documentElement.style.setProperty("--ui-chat-messages-line-height","${payload.lineHeight}px");` +
            `document.documentElement.style.setProperty("--ui-chat-messages-font-size","${payload.fontSize}px");` +
            `var c=document.querySelector("#chat"); if(c)c.style.width="${payload.width}px";` +
            `if (typeof window.applyLifeRpChatSettings === 'function') { window.applyLifeRpChatSettings(${JSON.stringify(payload)}); }`
        );
        persistPlayerMenuSettingsToClientStorage();
    } catch (e) {
        console.log('[PlayerMenu] applyPlayerMenuChatSettings: ' + e);
    }
}

// CEF may boot after loadChatConfig — re-apply once the HUD is up.
gm.events.add('browserDomReady', () => {
    try { applyPlayerMenuChatSettings(); } catch (e) {}
});

function applyPlayerMenuInterfaceSettings(settings) {
    try {
        const s = settings || _playerMenuStorage.settings;
        // Missing showUI must stay ON — !!undefined was killing HUD/chat/radar.
        if (s.showUI === undefined || s.showUI === null) s.showUI = true;

        global.showHint = s.enableHelpBox !== false;
        mp.gui.emmit(`window.hudStore.isHelp (${global.showHint})`);

        mp.gui.emmit(`window.hudStore.isQuestBox (${s.enableQuestBox !== false})`);
        mp.gui.emmit(`window.hudStore.isTimerBox (${s.enableTimerBox !== false})`);
        applyReticleConfig(s.reticle || currentReticleConfig);

        global.isTagsHead = s.enableNametags !== false;

        // Never call showHUD from F10 interface flush — it was killing chat + minimap.
        // Hard-keep HUD/radar alive while settings apply; showUI=false only on menu close.
        if (s.showUI !== false) {
            global.showhud = true;
            try { mp.game.ui.displayRadar(true); } catch (e) {}
            try { mp.game.ui.displayHud(true); } catch (e) {}
            try {
                mp.gui.emmit(
                    'window.__lifeHudForceHide=false;' +
                    'window.hudStore&&window.hudStore.isHudVisible(true);'
                );
            } catch (e) {}
        }

        mp.gui.emmit(`window.hudStore.isLocalName (${s.enableLocalName !== false})`);

        const prevTarget = global.enableTargetMenuRender !== false;
        global.enableTargetMenuRender = s.enableTargetMenuRender !== false;
        mp.gui.emmit(`window.hudStore.isTargetMenuRender (${global.enableTargetMenuRender})`);
        if (prevTarget && !global.enableTargetMenuRender) {
            mp.events.call('hud.cEnter');
        }

        global.HudCompass = !!s.enableCompass;
        mp.gui.emmit(`window.hudStore.isCompass (${global.HudCompass})`);

        global.enableCenterInventory = s.enableCenterInventory === true;
        mp.gui.emmit(`window.inventoryState.setCenter (${global.enableCenterInventory})`);
        mp.gui.emmit(`window.applyInventoryLayoutMode && window.applyInventoryLayoutMode(${global.enableCenterInventory})`);

        global.disableScreenEffect = !!s.disableScreenEffect;
        global.disableDocumentPhoto = !!s.disableDocumentPhoto;
        mp.gui.emmit(`window.documentsStore.hidePhoto (${global.disableDocumentPhoto})`);

        if (s.enableHitmarker !== undefined) {
            mp.events.call('settingsSetHitmarkerEnabled', !!s.enableHitmarker);
        }

        mp.gui.emmit(`window.vehicleState.isToggledVehicleHud (${s.enableSpeedometer !== false})`);

        const sc = Array.isArray(s.speedometerColor) ? s.speedometerColor : [255, 255, 255];
        const sbc = Array.isArray(s.speedometerBackgroundColor) ? s.speedometerBackgroundColor : [0, 0, 0];
        mp.gui.emmit(`window.vehicleState.setSpeedometerColors (${sc[0]},${sc[1]},${sc[2]},${sbc[0]},${sbc[1]},${sbc[2]})`);

        global.enable3dSound = s.enable3dSound !== false;
        let vol = parseFloat(s.maxVolume3dSound);
        if (!Number.isFinite(vol)) vol = 100;
        if (vol > 0 && vol <= 1) vol *= 100;
        global.maxVolume3dSound = Math.max(0, Math.min(100, vol));
        // Don't re-apply chat CSS on every interface toggle — that was flickering/hiding chat.
    } catch (e) {
        console.log('[PlayerMenu] applyPlayerMenuInterfaceSettings: ' + e);
    }
}

// RPC handlers so the browser can read/write settings
try {
    global.rpc.register('client_global_storage_get', () => {
        return JSON.parse(JSON.stringify(_playerMenuStorage));
    });
} catch (e) {}

try {
    global.rpc.register('client_global_storage_flush', (data) => {
        if (!data) return;
        const chatChanged = !!(data.chat && typeof data.chat === 'object');
        if (data.settings) Object.assign(_playerMenuStorage.settings, data.settings);
        if (data.chat) Object.assign(_playerMenuStorage.chat, data.chat);
        applyPlayerMenuInterfaceSettings();
        // Only rewrite chat CSS when chat settings actually changed
        if (chatChanged) applyPlayerMenuChatSettings();
        persistPlayerMenuSettingsToServer();
        // Hard recover after any F10 interface flush
        if (_playerMenuStorage.settings.showUI !== false) {
            global.showhud = true;
            try { mp.game.ui.displayRadar(true); } catch (e) {}
            try { mp.game.ui.displayHud(true); } catch (e) {}
        }
    });
} catch (e) {}

try {
    global.rpc.register('client_setGlobalValue', (args) => {
        const [key, val] = Array.isArray(args) ? args : [args, undefined];
        if (key === 'enable3dSound') {
            _playerMenuStorage.settings.enable3dSound = !!val;
        } else if (key === 'targetMenuRender') {
            _playerMenuStorage.settings.enableTargetMenuRender = !!val;
        } else if (key === 'enableCompass') {
            _playerMenuStorage.settings.enableCompass = !!val;
        } else if (key === 'isChatOpen') {
            global.chatActive = !!val;
            global.isChatOpen = !!val;
            if (val) {
                if (typeof global.menuOpen === 'function') global.menuOpen();
            } else if (typeof global.menuClose === 'function') {
                global.menuClose();
            }
        } else if (key === 'startAdminAuth' && val) {
            mp.events.call('client_adminConsole_ALogin');
        } else if (key === 'isConsoleOpen') {
            global.isConsoleOpen = !!val;
        } else if (key === 'isSmartphoneOpen') {
            global.isSmartphoneOpen = !!val;
        }
    });
} catch (e) {}

try {
    global.rpc.register('client_getGlobalValue', (rawKey) => {
        const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
        if (key === 'enableCompass') return !!_playerMenuStorage.settings.enableCompass;
        if (key === 'targetMenuRender') return _playerMenuStorage.settings.enableTargetMenuRender !== false;
        if (key === 'enable3dSound') return _playerMenuStorage.settings.enable3dSound !== false;
        if (key === 'uiVisible') return _playerMenuStorage.settings.showUI !== false;
        if (key === 'isChatOpen') return !!global.chatActive;
        if (key === 'isSmartphoneOpen') return !!(global.isPhoneOpen || global.isSmartphoneOpen);
        return false;
    });
} catch (e) {}

try {
    global.rpc.register('client_cursor_status', (visible) => {
        const show = !!visible;
        if (show) {
            if (typeof global.menuOpen === 'function') global.menuOpen();
        } else if (typeof global.menuClose === 'function') {
            global.menuClose();
        }
        mp.gui.cursor.show(show, show);
    });
} catch (e) {}

try {
    global.rpc.register('__client_voiceChat_getBlockList', () => {
        if (!Array.isArray(_voiceChatBlockList) || !_voiceChatBlockList.length) return '';
        return _voiceChatBlockList.join(' ');
    });
} catch (e) {}

function makeReticleHoverColorParam() {
    return {
        type: 'color',
        name: 'Цвет при наведении на человека',
        value: { rgba: { r: 255, g: 60, b: 60, a: 1 } },
    };
}

const reticleTypeList = [
    {
        type: 'point',
        name: 'Точка',
        params: [
            { type: 'progress', name: 'Размер', min: 1, max: 10, value: 4 },
            { type: 'color', name: 'Цвет', value: { rgba: { r: 255, g: 255, b: 255, a: 1 } } },
            makeReticleHoverColorParam(),
        ],
    },
    {
        type: 'cross',
        name: 'Перекрестие',
        params: [
            { type: 'progress', name: 'Длина', min: 1, max: 10, value: 4 },
            { type: 'progress', name: 'Ширина', min: 1, max: 10, value: 2 },
            { type: 'progress', name: 'Расстояние', min: 0, max: 10, value: 3 },
            { type: 'color', name: 'Цвет', value: { rgba: { r: 255, g: 255, b: 255, a: 1 } } },
            makeReticleHoverColorParam(),
        ],
    },
    {
        type: 'triangles',
        name: 'Треугольники',
        params: [
            { type: 'progress', name: 'Длина', min: 1, max: 10, value: 4 },
            { type: 'progress', name: 'Ширина', min: 1, max: 10, value: 2 },
            { type: 'progress', name: 'Расстояние', min: 0, max: 10, value: 4 },
            { type: 'color', name: 'Цвет', value: { rgba: { r: 255, g: 255, b: 255, a: 1 } } },
            makeReticleHoverColorParam(),
        ],
    },
];

let currentReticleConfig = null;

function cloneReticleTypes() {
    return JSON.parse(JSON.stringify(reticleTypeList));
}

function normalizeReticleColor(value) {
    const rgba = value && value.rgba ? value.rgba : value;
    return [
        clampNumber(rgba && rgba.r, 0, 255, 255),
        clampNumber(rgba && rgba.g, 0, 255, 255),
        clampNumber(rgba && rgba.b, 0, 255, 255),
    ];
}

function applyReticleConfig(config) {
    try {
        currentReticleConfig = config;
        if (!config || !config.type) {
            global.crosshairParameters.toggled = false;
            global.crosshairParameters.uiType = '';
            return;
        }

        const values = Array.isArray(config.values) ? config.values : [];
        global.crosshairParameters.toggled = true;
        global.crosshairParameters.uiType = config.type;
        global.crosshairParameters.dot = config.type === 'point';
        global.crosshairParameters.checkp = true;

        if (config.type === 'point') {
            global.crosshairParameters.width = 0;
            global.crosshairParameters.gap = 0;
            global.crosshairParameters.thickness = clampNumber(values[0], 1, 10, 4) - 1;
            global.crosshairParameters.color = normalizeReticleColor(values[1]);
            global.crosshairParameters.hoverColor = normalizeReticleColor(values[2] || { rgba: { r: 255, g: 60, b: 60, a: 1 } });
            global.crosshairParameters.opacity = 9;
            return;
        }

        global.crosshairParameters.width = clampNumber(values[0], 1, 10, 4) - 1;
        global.crosshairParameters.thickness = clampNumber(values[1], 1, 10, 2) - 1;
        global.crosshairParameters.gap = clampNumber(values[2], 0, 10, 3);
        global.crosshairParameters.color = normalizeReticleColor(values[3]);
        global.crosshairParameters.hoverColor = normalizeReticleColor(values[4] || { rgba: { r: 255, g: 60, b: 60, a: 1 } });
        global.crosshairParameters.opacity = 9;
    } catch (e) {
        console.log('[PlayerMenu] applyReticleConfig: ' + e);
    }
}

try {
    global.rpc.register('client_hud_reticle_getList', () => cloneReticleTypes());
    global.rpc.register('client_hud_reticle_get', () => currentReticleConfig);
    global.rpc.register('client_hud_reticle_set', (data) => {
        const payload = Array.isArray(data) ? data : [];
        const type = String(payload[0] || '');
        const values = Array.isArray(payload[1]) ? payload[1] : [];
        const config = type ? { type, values } : null;
        _playerMenuStorage.settings.reticle = config;
        applyReticleConfig(config);
        persistPlayerMenuSettingsToServer();
        return true;
    });
} catch (e) {}

mp.events.add('client_hud_reticle_set_test', (json) => {
    try {
        const payload = JSON.parse(String(json || '[]'));
        const type = String(payload[0] || '');
        const values = Array.isArray(payload[1]) ? payload[1] : [];
        applyReticleConfig(type ? { type, values } : null);
    } catch (e) {}
});

function getF10BinderSection(item) {
    const title = String(item.title || '').toLowerCase();
    const action = String(item.function || '').toLowerCase();
    if (/чат|голос|микрофон|раци/.test(title) || /voice|radio/.test(action)) return 'Чаты';
    if (item.menu === 'vehicle') return 'Транспорт';
    if (item.menu === 'fast') return 'Быстрый доступ';
    if (item.menu === 'fraction') return 'Фракционные действия';
    if (item.menu === 'other') return 'Разное';
    return 'Действия';
}

// F10 shows every user bind on one page, grouped by visible section headers.
function buildF10BinderData() {
    const result = [];
    const sectionOrder = ['Чаты', 'Действия', 'Транспорт', 'Быстрый доступ', 'Фракционные действия', 'Разное'];
    if (!Array.isArray(global.userBinder)) return result;

    global.userBinder.forEach((item, index) => {
        if (!item || !item.title) return;
        if (item.group === 'all') return;
        if (item.menu === 'admin') return;

        const keyCode = parseInt(item.keyCode, 10) || 0;
        const keyLabel = (global.Keys && global.Keys[keyCode]) ? global.Keys[keyCode] : (global.Keys && global.Keys[0]) ? global.Keys[0] : 'Нет';
        result.push({
            action: 'binder_' + index,
            desc: item.title,
            key: keyCode,
            keyLabel: keyLabel,
            comb: { shift: false, ctrl: false, alt: false },
            binderIndex: index,
            noUnbind: item.function === 'openBinder',
            section: getF10BinderSection(item),
        });
    });

    result.sort((a, b) => sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section));
    return result;
}

function pushF10BinderRowUpdate(index, keyCode, success) {
    try {
        if (!playerMenuBrowser || !playerMenuState) return;
        const vk = parseInt(keyCode, 10) || 0;
        const label = (global.Keys && global.Keys[vk]) ? global.Keys[vk] : (global.Keys && global.Keys[0]) ? global.Keys[0] : 'Нет';
        playerMenuBrowser.execute(
            '(function(){' +
            'if(typeof window.__updateF10BinderRow!=="function")return;' +
            'window.__updateF10BinderRow(' + index + ',' + vk + ',' + JSON.stringify(label) + ',' + (success ? 'true' : 'false') + ');' +
            '})();'
        );
    } catch (e) {}
}

function refreshF10BinderUI() {
    try {
        if (!playerMenuBrowser || !playerMenuBrowser.active) return;
        playerMenuBrowser.execute(
            'if(typeof window.__reloadF10Binder==="function")window.__reloadF10Binder();'
        );
    } catch (e) {}
}

try {
    global.rpc.register('client_menu_playerMainMenu_getBinderData', (menuType) => buildF10BinderData(menuType));
} catch (e) {}

function parseBinderIndex(action) {
    const s = String(action || '');
    if (s.startsWith('binder_')) return parseInt(s.slice(7), 10);
    const n = parseInt(s, 10);
    return Number.isFinite(n) ? n : -1;
}

mp.events.add('client.playermenu.binder.setKey', (action, vk) => {
    try {
        const index = parseBinderIndex(action);
        if (index < 0) return;
        if (typeof global.playerMenuBinderSetKey !== 'function') return;
        const result = global.playerMenuBinderSetKey(index, parseInt(vk, 10));
        if (result) pushF10BinderRowUpdate(result.index, result.keyCode, result.success);
    } catch (e) {}
});

mp.events.add('__client_menu_playerMenu_binderUpdate', (action, vk) => {
    try {
        const index = parseBinderIndex(action);
        if (index < 0) return;
        if (typeof global.playerMenuBinderSetKey !== 'function') return;
        const result = global.playerMenuBinderSetKey(index, parseInt(vk, 10));
        if (result) pushF10BinderRowUpdate(result.index, result.keyCode, result.success);
    } catch (e) {}
});

// Settings tab CEF → client bridges
mp.events.add('__client_menu_playerMenu_uiUpdate', (helpBox, showUi) => {
    try {
        _playerMenuStorage.settings.enableHelpBox = !!helpBox;
        // Ignore showUI from legacy Vue path while F10 is open (was wiping HUD)
        if (!global.isPlayerMenuOpen && showUi !== undefined && showUi !== null) {
            _playerMenuStorage.settings.showUI = !!showUi;
        }
        applyPlayerMenuInterfaceSettings();
        persistPlayerMenuSettingsToServer();
    } catch (e) {}
});

mp.events.add('__client_menu_playerMenu_applyInterface', () => {
    try {
        applyPlayerMenuInterfaceSettings();
    } catch (e) {}
});

mp.events.add('client.playermenu.hitmarker.toggle', (enabled) => {
    try {
        const value = enabled === true || enabled === 1 || enabled === 'true';
        _playerMenuStorage.settings.enableHitmarker = value;
        mp.events.call('settingsSetHitmarkerEnabled', value);
        persistPlayerMenuSettingsToServer();
    } catch (e) {}
});

mp.events.add('__client_compass_toggle', () => {
    try {
        applyPlayerMenuInterfaceSettings();
    } catch (e) {}
});

mp.events.add('__client_voiceChat_setBlockList', (listStr) => {
    try {
        _voiceChatBlockList = String(listStr || '')
            .split(/\s+/)
            .map((s) => s.trim())
            .filter(Boolean);
    } catch (e) {}
});

mp.events.add('client_voice_reload', () => {
    try {
        if (global.binderFunctions && typeof global.binderFunctions.voiceReload === 'function') {
            global.binderFunctions.voiceReload();
        }
        mp.events.call('notify', 2, 0, 'Микрофон перезапущен', 3000);
    } catch (e) {}
});

// CEF remote calls handled in lifehud/smartphoneBridge.js (__call_remote_event)

let _promoSubmitInFlight = false;
let _promoSubmitLastCode = '';
let _promoSubmitLastAt = 0;

function submitPlayerMenuPromo(code) {
    try {
        const promoCode = String(code || '').trim();
        if (!promoCode) return;

        const now = Date.now();
        if (_promoSubmitInFlight) return;
        if (_promoSubmitLastCode === promoCode && now - _promoSubmitLastAt < 2500) return;

        _promoSubmitInFlight = true;
        _promoSubmitLastCode = promoCode;
        _promoSubmitLastAt = now;

        callRemote('server.playermenu.promo.enter', promoCode);

        setTimeout(() => {
            _promoSubmitInFlight = false;
        }, 2500);
    } catch (e) {
        _promoSubmitInFlight = false;
        console.log('[PlayerMenu] submitPlayerMenuPromo: ' + e);
    }
}

try {
    global.rpc.register('client.playermenu.promo.enter', (code) => {
        const promoCode = Array.isArray(code) ? code[0] : code;
        submitPlayerMenuPromo(promoCode);
        return true;
    });
} catch (e) {}

// CEF mp.trigger — только mp.events (gm + mp вместе давали двойной запрос на сервер)
mp.events.add('client.playermenu.promo.enter', (code) => {
    submitPlayerMenuPromo(code);
});

function parsePromoResultSuccess(success) {
    return success === true || success === 1 || success === 'true' || success === '1';
}

function applyPlayerMenuGifts(giftsJson) {
    try {
        const gifts = typeof giftsJson === 'string' ? JSON.parse(giftsJson) : (giftsJson || []);
        const list = Array.isArray(gifts) ? gifts : [];
        global.__cachedPlayerMenuGifts = list;
        if (!playerMenuBrowser) return;
        const json = JSON.stringify(list)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        playerMenuBrowser.execute(
            '(function(){' +
            'try{' +
            'var g=JSON.parse(\'' + json + '\');' +
            'window.__cachedGifts=g;' +
            'window.__giftsCacheReady=true;' +
            'if(typeof palyerMainMenuMenu!=="undefined"&&palyerMainMenuMenu.vue){' +
            'palyerMainMenuMenu.vue.gifts=g;' +
            '}' +
            '}catch(e){}' +
            '})();'
        );
    } catch (e) {}
}

function onPlayerMenuPromoResult(message, success) {
    try {
        const ok = parsePromoResultSuccess(success);
        if (ok) {
            requestPlayerMenuGifts();
        }
        if (ok && playerMenuBrowser && playerMenuBrowser.active) {
            playerMenuBrowser.execute(
                '(function(){' +
                'try{' +
                'if(typeof palyerMainMenuMenu!=="undefined"&&palyerMainMenuMenu.vue){' +
                'palyerMainMenuMenu.vue.settingPromoForm="";' +
                '}' +
                '}catch(e){}' +
                '})();'
            );
        }
    } catch (e) {}
}

function requestPlayerMenuGifts() {
    try {
        callRemote('server.playermenu.gifts.refresh');
    } catch (e) {}
}

gm.events.add('client.playermenu.gifts.data', (json) => {
    applyPlayerMenuGifts(json);
});

let _giftsRefreshPending = false;

mp.events.add('client.playermenu.gifts.refresh', () => {
    if (_giftsRefreshPending) return;
    _giftsRefreshPending = true;
    requestPlayerMenuGifts();
    setTimeout(() => {
        _giftsRefreshPending = false;
    }, 800);
});

gm.events.add('client.playermenu.promo.result', onPlayerMenuPromoResult);
// CEF→client bridges for report system (must use mp.events.add, not gm.events.add)
let _reportSubmitInFlight = false;
const _reportReplyCache = [];
let _cachedReportStatus = null;

function execPlayerMenuBrowser(js) {
    if (!playerMenuBrowser) return;
    try {
        playerMenuBrowser.execute(js);
    } catch (e) {}
}

function showReportReplyNotify(text) {
    const msg = String(text || '').trim();
    if (!msg) return;
    try {
        mp.gui.emmit(`window.UI_notify_send && window.UI_notify_send('warning', ${JSON.stringify(msg)})`);
    } catch (e) {}
}

function applyReportReplyToMenu(adminName, message) {
    execPlayerMenuBrowser(
        '(function(){' +
        'if(typeof window.__pushReportReply==="function")' +
        'window.__pushReportReply(' + JSON.stringify(String(adminName || '')) + ',' + JSON.stringify(String(message || '')) + ');' +
        '})();'
    );
}

function applyReportStatusToMenu(hasReport, messagesJson) {
    execPlayerMenuBrowser(
        'if(typeof window.__setReportStatus==="function")' +
        'window.__setReportStatus(' + (hasReport ? 'true' : 'false') + ',' + JSON.stringify(String(messagesJson || '[]')) + ');'
    );
}

function flushReportReplyCache() {
    while (_reportReplyCache.length) {
        const item = _reportReplyCache.shift();
        applyReportReplyToMenu(item.adminName, item.message);
    }
}

function syncPlayerMenuReportState() {
    if (_cachedReportStatus) {
        applyReportStatusToMenu(_cachedReportStatus.hasReport, _cachedReportStatus.messagesJson);
    }
    flushReportReplyCache();
}

mp.events.add('client.playermenu.report.send', (message) => {
    try {
        const text = String(message || '').trim();
        if (!text || _reportSubmitInFlight) return;
        _reportSubmitInFlight = true;
        mp.events.callRemote('sendReportFromClient', text);
        setTimeout(() => {
            _reportSubmitInFlight = false;
        }, 1500);
    } catch (e) {
        _reportSubmitInFlight = false;
    }
});

mp.events.add('client.playermenu.report.delete', () => {
    try { mp.events.callRemote('server.playermenu.report.delete'); } catch (e) {}
});

mp.events.add('client.playermenu.report.getStatus', () => {
    try { mp.events.callRemote('server.playermenu.report.getStatus'); } catch (e) {}
});

// Server confirms report was actually created (all validations passed)
gm.events.add('client.playermenu.report.sent', (message) => {
    try {
        applyReportReplyToMenu('Вы', message);
    } catch (e) {}
});

// Server→client: admin replied to the player's report
gm.events.add('client.playermenu.report.reply', (adminName, message) => {
    try {
        _reportReplyCache.push({
            adminName: String(adminName || ''),
            message: String(message || ''),
        });
        applyReportReplyToMenu(adminName, message);
    } catch (e) {}
});

gm.events.add('client.playermenu.report.notify', (text) => {
    try {
        showReportReplyNotify(text);
    } catch (e) {}
});

// Server→client: current open report when player opens tab 7
gm.events.add('client.playermenu.report.status', (hasReport, messagesJson) => {
    try {
        _cachedReportStatus = { hasReport, messagesJson };
        applyReportStatusToMenu(hasReport, messagesJson);
        flushReportReplyCache();
    } catch (e) {}
});

gm.events.add('client.playermenu.report.closed', () => {
    try {
        execPlayerMenuBrowser('if(typeof window.__clearReportChat==="function")window.__clearReportChat();');
        _cachedReportStatus = null;
        _reportReplyCache.length = 0;
    } catch (e) {}
});
// ─── ACHIEVEMENTS ────────────────────────────────────────────────────────────

// Achievements data from server (sent alongside server.playermenu.open)
gm.events.add('client.playermenu.achievements.data', (json) => {
    _applyAchievementsData(json);
});
mp.events.add('client.playermenu.achievements.data', (json) => {
    _applyAchievementsData(json);
});

function _applyAchievementsData(json) {
    try {
        const data  = JSON.parse(String(json));
        const list  = data.achievements || [];
        const total = data.achievementCount != null ? data.achievementCount : list.length;
        const bp    = data.bp;

        if (bp !== undefined) {
            global._playerMenuAccountData.bp = Number(bp) || 0;
        }

        if (playerMenuBrowser) {
            // Always set __pendingAchievementsData so waitAndInit can pick it up
            // even if the page wasn't ready when the event fired.
            const safeData = JSON.stringify(data);
            const safeList = JSON.stringify(list);
            const safeBp   = JSON.stringify(bp !== undefined ? Number(bp) : null);
            playerMenuBrowser.execute(
                'window.__pendingAchievementsData=' + safeData + ';' +
                'if(typeof window.__applyAchievements==="function"){' +
                    'window.__applyAchievements(' + JSON.stringify(total) + ',' + safeList + ',' + safeBp + ');' +
                '}'
            );
        }
    } catch (e) {}
}

gm.events.add('client.playermenu.bp.buy', (idOrIco, subIndex, price) => {
    try { callRemote('server.playermenu.bp.buy', String(idOrIco || ''), Number(subIndex) || 0, Number(price) || 0); } catch (e) {}
});
gm.events.add('client.playermenu.armor.toggle', () => {
    try { callRemote('server.playermenu.armor.toggle'); } catch (e) {}
});
gm.events.add('client.playermenu.armor.open', () => {
    try { callRemote('server.playermenu.armor.list'); } catch (e) {}
});
gm.events.add('client.playermenu.armor.activate', (skin) => {
    try { callRemote('server.playermenu.armor.activate', String(skin || '')); } catch (e) {}
});
gm.events.add('client.playermenu.armor.pack', () => {
    try { callRemote('server.playermenu.armor.pack'); } catch (e) {}
});
gm.events.add('client.playermenu.armor.data', (json) => {
    try {
        if (playerMenuBrowser)
            playerMenuBrowser.execute(`window.__setArmorSkinList(${JSON.stringify(String(json || '[]'))});`);
    } catch (e) {}
});
gm.events.add('client.playermenu.donate.buy', (price, code, extra) => {
    try {
        callRemote('server.playermenu.donate.buy', Number(price) || 0, String(code || ''), String(extra || ''));
    } catch (e) {}
});
gm.events.add('client.playermenu.donate.openUrl', (url) => {
    try {
        const site = String(url || '');
        if (!site) return;
        // Прямо в игровой RP-браузер (не телефон / не casino shell).
        if (typeof global.openDonatePaymentUrl === 'function') {
            global.openDonatePaymentUrl(site);
            return;
        }
        mp.events.call('__client_menu_playerMenu_startDonate', site);
    } catch (e) {}
});
gm.events.add('client.playermenu.donate.open', (amount) => {
    try {
        const value = Math.floor(Number(amount) || 0);
        if (value >= 10 && value <= 50000) callRemote('server.playermenu.donate.open', value);
    } catch (e) {}
});
gm.events.add('client.playermenu.donate.convert', (amount) => {
    try {
        const n = Math.floor(Number(amount));
        const dp = Number.isFinite(n) && n > 0 ? Math.min(n, 999999) : 0;
        if (dp <= 0) return;
        global._pendingConvertCash = dp * 100;
        callRemote('server.donate.change', String(dp));
    } catch (e) {}
});
gm.events.add('client.playermenu.gift.claim', (id) => {
    try { callRemote('server.playermenu.gift.claim', Number(id) || 0); } catch (e) {}
});
gm.events.add('client.playermenu.settings.save', (json) => {
    applyPlayerMenuSettingsPayload(json);
});

global.syncPlayerMenuSettingFromChat = (key, value) => {
    if (!_playerMenuStorage.settings || !(key in _playerMenuStorage.settings)) return;
    _playerMenuStorage.settings[key] = value;
};

gm.events.add('client.playermenu.payday.update', (lastHourMin) => {
    try {
        const minutes = Number(lastHourMin) || 0;
        if (!global._playerMenuCharData) global._playerMenuCharData = {};
        global._playerMenuCharData.LastHourMin = minutes;

        if (!playerMenuState || !playerMenuBrowser) return;

        const left = Math.max(0, PAYDAY_CYCLE_MINUTES - minutes);
        playerMenuBrowser.execute(
            'if(typeof palyerMainMenuMenu!=="undefined"&&palyerMainMenuMenu.vue&&palyerMainMenuMenu.vue.playerData){' +
            `palyerMainMenuMenu.vue.playerData.minutesPlayed=${minutes};` +
            `palyerMainMenuMenu.vue.playerData.paydayMinutesLeft=${left};` +
            '}'
        );
    } catch (e) {}
});

// ─── ACCOUNT DATA (DP balance / VIP) ─────────────────────────────────────────

global._playerMenuAccountData = { donatePoint: 0, vipLevel: 0, vipUnix: 0, bp: 0 };

function formatVipTime(unixExpiry) {
    if (!unixExpiry || unixExpiry <= 0) return '';
    const nowSec = Math.floor(Date.now() / 1000);
    let diff = Math.floor(Number(unixExpiry) - nowSec);
    if (diff <= 0) return 'истёк';

    // F10: days only (no hours)
    const days = Math.max(1, Math.ceil(diff / 86400));
    const dayWord = days === 1 ? 'день' : (days >= 2 && days <= 4 ? 'дня' : 'дней');
    return 'ещё ' + days + ' ' + dayWord;
}

function formatVipDaysLabel(unixExpiry) {
    let text = formatVipTime(unixExpiry);
    if (!text || text === 'истёк') return text;
    // Strip legacy "N ч." if any caller still injects hours
    text = String(text).replace(/\s+\d+\s*ч\.?/gi, '').trim();
    return text;
}

// Receive initial account data when menu opens (donatePoint = RedBucks)
gm.events.add('client.playermenu.accountData', (redbucks, vipLvl, vipUnix, bonusPoints) => {
    try {
        global._playerMenuAccountData.donatePoint = Number(redbucks) || 0;
        global._playerMenuAccountData.vipLevel    = Number(vipLvl) || 0;
        global._playerMenuAccountData.vipUnix     = Number(vipUnix) || 0;
        global._playerMenuAccountData.bp          = Number(bonusPoints) || 0;
        if (playerMenuState && playerMenuBrowser && playerMenuBrowser.active) {
            refreshOpenPlayerMenu(undefined);
        }
    } catch (e) {}
});

function patchOpenPlayerMenuMoney(cash, bank) {
    if (!playerMenuState || !playerMenuBrowser || !playerMenuBrowser.active) return;
    try {
        playerMenuBrowser.execute(
            '(function(){' +
            'if(typeof palyerMainMenuMenu==="undefined"||!palyerMainMenuMenu.vue||!palyerMainMenuMenu.vue.playerData)return;' +
            'var d=palyerMainMenuMenu.vue.playerData;' +
            (cash != null ? 'd.cash=' + Math.floor(Number(cash) || 0) + ';' : '') +
            (bank != null ? 'd.bank=' + Math.floor(Number(bank) || 0) + ';' : '') +
            '})();'
        );
    } catch (e) {}
}

function syncPlayerMenuCharMoney(field, value) {
    if (!global._playerMenuCharData) global._playerMenuCharData = {};
    global._playerMenuCharData[field] = Math.floor(Number(value) || 0);
    if (field === 'Money') patchOpenPlayerMenuMoney(global._playerMenuCharData.Money, null);
    if (field === 'BankMoney') patchOpenPlayerMenuMoney(null, global._playerMenuCharData.BankMoney);
}

gm.events.add('client.charStore.Money', (value) => {
    syncPlayerMenuCharMoney('Money', value);
});

gm.events.add('client.charStore.BankMoney', (value) => {
    syncPlayerMenuCharMoney('BankMoney', value);
    try {
        const bal = Number(value) || 0;
        mp.gui.emmit(`window.UI_smartphoneBankBalance && window.UI_smartphoneBankBalance(${bal})`);
    } catch (e) {}
});

// EXP/LVL: как Money выше — иначе F10 показывал старые значения до переоткрытия инвентаря
function syncPlayerMenuCharExpLevel(field, value) {
    if (!global._playerMenuCharData) global._playerMenuCharData = {};
    global._playerMenuCharData[field] = Math.floor(Number(value) || 0);
    const exp = Math.floor(Number(global._playerMenuCharData.EXP) || 0);
    const lvl = Math.floor(Number(global._playerMenuCharData.LVL) || 0) || 1;
    const patch =
        '(function(){' +
        'if(typeof palyerMainMenuMenu==="undefined"||!palyerMainMenuMenu.vue||!palyerMainMenuMenu.vue.playerData)return;' +
        'var d=palyerMainMenuMenu.vue.playerData;' +
        'd.exp=' + exp + ';d.level=' + lvl + ';' +
        '})();';
    try { mp.gui.emmit(patch); } catch (e) {}
    try {
        if (playerMenuBrowser && playerMenuBrowser.active) playerMenuBrowser.execute(patch);
    } catch (e) {}
}

gm.events.add('client.charStore.EXP', (value) => {
    syncPlayerMenuCharExpLevel('EXP', value);
});

gm.events.add('client.charStore.LVL', (value) => {
    syncPlayerMenuCharExpLevel('LVL', value);
});

// Real-time DP update from any server-side RedBucks change
gm.events.add('client.accountStore.Redbucks', (redbucks) => {
    try {
        if (global._pendingConvertCash > 0) {
            const cash = global._pendingConvertCash;
            global._pendingConvertCash = 0;
            showConvertNotification(cash);
        }
        global._playerMenuAccountData.donatePoint = Number(redbucks) || 0;
        if (playerMenuBrowser && playerMenuBrowser.active) {
            playerMenuBrowser.execute(
                '(function(){' +
                'if(typeof palyerMainMenuMenu!=="undefined"&&palyerMainMenuMenu.vue&&palyerMainMenuMenu.vue.playerData){' +
                'palyerMainMenuMenu.vue.playerData.donatePoint=' + global._playerMenuAccountData.donatePoint + ';' +
                '}})();'
            );
        }
    } catch (e) {}
});

// ─── PROPERTY DATA (house / vehicles / businesses) ──────────────────────────

// Cache received from server
global._playerMenuPropertyData = null;

// Server responds via Trigger.ClientEvent → received through gm.events (mp._events)
gm.events.add('client.playermenu.setPropertyData', (jsonStr) => {
    try {
        const raw = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : (jsonStr || {});

        global._playerMenuPropertyData = {
            house: Array.isArray(raw.house)
                ? { id: raw.house[0], class: raw.house[1], price: raw.house[2], garage: !!raw.house[3] }
                : null,
            apartment: Array.isArray(raw.apartment)
                ? { name: raw.apartment[0], type: raw.apartment[1], price: raw.apartment[2], number: raw.apartment[3] }
                : null,
            vehList: Array.isArray(raw.vehList)
                ? raw.vehList.map(function(e) { return { model: e[0], class: e[1], price: e[2], mileage: e[3], number: e[4] || '' }; })
                : [],
            businessList: Array.isArray(raw.businessList)
                ? raw.businessList.map(function(e) { return { name: e[0], price: e[1] }; })
                : []
        };

        if (playerMenuBrowser && playerMenuState) {
            refreshOpenPlayerMenu(undefined);
        }
    } catch (e) {}
});

function ensurePlayerMenuBrowser() {
    if (playerMenuBrowser === null) {
        playerMenuBrowser = mp.browsers.new('package://cef/PlayerMenu/PlayerMenuMain/playermenu.html');
        try { playerMenuBrowser.active = false; } catch (e) {}
    }
    global.playerMenuBrowser = playerMenuBrowser;
    return playerMenuBrowser;
}

function prefetchPlayerMenuPropertyData() {
    if (!global.loggedin) return;
    try { callRemote('server.playermenu.getPropertyData'); } catch (e) {}
}

function prefetchPlayerMenuAccountData() {
    if (!global.loggedin) return;
    try { callRemote('server.playermenu.open'); } catch (e) {}
}

function prefetchPlayerMenuData() {
    syncPlayerMenuVipFromCharData(global._playerMenuCharData);
    prefetchPlayerMenuPropertyData();
}

function parseVipUnixValue(vipDate) {
    if (vipDate === undefined || vipDate === null || vipDate === '') return 0;
    if (typeof vipDate === 'number') {
        if (vipDate > 1e12) return Math.floor(vipDate / 1000);
        if (vipDate > 1e9) return Math.floor(vipDate);
        return 0;
    }

    const raw = String(vipDate).trim();
    if (!raw) return 0;

    const msMatch = raw.match(/\/Date\((-?\d+)\)\//);
    if (msMatch) return Math.floor(Number(msMatch[1]) / 1000);

    const n = Number(raw);
    if (Number.isFinite(n) && n > 1e12) return Math.floor(n / 1000);
    if (Number.isFinite(n) && n > 1e9) return Math.floor(n);

    const ts = Date.parse(raw);
    return Number.isFinite(ts) ? Math.floor(ts / 1000) : 0;
}

function syncPlayerMenuVipFromCharData(charData) {
    if (!charData || !global._playerMenuAccountData) return;

    const lvl = Number(charData.VipLvl) || 0;
    const unix = parseVipUnixValue(charData.VipDate);

    if (lvl > 0) {
        global._playerMenuAccountData.vipLevel = lvl;
        if (unix > 0) global._playerMenuAccountData.vipUnix = unix;
    }
}

function getPlayerNeedsStats() {
    const needs = global.lifeHudNeedsStats || {};
    return {
        satiety: Math.max(0, Math.min(100, Number(needs.satiety) || 0)),
        mood: Math.max(0, Math.min(100, Number(needs.mood) || 0)),
    };
}

function refreshPlayerMenuNeeds() {
    if (!playerMenuState || !playerMenuBrowser) return;
    const needs = getPlayerNeedsStats();
    try {
        playerMenuBrowser.execute(
            'if(typeof palyerMainMenuMenu!=="undefined"&&palyerMainMenuMenu.vue&&palyerMainMenuMenu.vue.playerData){' +
            `palyerMainMenuMenu.vue.playerData.mood=${needs.mood};` +
            `palyerMainMenuMenu.vue.playerData.satiety=${needs.satiety};` +
            '}'
        );
    } catch (e) {}
}

global.refreshPlayerMenuNeeds = refreshPlayerMenuNeeds;

function refreshOpenPlayerMenu(openTab) {
    if (!playerMenuState || !playerMenuBrowser) return;
    executeMenuLoad(playerMenuBrowser, buildPlayerMenuData(openTab));
}

function scheduleMenuLoadRefresh(openTab) {
    [80, 200, 450].forEach((ms) => {
        setTimeout(() => refreshOpenPlayerMenu(openTab), ms);
    });
}

function openPlayerMenuForced(openTab = 0) {
    if (!global.loggedin || global.chatActive || global.editing) return;

    try {
        if (mp.game.ui.isPauseMenuActive()) mp.game.ui.setPauseMenuActive(false);
    } catch (e) {}

    // Set before menuOpen so render/cef don't treat F10 as a generic menu that hides HUD
    playerMenuState = true;
    global.isPlayerMenuOpen = true;

    try {
        mp.gui.emmit(
            'window.__lifeHudForceHide=false;' +
            'window.__lifeHudForceShowNative=true;' +
            'window.hudStore&&window.hudStore.isHudVisible(true);' +
            'if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);'
        );
    } catch (e) {}

    global.menuOpen();
    ensurePlayerMenuBrowser();
    playerMenuBrowser.active = true;
    try {
        if (typeof playerMenuBrowser.mouseInputEnabled !== 'undefined')
            playerMenuBrowser.mouseInputEnabled = true;
        if (typeof playerMenuBrowser.inputEnabled !== 'undefined')
            playerMenuBrowser.inputEnabled = true;
    } catch (e) {}

    const tab = Number(openTab) || 0;

    try { callRemote('server.playermenu.open'); } catch (e) {}
    try { callRemote('server.playermenu.getPropertyData'); } catch (e) {}

    const menuData = buildPlayerMenuData(tab);
    executeMenuLoad(playerMenuBrowser, menuData);
    scheduleMenuLoadRefresh(tab);
    setTimeout(() => syncPlayerMenuReportState(), 300);

    global.playerMenuBrowser = playerMenuBrowser;
    mp.gui.cursor.visible = true;
    if (typeof global.ensureCefMouseInput === 'function')
        global.ensureCefMouseInput();

    if (global.showhud !== false) {
        mp.game.ui.displayRadar(true);
        mp.game.ui.displayHud(true);
        if (!global._playerMenuRadarKeepAlive) {
            global._playerMenuRadarKeepAlive = setInterval(() => {
                if (!global.isPlayerMenuOpen) {
                    clearInterval(global._playerMenuRadarKeepAlive);
                    global._playerMenuRadarKeepAlive = null;
                    return;
                }
                // Native only — do not re-emit isHudVisible (causes CEF HUD flicker).
                if (global.showhud !== false) {
                    mp.game.ui.displayRadar(true);
                    mp.game.ui.displayHud(true);
                }
            }, 400);
        }
    }
}

// ─── BUILD DATA ──────────────────────────────────────────────────────────────

function executeMenuLoad(browser, data) {
    if (!browser) return;

    const json = JSON.stringify(data)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '')
        .replace(/\n/g, '\\n');

    browser.execute(
        '(function(){' +
        'try{' +
        'var data=JSON.parse(\'' + json + '\');' +
        'window.__pendingMenuData=data;' +
        'if(typeof palyerMainMenuMenu!=="undefined"){' +
        'try{palyerMainMenuMenu.load(data);}catch(e){}' +
        '}' +
        'if(window.__cachedAchievements&&typeof window.__applyAchievements==="function"){' +
        'try{window.__applyAchievements(window.__cachedAchievements[0],window.__cachedAchievements[1],null);}catch(e){}' +
        '}' +
        '}catch(e){}' +
        '})();'
    );
}

function getDonateConvertRate() {
    return 100;
}

function buildPlayerMenuQuestList() {
    const quests = Array.isArray(global._playerMenuQuestStore) ? global._playerMenuQuestStore : [];
    const newbieProgress = global._playerMenuNewbieQuestProgress || {};
    const newbieStages = {
        0: 'Поговорите с Майклом и начните знакомство с городом.',
        7: 'Получите водительские права.',
        11: newbieProgress.job === 'port' ? 'Выполните работу в порту.' : 'Выполните работу на стройке.',
        20: 'Встретьтесь с Джорджем и узнайте его поручение.',
        21: 'Выполните поручение Джорджа.',
        24: 'Сделайте фотографию для паспорта.',
        35: 'Вернитесь к Майклу и завершите обучение.',
    };

    return quests
        .filter((quest) => quest && Number(quest.Line) >= 0)
        .map((quest, index) => {
            const actorName = String(quest.ActorName || 'quest_' + index);
            const line = Number(quest.Line) || 0;
            const isNewbie = actorName === 'npc_zdobich';
            const progress = isNewbie && line === 11 ? Math.max(0, Number(newbieProgress.progress) || 0) : Math.max(0, Number(quest.Stage) || 0);
            const needProgress = isNewbie && line === 11 ? Math.max(1, Number(newbieProgress.need) || 50) : 1;
            const description = isNewbie
                ? 'Пройдите обучение новичка, чтобы познакомиться с основными возможностями сервера.'
                : 'Продолжите активную цепочку задания.';

            // Stage-specific GPS (F10 → Задание → показать на карте)
            let partPosition = null;
            if (isNewbie) {
                if (line === 24) partPosition = { x: -556.14, y: -189.26 }; // PassportPhotoPos
                else if (line === 20 || line === 21) partPosition = { x: 803.1889, y: -279.5514 }; // George
                else if (line === 7) partPosition = { x: 228.27, y: 374.06 }; // Driving school
                else if (line === 11 && newbieProgress.job === 'port') partPosition = { x: -456.76, y: -2753.1 };
            }

            return {
                uid: actorName,
                name: isNewbie ? 'Квест новичка' : 'Задание',
                desc: description,
                cancel: false,
                part: {
                    name: isNewbie ? (newbieStages[line] || 'Продолжите обучение новичка.') : 'Текущий этап',
                    desc: isNewbie ? (newbieStages[line] || 'Следуйте указаниям квестовых персонажей.') : 'Следуйте указаниям задания.',
                    progress,
                    needProgress,
                    position: partPosition,
                },
            };
        });
}

function refreshPlayerMenuQuests() {
    if (!playerMenuBrowser || !playerMenuState) return;
    const questList = buildPlayerMenuQuestList();
    playerMenuBrowser.execute(
        '(function(){try{' +
        'var app=typeof palyerMainMenuMenu!=="undefined"?palyerMainMenuMenu.vue:null;' +
        'if(!app||!app.playerData)return;' +
        'app.playerData.questList=' + JSON.stringify(questList) + ';' +
        'if(app.currentTab===6){app.currentQuestSelectIndex=app.playerData.questList.length?0:-1;app.currentQuestSelect=app.playerData.questList[0]||null;}' +
        '}catch(e){}})();'
    );
}

global.refreshPlayerMenuQuests = refreshPlayerMenuQuests;

global.refreshPlayerMenuSkills = function refreshPlayerMenuSkills() {
    if (!playerMenuBrowser || !playerMenuState) return;
    const skills = (typeof global.getHobbySkillsForMenu === 'function')
        ? global.getHobbySkillsForMenu()
        : [];
    playerMenuBrowser.execute(
        '(function(){try{' +
        'var app=typeof palyerMainMenuMenu!=="undefined"?palyerMainMenuMenu.vue:null;' +
        'if(!app||!app.playerData)return;' +
        'app.playerData.skills=' + JSON.stringify(skills) + ';' +
        '}catch(e){}})();'
    );
};

function buildPlayerMenuData(openTab) {
    const charData = global._playerMenuCharData || {};
    const propData = global._playerMenuPropertyData || {};
    const accData = global._playerMenuAccountData || {};
    const vipLevel = Number(accData.vipLevel) || Number(charData.VipLvl) || 0;
    let vipUnix = Number(accData.vipUnix) || parseVipUnixValue(charData.VipDate);
    const vipTime = formatVipDaysLabel(vipUnix);

    let playerName = '\u0418\u0433\u0440\u043e\u043a'; // "Игрок"
    try {
        if (charData.Name && charData.Name.length > 0) {
            playerName = charData.Name;
        } else if (global.localplayer && global.localplayer.name) {
            playerName = global.localplayer.name;
        }
    } catch (e) {}

    const binderData = [];
    try {
        if (Array.isArray(global.userBinder) && global.Keys) {
            global.userBinder.forEach((item) => {
                if (!item || !item.function) return;
                const desc = item.title || item.desc || item.function || '';
                const action = item.function || '';
                const keyName = global.Keys[item.keyCode] || '\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e';
                binderData.push({ action, desc, keyName });
            });
        }
    } catch (e) {}

    const needs = getPlayerNeedsStats();

    return {
        name: playerName,
        cash: charData.Money || 0,
        bank: charData.BankMoney || 0,
        exp: charData.EXP || 0,
        level: charData.LVL || 1,
        mood: needs.mood,
        satiety: needs.satiety,
        hasVIP: vipLevel > 0 && vipTime !== '' && vipTime !== 'истёк',
        vipLevel: vipLevel,
        vipTime: vipTime,
        bp: accData.bp || 0,
        donatePoint: accData.donatePoint || 0,
        donateBonus: [[100, 1.05], [500, 1.1], [1000, 1.2], [5000, 1.3]],
        donateMultiplier: Math.max(1, Number(global.donatMultiplier) || 2),
        donatePrice: getDonateConvertRate(),
        accountEmail: '',
        minutesPlayed: charData.LastHourMin || 0,
        paydayMinutesLeft: Math.max(0, PAYDAY_CYCLE_MINUTES - (Number(charData.LastHourMin) || 0)),
        mutedFirstLevel: false,
        mutedNews: false,
        house: propData.house || null,
        apartment: propData.apartment || null,
        businessList: propData.businessList || [],
        vehList: propData.vehList || [],
        questList: buildPlayerMenuQuestList(),
        skills: (typeof global.getHobbySkillsForMenu === 'function')
            ? global.getHobbySkillsForMenu()
            : [[0,0,100,5],[0,0,5,10],[0,0,50,5],[0,0,25,6],[0,0,100,5],[0,0,100,5],[0,0,500,5]],
        binderData,
        openTab: openTab !== undefined ? openTab : 0,
    };
}

gm.events.add('client.playermenu.open', (payload) => {
    try {
        let openTab = 0;
        try {
            const p = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
            if (p.openTab !== undefined) openTab = p.openTab;
        } catch (e) {}

        if (!playerMenuState) {
            openPlayerMenuForced(openTab);
            return;
        }

        refreshOpenPlayerMenu(openTab);
        try { callRemote('server.playermenu.open'); } catch (e) {}
        try { callRemote('server.playermenu.getPropertyData'); } catch (e) {}
    } catch (e) {
        callRemote('client_trycatch', 'player/playermenu', 'client.playermenu.open', e.toString());
    }
});

gm.events.add('client.playermenu.close', () => {
    global.binderFunctions.c_playermenu();
});

gm.events.add('client_menuManager_taskClose', (menuName) => {
    if (menuName === 'playerMainMenu') {
        closePlayerMenu();
    }
});

gm.events.add('client.playermenu.setData', (payload) => {
    try {
        if (playerMenuBrowser) {
            const menuData = buildPlayerMenuData(0);
            try {
                const extra = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
                Object.assign(menuData, extra);
            } catch (e) {}
            executeMenuLoad(playerMenuBrowser, menuData);
        }
    } catch (e) {
        callRemote('client_trycatch', 'player/playermenu', 'client.playermenu.setData', e.toString());
    }
});

gm.events.add('client.playermenu.setTab', (tabIndex) => {
    try {
        if (playerMenuBrowser) {
            playerMenuBrowser.execute('if(typeof palyerMainMenuMenu!=="undefined")palyerMainMenuMenu.vue.openTab(' + Number(tabIndex) + ');');
        }
    } catch (e) {
        callRemote('client_trycatch', 'player/playermenu', 'client.playermenu.setTab', e.toString());
    }
});

gm.events.add('client.playermenu.toast', (text) => {
    try {
        if (!text) return;
        mp.gui.chat.push(text);
    } catch (e) {
        callRemote('client_trycatch', 'player/playermenu', 'client.playermenu.toast', e.toString());
    }
});

function formatConvertNotify(cashAmount) {
    const n = Math.floor(Number(cashAmount) || 0);
    return '+' + n + '$';
}

function showConvertNotification(cashAmount) {
    try {
        const cash = Math.floor(Number(cashAmount) || 0);
        if (cash <= 0) return;

        const now = Date.now();
        if (global._lastConvertNotifyAt && (now - global._lastConvertNotifyAt) < 800) return;
        global._lastConvertNotifyAt = now;

        mp.events.call('notify', 2, 9, formatConvertNotify(cash), 4000);
    } catch (e) {}
}

global.showConvertNotification = showConvertNotification;

function onConvertResult(cashAmount) {
    showConvertNotification(cashAmount);
}

gm.events.add('client.playermenu.convertResult', onConvertResult);

// Update name/cash/etc when char data refreshes (if menu is open)
gm.events.add('client.inventory.stats', () => {
    try {
        syncPlayerMenuVipFromCharData(global._playerMenuCharData);
        prefetchPlayerMenuPropertyData();
        if (playerMenuState && playerMenuBrowser && playerMenuBrowser.active) {
            refreshOpenPlayerMenu(undefined);
        }
    } catch (e) {}
});

gm.events.add('client.lifeHud.revealed', () => {
    setTimeout(() => {
        ensurePlayerMenuBrowser();
        prefetchPlayerMenuData();
        prefetchPlayerMenuAccountData();
        applyPlayerMenuInterfaceSettings();
    }, 800);
});

gm.events.add('ready', () => {
    setTimeout(() => {
        ensurePlayerMenuBrowser();
        prefetchPlayerMenuData();
        prefetchPlayerMenuAccountData();
    }, 2500);
});

// ESC key fallback
mp.keys.bind(27, false, () => {
    if (nameChangeBrowser) {
        closeNameChangeBrowser();
        return;
    }
    if (playerMenuState || playerMenuBrowser) {
        global.binderFunctions.c_playermenu();
    }
});

// ─── NAME CHANGE COUPON POPUP ─────────────────────────────────────────────────

let nameChangeBrowser = null;
let nameChangeNpcMode = '';

function closeNameChangeBrowser() {
    if (nameChangeNpcMode === 'sol_newlife') {
        try { mp.events.callRemote('server.solnewlife.cancel'); } catch (e) {}
    } else if (nameChangeNpcMode === 'ed_newlife') {
        try { mp.events.callRemote('server.ednewlife.cancel'); } catch (e) {}
    }
    nameChangeNpcMode = '';
    if (nameChangeBrowser) {
        try { nameChangeBrowser.active = false; } catch (e) {}
        nameChangeBrowser = null;
    }
    mp.gui.cursor.visible = false;
    global.menuClose();
}

// Server opens popup when player uses name change coupon from inventory
gm.events.add('client.namechange.open', (...args) => {
    try {
        const price = args[0];
        const arrayName = args[1];
        const index = args[2];

        global.menuOpen();
        mp.gui.cursor.visible = true;

        if (!nameChangeBrowser) {
            nameChangeBrowser = mp.browsers.new('package://cef/NameChange/namechange.html');
        } else {
            nameChangeBrowser.active = true;
        }

        const charData = global._playerMenuCharData || {};
        const couponArray = arrayName != null && String(arrayName) !== 'undefined' ? String(arrayName) : '';
        const couponIndex = index != null && String(index) !== 'undefined' ? parseInt(index, 10) : -1;
        nameChangeNpcMode = couponArray === 'sol_newlife' || couponArray === 'ed_newlife' ? couponArray : '';

        setTimeout(() => {
            try {
                if (nameChangeBrowser) {
                    nameChangeBrowser.execute(
                        'window.initNameChange(' +
                        (parseInt(price) || 0) + ',' +
                        JSON.stringify('') + ',' +
                        JSON.stringify(couponArray) + ',' +
                        (Number.isFinite(couponIndex) ? couponIndex : -1) +
                        ');'
                    );
                }
            } catch (e) {}
        }, 300);
    } catch (e) {}
});

// CEF "Поменять" button → forward to server (CEF→client→server bridge)
mp.events.add('server.namechange.submit', (...args) => {
    const price = parseInt(args[0], 10) || 0;
    const newName = String(args[1] || '');
    const arrayName = args.length > 2 ? String(args[2] || '') : '';
    const index = args.length > 3 ? (parseInt(args[3], 10) || -1) : -1;

    mp.events.callRemote('server.namechange.submit', price, newName, arrayName, index);
});

// CEF "Отмена" button → close popup (CEF→client bridge)
mp.events.add('client.namechange.cancel', () => {
    closeNameChangeBrowser();
});

// Server notifies cancel (gm.events for server→client)
gm.events.add('client.namechange.cancel', () => {
    closeNameChangeBrowser();
});

// Server closes popup after successful name change
gm.events.add('client.namechange.close', () => {
    nameChangeNpcMode = '';
    closeNameChangeBrowser();
});

// Server sends back a validation error
gm.events.add('client.namechange.error', (msg) => {
    try {
        if (nameChangeBrowser) {
            nameChangeBrowser.execute('window.showError(' + JSON.stringify(String(msg || '')) + ');');
        }
    } catch (e) {}
});

// Security: change password from F10 settings
mp.events.add('client.playermenu.security.changePassword', () => {
    try {
        mp.events.callRemote('server.playermenu.security.changePassword');
    } catch (e) {}
});

function closePlayerMenu() {
    if (!playerMenuState && !global.isPlayerMenuOpen) return;

    try {
        persistPlayerMenuSettingsToServer();
    } catch (e) {}

    try {
        if (playerMenuBrowser) {
            playerMenuBrowser.active = false;
            if (typeof playerMenuBrowser.mouseInputEnabled !== 'undefined')
                playerMenuBrowser.mouseInputEnabled = false;
        }
    } catch (e) {}

    playerMenuState = false;
    global.isPlayerMenuOpen = false;
    global.suppressPauseMenuUntil = Date.now() + 120;
    mp.gui.cursor.visible = false;
    global.menuClose();

    try {
        mp.gui.emmit('window.__lifeHudForceShowNative=false;');
        const wantHud = _playerMenuStorage.settings.showUI !== false;
        if (wantHud) {
            if (global.showhud !== true) mp.events.call('showHUD', true);
            else {
                mp.gui.emmit(
                    'window.__lifeHudForceHide=false;' +
                    'window.hudStore&&window.hudStore.isHudVisible(true);' +
                    'if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);'
                );
                try { mp.game.ui.displayRadar(true); } catch (e2) {}
            }
        } else {
            mp.events.call('showHUD', false);
        }
    } catch (e) {}

    // Clear minimap keep-alive interval
    if (global._playerMenuRadarKeepAlive) {
        clearInterval(global._playerMenuRadarKeepAlive);
        global._playerMenuRadarKeepAlive = null;
    }
}

/** Закрыть F10 без menuClose — курсор и меню передаёт казино/другому оверлею. */
global.closePlayerMenuForCasino = function closePlayerMenuForCasino() {
    if (!playerMenuState) return;
    try {
        if (playerMenuBrowser) {
            playerMenuBrowser.active = false;
        }
    } catch (e) {}
    playerMenuState = false;
    global.isPlayerMenuOpen = false;
};

function openPlayerMenu(openTab) {
    if (!global.loggedin) return;
    if (global.chatActive || global.editing) return;
    if (global.isBind) return;
    if (global.menuOpened && !playerMenuState) {
        try { global.menuClose(); } catch (e) {}
    }
    openPlayerMenuForced(openTab || 0);
}

global.binderFunctions.o_playermenu = () => {
    if (!global.loggedin || global.chatActive) return;

    if (playerMenuState || global.isPlayerMenuOpen) {
        closePlayerMenu();
        return;
    }

    try {
        if (mp.game.ui.isPauseMenuActive()) mp.game.ui.setPauseMenuActive(false);
    } catch (e) {}

    // Clear soft blockers that otherwise make F10 feel "dead"
    try { global.editing = false; } catch (e) {}
    try { global.isBind = false; } catch (e) {}
    if (global.menuOpened) {
        try { global.menuClose(); } catch (e) {}
    }

    openPlayerMenuForced(0);
};

global.binderFunctions.c_playermenu = closePlayerMenu;
global.openPlayerMenuForced = openPlayerMenuForced;
global.ensurePlayerMenuBrowser = ensurePlayerMenuBrowser;
global.prefetchPlayerMenuData = prefetchPlayerMenuData;

// by vendy
