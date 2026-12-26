const HOUSE_DOOR_MENU_URL = 'package://housesDoorMenu/index.html';

let houseDoorMenuOpen = false;
let doorMenuActionLock = false;
let houseDoorBrowser = null;
let houseDoorBrowserReady = false;

function parseHouseDoorMenuData(data) {
    if (data == null || data === '') return {};
    if (typeof data === 'object') return data;
    try {
        return JSON.parse(data);
    } catch (e) {
        return {};
    }
}

function ensureHouseDoorBrowser() {
    if (houseDoorBrowser && mp.browsers.exists(houseDoorBrowser)) {
        try {
            houseDoorBrowser.active = true;
            if (typeof houseDoorBrowser.mouseInputEnabled !== 'undefined') {
                houseDoorBrowser.mouseInputEnabled = true;
            }
            if (typeof houseDoorBrowser.inputEnabled !== 'undefined') {
                houseDoorBrowser.inputEnabled = true;
            }
        } catch (e) {}
        return houseDoorBrowser;
    }

    houseDoorBrowserReady = false;
    houseDoorBrowser = mp.browsers.new(`${HOUSE_DOOR_MENU_URL}?v=${Date.now()}`);

    try {
        houseDoorBrowser.markAsChat = false;
        houseDoorBrowser.active = true;
        if (typeof houseDoorBrowser.mouseInputEnabled !== 'undefined') {
            houseDoorBrowser.mouseInputEnabled = true;
        }
        if (typeof houseDoorBrowser.inputEnabled !== 'undefined') {
            houseDoorBrowser.inputEnabled = true;
        }
    } catch (e) {}

    setTimeout(() => {
        houseDoorBrowserReady = true;
    }, 400);

    return houseDoorBrowser;
}

function execHouseDoorBrowser(code) {
    const browser = ensureHouseDoorBrowser();
    if (!browser) return;
    try {
        browser.execute(code);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/doorMenuBrowser', 'execHouseDoorBrowser', e.toString());
    }
}

function bootHouseDoorDialogInBrowser(data, attempt = 0) {
    const payloadJson = JSON.stringify(data || {});
    execHouseDoorBrowser(`(function(){
        try {
            if (typeof bootHouseDoorDialog === 'function') {
                bootHouseDoorDialog(${payloadJson});
                return;
            }
        } catch (e) {
            console.error('[housesDoorMenu]', e);
        }
    })()`);

    if (attempt >= 8 || houseDoorBrowserReady) return;

    setTimeout(() => {
        if (!houseDoorMenuOpen) return;
        bootHouseDoorDialogInBrowser(data, attempt + 1);
    }, 150);
}

function hideHouseDoorDialogInBrowser() {
    execHouseDoorBrowser(`(function(){
        if (typeof hideHouseDoorDialog === 'function') hideHouseDoorDialog();
    })()`);

    if (houseDoorBrowser && mp.browsers.exists(houseDoorBrowser)) {
        try {
            houseDoorBrowser.active = false;
        } catch (e) {}
    }
}

function openHouseDoorMenu(data) {
    try {
        if (global.menuCheck && global.menuCheck()) {
            if (typeof global.menuClose === 'function') global.menuClose();
            mp.gui.emmit(`try { if (window.router && window.router.setHud) window.router.setHud(); } catch(e) {}`);
        }

        const parsed = parseHouseDoorMenuData(data);
        if (parsed && parsed.propertyType === 'apartment') {
            if (typeof global.openApartmentDoorMenu === 'function') {
                global.openApartmentDoorMenu(parsed);
                return;
            }
        }

        doorMenuActionLock = false;

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        ensureHouseDoorBrowser();
        bootHouseDoorDialogInBrowser(parsed);

        houseDoorMenuOpen = true;
        global.menuOpen(true);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }

        if (typeof gm.discord === 'function') {
            gm.discord('Присматривает дом');
        }
    } catch (e) {
        houseDoorMenuOpen = false;
        mp.events.callRemote('client_trycatch', 'house/doorMenuBrowser', 'openHouseDoorMenu', e.toString());
    }
}

function closeHouseDoorMenu() {
    if (!houseDoorMenuOpen) return;

    houseDoorMenuOpen = false;
    doorMenuActionLock = false;

    hideHouseDoorDialogInBrowser();
    global.menuClose();
}

function handleHouseDoorMenuAction(action) {
    if (doorMenuActionLock) return;

    try {
        const index = parseInt(action, 10);
        if (Number.isNaN(index)) return;

        doorMenuActionLock = true;
        closeHouseDoorMenu();

        mp.events.callRemote('server_house_doorAction', index);

        setTimeout(() => {
            doorMenuActionLock = false;
        }, 600);
    } catch (e) {
        doorMenuActionLock = false;
        mp.events.callRemote('client_trycatch', 'house/doorMenuBrowser', 'handleHouseDoorMenuAction', e.toString());
    }
}

mp.events.add('__client_housesDoorMenu_action', handleHouseDoorMenuAction);
mp.events.add('client.houses.doorMenu.open', openHouseDoorMenu);

gm.events.add('client.houses.doorMenu.open', openHouseDoorMenu);

gm.events.add('client.houseinfo.close', () => {
    if (houseDoorMenuOpen) closeHouseDoorMenu();
});

mp.events.add('client.houseinfo.close', () => {
    if (houseDoorMenuOpen) closeHouseDoorMenu();
});

global.openHouseDoorMenu = openHouseDoorMenu;
global.closeHouseDoorMenu = closeHouseDoorMenu;
global.isHouseDoorMenuOpen = () => houseDoorMenuOpen;
