let lifeHudMMenuOpen = false;
global.lifeHudMMenuOpen = false;
global.currentGangZoneId = -1;
let mmenuRenderHandler = null;

const CAPTURE_ACCESS_ID = 33;
const WEAZEL_NEWS_FRACTION_ID = 15;

function isGangFractionId(fractionId) {
    const id = Number(fractionId) || 0;
    return id >= 1 && id <= 5;
}

function hasCaptureMenuAccess() {
    if (global.isLeader) return true;
    const ids = global.fractionAccessIds;
    if (!ids || !Array.isArray(ids)) return true;
    return ids.includes(CAPTURE_ACCESS_ID);
}

function canShowCaptureMenuItem() {
    if (!isGangFractionId(global.fractionId)) return false;
    return hasCaptureMenuAccess();
}

function isWeazelNewsFraction() {
    return Number(global.fractionId) === WEAZEL_NEWS_FRACTION_ID;
}

function stopMMenuRender() {
    if (!mmenuRenderHandler) return;
    mp.events.remove('render', mmenuRenderHandler);
    mmenuRenderHandler = null;
}

function startMMenuRender() {
    stopMMenuRender();

    mmenuRenderHandler = () => {
        if (!lifeHudMMenuOpen) {
            stopMMenuRender();
            return;
        }

        if (!mp.gui.cursor.visible) mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
    };

    mp.events.add('render', mmenuRenderHandler);
}

function buildMMenuItems() {
    const items = [
        ['Меню персонажа'],
    ];
    if (global.fractionId && global.fractionId > 0) {
        items.push(['Меню фракции']);
    }
    // Редакторское меню доступно только сотрудникам WEAZEL NEWS (LSNEWS = 15).
    // Сервер дополнительно проверяет ранг через IsFractionAccess для каждого действия.
    if (isWeazelNewsFraction()) {
        items.push(['Меню редактора']);
        if (global.isLeader) items.push(['Управление LS NEWS']);
    }
    if (canShowCaptureMenuItem()) {
        items.push(['Забить капт']);
    }
    if (global.organizationId && global.organizationId > 0) {
        items.push(['Меню организации']);
        items.push(['Война семей']);
    }
    if (global.canOpenApartmentMenu) {
        items.push(['Квартира']);
    }
    if (global.canOpenHouseMenu) {
        items.push(['Дом']);
    }
    items.push(['Документы']);
    if (global.fractionId === 8) {
        items.push(['Вызовы']);
    }
    if (global.fractionId === 7 || global.fractionId === 9 || global.fractionId === 18) {
        items.push(['Планшет']);
    }
    if (global.isInitTaxiList) {
        items.push(['Такси КПК']);
    }
    return items;
}

async function handleMMenuClick(itemIndex) {
    const index = Number(itemIndex) || 0;
    const items = buildMMenuItems();
    const label = items[index] ? items[index][0] : '';

    closeLifeHudMMenu(true);
    // Всегда сбрасываем состояние меню (menuOpened), иначе awaitMenuCheck зависает
    // и встроенное меню (фракции/организации) не открывается до нажатия ESC.
    global.menuClose();

    if (typeof global.awaitMenuCheck === 'function') {
        await global.awaitMenuCheck();
    }

    if (label === 'Меню персонажа') {
        if (global.isPlayerMenuOpen && typeof global.binderFunctions.c_playermenu === 'function') {
            global.binderFunctions.c_playermenu();
            await global.wait(50);
        }
        if (typeof global.openPlayerMenuForced === 'function') {
            global.openPlayerMenuForced(0);
        }
        return;
    }
    if (label === 'Меню фракции') {
        if (typeof global.lifeHudOpenFractionMenu === 'function') {
            global.lifeHudOpenFractionMenu(false);
        }
        return;
    }
    if (label === 'Меню редактора') {
        if (isWeazelNewsFraction()) {
            mp.events.callRemote('server.factionNews.openEditor');
        }
        return;
    }
    if (label === 'Управление LS NEWS') {
        if (isWeazelNewsFraction() && global.isLeader) {
            mp.events.callRemote('server.factionNews.openBoss');
        }
        return;
    }
    if (label === 'Забить капт') {
        mp.events.callRemote('server_faction_gang_capture_open');
        return;
    }
    if (label === 'Меню организации') {
        await global.wait(150);
        if (typeof global.openFamilyMainMenu === 'function' && global.openFamilyMainMenu()) {
            return;
        }
        if (typeof global.lifeHudOpenFractionMenu === 'function') {
            global.lifeHudOpenFractionMenu(true);
        }
        return;
    }
    if (label === 'Война семей') {
        mp.events.call('client.familyZoneOpen');
        return;
    }
    if (label === 'Документы') {
        if (typeof global.lifeHudOpenDocumentsMenu === 'function') {
            global.lifeHudOpenDocumentsMenu();
        }
        return;
    }
    if (label === 'Вызовы') {
        mp.events.callRemote('server_faction_ems_dispatcher_open');
        return;
    }
    if (label === 'Квартира') {
        mp.events.callRemote('server_apartments_openMenu');
        return;
    }
    if (label === 'Дом') {
        mp.events.callRemote('server_house_openMenu');
        return;
    }
    if (label === 'Планшет') {
        // Отдельный CEF планшет полиции (не Circle — иначе залипает blur)
        mp.events.callRemote('server_faction_police_dispatcher_open');
        return;
    }
    if (label === 'Такси КПК') {
        if (typeof global.lifeHudOpenTaxiKpk === 'function') {
            global.lifeHudOpenTaxiKpk();
        }
    }
}

