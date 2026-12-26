/**
 * Crime minigames bridge. Returns true if handled.
 * Lockpick for car theft opens PlayerDoorHack with source=carTheft.
 */
global.openCrimeMinigame = (name) => {
    if (name !== 'lockpick') return false;

    try {
        if (typeof global.lifeHudCloseGMenu === 'function') global.lifeHudCloseGMenu(true);
        if (typeof global.closeLifeHudActiveMenu === 'function') global.closeLifeHudActiveMenu();
        if (global.menuOpened) global.menuClose();
        mp.gui.cursor.visible = false;

        if (typeof global.setMainCefOverlayActive === 'function') global.setMainCefOverlayActive(true);
        if (typeof global.cefPrepareForMenu === 'function') global.cefPrepareForMenu();

        mp.gui.emmit(`window.router.setView("PlayerDoorHack", ${JSON.stringify({ source: 'carTheft' })})`);
        global.menuOpen(true);

        if (typeof global.notifyKeyHelpHide === 'function') global.notifyKeyHelpHide();
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/crimeMinigames', 'lockpick', e.toString());
        return false;
    }
};
