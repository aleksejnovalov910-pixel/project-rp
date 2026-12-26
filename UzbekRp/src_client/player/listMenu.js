let listMenuCallbacks = [];
let listMenuLabels = [];
let listMenuOpen = false;
let listMenuRenderHandler = null;

function resolveListMenuPosition(config) {
    const cfg = config || {};

    if (cfg.toPlayer === 'auto') {
        try {
            const pos = mp.players.local.position;
            const screen = mp.game.graphics.world3dToScreen2d(pos.x, pos.y, pos.z + 0.5);
            if (screen && screen.x > 0 && screen.x < 1 && screen.y > 0 && screen.y < 1) {
                return [screen.x, screen.y];
            }
        } catch (e) {}
        return [0.08, 0.72];
    }

    if (Array.isArray(cfg.toPlayer) && cfg.toPlayer.length >= 2) {
        return cfg.toPlayer;
    }

    return [0.08, 0.72];
}

function stopListMenuRender() {
    if (!listMenuRenderHandler) return;
    mp.events.remove('render', listMenuRenderHandler);
    listMenuRenderHandler = null;
}

function startListMenuRender() {
    stopListMenuRender();
    listMenuRenderHandler = () => {
        if (!listMenuOpen) {
            stopListMenuRender();
            return;
        }

        if (!mp.gui.cursor.visible) mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
    };
    mp.events.add('render', listMenuRenderHandler);
}

function emitListMenuOpen(payload) {
    const payloadJson = JSON.stringify(payload);
    const openCode = `(function(p){
        try {
            document.body.classList.add('lifehud-list-menu-open');
            document.body.classList.add('lifehud-embedded-menu-front');
        } catch (e) {}
        try {
            if (typeof rpc !== 'undefined' && typeof rpc.trigger === 'function') {
                rpc.trigger('client_browser_listMenu_open', p);
            } else if (typeof window.rpc !== 'undefined' && typeof window.rpc.trigger === 'function') {
                window.rpc.trigger('client_browser_listMenu_open', p);
            }
        } catch (e) {}
        if (typeof window.lifeHud_openListMenu === 'function') {
            window.lifeHud_openListMenu(p);
        }
    })(${payloadJson})`;

    mp.gui.emmit(openCode);
}

function emitListMenuHide() {
    mp.gui.emmit(`(function(){
        try {
            document.body.classList.remove('lifehud-list-menu-open');
            document.body.classList.remove('lifehud-embedded-menu-front');
        } catch (e) {}
        try {
            if (typeof rpc !== 'undefined' && typeof rpc.trigger === 'function') {
                rpc.trigger('client_browser_listMenu_hide');
            } else if (typeof window.rpc !== 'undefined' && typeof window.rpc.trigger === 'function') {
                window.rpc.trigger('client_browser_listMenu_hide');
            }
        } catch (e) {}
        if (typeof window.lifeHud_hideListMenu === 'function') {
            window.lifeHud_hideListMenu();
        }
    })()`);
}

function handleListMenuClick(index) {
    try {
        if (!listMenuOpen) return;

        const selectedIndex = parseInt(index, 10);
        if (Number.isNaN(selectedIndex)) return;

        const callback = listMenuCallbacks[selectedIndex];

        if (selectedIndex === listMenuLabels.length - 1) {
            global.hideMenuList();
            return;
        }

        if (typeof callback === 'function') {
            callback();
        }

        global.hideMenuList();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/listMenu', 'client_listMenu_click', e.toString());
    }
}

global.isListMenuOpen = function isListMenuOpen() {
    return listMenuOpen;
};

global.createMenuList = function createMenuList(config) {
    try {
        const cfg = config || {};
        const items = cfg.items || [];

        listMenuCallbacks = items.map((item) => (Array.isArray(item) ? item[1] : null));
        listMenuLabels = items.map((item) => (Array.isArray(item) ? item[0] : item));

        const payload = {
            items: listMenuLabels,
            toPlayer: cfg.variant === 'faction-select' ? [0, 0] : resolveListMenuPosition(cfg),
            variant: cfg.variant || 'default',
            closeLabel: cfg.closeLabel || '',
        };

        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        if (typeof global.menuOpen === 'function') {
            global.menuOpen(false);
        } else {
            mp.gui.cursor.visible = true;
            mp.gui.cursor.show(true, true);
        }

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }

        global.disableAllAction = true;

        if (typeof global.notifyKeyHelpHide === 'function') {
            global.notifyKeyHelpHide();
        }

        mp.gui.emmit('window.__lifeHudEnterHint && window.__lifeHudEnterHint(-1)');
        mp.gui.emmit('window.hideNotifyHelpBlock && window.hideNotifyHelpBlock()');

        listMenuOpen = true;
        startListMenuRender();
        emitListMenuOpen(payload);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/listMenu', 'createMenuList', e.toString());
    }
};

global.hideMenuList = function hideMenuList() {
    if (!listMenuOpen && !listMenuCallbacks.length && !listMenuLabels.length) return;

    listMenuOpen = false;
    listMenuCallbacks = [];
    listMenuLabels = [];
    global.disableAllAction = false;

    stopListMenuRender();
    emitListMenuHide();

    if (typeof global.menuClose === 'function') {
        global.menuClose();
    } else {
        mp.gui.cursor.visible = false;
    }
};

gm.events.add('client_listMenu_click', handleListMenuClick);

if (global.rpc && typeof global.rpc.on === 'function') {
    global.rpc.on('client_listMenu_click', handleListMenuClick);
}
