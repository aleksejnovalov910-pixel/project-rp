let adminCommandsInputCallback = null;
let adminCommandsBrowser = null;
let adminCommandsBrowserItems = [];
let adminCommandsBrowserReady = false;
let adminCommandsPendingShow = null;
let adminCommandsOverlayKeepAlive = null;
let adminCommandsOpen = false;

const ADMIN_DUMP_MENU_URL = 'package://cef/AdminCommandsMenu/index.html';

function adminCommandsBrowserExists() {
    try {
        return !!(adminCommandsBrowser && typeof mp.browsers.exists === 'function' && mp.browsers.exists(adminCommandsBrowser));
    } catch (e) {
        return false;
    }
}

function ensureAdminCommandsInput() {
    if (!adminCommandsBrowserExists()) return;
    try {
        adminCommandsBrowser.active = true;
        adminCommandsBrowser.markAsChat = false;
        adminCommandsBrowser.mouseInputEnabled = true;
        if (typeof adminCommandsBrowser.inputEnabled !== 'undefined') {
            adminCommandsBrowser.inputEnabled = true;
        }
    } catch (e) {}
}

function keepAdminCommandsOnTop() {
    if (!adminCommandsOpen) return;
    // Keep LifeHud (main CEF) visible — only steal mouse to dump overlay
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
    ensureAdminCommandsInput();
}

function startAdminCommandsOverlayKeepAlive() {
    if (adminCommandsOverlayKeepAlive) return;
    keepAdminCommandsOnTop();
    adminCommandsOverlayKeepAlive = setInterval(keepAdminCommandsOnTop, 250);
}

function stopAdminCommandsOverlayKeepAlive() {
    if (!adminCommandsOverlayKeepAlive) return;
    clearInterval(adminCommandsOverlayKeepAlive);
    adminCommandsOverlayKeepAlive = null;
}

function pushPendingToBrowser(pending) {
    if (!adminCommandsBrowserExists() || !pending) return;
    let script = '';
    if (pending.mode === 'jobs') {
        const payload = JSON.stringify(pending.lines || []);
        script = `window.adminCommandsMenu&&window.adminCommandsMenu.showJobs(${payload})`;
    } else if (pending.mode === 'actions') {
        const payload = JSON.stringify({
            left: (pending.left || []).map((item) => ({ label: item[0] })),
            right: (pending.right || []).map((item) => ({ label: item[0] })),
            closeLabel: pending.closeLabel || '',
        });
        script = `if(window.adminCommandsMenu){var p=${payload};window.adminCommandsMenu.setActions({left:p.left,right:p.right},p.closeLabel);}`;
    } else {
        const payload = JSON.stringify({
            items: (pending.items || []).map((item) => ({ label: item[0] })),
            closeLabel: pending.closeLabel || 'Отмена',
            title: pending.title || 'ОРГАНИЗАЦИИ',
        });
        script = `if(window.adminCommandsMenu){var p=${payload};window.adminCommandsMenu.setItems(p.items,p.closeLabel,p.title);}`;
    }
    try { adminCommandsBrowser.execute(script); } catch (e) {}
}

function ensureAdminCommandsBrowserOpen(pending) {
    try { mp.game.graphics.transitionFromBlurred(0); } catch (e) {}
    hideAdminConsoleUi();
    mp.gui.emmit('window.__lifeHudForceHide=false;window.__lifeHudForceShowNative=false;window.hudStore&&window.hudStore.isHudVisible(true);if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);');
    if (global.showhud === false) mp.events.call('showHUD', true);

    adminCommandsOpen = true;
    global.lifeHudKeepHudWhileMenu = true;
    adminCommandsPendingShow = pending;

    if (pending.mode === 'actions') {
        adminCommandsBrowserItems = [].concat(pending.left || [], pending.right || []);
    } else if (pending.mode === 'jobs') {
        adminCommandsBrowserItems = [];
    } else {
        adminCommandsBrowserItems = pending.items || [];
    }

    if (!adminCommandsBrowserExists()) {
        adminCommandsBrowserReady = false;
        adminCommandsBrowser = mp.browsers.new(`${ADMIN_DUMP_MENU_URL}?v=${Date.now()}`);
    }

    ensureAdminCommandsInput();

    if (adminCommandsBrowserReady) {
        pushPendingToBrowser(adminCommandsPendingShow);
        adminCommandsPendingShow = null;
    } else {
        [50, 150, 350, 700].forEach((delay) => {
            setTimeout(() => {
                if (!adminCommandsOpen || !adminCommandsPendingShow) return;
                if (!adminCommandsBrowserReady) return;
                pushPendingToBrowser(adminCommandsPendingShow);
                adminCommandsPendingShow = null;
            }, delay);
        });
    }

    startAdminCommandsOverlayKeepAlive();
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);
    global.menuOpened = true;
}

