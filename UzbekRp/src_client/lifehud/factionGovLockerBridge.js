// LifeHud bridge for faction_gov_locker (меню раздевалки при E на метке).

let factionGovLockerOpen = false;

function openFactionGovLockerMenu() {
    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('faction_gov_locker', {
            items: [
                'Переодеться в рабочую одежду',
                'Выбрать камуфляж',
                'Раздевалка',
                'Переодеться в гражданскую одежду',
            ],
        });
    }
}

function closeFactionGovLockerMenu(restoreHud = true) {
    if (!factionGovLockerOpen) return;

    factionGovLockerOpen = false;
    global.factionLockerHudGovOpen = false;

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('faction_gov_locker');
    }

    global.menuClose();

    if (restoreHud && typeof global.restoreFactionLockerHud === 'function') {
        global.restoreFactionLockerHud();
    }
}

global.closeFactionGovLockerMenu = closeFactionGovLockerMenu;

function bindGovLockerTrigger(name, handler) {
    gm.events.add(name, handler);
}

bindGovLockerTrigger('__client_faction_gov_locker_select', (itemIndex) => {
    try {
        const idx = Number(itemIndex);
        const keepHudSession = idx === 2;
        closeFactionGovLockerMenu(!keepHudSession);
        if (keepHudSession && typeof global.stopFactionLockerHudKeepAlive === 'function') {
            global.stopFactionLockerHudKeepAlive();
        }
        mp.events.callRemote('server.factionGovLocker.select', idx);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionGovLockerBridge', 'select', e.toString());
    }
});

bindGovLockerTrigger('__client_faction_gov_locker_cancel', () => {
    mp.events.callRemote('server.factionGovLocker.cancel');
    closeFactionGovLockerMenu(true);
});

gm.events.add('client.lifehud.factionGovLocker.open', () => {
    try {
        if (global.menuCheck && global.menuCheck()) return;

        if (typeof global.hideFactionLockerHud === 'function') {
            global.hideFactionLockerHud();
        }

        global.menuOpen();
        factionGovLockerOpen = true;
        global.factionLockerHudGovOpen = true;

        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }
        mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');

        openFactionGovLockerMenu();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionGovLockerBridge', 'open', e.toString());
    }
});

gm.events.add('client.lifehud.factionGovLocker.close', () => {
    closeFactionGovLockerMenu(true);
});
