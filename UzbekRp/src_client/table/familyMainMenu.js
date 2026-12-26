const FAMILY_MAIN_URL = 'package://FamilyMainMenu/index.html';

let familyMainMenuBrowser = null;
const familyMainMenuMap = new Map();
let familyMainMenuCursorCounter = 0;
let familyMainMenuActive = false;

function getRpc() {
    return global.rpc;
}

function destroyFamilyMainMenuBrowser() {
    if (familyMainMenuBrowser && mp.browsers.exists(familyMainMenuBrowser)) {
        try {
            familyMainMenuBrowser.active = false;
            familyMainMenuBrowser.destroy();
        } catch (e) {}
    }
    familyMainMenuBrowser = null;
}

function ensureFamilyMainMenuBrowser() {
    if (familyMainMenuBrowser && mp.browsers.exists(familyMainMenuBrowser)) {
        return familyMainMenuBrowser;
    }

    familyMainMenuBrowser = mp.browsers.new(`${FAMILY_MAIN_URL}?v=${Date.now()}`);
    try {
        familyMainMenuBrowser.markAsChat = false;
        familyMainMenuBrowser.active = true;
        if (typeof familyMainMenuBrowser.mouseInputEnabled !== 'undefined')
            familyMainMenuBrowser.mouseInputEnabled = true;
        if (typeof familyMainMenuBrowser.inputEnabled !== 'undefined')
            familyMainMenuBrowser.inputEnabled = true;
    } catch (e) {}

    return familyMainMenuBrowser;
}

function familyMainMenuShowCursor(show) {
    if (typeof global.menuOpen === 'function' && show) global.menuOpen();
    else if (typeof global.menuClose === 'function' && !show) global.menuClose();
    mp.gui.cursor.show(show, show);
}

function familyMainMenuHideUI(hide) {
    if (hide) return;
    mp.events.call('showHUD', global.showhud !== false);
}

function familyMainMenuDisableChatAndKeys(disable) {
    global.disableKeys = disable;
}

const familyMainMenuBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 51, true);
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function parseFamilyMainMenuData(data) {
    if (data == null) return {};
    if (typeof data === 'string') {
        try {
            return JSON.parse(data);
        } catch (e) {
            return {};
        }
    }
    return data;
}

function familyMainMenuExecuteFallback(data, attempt = 0) {
    if (!familyMainMenuBrowser || !mp.browsers.exists(familyMainMenuBrowser)) return;
    if (attempt > 30) return;

    const parsed = parseFamilyMainMenuData(data);
    const payload = JSON.stringify(parsed);

    familyMainMenuBrowser.execute(`
        (function () {
            if (typeof playerFamilyMainMenu === 'undefined' || !playerFamilyMainMenu) return;
            if (playerFamilyMainMenu.isOpen()) return;
            try {
                playerFamilyMainMenu.load(${payload});
            } catch (e) {}
        })();
    `);

    if (attempt < 25) {
        setTimeout(() => familyMainMenuExecuteFallback(data, attempt + 1), 100);
    }
}

function triggerFamilyMainMenuOpen(page, data) {
    const browser = ensureFamilyMainMenuBrowser();
    browser.active = true;

    const parsed = parseFamilyMainMenuData(data);
    const payload = JSON.stringify(parsed);
    const rpc = getRpc();

    if (rpc && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(browser, 'menuManager_menu_open', { menu: page, data: payload });
    } else {
        browser.execute(`rpc.trigger("menuManager_menu_open", ${JSON.stringify({ menu: page, data: payload })});`);
    }

    familyMainMenuExecuteFallback(parsed);
}

function triggerFamilyMainMenuClose(page) {
    if (!familyMainMenuBrowser || !mp.browsers.exists(familyMainMenuBrowser)) return;

    const rpc = getRpc();
    if (rpc && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(familyMainMenuBrowser, 'menuManager_menu_close', page);
    } else {
        familyMainMenuBrowser.execute(`rpc.trigger("menuManager_menu_close", ${JSON.stringify(page)});`);
    }
}

function openFamilyMainMenu(menu, data) {
    const parsed = parseFamilyMainMenuData(data);

    menu.params = parsed;
    menu.beforeOpen(parsed);
    triggerFamilyMainMenuOpen(menu.page, parsed);

    if (menu.enableCursor && !menu.isOpen) {
        if (familyMainMenuCursorCounter === 0) {
            familyMainMenuShowCursor(true);
            mp.events.add('render', familyMainMenuBlockMapKey);
        }
        familyMainMenuCursorCounter++;
    }

    menu.isOpen = true;
    menu.afterOpen(parsed);
    familyMainMenuActive = true;
    familyMainMenuDisableChatAndKeys(true);
    familyMainMenuHideUI(true);
}