function closeAdminCommandsBrowser() {
    if (!adminCommandsOpen && !adminCommandsBrowserExists()) return;
    adminCommandsOpen = false;
    stopAdminCommandsOverlayKeepAlive();
    adminCommandsPendingShow = null;
    global.lifeHudKeepHudWhileMenu = false;

    if (adminCommandsBrowserExists()) {
        try {
            adminCommandsBrowser.execute('window.adminCommandsMenu&&window.adminCommandsMenu.hide&&window.adminCommandsMenu.hide()');
            adminCommandsBrowser.active = false;
            adminCommandsBrowser.mouseInputEnabled = false;
        } catch (e) {}
    }
    adminCommandsBrowserItems = [];

    if (typeof global.menuClose === 'function') global.menuClose();
    if (typeof global.setMainCefOverlayActive === 'function') global.setMainCefOverlayActive(true);
    if (typeof global.ensureCefMouseInput === 'function') global.ensureCefMouseInput();
    mp.gui.cursor.visible = false;
}

function hideAdminConsoleUi() {
    // Soft-hide console without cursor_status(false) — dump menu needs the cursor
    mp.gui.emmit('try{if(typeof adminConsole!=="undefined"&&adminConsole.app){adminConsole.app.open=false;if(adminConsole.historyModal)adminConsole.historyModal.open=false;}}catch(e){}');
    global.isConsoleOpen = false;
    global.isConsoleOpeniiss = false;
}

function openAdminCommandsBrowser(items, closeLabel, title) {
    ensureAdminCommandsBrowserOpen({
        mode: 'list',
        items: items || [],
        closeLabel: closeLabel || 'Отмена',
        title: title || 'ОРГАНИЗАЦИИ',
    });
}
global.openAdminCommandsBrowser = openAdminCommandsBrowser;

function openAdminActionsMenu(leftItems, rightItems) {
    ensureAdminCommandsBrowserOpen({
        mode: 'actions',
        left: leftItems || [],
        right: rightItems || [],
        closeLabel: '',
    });
}
global.openAdminActionsMenu = openAdminActionsMenu;

function openPlayersFindJobsModal(lines) {
    ensureAdminCommandsBrowserOpen({
        mode: 'jobs',
        lines: lines || [],
    });
}
global.openPlayersFindJobsModal = openPlayersFindJobsModal;

async function fetchAndShowPlayersFindJobs() {
    try {
        if (typeof global.adminConsoleRpcCall !== 'function') {
            runAdminConsoleCommand('players_find_jobs', []);
            return;
        }
        const res = await global.adminConsoleRpcCall('server_adminConsole_command', ['players_find_jobs', []]);
        if (res && res.error) {
            mp.events.call('notify', 4, 9, String(res.errorText || 'Ошибка'), 3000);
            return;
        }
        const data = res && res.data != null ? res.data : res;
        const lines = (Array.isArray(data) ? data : []).map((row) =>
            Array.isArray(row) ? `${row[0]}: ${row[1]}` : String(row)
        );
        openPlayersFindJobsModal(lines);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminCommandsMenu', 'fetchAndShowPlayersFindJobs', String(e));
    }
}
global.fetchAndShowPlayersFindJobs = fetchAndShowPlayersFindJobs;

