function bootLifeHud() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function showNewbieCursor() {
    try {
        global.menuOpen();
    } catch (e) {}
    try {
        mp.gui.cursor.show(true, true);
    } catch (e) {}
}

function hideNewbieCursor() {
    try {
        global.menuClose();
    } catch (e) {}
    try {
        mp.gui.cursor.show(false, false);
    } catch (e) {}
}

function syncWorkQuestHud(showHint, job, progress, need) {
    try {
        const hint = showHint === true || showHint === 1 || showHint === 'true';
        const safeJob = String(job || 'construction') === 'port' ? 'port' : 'construction';
        const safeProgress = Math.max(0, Number(progress) || 0);
        const safeNeed = Math.max(1, Number(need) || 50);
        global._playerMenuNewbieQuestProgress = { job: safeJob, progress: safeProgress, need: safeNeed };
        if (typeof global.refreshPlayerMenuQuests === 'function') global.refreshPlayerMenuQuests();

        bootLifeHud();

        if (hint) {
            showNewbieCursor();
        }

        const applyHud = () => {
            mp.gui.emmit(
                `window.lifeHudNewbieQuestSync && window.lifeHudNewbieQuestSync(${hint}, '${safeJob}', ${safeProgress}, ${safeNeed})`
            );
            if (hint) {
                showNewbieCursor();
            }
        };

        (hint ? [0, 150, 400] : [0, 150, 400, 1000, 2500, 5000]).forEach((delay) => {
            setTimeout(applyHud, delay);
        });
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/newbieQuestBridge', 'syncWorkQuestHud', e.toString());
    }
}

function hideWorkQuestHud() {
    try {
        mp.gui.emmit('window.lifeHudNewbieQuestHide && window.lifeHudNewbieQuestHide()');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/newbieQuestBridge', 'hideWorkQuestHud', e.toString());
    }
}

function openNewbieClothesMenu() {
    try {
        bootLifeHud();
        global.menuOpen();
        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('newbie_clothes', {});
        }
        mp.gui.emmit('window.initNewbieClothesMenu && window.initNewbieClothesMenu()');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/newbieQuestBridge', 'openNewbieClothesMenu', e.toString());
    }
}

function closeNewbieClothesMenu() {
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('newbie_clothes');
    }
    global.menuClose();
}

global.closeNewbieClothesMenu = closeNewbieClothesMenu;

gm.events.add('client.newbieQuest.syncWorkHud', (showHint, job, progress, need) => {
    syncWorkQuestHud(showHint, job, progress, need);
});

gm.events.add('client.newbieQuest.hideWorkHud', () => {
    hideWorkQuestHud();
});

gm.events.add('client.newbieQuest.podskazkaOpened', () => {
    showNewbieCursor();
});

gm.events.add('client.newbieQuest.podskazkaClosed', () => {
    hideNewbieCursor();
});

gm.events.add('client.newbieQuest.openClothes', () => {
    openNewbieClothesMenu();
});

gm.events.add('client.newbieQuest.clothesSelected', (topIndex, bottomIndex, shoesIndex) => {
    try {
        mp.events.callRemote('server.newbieQuest.clothesSelected', Number(topIndex) || 0, Number(bottomIndex) || 0, Number(shoesIndex) || 0);
        closeNewbieClothesMenu();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/newbieQuestBridge', 'clothesSelected', e.toString());
    }
});

function requestNewbieQuestHudRestore() {
    if (!global.loggedin) return;
    try {
        mp.events.callRemote('server.newbieQuest.requestHudRestore');
    } catch (e) {}
    try {
        mp.gui.emmit('window.lifeHudNewbieQuestResync && window.lifeHudNewbieQuestResync()');
    } catch (e) {}
    try {
        mp.gui.emmit('window.resyncLifeHudQuests && window.resyncLifeHudQuests()');
    } catch (e) {}
    try {
        if (typeof global.restoreLifeHudWarNotifications === 'function')
            global.restoreLifeHudWarNotifications();
    } catch (e) {}
}

gm.events.add('client.lifeHud.revealed', () => {
    requestNewbieQuestHudRestore();
    setTimeout(requestNewbieQuestHudRestore, 1500);
});
