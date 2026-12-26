let bankAnswerResolve = null;
let bankOpen = false;
let bankCashierPed = null;
let bankHudKeepAlive = null;

const BANK_HIDE_CEF =
    'window.__lifeHudForceHide=true;' +
    'window.__lifeHudForceShowNative=false;' +
    'document.body.classList.add("bank-open");' +
    'if(window.hudStore){window.hudStore.isHudVisible(false);if(typeof window.hudStore.isHelp==="function")window.hudStore.isHelp(false);}' +
    'if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(false);';

const BANK_RESTORE_CEF =
    'window.__lifeHudForceHide=false;' +
    'window.__lifeHudForceShowNative=false;' +
    'document.body.classList.remove("bank-open","lifehud-embedded-menu-front");' +
    'var wrap=document.getElementById("bankWrapper");if(wrap)wrap.classList.remove("bank-open");' +
    'if(window.hudStore)window.hudStore.isHudVisible(true);' +
    'if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);' +
    'if(typeof UI_showUI==="function")UI_showUI(true);' +
    'if(typeof window.resyncLifeHudState==="function")window.resyncLifeHudState();';

function pushBankHudHidden() {
    mp.events.call('showHUD', false);
    mp.gui.emmit(BANK_HIDE_CEF);
}

function hideBankHud() {
    if (typeof global.lifeHudCancelRestore === 'function') {
        global.lifeHudCancelRestore();
    }
    pushBankHudHidden();
    if (bankHudKeepAlive) clearInterval(bankHudKeepAlive);
    // re-assert class — stray restore timers otherwise win on 2nd open
    bankHudKeepAlive = setInterval(() => {
        if (!bankOpen) {
            clearInterval(bankHudKeepAlive);
            bankHudKeepAlive = null;
            return;
        }
        pushBankHudHidden();
    }, 300);
}

function restoreBankHud() {
    if (bankHudKeepAlive) {
        clearInterval(bankHudKeepAlive);
        bankHudKeepAlive = null;
    }
    if (typeof global.lifeHudCancelRestore === 'function') {
        global.lifeHudCancelRestore();
    }
    // one-shot — lifeHudRestoreGameHud's 1.5s spam races the next bank open
    mp.events.call('showHUD', true);
    mp.gui.emmit(BANK_RESTORE_CEF);
}

function startBankCashierCamera(pedId) {
    try {
        const pedData = typeof pedId === 'number' ? mp.peds.atRemoteId(pedId) : null;
        if (!pedData || !mp.peds.exists(pedData) || pedData.handle === 0) return false;

        bankCashierPed = pedData;
        global.localplayer.setAlpha(0);
        global.createCamera('peds', pedData);
        pedData.playFacialAnim('mic_chatter', 'mp_facial');
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/bank', 'startBankCashierCamera', e.toString());
        return false;
    }
}

function stopBankCashierCamera() {
    try {
        global.localplayer.setAlpha(255);
        if (global.cameraManager && typeof global.cameraManager.deleteCamera === 'function') {
            global.cameraManager.deleteCamera('peds', true, 500);
        }
        try {
            mp.game.cam.renderScriptCams(false, true, 500, true, true);
        } catch (e2) {}
        if (global.cameraInfo) global.cameraInfo.toggled = false;
        if (bankCashierPed && mp.peds.exists(bankCashierPed)) {
            bankCashierPed.playFacialAnim('mood_normal_1', 'facials@gen_male@variations@normal');
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/bank', 'stopBankCashierCamera', e.toString());
    } finally {
        bankCashierPed = null;
    }
}

function closeBankMenu() {
    const wasOpen = bankOpen;
    bankOpen = false;
    bankAnswerResolve = null;
    if (bankHudKeepAlive) {
        clearInterval(bankHudKeepAlive);
        bankHudKeepAlive = null;
    }
    stopBankCashierCamera();
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('bank');
    }
    if (typeof global.lifeHudSetActiveMenu === 'function') {
        global.lifeHudSetActiveMenu(null);
    }
    if (typeof global.menuClose === 'function') {
        global.menuClose();
    }
    restoreBankHud();
    return wasOpen;
}

gm.events.add('client.bank.cashier.response', (json) => {
    try {
        const data = typeof json === 'string' ? JSON.parse(json) : json;
        if (bankAnswerResolve) {
            bankAnswerResolve(data);
            bankAnswerResolve = null;
        }
    } catch (e) {
        if (bankAnswerResolve) {
            bankAnswerResolve({ error: true, errorText: 'Ошибка ответа', isEnd: false });
            bankAnswerResolve = null;
        }
    }
});

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('client.bank.cashier.request', (payload) => {
        return new Promise((resolve) => {
            bankAnswerResolve = resolve;
            const data = payload || {};
            mp.events.callRemote('server.bank.cashier.answer', JSON.stringify({
                index: Number(data.index) || 0,
                params: Array.isArray(data.params) ? data.params : [],
            }));
        });
    });
}

gm.events.add('client.lifehud.bank.open', (json, pedId) => {
    try {
        if (global.menuCheck()) return;

        bankOpen = true;
        hideBankHud();

        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('bank', json);
            gm.discord(translateText('В банке'));
        }

        startBankCashierCamera(Number(pedId));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/bank', 'client.lifehud.bank.open', e.toString());
    }
});

gm.events.add('client.lifehud.bank.close', () => {
    closeBankMenu();
});

global.closeBankMenu = closeBankMenu;
global.isBankMenuOpen = () => bankOpen;

function onLifeHudNotify(type, text) {
    try {
        if (typeof global.pushLifeHudDefaultNotify === 'function') {
            global.pushLifeHudDefaultNotify(String(type || 'info'), String(text || ''));
            return;
        }
        mp.gui.emmit(
            `window.UI_notify_send && window.UI_notify_send(${JSON.stringify(String(type || 'info'))}, ${JSON.stringify(String(text || ''))})`
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/bank', 'client.lifehud.notify', e.toString());
    }
}

// ponytail: gm.events only — mp.events duplicate doubles ATM/bank toasts
gm.events.add('client.lifehud.notify', onLifeHudNotify);
