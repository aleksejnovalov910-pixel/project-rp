// Life5RP — мост приложений Smartphone2 (GTA5 RP dump)

const ARENA_LOBBY_ZONE = {
    corners: [
        [-279.31, -2102.57],
        [-429.67, -1988.21],
        [-428.58, -1915.04],
        [-361.36, -1849.83],
        [-310.30, -1857.18],
        [-268.13, -1852.28],
        [-186.97, -1918.99],
        [-171.40, -2024.08],
        [-235.18, -2104.18],
    ],
};

function isPointInArenaLobbyPolygon(x, y, corners) {
    let inside = false;
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
        const xi = corners[i][0];
        const yi = corners[i][1];
        const xj = corners[j][0];
        const yj = corners[j][1];
        if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) {
            inside = !inside;
        }
    }
    return inside;
}

const JOBS = { Postman: 2, Trucker: 6 };

/** Приложения, встроенные в smartphone.js / redwood-apps.js */
const SMARTPHONE_APPS = {
    phone: 'phoneApp',
    messages: 'phoneAppMessanger',
    news: 'newsApp',
    govnews: 'govNewsApp',
    mysim: 'mySimApp',
    bank: 'bankApp',
    gps: 'gpsApp',
    auto: 'carApp',
    radio: 'radioApp',
    brawl: 'radioApp',
    lottery: 'lotteryApp',
    race: 'raceApp',
    neon: 'neonApp',
    calc: 'calcApp',
    settings: 'settingsApp',
    match: 'matchApp',
    contracts: 'familyContractApp',
};

/** Остаточные заглушки */
const PHONE_UNAVAILABLE_APPS = {
    cyber: 'Cyber',
    cargo: 'Cargo',
};

const POSTAL_BOSS_GPS = { x: 70.99, y: 149.09, z: 80.53 };

function openPhoneRpSite(site) {
    /* ponytail: casino pattern — full-close phone, then RP CEF alone (dual CEF crashes). */
    try {
        global.__rpBrowserPhoneWasOpen = false;
        global.__rpBrowserPhoneSuspended = false;
        phoneCloseShell();
    } catch (e) {}
    const siteName = String(site || '5vito.com');
    setTimeout(() => {
        try {
            mp.events.call('__client_menu_browserOpenSite', siteName);
        } catch (e) {
            try {
                if (typeof global.openRpBrowser === 'function') global.openRpBrowser();
            } catch (e2) {}
        }
    }, 400);
}

function smartphoneExecute(code) {
    try {
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(code);
        }
    } catch (e) {}
}

function isPlayerInArenaLobby() {
    try {
        const pos = mp.players.local.position;
        return isPointInArenaLobbyPolygon(pos.x, pos.y, ARENA_LOBBY_ZONE.corners);
    } catch (e) {
        return false;
    }
}

function getPlayerWorkId() {
    try {
        const workId = Number((global._playerMenuCharData || {}).WorkID);
        if (workId) return workId;
    } catch (e) {}
    return Number(global.jobId) || 0;
}

function phoneNotify(type, text) {
    try {
        mp.events.call('notify', type, 9, text, 3000);
    } catch (e) {}
}

function phoneCloseShell() {
    try {
        mp.events.call('client.phone.close');
    } catch (e) {}
}

function notifyUnavailableApp(appId) {
    const label = PHONE_UNAVAILABLE_APPS[appId] || appId;
    phoneNotify(4, `${label} пока недоступно`);
}

function phoneOpenSmartphoneApp(appId, arg) {
    const appVar = SMARTPHONE_APPS[appId];
    if (!appVar) return false;

    if (typeof global.openPhoneBrowser === 'function') {
        global.openPhoneBrowser();
    }

    const argJson = arg != null ? JSON.stringify(arg) : 'null';
    smartphoneExecute(`
        (function () {
            if (typeof smartphoneAppVue === 'undefined') return;
            if (typeof lifeHudSmartphoneOpen === 'function' && !smartphoneAppVue.isOpen) {
                lifeHudSmartphoneOpen();
            } else if (!smartphoneAppVue.isOpen) {
                smartphoneAppVue.open();
            }
            smartphoneAppVue.openApp(${appVar}, ${argJson});
        })();
    `);
    return true;
}

function phoneOpenSmartphoneCamera() {
    smartphoneExecute(`
        (function () {
            if (typeof smartphoneAppVue !== 'undefined' && !smartphoneAppVue.isOpen) smartphoneAppVue.open();
        })();
    `);
    try {
        mp.events.call('__client_smartphone_camera');
    } catch (e) {
        mp.events.call('camera.open');
    }
    return true;
}

