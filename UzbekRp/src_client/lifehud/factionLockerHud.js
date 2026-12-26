// Общее скрытие/восстановление LifeHud для меню раздевалки.

let lockerHudSavedVisible = null;
let lockerHudKeepAlive = null;
let lockerHudRestoreTimers = [];

function isFactionLockerMenuOpen() {
    return !!(global.factionLockerHudGovOpen || global.factionLockerHudClothesOpen);
}

function safeClearInterval(timerId) {
    if (timerId == null || timerId === false) return;
    try {
        clearInterval(timerId);
    } catch (e) {}
}

function safeClearTimeout(timerId) {
    if (timerId == null || timerId === false) return;
    try {
        clearTimeout(timerId);
    } catch (e) {}
}

function stopLockerHudKeepAlive() {
    safeClearInterval(lockerHudKeepAlive);
    lockerHudKeepAlive = null;
}

function clearLockerHudRestoreTimers() {
    lockerHudRestoreTimers.forEach((timerId) => safeClearTimeout(timerId));
    lockerHudRestoreTimers = [];
}

function captureLockerHudVisibleState() {
    if (lockerHudSavedVisible !== null) return;

    if (typeof global.factionLockerHudWasVisible === 'boolean') {
        lockerHudSavedVisible = global.factionLockerHudWasVisible;
    } else {
        lockerHudSavedVisible = global.showhud !== false;
    }

    global.factionLockerHudWasVisible = lockerHudSavedVisible;
}

function pushLockerHudHidden() {
    mp.events.call('showHUD', false);
    mp.gui.emmit(`window.__lifeHudForceHide = true; window.__lifeHudForceShowNative = false; window.hudStore.isHudVisible(false); if(typeof window.syncLifeHudVisibility==='function'){window.syncLifeHudVisibility(false);} if(typeof UI_showUI==='function'){UI_showUI(false);}`);
}

function applyLockerHudRestoreOnce(showHud) {
    if (!showHud) {
        mp.events.call('showHUD', false);
        mp.gui.emmit(`window.__lifeHudForceHide = false; window.__lifeHudForceShowNative = false; window.hudStore.isHudVisible(false); if(typeof window.syncLifeHudVisibility==='function'){window.syncLifeHudVisibility(false);}`);
        return;
    }

    mp.events.call('showHUD', true);
    mp.gui.emmit(
        'window.__lifeHudForceHide = false;' +
        'window.__lifeHudForceShowNative = true;' +
        'if(window.router&&window.router.setHud){window.router.setHud();}' +
        'window.hudStore.isHudVisible(true);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(true);}' +
        'if(typeof UI_showUI==="function"){UI_showUI(true);}'
    );

    try {
        if (typeof global.getMinimapAnchor === 'function') {
            global.getMinimapAnchor();
        }
    } catch (e) {}

    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
}

function scheduleLockerHudRestore(showHud) {
    clearLockerHudRestoreTimers();
    applyLockerHudRestoreOnce(showHud);

    if (!showHud) return;

    [150, 400, 900].forEach((delay) => {
        const timerId = setTimeout(() => {
            if (isFactionLockerMenuOpen()) return;
            applyLockerHudRestoreOnce(true);
            if (delay >= 900) {
                mp.gui.emmit('window.__lifeHudForceShowNative = false');
            }
        }, delay);
        lockerHudRestoreTimers.push(timerId);
    });
}

function hideFactionLockerHud() {
    captureLockerHudVisibleState();
    stopLockerHudKeepAlive();
    pushLockerHudHidden();

    lockerHudKeepAlive = setInterval(() => {
        if (!isFactionLockerMenuOpen()) return;
        pushLockerHudHidden();
    }, 250);
}

function restoreFactionLockerHud() {
    stopLockerHudKeepAlive();

    if (isFactionLockerMenuOpen()) return;

    const showHud = lockerHudSavedVisible !== null ? lockerHudSavedVisible : true;
    lockerHudSavedVisible = null;
    global.factionLockerHudWasVisible = undefined;

    scheduleLockerHudRestore(showHud);
}

global.factionLockerHudGovOpen = false;
global.factionLockerHudClothesOpen = false;
global.hideFactionLockerHud = hideFactionLockerHud;
global.restoreFactionLockerHud = restoreFactionLockerHud;
global.stopFactionLockerHudKeepAlive = stopLockerHudKeepAlive;
global.captureFactionLockerHudState = captureLockerHudVisibleState;
global.pushFactionLockerHudHidden = pushLockerHudHidden;