/** Context menu from screenshot: left teleports, right HISTORY / jobs. */
function openAdminPlayerContextMenu(targetId) {
    const id = parseInt(targetId, 10);
    if (Number.isNaN(id)) return;

    const left = [
        ['RE', () => runAdminConsoleCommand('re', [id])],
        ['GOTO', () => runAdminConsoleCommand('goto', [id])],
        ['GOTOUP', () => runAdminConsoleCommand('gotoup', [id])],
        ['GETHERE', () => runAdminConsoleCommand('gethere', [id])],
        ['DIMENSION_SYNC', () => runAdminConsoleCommand('dimension_sync', [id])],
        ['GPS MY', () => {
            const p = mp.players.local.position;
            runAdminConsoleCommand('set_gps', [id, p.x, p.y, p.z]);
        }],
        ['GPS POINT', () => {
            const blip = mp.game.ui.getFirstBlipInfoId(8);
            if (!mp.game.ui.doesBlipExist(blip)) {
                mp.events.call('notify', 4, 9, 'Метка на карте не найдена', 3000);
                return;
            }
            const coords = mp.game.ui.getBlipInfoIdCoord(blip);
            runAdminConsoleCommand('set_gps', [id, coords.x, coords.y, coords.z]);
        }],
    ];
    const right = [
        ['HISTORY', () => runAdminConsoleCommand('history', [id])],
        ['players_find_jobs', () => fetchAndShowPlayersFindJobs()],
    ];
    openAdminActionsMenu(left, right);
}
global.openAdminPlayerContextMenu = openAdminPlayerContextMenu;

