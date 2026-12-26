/**
 * Мини-игра взлома замка (door hack): дом и угон.
 */

// G spam must not run the teardown: it deactivates main CEF (HUD gone) and
// snaps the camera even when no door hack was ever opened.
let doorHackViewOpen = false;

function prepareDoorHackUiState() {
    if (typeof global.lifeHudCloseGMenu === 'function') {
        global.lifeHudCloseGMenu(true);
    }
    if (typeof global.closeLifeHudActiveMenu === 'function') {
        global.closeLifeHudActiveMenu();
    }
    if (global.menuOpened) {
        global.menuClose();
    }
    mp.gui.cursor.visible = false;
}

function openDoorHackView(source) {
    doorHackViewOpen = true;
    prepareDoorHackUiState();

    if (typeof global.setMainCefOverlayActive === 'function') global.setMainCefOverlayActive(true);
    if (typeof global.cefPrepareForMenu === 'function') global.cefPrepareForMenu();

    const src = source === 'carTheft' ? 'carTheft' : 'house';
    mp.gui.emmit(`window.router.setView("PlayerDoorHack", ${JSON.stringify({ source: src })})`);
    global.menuOpen(true);

    if (typeof global.notifyKeyHelpHide === 'function') global.notifyKeyHelpHide();

    // House door hack uses face cam; car theft keeps gameplay cam
    if (src !== 'carTheft' && typeof global.setCameraToPlayer === 'function') {
        global.setCameraToPlayer(2, new mp.Vector3(0, 0, 0.8), new mp.Vector3(0, 0, 0.5), 180, 1100);
    }
}

function closeDoorHackView() {
    if (!doorHackViewOpen) return;
    doorHackViewOpen = false;
    mp.gui.emmit(`try{if(window.router&&window.router.view==="PlayerDoorHack")window.router.setHud();}catch(e){}`);

    if (typeof global.setMainCefOverlayActive === 'function') global.setMainCefOverlayActive(false);
    if (typeof global.resetCamera === 'function') global.resetCamera(1000);

    if (global.menuOpened) {
        global.menuClose();
    }
}

global.recoverDoorHackStuckState = closeDoorHackView;

gm.events.add('client_house_hackDoor_start', () => {
    try {
        openDoorHackView('house');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/doorHackEvents', 'houseStart', e.toString());
    }
});

gm.events.add('client_house_hackDoor_end', () => {
    try {
        closeDoorHackView();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/doorHackEvents', 'houseEnd', e.toString());
    }
});

gm.events.add('client_carTheft_hackStart', () => {
    try {
        if (typeof global.openCrimeMinigame === 'function' && global.openCrimeMinigame('lockpick')) {
            return;
        }
        openDoorHackView('carTheft');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/doorHackEvents', 'carTheftStart', e.toString());
    }
});

gm.events.add('client_carTheft_hackEnd', () => {
    try {
        closeDoorHackView();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/doorHackEvents', 'carTheftEnd', e.toString());
    }
});