function phoneOpenLegacyPageFromApp(appId) {
    if (!PHONE_UNAVAILABLE_APPS[appId]) return false;
    notifyUnavailableApp(appId);
    return true;
}

function phonePushProfile() {
    try {
        const data = {
            name: global.localplayer ? String(global.localplayer.name || 'Игрок') : 'Игрок',
            id: global.localplayer ? global.localplayer.remoteId : 0,
            level: global.LVL || 1,
            phone: global.phoneNumber || global.sim || '—',
        };
        if (typeof global.lifeHudPhonePushProfileToBrowser === 'function') {
            global.lifeHudPhonePushProfileToBrowser(data);
        }
    } catch (e) {}
}

function pushLotteryToPhoneBrowser(jackpot, myTickets, price, secondsLeft) {
    const payload = {
        jackpot: Number(jackpot) || 0,
        myTickets: Number(myTickets) || 0,
        price: Number(price) || 1500,
        secondsLeft: Number(secondsLeft) || 0,
    };
    try {
        if (typeof global.lifeHudPhonePushLotteryToBrowser === 'function') {
            global.lifeHudPhonePushLotteryToBrowser(payload);
        }
    } catch (e) {}
}

function getSecondsToNextLotteryDraw() {
    const now = new Date();
    let candidate = now.getHours() % 2 === 0 ? now.getHours() + 2 : now.getHours() + 1;
    if (candidate < 10) candidate = 10;
    if (candidate > 24) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(10, 0, 0, 0);
        return Math.max(0, Math.floor((tomorrow - now) / 1000));
    }
    const target = new Date(now);
    target.setHours(candidate, 0, 0, 0);
    return Math.max(0, Math.floor((target - now) / 1000));
}

function requestPhoneLotteryInfo() {
    try {
        mp.events.callRemote('server.phone.lottery.info');
    } catch (e) {
        pushLotteryToPhoneBrowser(0, 0, 1500, getSecondsToNextLotteryDraw());
    }
}

function toggleHudCompass() {
    try {
        global.HudCompass = !global.HudCompass;
        mp.gui.emmit(`window.hudStore.isCompass (${global.HudCompass})`);
        phoneNotify(2, global.HudCompass ? 'Компас включён' : 'Компас выключен');
    } catch (e) {}
}

function handlePhoneAction(appId, extra) {
    const id = String(appId || '').trim();
    if (!id) return;

    if (id === 'casino') {
        handlePhoneCasino();
        return;
    }

    if (id === 'vito') {
        const dark = Number(extra) === 1;
        try {
            if (typeof global.openVitoMarket === 'function') {
                global.openVitoMarket(dark ? 'darkvito' : '5vito');
                return;
            }
        } catch (e) {}
        phoneNotify(4, dark ? 'DarkVito недоступен' : '5VITO недоступен');
        return;
    }

    if (id === 'stats' || id === 'forbes') {
        openPhoneRpSite('forbes.com');
        return;
    }

    if (id === 'lottery' || id === 'lottery-buy') {
        if (id === 'lottery-buy') {
            phoneNotify(2, 'Лотерейные билеты продаются в магазинах 24/7 ($1 500)');
            return;
        }
        phoneOpenSmartphoneApp('lottery');
        return;
    }

    if (id === 'arena') {
        if (!isPlayerInArenaLobby()) {
            phoneNotify(4, 'Меню арены доступно только на территории арены');
            return;
        }
        phoneCloseShell();
        try {
            if (typeof global.lifeHudForceBoot === 'function') global.lifeHudForceBoot(0);
            mp.events.callRemote('server.mazeBankArena.openMenu');
        } catch (e) {}
        return;
    }

    if (id === 'compass') {
        toggleHudCompass();
        return;
    }

    if (id === 'snake') {
        phoneCloseShell();
        setTimeout(() => {
            if (typeof global.binderFunctions.Snake === 'function') {
                global.binderFunctions.Snake();
            } else {
                phoneNotify(4, 'Змейка недоступна');
            }
        }, 150);
        return;
    }

    if (id === 'browser') {
        /* Same as 5vito: suspend phone via openRpBrowser, don't full-close */
        try {
            if (typeof global.openRpBrowser === 'function') {
                global.openRpBrowser();
                return;
            }
        } catch (e) {}
        phoneNotify(4, 'Браузер недоступен');
        return;
    }

    if (id === 'postop') {
        phoneNotify(2, 'Заказы почты — у начальника службы доставки. Метка на карте.');
        try {
            mp.events.call('createWaypoint', POSTAL_BOSS_GPS.x, POSTAL_BOSS_GPS.y);
            mp.events.call('createWorkBlip', new mp.Vector3(POSTAL_BOSS_GPS.x, POSTAL_BOSS_GPS.y, POSTAL_BOSS_GPS.z), 3, 525);
        } catch (e) {}
        return;
    }

    if (id === 'cargo') {
        phoneNotify(4, 'Работа дальнобойщика отключена');
        return;
    }

    if (id === 'camera') {
        phoneOpenSmartphoneCamera();
        return;
    }

    if (phoneOpenSmartphoneApp(id)) return;
    if (phoneOpenLegacyPageFromApp(id)) return;

    phoneNotify(4, 'Приложение пока недоступно');
}

