const FAMILY_CREATE_URLS = [
    'package://FamilyCreate/index.html',
    'http://package/FamilyCreate/index.html',
];

const ORG_CREATE_SPOTS = [
    { x: -576.92554, y: -196.08691, z: 38.219997 },
    { x: -576.45154, y: -195.7998, z: 38.219997 },
];
const ORG_CREATE_RADIUS = 3.5;
const ORG_CREATE_DEFAULT = { name: '', priceDp: 2000, priceCash: 800000 };

let familyCreateBrowser = null;
let familyCreateUrlIndex = 0;
const familyCreateMap = new Map();
let familyCreateCursorCounter = 0;
let familyCreateActive = false;

function isPlayerNearOrgCreate() {
    try {
        if (!global.loggedin || global.localplayer.isInAnyVehicle(false)) return false;
        const pos = global.localplayer.position;
        for (const spot of ORG_CREATE_SPOTS) {
            const dx = pos.x - spot.x;
            const dy = pos.y - spot.y;
            const dz = pos.z - spot.z;
            if (dx * dx + dy * dy + dz * dz <= ORG_CREATE_RADIUS * ORG_CREATE_RADIUS) {
                return true;
            }
        }
    } catch (e) {}
    return false;
}

function destroyFamilyCreateBrowser() {
    if (familyCreateBrowser && mp.browsers.exists(familyCreateBrowser)) {
        try {
            familyCreateBrowser.destroy();
        } catch (e) {}
    }
    familyCreateBrowser = null;
}

function ensureFamilyCreateBrowser(forceNew = false) {
    if (forceNew) destroyFamilyCreateBrowser();

    if (familyCreateBrowser && mp.browsers.exists(familyCreateBrowser)) {
        return familyCreateBrowser;
    }

    const baseUrl = FAMILY_CREATE_URLS[familyCreateUrlIndex] || FAMILY_CREATE_URLS[0];
    familyCreateBrowser = mp.browsers.new(`${baseUrl}?v=${Date.now()}`);

    try {
        familyCreateBrowser.markAsChat = false;
        familyCreateBrowser.active = true;
        if (typeof familyCreateBrowser.mouseInputEnabled !== 'undefined')
            familyCreateBrowser.mouseInputEnabled = true;
        if (typeof familyCreateBrowser.inputEnabled !== 'undefined')
            familyCreateBrowser.inputEnabled = true;
    } catch (e) {}

    return familyCreateBrowser;
}

function familyCreateShowCursor(show) {
    if (typeof global.menuOpen === 'function' && show) {
        global.menuOpen();
    } else if (typeof global.menuClose === 'function' && !show) {
        global.menuClose();
    }
    mp.gui.cursor.show(show, show);
}

function familyCreateHideUI(hide) {
    if (hide) {
        mp.gui.emmit('window.syncLifeHudLogoOnly && window.syncLifeHudLogoOnly(true)');
        mp.gui.emmit('window.hudStore.isHudVisible (false)');
        mp.game.ui.displayAreaName(false);
        mp.game.ui.displayRadar(false);
        mp.game.ui.displayHud(false);
        return;
    }

    mp.gui.emmit('window.syncLifeHudLogoOnly && window.syncLifeHudLogoOnly(false)');
    mp.events.call('showHUD', global.showhud !== false);
}

function familyCreateDisableChatAndKeys(disable) {
    global.disableKeys = disable;
}

const familyCreateBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 51, true);
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function triggerFamilyCreateOpen(page, data) {
    const browser = ensureFamilyCreateBrowser(true);
    browser.active = true;

    if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(browser, 'menuManager_menu_open', { menu: page, data });
    } else {
        browser.execute(`rpc.trigger("menuManager_menu_open", ${JSON.stringify({ menu: page, data })});`);
    }
}

function triggerFamilyCreateClose(page) {
    if (!familyCreateBrowser || !mp.browsers.exists(familyCreateBrowser)) return;

    if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(familyCreateBrowser, 'menuManager_menu_close', page);
    } else {
        familyCreateBrowser.execute(`rpc.trigger("menuManager_menu_close", ${JSON.stringify(page)});`);
    }
}

function familyCreateExecuteFallback(data, attempt = 0) {
    if (!familyCreateBrowser || !mp.browsers.exists(familyCreateBrowser)) return;
    if (attempt > 25) return;

    const payload = JSON.stringify(data);
    familyCreateBrowser.execute(`
        if (typeof playerFamilyCreateMenu !== 'undefined' && playerFamilyCreateMenu) {
            if (!playerFamilyCreateMenu.isOpen()) {
                playerFamilyCreateMenu.load(${payload});
            }
        }
    `);

    if (attempt < 12) {
        setTimeout(() => familyCreateExecuteFallback(data, attempt + 1), 100);
    }
}

function openFamilyCreateMenu(menu, data) {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;

    menu.params = parsed;
    menu.beforeOpen(parsed);
    triggerFamilyCreateOpen(menu.page, parsed);
    familyCreateExecuteFallback(parsed);

    if (menu.enableCursor && !menu.isOpen) {
        if (familyCreateCursorCounter === 0) {
            familyCreateShowCursor(true);
            mp.events.add('render', familyCreateBlockMapKey);
        }
        familyCreateCursorCounter++;
    }

    menu.isOpen = true;
    menu.afterOpen(parsed);
}

