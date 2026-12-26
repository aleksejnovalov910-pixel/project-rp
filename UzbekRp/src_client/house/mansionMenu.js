const MANSION_MENU_URL = 'package://mansionMenu/index.html';
let mansionMenuBrowser = null;
const mansionMenuMap = new Map();
let mansionMenuCursorCounter = 0;
let mansionMenuOpen = false;

function ensureMansionMenuBrowser() {
    if (mansionMenuBrowser && mp.browsers.exists(mansionMenuBrowser)) {
        mansionMenuBrowser.active = true;
        return mansionMenuBrowser;
    }

    mansionMenuBrowser = mp.browsers.new(`${MANSION_MENU_URL}?v=${Date.now()}`);
    try {
        mansionMenuBrowser.markAsChat = false;
        mansionMenuBrowser.active = true;
        if (typeof mansionMenuBrowser.mouseInputEnabled !== 'undefined')
            mansionMenuBrowser.mouseInputEnabled = true;
        if (typeof mansionMenuBrowser.inputEnabled !== 'undefined')
            mansionMenuBrowser.inputEnabled = true;
    } catch (e) {}

    return mansionMenuBrowser;
}

function destroyMansionMenuBrowser() {
    if (mansionMenuBrowser && mp.browsers.exists(mansionMenuBrowser)) {
        try {
            mansionMenuBrowser.active = false;
            mansionMenuBrowser.destroy();
        } catch (e) {}
    }
    mansionMenuBrowser = null;
}

function mansionMenuShowCursor(show) {
    if (typeof global.showCursor === 'function') {
        global.showCursor(show);
        return;
    }
    mp.gui.cursor.show(show, show);
}

function mansionMenuHideUI(hide) {
    if (typeof global.hideUI === 'function') {
        global.hideUI(hide);
        return;
    }
    if (global.mainBrowser) {
        global.mainBrowser.execute(`mainHud.isEnable = ${!hide};`);
    }
}

function mansionMenuDisableChatAndKeys(disable) {
    if (typeof global.disableChatAndKeys === 'function') {
        global.disableChatAndKeys(disable);
        return;
    }
    global.disableKeys = disable;
}

const mansionMenuBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function openMansionMenu(menu, data) {
    const browser = ensureMansionMenuBrowser();
    menu.params = data;
    menu.beforeOpen(data);
    rpc.triggerBrowser(browser, 'menuManager_menu_open', { menu: menu.page, data });
    if (menu.enableCursor && !menu.isOpen) {
        if (mansionMenuCursorCounter === 0) {
            mansionMenuShowCursor(true);
            mp.events.add('render', mansionMenuBlockMapKey);
        }
        mansionMenuCursorCounter++;
    }
    menu.isOpen = true;
    menu.afterOpen(data);
    mansionMenuOpen = true;
}

function closeMansionMenu(menu) {
    if (!menu.isOpen) return;
    const browser = mansionMenuBrowser;
    if (browser && mp.browsers.exists(browser)) {
        rpc.triggerBrowser(browser, 'menuManager_menu_close', menu.page);
    }
    menu.onClose();
    menu.isOpen = false;
    mansionMenuOpen = false;
    if (menu.enableCursor) {
        mansionMenuCursorCounter--;
        if (mansionMenuCursorCounter === 0) {
            mansionMenuShowCursor(false);
            mp.events.remove('render', mansionMenuBlockMapKey);
        }
    }
    destroyMansionMenuBrowser();
}

function resetMansionMenuWaitRequest() {
    try {
        if (!mansionMenuBrowser || !mp.browsers.exists(mansionMenuBrowser)) return;
        mansionMenuBrowser.execute('if (typeof playerFamilyMansionBuyMenu !== "undefined" && playerFamilyMansionBuyMenu.vue) playerFamilyMansionBuyMenu.vue.waitRequest = false;');
    } catch (e) {}
}

mp.events.add('client_mansionMenu_taskClose', (page) => {
    const menu = mansionMenuMap.get(page);
    if (menu && menu.isOpen) closeMansionMenu(menu);
});

class MansionMenuBase {
    constructor(page) {
        this.page = page;
        this.params = null;
        this.isOpen = false;
        this.enableCursor = true;
        mansionMenuMap.set(page, this);
    }
    beforeOpen() {}
    afterOpen() {}
    onClose() {}
}

class PlayerFamilyMansionBuyMenu extends MansionMenuBase {
    constructor() {
        super('playerFamily_mansionBuy');

        const onOpen = (data) => {
            mansionMenuDisableChatAndKeys(true);
            mansionMenuHideUI(true);
            openMansionMenu(this, typeof data === 'string' ? JSON.parse(data) : data);
        };

        gm.events.add('client_menu_mansionBuy', onOpen);
        mp.events.add('client_menu_mansionBuy', onOpen);

        const onCancel = () => {
            closeMansionMenu(this);
        };

        gm.events.add('client_menu_cancelMansionBuy', onCancel);
        mp.events.add('client_menu_cancelMansionBuy', onCancel);
    }

    onClose() {
        mansionMenuDisableChatAndKeys(false);
        mansionMenuHideUI(false);
    }
}

global.mansionMenuBrowser = null;
new PlayerFamilyMansionBuyMenu();

gm.events.add('client.mansionMenu.buy', () => {
    mp.events.callRemote('server.houseinfo.action', 'buy');
});

mp.events.add('client.mansionMenu.buy', () => {
    mp.events.callRemote('server.houseinfo.action', 'buy');
});

gm.events.add('client.mansionMenu.buyFail', () => {
    resetMansionMenuWaitRequest();
});

mp.events.add('client.mansionMenu.buyFail', () => {
    resetMansionMenuWaitRequest();
});

gm.events.add('client.houseinfo.close', () => {
    if (mansionMenuOpen) {
        mp.events.call('client_menu_cancelMansionBuy');
    }
    resetMansionMenuWaitRequest();
});