function closeFamilyMainMenu(menu) {
    if (!menu.isOpen) return;

    triggerFamilyMainMenuClose(menu.page);
    menu.onClose();
    menu.isOpen = false;
    familyMainMenuActive = false;

    if (menu.enableCursor) {
        familyMainMenuCursorCounter--;
        if (familyMainMenuCursorCounter === 0) {
            familyMainMenuShowCursor(false);
            mp.events.remove('render', familyMainMenuBlockMapKey);
        }
    }

    familyMainMenuDisableChatAndKeys(false);
    familyMainMenuHideUI(false);
    destroyFamilyMainMenuBrowser();
}

function handleFamilyMainMenuOpen(data) {
    const menu = familyMainMenuMap.get('playerFamily_mainMenu');
    if (!menu) return false;

    // If the menu is already open (e.g. after a refresh), just push new data into the
    // existing browser instead of destroying and recreating it — that was causing the
    // "flickering for a few seconds" the user reported.
    if ((menu.isOpen || familyMainMenuActive) && familyMainMenuBrowser && mp.browsers.exists(familyMainMenuBrowser)) {
        try {
            const parsed = parseFamilyMainMenuData(data);
            menu.params = parsed;
            triggerFamilyMainMenuOpen(menu.page, parsed);
            return true;
        } catch (e) {
            mp.events.callRemote('client_trycatch', 'table/familyMainMenu', 'handleFamilyMainMenuOpen', e.toString());
        }
    }

    if (menu.isOpen || familyMainMenuActive) {
        closeFamilyMainMenu(menu);
        familyMainMenuActive = false;
    }

    try {
        openFamilyMainMenu(menu, data);
        return true;
    } catch (e) {
        familyMainMenuActive = false;
        mp.events.callRemote('client_trycatch', 'table/familyMainMenu', 'handleFamilyMainMenuOpen', e.toString());
        return false;
    }
}

mp.events.add('client_familyMainMenu_taskClose', (page) => {
    const menu = familyMainMenuMap.get(page);
    if (menu && menu.isOpen) closeFamilyMainMenu(menu);
});

class FamilyMainMenuBase {
    constructor(page) {
        this.page = page;
        this.params = null;
        this.isOpen = false;
        this.enableCursor = true;
        familyMainMenuMap.set(page, this);
    }
    beforeOpen() {}
    afterOpen() {}
    onClose() {}
}

class PlayerFamilyMainMenu extends FamilyMainMenuBase {
    constructor() {
        super('playerFamily_mainMenu');

        const onFamilyMain = (data) => {
            handleFamilyMainMenuOpen(data);
        };

        gm.events.add('client_menu_familyMain', onFamilyMain);

        gm.events.add('client.familyMainMenu.refresh', () => {
            if (!this.isOpen) return;
            mp.events.callRemote('server_playerFamily_openMainMenu');
        });
    }

    onClose() {
        mp.events.callRemote('server_playerFamily_mainMenuClosed');
    }
}

new PlayerFamilyMainMenu();

mp.keys.bind(global.Keys.VK_ESCAPE, false, () => {
    if (!familyMainMenuActive) return;
    const menu = familyMainMenuMap.get('playerFamily_mainMenu');
    if (menu && menu.isOpen) closeFamilyMainMenu(menu);
});

function getOrganizationIdSafe() {
    if (global.organizationId > 0) return global.organizationId;
    try {
        const v = parseInt(global.localplayer.getVariable('organization'), 10) || 0;
        if (v > 0) {
            global.organizationId = v;
            mp.events.call('client.charStore.OrganizationID', v);
            return v;
        }
    } catch (e) {}
    return 0;
}

global.openFamilyMainMenu = () => {
    if (familyMainMenuActive) {
        if (!familyMainMenuBrowser || !mp.browsers.exists(familyMainMenuBrowser)) {
            familyMainMenuActive = false;
            const stuckMenu = familyMainMenuMap.get('playerFamily_mainMenu');
            if (stuckMenu) stuckMenu.isOpen = false;
        } else {
            return false;
        }
    }

    if (!global.loggedin) return false;

    if (getOrganizationIdSafe() <= 0) {
        mp.events.call('notify', 1, 9, 'У вас нет организации.', 3000);
        return false;
    }

    mp.events.callRemote('server_playerFamily_openMainMenu');
    return true;
};

global.familyMainMenuActive = () => familyMainMenuActive;

gm.events.add('client.org.create.openMenu', (orgId) => {
    const id = parseInt(orgId, 10) || 0;
    if (id > 0) {
        global.organizationId = id;
        mp.events.call('client.charStore.OrganizationID', id);
        setTimeout(() => {
            if (typeof global.openFamilyMainMenu === 'function') {
                global.openFamilyMainMenu();
            }
        }, 500);
    }
});

require('./familyMainMenuBridge.js');
