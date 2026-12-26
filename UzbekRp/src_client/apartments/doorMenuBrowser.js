const APARTMENT_DOOR_MENU_URL = 'package://apartmentsDoorMenu/index.html';

let apartmentDoorMenuOpen = false;
let doorMenuActionLock = false;
let apartmentDoorBrowser = null;
let apartmentDoorBrowserReady = false;

function parseDoorMenuData(data) {
    if (data == null || data === '') return {};
    if (typeof data === 'object') return data;
    try {
        return JSON.parse(data);
    } catch (e) {
        return {};
    }
}

function ensureApartmentDoorBrowser() {
    if (apartmentDoorBrowser && mp.browsers.exists(apartmentDoorBrowser)) {
        try {
            apartmentDoorBrowser.active = true;
            if (typeof apartmentDoorBrowser.mouseInputEnabled !== 'undefined') {
                apartmentDoorBrowser.mouseInputEnabled = true;
            }
            if (typeof apartmentDoorBrowser.inputEnabled !== 'undefined') {
                apartmentDoorBrowser.inputEnabled = true;
            }
        } catch (e) {}
        return apartmentDoorBrowser;
    }

    apartmentDoorBrowserReady = false;
    apartmentDoorBrowser = mp.browsers.new(`${APARTMENT_DOOR_MENU_URL}?v=${Date.now()}`);

    try {
        apartmentDoorBrowser.markAsChat = false;
        apartmentDoorBrowser.active = true;
        if (typeof apartmentDoorBrowser.mouseInputEnabled !== 'undefined') {
            apartmentDoorBrowser.mouseInputEnabled = true;
        }
        if (typeof apartmentDoorBrowser.inputEnabled !== 'undefined') {
            apartmentDoorBrowser.inputEnabled = true;
        }
    } catch (e) {}

    setTimeout(() => {
        apartmentDoorBrowserReady = true;
    }, 400);

    return apartmentDoorBrowser;
}

function execApartmentDoorBrowser(code) {
    const browser = ensureApartmentDoorBrowser();
    if (!browser) return;
    try {
        browser.execute(code);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/doorMenuBrowser', 'execApartmentDoorBrowser', e.toString());
    }
}

function bootApartmentDoorDialogInBrowser(data, attempt = 0) {
    const payloadJson = JSON.stringify(data || {});
    execApartmentDoorBrowser(`(function(){
        try {
            if (typeof bootApartmentDoorDialog === 'function') {
                bootApartmentDoorDialog(${payloadJson});
                return;
            }
        } catch (e) {
            console.error('[apartmentsDoorMenu]', e);
        }
    })()`);

    if (attempt >= 12 || apartmentDoorBrowserReady) return;

    setTimeout(() => {
        if (!apartmentDoorMenuOpen) return;
        bootApartmentDoorDialogInBrowser(data, attempt + 1);
    }, 150);
}

function hideApartmentDoorDialogInBrowser() {
    execApartmentDoorBrowser(`(function(){
        if (typeof hideApartmentDoorDialog === 'function') hideApartmentDoorDialog();
    })()`);

    if (apartmentDoorBrowser && mp.browsers.exists(apartmentDoorBrowser)) {
        try {
            apartmentDoorBrowser.active = false;
        } catch (e) {}
    }
}

function hideApartmentDoorMenuWrapper() {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('apartmentsDoorMenuWrapper');
        if(!wrap) return;
        wrap.style.display='none';
        wrap.style.pointerEvents='none';
        wrap.classList.remove('apartment-door-open');
    })()`);
}

function openApartmentDoorMenu(data) {
    try {
        // Avoid closing an already-open door menu (double event / re-open).
        if (apartmentDoorMenuOpen) {
            const parsed = parseDoorMenuData(data);
            doorMenuActionLock = false;
            bootApartmentDoorDialogInBrowser(parsed);
            mp.gui.cursor.visible = true;
            mp.gui.cursor.show(true, true);
            return;
        }

        if (typeof global.menuClose === 'function') {
            try { global.menuClose(false); } catch (e) {}
        }

        const parsed = parseDoorMenuData(data);
        doorMenuActionLock = false;

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        // Dump-style PlayerDialog in a dedicated CEF browser (same approach as housesDoorMenu).
        ensureApartmentDoorBrowser();
        bootApartmentDoorDialogInBrowser(parsed);

        apartmentDoorMenuOpen = true;
        global.menuOpen(true);
        mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }

        if (typeof gm.discord === 'function') {
            gm.discord('Присматривает дом');
        }
    } catch (e) {
        apartmentDoorMenuOpen = false;
        mp.events.callRemote('client_trycatch', 'apartments/doorMenuBrowser', 'openApartmentDoorMenu', e.toString());
    }
}

function closeApartmentDoorMenu() {
    if (!apartmentDoorMenuOpen) return;

    apartmentDoorMenuOpen = false;
    doorMenuActionLock = false;

    hideApartmentDoorDialogInBrowser();
    hideApartmentDoorMenuWrapper();

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('apartmentsDoorMenu');
    }

    global.menuClose();
}

function handleApartmentDoorMenuAction(action) {
    if (doorMenuActionLock) return;

    try {
        const index = parseInt(action, 10);
        if (Number.isNaN(index)) return;

        doorMenuActionLock = true;
        closeApartmentDoorMenu();

        if (index === 0) {
            mp.events.callRemote('server.houseinfo.action', 'buy');
        } else if (index === 1) {
            mp.events.callRemote('server.houseinfo.action', 'int');
        } else if (index === 2) {
            mp.events.callRemote('server.houseinfo.action', 'close');
        }

        setTimeout(() => {
            doorMenuActionLock = false;
        }, 600);
    } catch (e) {
        doorMenuActionLock = false;
        mp.events.callRemote('client_trycatch', 'apartments/doorMenuBrowser', 'handleApartmentDoorMenuAction', e.toString());
    }
}

// gm.events.add already wraps mp._events.add — register once only.
gm.events.add('__client_apartmentsDoorMenu_action', handleApartmentDoorMenuAction);
gm.events.add('apartmentsDoorMenu_action', handleApartmentDoorMenuAction);
gm.events.add('client.apartments.doorMenu.open', openApartmentDoorMenu);
gm.events.add('client.apartments.buyMenu.open', openApartmentDoorMenu);

gm.events.add('client.houseinfo.close', () => {
    if (apartmentDoorMenuOpen) closeApartmentDoorMenu();
});

global.openApartmentDoorMenu = openApartmentDoorMenu;
global.closeApartmentsDoorMenu = closeApartmentDoorMenu;
global.closeApartmentsBuyMenu = closeApartmentDoorMenu;
global.isApartmentDoorMenuOpen = () => apartmentDoorMenuOpen;