function closeFamilyCreateMenu(menu) {
    if (!menu.isOpen) return;
    triggerFamilyCreateClose(menu.page);
    menu.onClose();
    menu.isOpen = false;

    if (menu.enableCursor) {
        familyCreateCursorCounter--;
        if (familyCreateCursorCounter === 0) {
            familyCreateShowCursor(false);
            mp.events.remove('render', familyCreateBlockMapKey);
        }
    }

    destroyFamilyCreateBrowser();
}

mp.events.add('client_familyCreate_taskClose', (page) => {
    const menu = familyCreateMap.get(page);
    if (menu && menu.isOpen) closeFamilyCreateMenu(menu);
});

class FamilyCreateMenuBase {
    constructor(page) {
        this.page = page;
        this.params = null;
        this.isOpen = false;
        this.enableCursor = true;
        familyCreateMap.set(page, this);
    }
    beforeOpen() {}
    afterOpen() {}
    onClose() {}
}

let familyCreateMenuInstance = null;

function handleFamilyCreateOpen(data) {
    const menu = familyCreateMenuInstance;
    if (!menu) return false;

    if (menu.isOpen || familyCreateActive) {
        closeFamilyCreateMenu(menu);
        familyCreateActive = false;
    }

    try {
        familyCreateActive = true;
        familyCreateDisableChatAndKeys(true);
        familyCreateHideUI(true);
        openFamilyCreateMenu(menu, data);
        return true;
    } catch (e) {
        familyCreateActive = false;
        mp.events.callRemote('client_trycatch', 'table/familyCreate', 'handleFamilyCreateOpen', e.toString());
        return false;
    }
}

class PlayerFamilyCreateMenu extends FamilyCreateMenuBase {
    constructor() {
        super('playerFamily_create');
        familyCreateMenuInstance = this;

        gm.events.add('client_menu_familyCreate', (data) => {
            handleFamilyCreateOpen(data);
        });

        gm.events.add('client_menu_cancelFamilyCreate', () => {
            closeFamilyCreateMenu(this);
            familyCreateActive = false;
        });
    }

    onClose() {
        familyCreateDisableChatAndKeys(false);
        familyCreateHideUI(false);
        familyCreateActive = false;
        mp.events.callRemote('server_playerFamily_createMenuClosed');
    }
}

new PlayerFamilyCreateMenu();

global.isPlayerNearOrgCreate = isPlayerNearOrgCreate;
function resetFamilyCreateWaitRequest() {
    if (!familyCreateBrowser || !mp.browsers.exists(familyCreateBrowser)) return;
    try {
        familyCreateBrowser.execute(`
            if (typeof playerFamilyCreateMenu !== 'undefined' && playerFamilyCreateMenu.vue) {
                playerFamilyCreateMenu.vue.waitRequest = false;
            }
        `);
    } catch (e) {}
}

function playerHasOrganization() {
    if (global.organizationId && global.organizationId > 0) return true;
    try {
        const v = parseInt(global.localplayer.getVariable('organization'), 10) || 0;
        if (v > 0) return true;
    } catch (e) {}
    return false;
}

global.tryOpenOrgCreateMenu = (callRemote = true) => {
    if (familyCreateActive) return false;
    if (!isPlayerNearOrgCreate()) return false;

    if (playerHasOrganization()) {
        mp.events.call('notify', 1, 9, 'У вас уже есть организация.', 3000);
        return true;
    }

    const payload = JSON.stringify(ORG_CREATE_DEFAULT);
    handleFamilyCreateOpen(payload);

    if (callRemote) {
        mp.events.callRemote('server.org.create.open');
    }

    return true;
};

global.familyCreateBrowser = () => ensureFamilyCreateBrowser();
global.familyCreateActive = () => familyCreateActive;

function sendOrgCreateBuy(name, payType) {
    if (!global.antiFlood('familyCreate.buy', 500)) return;
    const payMethod = parseInt(payType, 10) === 0 ? 1 : 0;
    mp.events.callRemote('server.org.create.buy', false, String(name || ''), payMethod);
}

mp.events.add('__client_familyCreate_confirm', (name, payType) => {
    try {
        sendOrgCreateBuy(name, payType);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/familyCreate', '__client_familyCreate_confirm', e.toString());
    }
});

try {
    if (global.rpc && typeof global.rpc.register === 'function') {
        global.rpc.register('__client_familyCreate_confirm', (name, payType) => {
            try {
                sendOrgCreateBuy(name, payType);
            } catch (e) {
                mp.events.callRemote('client_trycatch', 'table/familyCreate', 'rpc.__client_familyCreate_confirm', e.toString());
            }
        });
    }
} catch (e) {}

gm.events.add('client.org.create.close', () => {
    mp.events.call('client_menu_cancelFamilyCreate');
});

gm.events.add('client.familyCreate.buyFailed', () => {
    resetFamilyCreateWaitRequest();
});

try {
    global.rpc.register('clientFunc_notifyError', (text) => {
        mp.events.call('notify', 1, 9, String(text || ''), 3000);
    });
    global.rpc.register('clientFunc_notifySuccess', (text) => {
        mp.events.call('notify', 2, 9, String(text || ''), 3000);
    });
} catch (e) {}