function startMMenuRadarKeepAlive() {
    if (global.showhud === false) return;
    mp.game.ui.displayRadar(true);
    if (global._mmenuRadarKeepAlive) return;
    global._mmenuRadarKeepAlive = setInterval(() => {
        if (!lifeHudMMenuOpen) {
            clearInterval(global._mmenuRadarKeepAlive);
            global._mmenuRadarKeepAlive = null;
            return;
        }
        if (global.showhud !== false) {
            mp.game.ui.displayRadar(true);
        }
    }, 500);
}

function openLifeHudMMenu() {
    try {
        if (!global.loggedin || global.chatActive || global.editing) return;

        if (global.cuffed) {
            if (typeof global.pushLifeHudDefaultNotify === 'function') {
                global.pushLifeHudDefaultNotify('error', translateText('На Вас надеты наручники.'));
            }
            return;
        }

        if (lifeHudMMenuOpen) {
            closeLifeHudMMenu();
            return;
        }

        if (global.menuCheck && global.menuCheck()) return;

        const items = buildMMenuItems();
        if (!items.length) return;

        const payload = {
            items,
            toPlayer: null,
        };

        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        if (typeof global.notifyKeyHelpHide === 'function') {
            global.notifyKeyHelpHide();
        }

        mp.gui.emmit('window.hideNotifyHelpBlock && window.hideNotifyHelpBlock()');

        const payloadJson = JSON.stringify(payload);
        mp.gui.emmit(`(async function(){
            try {
                if (typeof window.__lifeHudForceBoot === 'function') await window.__lifeHudForceBoot();
                if (typeof window.lifeHud_mMenuOpen === 'function') {
                    if (!window.lifeHud_mMenuOpen(${payloadJson})) {
                        mp.trigger('client_mMenu_openFailed');
                    }
                } else {
                    console.error('[LifeHud] lifeHud_mMenuOpen is unavailable');
                    mp.trigger('client_mMenu_openFailed');
                }
            } catch (e) {
                console.error('[LifeHud] MMenu open failed', e);
                mp.trigger('client_mMenu_openFailed');
            }
        })()`);
        global.menuOpen(true);
        lifeHudMMenuOpen = true;
        global.lifeHudMMenuOpen = true;
        startMMenuRender();
        startMMenuRadarKeepAlive();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/mmenu', 'openLifeHudMMenu', e.toString());
    }
}

function closeLifeHudMMenu(skipMenuClose) {
    if (!lifeHudMMenuOpen) return;
    stopMMenuRender();
    mp.gui.emmit('window.lifeHud_mMenuHide()');
    lifeHudMMenuOpen = false;
    global.lifeHudMMenuOpen = false;
    if (global._mmenuRadarKeepAlive) {
        clearInterval(global._mmenuRadarKeepAlive);
        global._mmenuRadarKeepAlive = null;
    }
    if (!skipMenuClose) global.menuClose();
}

global.binderFunctions.open_LifeHudMMenu = openLifeHudMMenu;
global.closeLifeHudMMenu = closeLifeHudMMenu;

gm.events.add('client_browser_mMenu_open', (json) => {
    try {
        let data = json;
        if (typeof json === 'string') {
            try {
                data = JSON.parse(json);
            } catch (e) {
                data = {};
            }
        }
        if (!data || typeof data !== 'object') data = {};
        if (!Array.isArray(data.items)) data.items = buildMMenuItems();
        data.toPlayer = null;

        const payloadJson = JSON.stringify(data);
        mp.gui.emmit(`window.lifeHud_mMenuOpen(${JSON.stringify(payloadJson)})`);
        global.menuOpen(true);
        lifeHudMMenuOpen = true;
        global.lifeHudMMenuOpen = true;
        startMMenuRender();
        startMMenuRadarKeepAlive();
    } catch (e) {}
});

gm.events.add('client_browser_mMenu_hide', () => {
    closeLifeHudMMenu(true);
});

gm.events.add('client_mMenu_click', handleMMenuClick);
mp.events.add('client_mMenu_openFailed', () => {
    closeLifeHudMMenu(true);
    global.menuClose();
});

mp.events.add('client_mMenu_click', handleMMenuClick);

mp.events.add('client_browser_mMenu_hide', () => {
    closeLifeHudMMenu(true);
});

mp.keys.bind(global.Keys.VK_ESCAPE, false, () => {
    if (lifeHudMMenuOpen) closeLifeHudMMenu();
});
