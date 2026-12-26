let atmOpen = false;

let atmBalance = 0;

let atmBankType = 'lombank';

let atmWithdrawResolve = null;

let atmWithdrawTimer = null;

let atmWithdrawPending = false;

function parseAtmWithdrawAmount(raw) {
    if (typeof raw === 'number' && !Number.isNaN(raw)) {
        return Math.floor(Math.abs(raw));
    }
    const str = String(raw ?? '').replace(/\s/g, '').replace(/[^\d]/g, '');
    return Math.floor(Math.abs(Number(str) || 0));
}

function parseAtmWithdrawPayload(payload) {
    if (payload == null) return 0;
    if (typeof payload === 'number' || typeof payload === 'string') {
        return parseAtmWithdrawAmount(payload);
    }
    if (typeof payload === 'object') {
        if (payload.amount != null) return parseAtmWithdrawAmount(payload.amount);
        if (Array.isArray(payload.params) && payload.params.length > 0) {
            return parseAtmWithdrawAmount(payload.params[0]);
        }
    }
    return 0;
}

function finishAtmWithdrawResponse(data) {
    atmWithdrawPending = false;
    if (atmWithdrawTimer) {
        clearTimeout(atmWithdrawTimer);
        atmWithdrawTimer = null;
    }
    if (atmWithdrawResolve) {
        atmWithdrawResolve(data);
        atmWithdrawResolve = null;
    }
}

function notifyAtmFromClient(type, text) {
    try {
        mp.gui.emmit(
            `window.UI_notify_send && window.UI_notify_send(${JSON.stringify(String(type || 'error'))}, ${JSON.stringify(String(text || ''))})`
        );
    } catch (e) {}
}

function cancelAtmWithdrawPending(silent) {
    if (!atmWithdrawPending && !atmWithdrawResolve) return;
    atmWithdrawPending = false;
    if (atmWithdrawTimer) {
        clearTimeout(atmWithdrawTimer);
        atmWithdrawTimer = null;
    }
    atmWithdrawResolve = null;
    try {
        mp.gui.emmit('window.lifeHud_atmCancelWithdraw && window.lifeHud_atmCancelWithdraw()');
    } catch (e) {}
    if (!silent) {
        pushAtmWithdrawResponseToCef({ ok: false, error: 'Операция отменена' });
    }
}

function handleAtmWithdrawDirect(amount) {
    if (atmWithdrawPending) return;

    const value = parseAtmWithdrawAmount(amount);
    if (value <= 0) {
        const err = { ok: false, error: translateText('Введите корректное значение.') };
        pushAtmWithdrawResponseToCef(err);
        finishAtmWithdrawResponse(err);
        return;
    }

    atmWithdrawResolve = null;
    atmWithdrawPending = true;
    if (atmWithdrawTimer) clearTimeout(atmWithdrawTimer);
    atmWithdrawTimer = setTimeout(() => {
        if (!atmWithdrawPending) return;
        const err = { ok: false, error: 'Таймаут операции' };
        pushAtmWithdrawResponseToCef(err);
        finishAtmWithdrawResponse(err);
        notifyAtmFromClient('error', err.error);
    }, 8000);

    mp.events.callRemote('server.lifehud.atm.withdraw.direct', value);
}

global.lifeHudAtmWithdrawRemote = handleAtmWithdrawDirect;

function closeAtmMenu() {
    if (!atmOpen) return;
    atmOpen = false;
    cancelAtmWithdrawPending(true);

    mp.gui.emmit('window.lifeHud_closeAtm && window.lifeHud_closeAtm()');

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('atm');
    }

    global.menuClose();
}

global.closeAtmMenu = closeAtmMenu;

global.isAtmMenuOpen = () => atmOpen;

global.lifeHudAtmBalance = () => atmBalance;

function pushAtmBalanceToCef(balance) {
    const value = Number(String(balance ?? '').replace(/\s/g, '')) || 0;
    atmBalance = value;
    mp.gui.emmit(
        `window.lifeHud_atmUpdateBalance && window.lifeHud_atmUpdateBalance(${value})`
    );
}

function registerAtmClientRpc() {
    if (!global.rpc || typeof global.rpc.register !== 'function') return false;
    if (global.__lifeHudAtmRpcRegistered) return true;

    global.rpc.register('client.lifehud.atm.checkBank', () => {
        return typeof global.lifeHudAtmBalance === 'function'
            ? global.lifeHudAtmBalance()
            : 0;
    });

    global.rpc.register('client.lifehud.atm.withdraw', (payload) => {
        handleAtmWithdrawDirect(parseAtmWithdrawPayload(payload));
        return null;
    });

    global.__lifeHudAtmRpcRegistered = true;
    return true;
}

function pushAtmWithdrawResponseToCef(data) {
    try {
        mp.gui.emmit(
            `window.lifeHud_atmOnWithdrawResponse && window.lifeHud_atmOnWithdrawResponse(${JSON.stringify(data)})`
        );
    } catch (e) {}
}

function handleAtmResponse(json) {
    try {
        const data = typeof json === 'string' ? JSON.parse(json) : json;
        if (data && data.ok && data.balance != null) {
            pushAtmBalanceToCef(data.balance);
        }
        // server NotifyCashierMoney already toasts; don't double "Операция выполнена"
        pushAtmWithdrawResponseToCef(data);
        finishAtmWithdrawResponse(data);
    } catch (e) {
        const err = { ok: false, error: 'Ошибка ответа' };
        pushAtmWithdrawResponseToCef(err);
        finishAtmWithdrawResponse(err);
    }
}

function handleSetAtmBalance(num, name, bal) {
    pushAtmBalanceToCef(bal);
}

gm.events.add('setatm', handleSetAtmBalance);

gm.events.add('notify', (type, pos, msg) => {
    if (!atmWithdrawPending) return;
    if (type !== 1 && type !== 'Error') return;

    const err = { ok: false, error: String(msg || translateText('Ошибка операции')) };
    pushAtmWithdrawResponseToCef(err);
    finishAtmWithdrawResponse(err);
});

gm.events.add('openatm', () => {
    try {
        if (global.menuCheck && global.menuCheck()) return;

        atmOpen = true;

        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }

        mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');

        const bankType = JSON.stringify(atmBankType);
        mp.gui.emmit(`window.__lifeHudAtmType=${bankType}`);
        mp.gui.emmit('window.lifeHud_openAtm&&window.lifeHud_openAtm(window.__lifeHudAtmType)');

        global.menuOpen(true);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/atmBridge', 'openatm', e.toString());
    }
});

gm.events.add('closeatm', closeAtmMenu);
gm.events.add('atmClose', closeAtmMenu);
gm.events.add('client.lifehud.atm.close', closeAtmMenu);

// ponytail: gm.events only — mp.events on same name double-fires withdraw
gm.events.add('client.lifehud.atm.response', handleAtmResponse);
gm.events.add('atmWithdrawResponse', handleAtmResponse);
gm.events.add('client.lifehud.atm.withdraw.direct', handleAtmWithdrawDirect);

if (!registerAtmClientRpc()) {
    const registerTimer = setInterval(() => {
        if (registerAtmClientRpc()) clearInterval(registerTimer);
    }, 250);
}