function handlePhoneCasino(mode) {
    phoneCloseShell();
    const pick = String(mode || '').trim();
    try {
        if (pick === 'wheel') {
            if (typeof global.openCasinoMenu === 'function') {
                global.openCasinoMenu('diamond-casino-luckywheel.com');
            } else {
                mp.events.call('client.casinoMenu.openSite', 'diamond-casino-luckywheel.com');
            }
            return;
        }
        if (pick === 'cases') {
            if (typeof global.openCasinoMenu === 'function') {
                global.openCasinoMenu('diamond-casino-roulette.com');
            } else {
                mp.events.call('client.casinoMenu.openSite', 'diamond-casino-roulette.com');
            }
            return;
        }
        if (typeof global.openCasinoMenu === 'function') {
            global.openCasinoMenu('diamond-casino.com');
        } else {
            mp.events.call('client.casinoMenu.open');
        }
    } catch (e) {}
}

function handlePhoneCef(action, arg1, arg2) {
    const act = String(action || '').trim();
    if (act === 'action') return handlePhoneAction(arg1, arg2);
    if (act === 'casino') return handlePhoneCasino(arg1);
    if (act === 'close') return phoneCloseShell();
    if (act === 'inputFocus') {
        const on = !!(Number(arg1) || arg1 === true || arg1 === 'true' || arg1 === 1);
        try { mp.events.call('client.phone.inputFocus', on); } catch (e) {}
        try { mp.events.call('client.cef.setFocus', on); } catch (e) {}
        return;
    }
    if (act === 'notify') phoneNotify(Number(arg1) || 2, String(arg2 || ''));
    if (act === 'carsLoad') {
        try { mp.events.callRemote('server_phone_load_cars'); } catch (e) {}
        return;
    }
    if (act === 'carMark') {
        try { mp.events.callRemote('server_phone_call_car', String(arg1 || '')); } catch (e) {}
        return;
    }
    if (act === 'newsLoad') {
        try {
            smartphoneRpcLoadNews();
        } catch (e) {}
        return;
    }
    if (act === 'newsSubmit') {
        try {
            smartphoneRpcSubmitNews(String(arg1 || ''));
        } catch (e) {}
        return;
    }
    if (act === 'brawlCreate') {
        try { mp.events.callRemote('server.phone.brawl.create'); } catch (e) {}
        return;
    }
    if (act === 'brawlJoin') {
        try { mp.events.callRemote('server.phone.brawl.join', Number(arg1) || 0); } catch (e) {}
        return;
    }
    if (act === 'brawlLeave') {
        try { mp.events.callRemote('server.phone.brawl.leave'); } catch (e) {}
        return;
    }
    if (act === 'bankLoad') {
        phoneLoadBankBalance();
        return;
    }
    if (act === 'simLoad') {
        try { mp.events.callRemote('server_phone_load_sim'); } catch (e) {}
        return;
    }
    if (act === 'govNewsLoad') {
        phoneLoadGovNews();
        return;
    }
    if (act === 'bankTransfer') {
        phoneBankTransfer(String(arg1 || ''), Number(arg2) || 0);
        return;
    }
    if (act === 'bankPay') {
        phoneBankPay(String(arg1 || ''), Number(arg2) || 0);
        return;
    }
}

