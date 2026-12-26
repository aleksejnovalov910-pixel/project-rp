const mansionMenuBrowser = mp.browsers.new("package://mansionMenu/index.html");
const mansionMenuMap = new Map();
let mansionMenuCursorCounter = 0;

function mansionMenuShowCursor(show) {
    if (typeof global.showCursor === "function") {
        global.showCursor(show);
        return;
    }
    mp.gui.cursor.show(show, show);
}

function mansionMenuHideUI(hide) {
    if (typeof global.hideUI === "function") {
        global.hideUI(hide);
        return;
    }
    if (global.mainBrowser) {
        global.mainBrowser.execute(`mainHud.isEnable = ${!hide};`);
    }
}

function mansionMenuDisableChatAndKeys(disable) {
    if (typeof global.disableChatAndKeys === "function") {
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
    menu.params = data;
    menu.beforeOpen(data);
    rpc.triggerBrowser(mansionMenuBrowser, "menuManager_menu_open", { menu: menu.page, data });
    if (menu.enableCursor && !menu.isOpen) {
        if (mansionMenuCursorCounter === 0) {
            mansionMenuShowCursor(true);
            mp.events.add("render", mansionMenuBlockMapKey);
        }
        mansionMenuCursorCounter++;
    }
    menu.isOpen = true;
    menu.afterOpen(data);
}

function closeMansionMenu(menu) {
    if (!menu.isOpen) return;
    rpc.triggerBrowser(mansionMenuBrowser, "menuManager_menu_close", menu.page);
    menu.onClose();
    menu.isOpen = false;
    if (menu.enableCursor) {
        mansionMenuCursorCounter--;
        if (mansionMenuCursorCounter === 0) {
            mansionMenuShowCursor(false);
            mp.events.remove("render", mansionMenuBlockMapKey);
        }
    }
}

mp.events.add("client_mansionMenu_taskClose", function(page) {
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
        super("playerFamily_mansionBuy");

        mp.events.add("client_menu_mansionBuy", (data) => {
            mansionMenuDisableChatAndKeys(true);
            mansionMenuHideUI(true);
            openMansionMenu(this, typeof data === "string" ? JSON.parse(data) : data);
        });

        mp.events.add("client_menu_cancelMansionBuy", () => {
            closeMansionMenu(this);
        });
    }

    onClose() {
        mansionMenuDisableChatAndKeys(false);
        mansionMenuHideUI(false);
        mp.events.callRemote("server_playerFamily_house_buyMenuClosed");
    }
}

global.mansionMenuBrowser = mansionMenuBrowser;
new PlayerFamilyMansionBuyMenu();
