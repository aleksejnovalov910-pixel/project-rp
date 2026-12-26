let bizManageOpen = false;
let bizManageData = null;

function closeBizManageMenu() {
    if (!bizManageOpen) return;
    bizManageOpen = false;
    bizManageData = null;
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('business');
    }
    global.menuClose();
}

global.closeBizManageMenu = closeBizManageMenu;
global.closeBizManageMenuUiOnly = function () {
    if (!bizManageOpen) return;
    bizManageOpen = false;
    bizManageData = null;
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('business');
    }
};

function openBizManageMenu(data) {
    let viewData;
    try {
        viewData = typeof data === 'string' ? JSON.parse(data) : data;
    } catch (e) {
        viewData = {};
    }
    bizManageData = viewData;

    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('business', viewData);
    }

    global.menuOpen();
    bizManageOpen = true;

    if (typeof gm.discord === 'function') gm.discord('Управляет своим бизнесом');
}

gm.events.add('client.businessmanage.open', async (json) => {
    try {
        if (global.menuCheck && global.menuCheck()) return;
        if (typeof global.awaitMenuCheck === 'function') await global.awaitMenuCheck();
        openBizManageMenu(json);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'open', e.toString());
    }
});

gm.events.add('client.businessmanage.close', () => {
    closeBizManageMenu();
});

// Мосты из CEF (lifehud business.js -> mp.trigger)
gm.events.add('__client_business_control_close', () => {
    closeBizManageMenu();
});

gm.events.add('__client_business_control_withdraw', (uid, amount) => {
    try {
        mp.events.callRemote('server.businessmanage.withdraw', parseInt(amount));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'withdraw', e.toString());
    }
});

gm.events.add('__client_business_control_pay', (uid, amount) => {
    try {
        mp.events.callRemote('server.businessmanage.deposit', parseInt(amount));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'pay', e.toString());
    }
});

gm.events.add('__client_business_control_sell', () => {
    try {
        mp.events.callRemote('server.businessmanage.sell');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'sell', e.toString());
    }
});

gm.events.add('__client_business_control_setProductPrice', (uid, amount) => {
    try {
        mp.events.callRemote('server.businessmanage.setProductPrice', parseInt(amount));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'setProductPrice', e.toString());
    }
});

gm.events.add('__client_business_control_toggleProductNeedStatus', (uid, status) => {
    try {
        mp.events.callRemote('server.businessmanage.toggleProductNeedStatus', status === true || status === 'true');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'toggleProductNeedStatus', e.toString());
    }
});

gm.events.add('__client_business_control_toggleCollectionNeedStatus', (uid, status) => {
    try {
        mp.events.callRemote('server.businessmanage.toggleCollectionNeedStatus', status === true || status === 'true');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'business/businessmanage', 'toggleCollectionNeedStatus', e.toString());
    }
});
