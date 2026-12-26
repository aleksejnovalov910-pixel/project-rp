global.menuOpened = false;
global.suppressPauseMenuUntil = 0;
let timeMenuPause = 0;
global.isFocusInput = false;

gm.events.add('client.cef.setFocus', (toggled) => {
    global.isFocusInput = toggled;
});

global.menuCheck = () => {
    if (global.menuOpened || mp.game.ui.isPauseMenuActive() || global.isBind || global.isSartMetro/* || timeMenuPause > Date.now()*/) return true;
    return false;
};

global.awaitMenuCheck = () => new Promise(async (resolve, reject) => {
    try {
        if (!global.menuCheck())
            return resolve();
        let d = 0;
        while (global.menuCheck()) {
            if (d > 5000) return resolve(translateText("Ошибка awaitMenuCheck."));
            d++;
            await global.wait (0);
        }
        return resolve();
    } 
    catch (e) 
    {
		mp.events.callRemote("client_trycatch", "player/menus", "render", e.toString());
        resolve();
    }
});

let isControls = false;
global.menuOpen = function (_isControls = false) {
    if (typeof global.cefPrepareForMenu === 'function')
        global.cefPrepareForMenu();

    mp.gui.cursor.visible = true;
    // show(false, *) отключает клики в CEF — кнопки меню не работают (автосалон, инвентарь и т.д.)
    mp.gui.cursor.show(true, true);
    if (typeof global.ensureCefMouseInput === 'function')
        global.ensureCefMouseInput();

    isControls = _isControls;
    global.menuOpened = true;

    //mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
}

global.menuClose = function () {
    // Clear before the popup guard: a stale menuOpened makes the render loop strip
    // HUD+radar every frame (chat/G-menu left it set when a popup owned isPopup).
    global.menuOpened = false;
    isControls = false;

    if (global.isPopup) return;

    mp.gui.cursor.show(true, true);

    if (global.isDeathPopup) {
        global.isPopup = true;
        mp.gui.cursor.visible = true;
        mp.gui.emmit('window.router.ensureDeathPopup && window.router.ensureDeathPopup()');
        return;
    }

    mp.gui.cursor.visible = false;
    global.discordDefault ()
    global.isPopup = false;
}
/*
gm.events.add(global.renderName ["1s"], () => {
    if (mp.gui.cursor.visible && mp.game.ui.isPauseMenuActive()) {
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = false;
        mp.game.ui.setPauseMenuActive(false);

        mp.gui.emmit(`console.log ('renderName - ${mp.gui.cursor.visible} - ${mp.game.ui.isPauseMenuActive()}')`);
    }
});
*/

gm.events.add("render", () => {
    if (global.menuOpened) {
        // Only casino roulette betting may hide cursor; never block inventory/NPC/salon/apartment.
        const rouletteOnly =
            global.rouletteBettingActive === true
            && typeof global.isCasinoMenuOpen === 'function'
            && global.isCasinoMenuOpen()
            && !global.lifeHudInventoryOpen
            && !global.isPlayerMenuOpen
            && !global.isAutoShopOpen
            && !(typeof global.lifeHudActiveMenu === 'function' && global.lifeHudActiveMenu());
        if (!rouletteOnly) {
            if (!mp.gui.cursor.visible) mp.gui.cursor.visible = true;
            mp.gui.cursor.show(true, true);
        }
        const casinoOpen = typeof global.isCasinoMenuOpen === 'function' && global.isCasinoMenuOpen();
        const phoneBrowserOpen = typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen();
        if (!casinoOpen && !phoneBrowserOpen && typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
    }
    const menuPauseOpen = global.menuOpened || global.isPlayerMenuOpen;
    const escSuppress = global.suppressPauseMenuUntil && Date.now() < global.suppressPauseMenuUntil;

    if (menuPauseOpen) {
        mp.game.controls.disableControlAction(0, 156, true);
        mp.game.controls.disableControlAction(0, 199, true);
        mp.game.controls.disableControlAction(0, 200, true);
        if (mp.game.ui.isPauseMenuActive()) {
            mp.game.ui.setPauseMenuActive(false);
        }
    } else if (escSuppress) {
        mp.game.controls.disableControlAction(0, 156, true);
        mp.game.controls.disableControlAction(0, 199, true);
        mp.game.controls.disableControlAction(0, 200, true);
    }
    else if (global.ANTIANIM)
        mp.game.controls.disableControlAction(0, global.Inputs.LOOK_BEHIND, true);

    if (global.inCharCreator || global.disableAllAction) {
        mp.game.controls.disableAllControlActions(0);
        mp.game.controls.disableAllControlActions(1);
        mp.game.controls.disableAllControlActions(2);
    } else if (global.isFocusInput) {
        mp.game.controls.disableAllControlActions(0);
    } else if (isControls) {
        mp.game.controls.disableAllControlActions(0);

        mp.game.controls.enableControlAction(0, global.Inputs.MOVE_LR, true);
        mp.game.controls.enableControlAction(0, global.Inputs.MOVE_UD, true);
        mp.game.controls.enableControlAction(0, global.Inputs.MOVE_UP_ONLY, true);
        mp.game.controls.enableControlAction(0, global.Inputs.MOVE_DOWN_ONLY, true);
        mp.game.controls.enableControlAction(0, global.Inputs.MOVE_LEFT_ONLY, true);
        mp.game.controls.enableControlAction(0, global.Inputs.MOVE_RIGHT_ONLY, true);
        mp.game.controls.enableControlAction(0, global.Inputs.JUMP, true);
        mp.game.controls.enableControlAction(0, global.Inputs.SPRINT, true);
        mp.game.controls.enableControlAction(0, global.Inputs.DUCK, true);

        mp.game.controls.enableControlAction(0, global.Inputs.VEH_MOVE_LR, true);
        mp.game.controls.enableControlAction(0, global.Inputs.VEH_MOVE_UD, true);
        mp.game.controls.enableControlAction(0, global.Inputs.VEH_ACCELERATE, true);
        mp.game.controls.enableControlAction(0, global.Inputs.VEH_BRAKE, true);
        mp.game.controls.enableControlAction(0, global.Inputs.VEH_HANDBRAKE, true);

        if (mp.keys.isDown(global.Keys.VK_RBUTTON)) {
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_LR, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_UD, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_UP_ONLY, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_DOWN_ONLY, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_LEFT_ONLY, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_RIGHT_ONLY, true);
        }
    }
});

/*gm.events.add("playerQuit", (player, exitType, reason) => {
    if (player.name === global.localplayer.name) {
        global.menuClose();
    }
});*/