function parseMenuItems(rawItems) {
    try {
        const parsed = typeof rawItems === 'string' ? JSON.parse(rawItems) : rawItems;
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function runAdminConsoleCommand(command, args) {
    const list = Array.isArray(args) ? args : [];
    if (typeof global.adminConsoleRpcCall === 'function') {
        global.adminConsoleRpcCall('server_adminConsole_command', [command, list]).catch(() => {});
        return;
    }
    mp.events.callRemote('server_adminConsole_command', command, ...list);
}

function openAdminStyledMenu(items, title) {
    openAdminCommandsBrowser(items, 'Отмена', title || 'ОРГАНИЗАЦИИ');
}

function openAdminCommandsListMenu() {
    global.resetAdminMenuContext();
    const defs = global.ADMIN_COMMAND_DEFS || [];

    const menuItems = defs.map((entry) => [
        entry.label,
        () => handleAdminCommandSelect(entry),
    ]);
    openAdminStyledMenu(menuItems, 'КОМАНДЫ');
}

function openAdminVehicleListMenu(rawItems, listOnly) {
    const items = parseMenuItems(rawItems);
    const meta = global.getAdminMenuMeta();
    const ctx = global.getAdminMenuContext();
    const vehicleAction = listOnly || ctx.vehicleAction === 'list' ? 'list' : (ctx.vehicleAction || 'tpcar');

    if (!items.length) {
        mp.events.call('notify', 4, 9, meta.vehiclesEmpty, 3000);
        return;
    }

    const menuItems = items.map((entry) => {
        const vehicleId = parseInt(Array.isArray(entry) ? entry[0] : entry.id, 10);
        const vehicleLabel = String(Array.isArray(entry) ? entry[1] : (entry.name || ''));
        const rowLabel = vehicleAction === 'list' ? `ID ${vehicleId} | ${vehicleLabel}` : vehicleLabel;
        return [rowLabel, () => {
            if (vehicleAction === 'list') {
                mp.events.call('notify', 2, 9, `ID транспорта: ${vehicleId}`, 4000);
                return;
            }
            if (vehicleAction === 'gotocar') {
                runAdminConsoleCommand('gotocar', [vehicleLabel]);
                return;
            }
            runAdminConsoleCommand('tpcar', [vehicleId]);
        }];
    });

    openAdminStyledMenu(menuItems, 'ТРАНСПОРТ');
}

function promptAdminText(callback) {
    try {
        const meta = global.getAdminMenuMeta();
        adminCommandsInputCallback = callback;
        mp.events.call('openInput', '', meta.inputPlaceholder, 64, 'adminCommandsMenu');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminCommandsMenu', 'promptAdminText', e.toString());
    }
}

global.onAdminCommandsInput = (text) => {
    const callback = adminCommandsInputCallback;
    adminCommandsInputCallback = null;
    if (typeof callback !== 'function') return;
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    callback(trimmed);
};

function handleAdminCommandSelect(entry) {
    try {
        global.setAdminMenuContext({
            action: entry.action || entry.id,
            vehicleAction: entry.vehicleAction || null,
        });

        switch (entry.type) {
            case 'instant':
                if ((entry.action || entry.id) === 'players_find_jobs') {
                    fetchAndShowPlayersFindJobs();
                    break;
                }
                runAdminConsoleCommand(entry.action || entry.id, []);
                break;
            case 'faction_self':
                mp.events.callRemote('server.admin.openFractionMenu', entry.action, mp.players.local.remoteId);
                break;
            case 'faction_vehicles':
                global.setAdminMenuContext({ action: entry.action, vehicleAction: 'list' });
                mp.events.callRemote('server.admin.openFractionMenu', entry.action, 0);
                break;
            case 'rank_then_faction':
                promptAdminText((value) => {
                    const rank = parseInt(value, 10);
                    if (Number.isNaN(rank) || rank < 1) return;
                    global.setAdminMenuContext({ action: entry.action, rank });
                    mp.events.callRemote('server.admin.openFractionMenu', entry.action, mp.players.local.remoteId);
                });
                break;
            case 'veh_list':
                global.setAdminMenuContext({
                    action: entry.id,
                    vehicleAction: entry.vehicleAction || 'tpcar',
                });
                mp.events.callRemote('server.admin.vehListAll');
                break;
            case 'veh_search':
                promptAdminText((query) => {
                    global.setAdminMenuContext({
                        action: entry.id,
                        query,
                        vehicleAction: entry.vehicleAction || 'tpcar',
                    });
                    mp.events.callRemote('server.admin.vehFind', query);
                });
                break;
            case 'player_id':
                promptAdminText((value) => {
                    const playerId = parseInt(value, 10);
                    if (Number.isNaN(playerId)) return;
                    runAdminConsoleCommand(entry.action, [playerId]);
                });
                break;
            case 'number':
                promptAdminText((value) => {
                    const num = parseInt(value, 10);
                    if (Number.isNaN(num)) return;
                    runAdminConsoleCommand(entry.action, [num]);
                });
                break;
            case 'player_then_faction':
                promptAdminText((value) => {
                    const playerId = parseInt(value, 10);
                    if (Number.isNaN(playerId)) return;
                    global.setAdminMenuContext({ action: entry.action, targetId: playerId });
                    mp.events.callRemote('server.admin.openFractionMenu', entry.action, playerId);
                });
                break;
            case 'text':
                promptAdminText((value) => {
                    runAdminConsoleCommand(entry.action, [value]);
                });
                break;
            default:
                runAdminConsoleCommand(entry.id, []);
                break;
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminCommandsMenu', 'handleAdminCommandSelect', e.toString());
    }
}

mp.events.add('client.adminCommandsMenu.ready', () => {
    adminCommandsBrowserReady = true;
    if (!adminCommandsOpen || !adminCommandsPendingShow) return;
    pushPendingToBrowser(adminCommandsPendingShow);
    adminCommandsPendingShow = null;
});

mp.events.add('client.admin.playerContextMenu', (targetId) => openAdminPlayerContextMenu(targetId));
gm.events.add('client.admin.playerContextMenu', (targetId) => openAdminPlayerContextMenu(targetId));

mp.events.add('client.adminCommandsMenu.select', (index) => {
    const item = adminCommandsBrowserItems[parseInt(index, 10)];
    closeAdminCommandsBrowser();
    if (item && typeof item[1] === 'function') item[1]();
});
mp.events.add('client.adminCommandsMenu.close', closeAdminCommandsBrowser);
global.closeAdminCommandsBrowser = closeAdminCommandsBrowser;

function openAdminCommandsMenu() {
    try {
        if (!global.loggedin || global.chatActive || global.isAdmin !== true) return;
        if (typeof global.isListMenuOpen === 'function' && global.isListMenuOpen()) return;
        openAdminCommandsListMenu();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminCommandsMenu', 'open', e.toString());
    }
}

global.openAdminCommandsMenu = openAdminCommandsMenu;
gm.events.add('client.admin.commandsMenu', openAdminCommandsMenu);
mp.events.add('client.admin.commandsMenu', openAdminCommandsMenu);
gm.events.add('client.admin.vehicleListMenu', (rawItems, listOnly) => openAdminVehicleListMenu(rawItems, listOnly));
mp.events.add('client.admin.vehicleListMenu', (rawItems, listOnly) => openAdminVehicleListMenu(rawItems, listOnly));

global.binderFunctions.adminCommandsMenu = () => {
    if (!global.loggedin || global.chatActive || global.isAdmin !== true || global.AdminAuthSuccessv2 !== true) return;
    openAdminCommandsMenu();
};