async function phoneBankPay(mode, amount) {
    const payMode = String(mode || '').trim().toLowerCase();
    const sum = Math.floor(Number(amount) || 0);
    if (!payMode || sum <= 0) {
        phoneNotify(4, 'Укажите тип и сумму оплаты');
        return;
    }
    try {
        const bal = await new Promise((resolve, reject) => {
            const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
            if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
            global.__smartphoneRpcPending[reqId] = { resolve, reject };
            mp.events.callRemote(
                'server.smartphone.rpc',
                reqId,
                'server_smartphone_bank_pay',
                JSON.stringify([payMode, sum])
            );
            setTimeout(() => {
                if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                    delete global.__smartphoneRpcPending[reqId];
                    reject('timeout');
                }
            }, 15000);
        });
        if (typeof global.lifeHudPhonePushBankBalanceToBrowser === 'function') {
            global.lifeHudPhonePushBankBalanceToBrowser(Number(bal) || 0);
        }
        phoneNotify(2, `Оплата ${sum}$ выполнена`);
    } catch (e) {
        phoneNotify(4, String(e && e.message ? e.message : e) || 'Ошибка оплаты');
    }
}

async function phoneBankTransfer(target, amount) {
    const name = String(target || '').trim();
    const sum = Math.floor(Number(amount) || 0);
    if (!name || sum <= 0) {
        phoneNotify(4, 'Укажите получателя и сумму');
        return;
    }
    try {
        const bal = await new Promise((resolve, reject) => {
            const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
            if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
            global.__smartphoneRpcPending[reqId] = { resolve, reject };
            mp.events.callRemote(
                'server.smartphone.rpc',
                reqId,
                'server_smartphone_bank_transfer',
                JSON.stringify([name, sum])
            );
            setTimeout(() => {
                if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                    delete global.__smartphoneRpcPending[reqId];
                    reject('timeout');
                }
            }, 15000);
        });
        if (typeof global.lifeHudPhonePushBankBalanceToBrowser === 'function') {
            global.lifeHudPhonePushBankBalanceToBrowser(Number(bal) || 0);
        }
        phoneNotify(2, `Перевод ${sum}$ выполнен`);
    } catch (e) {
        phoneNotify(4, String(e && e.message ? e.message : e) || 'Ошибка перевода');
    }
}

async function phoneLoadBankBalance() {
    try {
        const bal = await new Promise((resolve, reject) => {
            const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
            if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
            global.__smartphoneRpcPending[reqId] = { resolve, reject };
            mp.events.callRemote('server.smartphone.rpc', reqId, 'server_smartphone_bank_balance', 'null');
            setTimeout(() => {
                if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                    delete global.__smartphoneRpcPending[reqId];
                    reject('timeout');
                }
            }, 10000);
        });
        if (typeof global.lifeHudPhonePushBankBalanceToBrowser === 'function') {
            global.lifeHudPhonePushBankBalanceToBrowser(Number(bal) || 0);
        }
    } catch (e) {
        try {
            const fallback = Number(global.BankMoney) || 0;
            if (typeof global.lifeHudPhonePushBankBalanceToBrowser === 'function') {
                global.lifeHudPhonePushBankBalanceToBrowser(fallback);
            }
        } catch (e2) {}
    }
}

async function phoneLoadGovNews() {
    try {
        const list = await new Promise((resolve, reject) => {
            const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
            if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
            global.__smartphoneRpcPending[reqId] = { resolve, reject };
            mp.events.callRemote('server.smartphone.rpc', reqId, 'server_govNews_getLast', 'null');
            setTimeout(() => {
                if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                    delete global.__smartphoneRpcPending[reqId];
                    reject('timeout');
                }
            }, 10000);
        });
        const json = JSON.stringify(Array.isArray(list) ? list : [])
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(
                `(function(){try{if(window.phoneApplyGovNews)window.phoneApplyGovNews(JSON.parse('${json}'));}catch(e){}})();`
            );
        }
    } catch (e) {
        phoneNotify(4, 'Не удалось загрузить гос. новости');
    }
}

async function smartphoneRpcLoadNews() {
    try {
        if (typeof global.__smartphoneRpcCall !== 'function') {
            const data = await new Promise((resolve, reject) => {
                const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
                if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
                global.__smartphoneRpcPending[reqId] = { resolve, reject };
                mp.events.callRemote('server.smartphone.rpc', reqId, 'server_weazelNews_getData', 'null');
                setTimeout(() => {
                    if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                        delete global.__smartphoneRpcPending[reqId];
                        reject('timeout');
                    }
                }, 10000);
            });
            pushNewsToPhone(data);
            return;
        }
    } catch (e) {
        phoneNotify(4, 'Не удалось загрузить Weazel News');
    }
}

