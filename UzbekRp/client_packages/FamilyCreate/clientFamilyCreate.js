const familyCreateBrowser = mp.browsers.new("package://FamilyCreate/index.html");
const familyCreateMap = new Map();
let familyCreateCursorCounter = 0;

function familyCreateShowCursor(show) {
    if (typeof global.showCursor === "function") {
        global.showCursor(show);
        return;
    }
    mp.gui.cursor.show(show, show);
}

function familyCreateHideUI(hide) {
    if (typeof global.hideUI === "function") {
        global.hideUI(hide);
        return;
    }
    if (global.mainBrowser) {
        global.mainBrowser.execute(`mainHud.isEnable = ${!hide};`);
    }
}

function familyCreateDisableChatAndKeys(disable) {
    if (typeof global.disableChatAndKeys === "function") {
        global.disableChatAndKeys(disable);
        return;
    }
    global.disableKeys = disable;
}

const familyCreateBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function openFamilyCreateMenu(menu, data) {
    menu.params = data;
    menu.beforeOpen(data);
    rpc.triggerBrowser(familyCreateBrowser, "menuManager_menu_open", { menu: menu.page, data });
    if (menu.enableCursor && !menu.isOpen) {
        if (familyCreateCursorCounter === 0) {
            familyCreateShowCursor(true);
            mp.events.add("render", familyCreateBlockMapKey);
        }
        familyCreateCursorCounter++;
    }
    menu.isOpen = true;
    menu.afterOpen(data);
}

function closeFamilyCreateMenu(menu) {
    if (!menu.isOpen) return;
    rpc.triggerBrowser(familyCreateBrowser, "menuManager_menu_close", menu.page);
    menu.onClose();
    menu.isOpen = false;
    if (menu.enableCursor) {
        familyCreateCursorCounter--;
        if (familyCreateCursorCounter === 0) {
            familyCreateShowCursor(false);
            mp.events.remove("render", familyCreateBlockMapKey);
        }
    }
}

mp.events.add("client_familyCreate_taskClose", function(page) {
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

class PlayerFamilyCreateMenu extends FamilyCreateMenuBase {
    constructor() {
        super("playerFamily_create");

        mp.events.add("client_menu_familyCreate", (data) => {
            familyCreateDisableChatAndKeys(true);
            familyCreateHideUI(true);
            openFamilyCreateMenu(this, typeof data === "string" ? JSON.parse(data) : data);
        });

        mp.events.add("client_menu_cancelFamilyCreate", () => {
            closeFamilyCreateMenu(this);
        });
    }

    onClose() {
        familyCreateDisableChatAndKeys(false);
        familyCreateHideUI(false);
        mp.events.callRemote("server_playerFamily_createMenuClosed");
    }
}

global.familyCreateBrowser = familyCreateBrowser;
new PlayerFamilyCreateMenu();
