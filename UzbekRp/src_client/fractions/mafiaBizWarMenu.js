const MAFIA_BIZ_WAR_URL = 'package://cef/MafiaBizWar/index.html';

let mafiaBizWarBrowser = null;
let mafiaBizWarOpen = false;
let mafiaBizWarBrowserReady = false;

function ensureMafiaBizWarBrowser() {
    if (mafiaBizWarBrowser && mp.browsers.exists(mafiaBizWarBrowser)) {
        mafiaBizWarBrowser.active = true;
        return mafiaBizWarBrowser;
    }

    mafiaBizWarBrowserReady = false;
    mafiaBizWarBrowser = mp.browsers.new(`${MAFIA_BIZ_WAR_URL}?v=${Date.now()}`);
    try {
        mafiaBizWarBrowser.markAsChat = false;
        mafiaBizWarBrowser.active = true;
        if (typeof mafiaBizWarBrowser.mouseInputEnabled !== 'undefined') {
            mafiaBizWarBrowser.mouseInputEnabled = true;
        }
        if (typeof mafiaBizWarBrowser.inputEnabled !== 'undefined') {
            mafiaBizWarBrowser.inputEnabled = true;
        }
    } catch (e) {}

    setTimeout(() => {
        mafiaBizWarBrowserReady = true;
    }, 350);

    return mafiaBizWarBrowser;
}

ensureMafiaBizWarBrowser();

const mafiaBizWarBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function triggerMafiaBizWarBrowser(eventName, payload) {
    const browser = ensureMafiaBizWarBrowser();
    if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(browser, eventName, payload);
        return;
    }
    browser.execute(`rpc.trigger(${JSON.stringify(eventName)}, ${JSON.stringify(payload)})`);
}

function openMafiaBizWarMenu(targetId, history, mode = 'bizwar', title = '') {
    if (global.menuCheck && global.menuCheck() && !mafiaBizWarOpen) return;

    ensureMafiaBizWarBrowser();

    const openPayload = {
        menu: 'faction_mafia_war',
        data: {
            targetId: Number(targetId) || 0,
            mode: String(mode || 'bizwar'),
            title: String(title || ''),
            history: Array.isArray(history) ? history : [],
        },
    };

    if (mafiaBizWarBrowserReady) {
        triggerMafiaBizWarBrowser('menuManager_menu_open', openPayload);
    } else {
        setTimeout(() => triggerMafiaBizWarBrowser('menuManager_menu_open', openPayload), 350);
    }

    if (!mafiaBizWarOpen) {
        global.menuOpen();
        mp.events.add('render', mafiaBizWarBlockMapKey);
        mafiaBizWarOpen = true;
    }
}

function closeMafiaBizWarMenu() {
    if (!mafiaBizWarOpen) return;

    mafiaBizWarOpen = false;
    global.menuClose();
    mp.events.remove('render', mafiaBizWarBlockMapKey);

    if (mafiaBizWarBrowser && mp.browsers.exists(mafiaBizWarBrowser)) {
        triggerMafiaBizWarBrowser('menuManager_menu_close', 'faction_mafia_war');
        try {
            mafiaBizWarBrowser.active = false;
        } catch (e) {}
    }
}

global.closeMafiaBizWarMenu = closeMafiaBizWarMenu;

function parseMafiaBizWarHistory(historyJson) {
    try {
        return typeof historyJson === 'string' ? JSON.parse(historyJson) : (historyJson || []);
    } catch (e) {
        return [];
    }
}

function onMafiaBizWarOpenMenu(targetId, historyJson, mode = 'bizwar', title = '') {
    try {
        openMafiaBizWarMenu(targetId, parseMafiaBizWarHistory(historyJson), mode, title);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/mafiaBizWarMenu', 'openMenu', e.toString());
    }
}

function onMafiaBizWarDeclare(targetId, memberCount, enableAlco, enableDrugs, enableMedic, enableArmour, weaponTypeIndex, mode = 'bizwar') {
    try {
        const safeTargetId = Number(targetId) || 0;
        if (safeTargetId <= 0) {
            mp.events.call('notify', 4, 9, 'Меню ещё загружается, попробуйте ещё раз', 3000);
            return;
        }

        const safeMode = String(mode || 'bizwar');
        const remoteEvent = safeMode === 'capture'
            ? 'server_faction_gang_capture'
            : 'server_faction_mafia_bizwar';

        if (!global.antiFlood(remoteEvent, 500)) return;

        mp.events.callRemote(
            remoteEvent,
            safeTargetId,
            Number(memberCount) || 6,
            !!enableAlco,
            !!enableDrugs,
            !!enableMedic,
            !!enableArmour,
            Number(weaponTypeIndex) || 0
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/mafiaBizWarMenu', 'declare', e.toString());
    }
}

function onMafiaBizWarDeclareResult(success) {
    if (success === true || success === 1 || success === 'true') {
        closeMafiaBizWarMenu();
    }
}

function onMafiaBizWarNotifyError(text) {
    try {
        mp.events.call('notify', 4, 9, String(text || ''), 3000);
    } catch (e) {}
}

mp.events.add('client_menuManager_taskClose', (page) => {
    if (page === 'faction_mafia_war') closeMafiaBizWarMenu();
});

gm.events.add('client.mafiaBizWar.openMenu', onMafiaBizWarOpenMenu);
gm.events.add('client_faction_mafia_bizwarMenu', onMafiaBizWarOpenMenu);
gm.events.add('client.mafiaBizWar.declare', onMafiaBizWarDeclare);
gm.events.add('client.mafiaBizWar.declareResult', onMafiaBizWarDeclareResult);
gm.events.add('client.mafiaBizWar.notifyError', onMafiaBizWarNotifyError);