async function smartphoneRpcSubmitNews(text) {
    try {
        const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
        if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
        await new Promise((resolve, reject) => {
            global.__smartphoneRpcPending[reqId] = { resolve, reject };
            mp.events.callRemote('server.smartphone.rpc', reqId, 'server_news_ad_new', JSON.stringify([text]));
            setTimeout(() => {
                if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                    delete global.__smartphoneRpcPending[reqId];
                    reject('timeout');
                }
            }, 10000);
        });
        phoneNotify(2, 'Объявление отправлено');
        smartphoneRpcLoadNews();
    } catch (e) {
        phoneNotify(4, String(e && e.message ? e.message : e) || 'Ошибка отправки');
    }
}

function pushNewsToPhone(data) {
    try {
        const json = JSON.stringify(data || { list: [], price: 25 });
        const escaped = String(json)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(
                `(function(){try{var d=JSON.parse('${escaped}');if(window.phoneApplyNewsData)window.phoneApplyNewsData(d);}catch(e){}})();`
            );
        }
    } catch (e) {}
}

function pushBrawlToPhone(json) {
    try {
        const escaped = String(json == null ? '{}' : json)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(
                `(function(){try{var d=JSON.parse('${escaped}');if(window.phoneApplyBrawl)window.phoneApplyBrawl(d);}catch(e){}})();`
            );
        }
    } catch (e) {}
}

function registerPhoneBridgeEvents() {
    // gm.events.add already wraps mp._events.add — registering raw mp.events too
    // fired every CEF action twice (two brawl channels, double casino calls...).
    gm.events.add('client.lifehud.phone.cef', handlePhoneCef);
    gm.events.add('client.lifehud.phone.action', handlePhoneAction);
    gm.events.add('client.lifehud.phone.casino', handlePhoneCasino);
    gm.events.add('phoneCefBridge', handlePhoneCef);
    gm.events.add('lifehudPhoneBridge', handlePhoneCef);
}

registerPhoneBridgeEvents();

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('lifehud.phone.cef', (...args) => {
        let action = args[0];
        let arg1 = args[1];
        let arg2 = args[2];
        if (args.length === 1 && Array.isArray(args[0])) {
            [action, arg1, arg2] = args[0];
        }
        handlePhoneCef(action, arg1, arg2);
        return 'ok';
    });
}

gm.events.add('client.phone.onOpen', () => {
    phonePushProfile();
    requestPhoneLotteryInfo();
    /* Push real bank balance to phone CEF on open */
    try {
        var bal = Number(global.BankMoney != null ? global.BankMoney : (global.localplayer && global.localplayer.getVariable ? global.localplayer.getVariable('BankMoney') : 0)) || 0;
        if (typeof global.lifeHudPhonePushBankBalanceToBrowser === 'function') {
            global.lifeHudPhonePushBankBalanceToBrowser(bal);
        }
    } catch (e) {}
});

/* Real-time bank balance updates → phone CEF */
gm.events.add('client.charStore.BankMoney', (value) => {
    try {
        var bal = Number(value) || 0;
        if (typeof global.lifeHudPhonePushBankBalanceToBrowser === 'function') {
            global.lifeHudPhonePushBankBalanceToBrowser(bal);
        }
    } catch (e) {}
});

gm.events.add('client.phone.brawl.sync', (json) => {
    pushBrawlToPhone(json);
});
gm.events.add('client.phone.brawl.error', (text) => {
    phoneNotify(4, String(text || 'Ошибка канала'));
    try {
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(
                `(function(){try{if(window.phoneBrawlError)window.phoneBrawlError(${JSON.stringify(String(text || ''))});}catch(e){}})();`
            );
        }
    } catch (e) {}
});
gm.events.add('client.phone.brawl.left', () => {
    try {
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(
                `(function(){try{if(window.phoneBrawlLeft)window.phoneBrawlLeft();}catch(e){}})();`
            );
        }
    } catch (e) {}
});

gm.events.add('client.phone.lottery.info', (jackpot, myTickets, price) => {
    pushLotteryToPhoneBrowser(jackpot, myTickets, price, getSecondsToNextLotteryDraw());
});

global.lifeHudPhoneIsInArenaLobby = isPlayerInArenaLobby;
global.lifeHudPhoneRequestLotteryInfo = requestPhoneLotteryInfo;
global.lifeHudPhoneHandleAction = handlePhoneAction;
global.lifeHudPhoneOpenSmartphoneApp = phoneOpenSmartphoneApp;
