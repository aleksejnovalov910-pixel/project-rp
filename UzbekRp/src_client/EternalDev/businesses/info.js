let bizInfoOpen = false;

function closeBizInfoMenu() {
    if (!bizInfoOpen) return;
    bizInfoOpen = false;
    if (typeof global.clearLifeHudEnterHint === 'function') global.clearLifeHudEnterHint();
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('biz_info');
    }
    try {
        mp.gui.emmit('window.bizInfoMenu && window.bizInfoMenu.close && window.bizInfoMenu.close()');
    } catch (e) {}
    global.menuClose();
}

global.closeBizInfoMenu = closeBizInfoMenu;

function openBizInfoMenu(data) {
    let viewData;
    try {
        viewData = typeof data === 'string' ? JSON.parse(data) : data;
    } catch (e) {
        viewData = {};
    }

    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    if (typeof global.clearLifeHudEnterHint === 'function') global.clearLifeHudEnterHint();
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('biz_info', viewData);
    }

    global.menuOpen();
    bizInfoOpen = true;
}

gm.events.add('client.businessInfo.open', (data) => {
    try {
        if (global.menuCheck && global.menuCheck()) return;
        openBizInfoMenu(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'EternalDev/businesses/info', 'open', e.toString());
    }
});

gm.events.add('client.businessInfo.close', () => {
    closeBizInfoMenu();
});

gm.events.add('__client_biz_info_close', () => {
    closeBizInfoMenu();
});

gm.events.add('__client_biz_info_buy', () => {
    closeBizInfoMenu();
    try {
        mp.gui.emmit(`window.mp && window.mp.invoke && window.mp.invoke('command', ${JSON.stringify('buybiz')})`);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'EternalDev/businesses/info', 'buy', e.toString());
    }
});

gm.events.add('__client_biz_info_war', (bizId) => {
    closeBizInfoMenu();
    try {
        if (!global.antiFlood('server.mafiaBizWar.openMenu', 1000)) return;
        mp.events.callRemote('server.mafiaBizWar.openMenu', Number(bizId) || 0);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'EternalDev/businesses/info', 'war', e.toString());
    }
});
