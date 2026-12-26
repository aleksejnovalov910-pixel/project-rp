const CASINO_MENU_URL = 'package://interface/lifehud/CasinoMenu/index.html';

let casinoMenuBrowser = null;
let casinoMenuOpen = false;
let casinoMenuFromPlayerMenu = false;
let casinoRouletteCache = null;
let casinoReqId = 0;
let casinoFetchPromise = null;
let rouletteInjectDone = false;
let wheelInjectDone = false;
const CASINO_REQUEST_TIMEOUT = 15000;
const CASINO_SPIN_TIMEOUT = 60000;
const casinoPending = new Map();
const casinoCefPending = new Map();

const CASINO_SITE_MAP = {
    'diamond-casino.com': 'index.html',
    'diamond-casino-roulette.com': 'roulette.html',
    'diamond-casino-luckywheel.com': 'luckywheel.html',
};

const DONATE_COLOR_MAP = {
    blue: 'blue',
    yellow: 'orange',
    pink: 'purple',
    red: 'red',
};

function resolveCasinoPage(site) {
    const key = String(site || '').trim();
    if (key && CASINO_SITE_MAP[key]) {
        return CASINO_SITE_MAP[key];
    }
    return 'index.html';
}

function normalizeCasinoImage(image) {
    const value = String(image || 'money').trim();
    if (!value) return 'money.png';
    return value.includes('.') ? value : `${value}.png`;
}

function getPlayerMenuBalances() {
    const data = global._playerMenuAccountData || {};
    const donate =
        Number(data.donatePoint) ||
        Number(data.redbucks) ||
        Number(data.RedBucks) ||
        Number(global.donatePoints) ||
        0;
    const bp =
        Number(data.bp) ||
        Number(data.BonusPoints) ||
        Number(data.bonusPoints) ||
        0;
    return {
        donate,
        bp,
        special: Number(data.special) || 0,
    };
}

function mapDonateCasesToCasino(rawCases) {
    if (!Array.isArray(rawCases)) return [];
    return rawCases
        .filter((row) => row && Number(row.price) > 0)
        .map((row) => ({
            id: row.index,
            name: row.name,
            desc: row.desc || '',
            image: normalizeCasinoImage(row.image),
            donatePrice: Number(row.price) || 0,
            bpPrice: Math.max(1, Math.floor((Number(row.price) || 0) / 10)),
            donateCount: 8,
            moneyCount: 8,
            prizeList: (row.items || []).map((item) => ({
                name: item.title,
                image: normalizeCasinoImage(item.image),
                imageClass: DONATE_COLOR_MAP[item.color] || 'blue',
            weight: Number(item.percent) || 1,
            })),
            specialName: null,
            specialPrice: 0,
        }))
        .filter((row) => row.prizeList.length > 0);
}

function getDonateFallbackRouletteData() {
    try {
        if (typeof global.getDonateRouletteSnapshot !== 'function') return null;
        const snapshot = global.getDonateRouletteSnapshot();
        const cases = mapDonateCasesToCasino(snapshot && snapshot.cases);
        if (!cases.length) return null;
        const balances = getPlayerMenuBalances();
        return {
            roulette: cases,
            donate: balances.donate,
            bp: balances.bp,
            special: balances.special,
        };
    } catch (e) {
        return null;
    }
}

function destroyCasinoMenuBrowser() {
    if (casinoMenuBrowser && mp.browsers.exists(casinoMenuBrowser)) {
        try {
            casinoMenuBrowser.active = false;
            casinoMenuBrowser.destroy();
        } catch (e) {}
    }
    casinoMenuBrowser = null;
}

function ensureCasinoBrowserInput(browser) {
    if (!browser || !mp.browsers.exists(browser)) return;
    try {
        browser.markAsChat = false;
        if (typeof browser.mouseInputEnabled !== 'undefined') {
            browser.mouseInputEnabled = true;
        }
        if (typeof browser.inputEnabled !== 'undefined') {
            browser.inputEnabled = true;
        }
    } catch (e) {}
}

function initCasinoBrowserBridge(browser) {
    // rage-rpc сам регистрирует браузер через событие browserCreated.
    // Ручная подмена window.name/__rpc:id ломала маршрутизацию ответа, поэтому ничего не делаем.
}

function setLifeHudOverlayVisible(visible) {
    try {
        if (typeof global.setMainCefOverlayActive === 'function') {
            global.setMainCefOverlayActive(visible);
        }
    } catch (e) {}
    try {
        mp.gui.emmit(`window.syncLifeHudVisibility && window.syncLifeHudVisibility(${visible ? 'true' : 'false'})`);
    } catch (e) {}
}

function scheduleCasinoBrowserWake(browser) {
    [0, 50, 150, 400, 800].forEach((ms) => {
        setTimeout(() => {
            if (!casinoMenuOpen || !browser || !mp.browsers.exists(browser)) return;
            try {
                browser.active = true;
                ensureCasinoBrowserInput(browser);
                initCasinoBrowserBridge(browser);
            } catch (e) {}
        }, ms);
    });
}

function ensureCasinoMenuBrowser(startPage, recreate) {
    const page = startPage || 'index.html';
    const url = `package://interface/lifehud/CasinoMenu/${page}`;

    if (recreate || casinoMenuBrowser === null || !mp.browsers.exists(casinoMenuBrowser)) {
        destroyCasinoMenuBrowser();
        casinoMenuBrowser = mp.browsers.new(url);
        ensureCasinoBrowserInput(casinoMenuBrowser);
        initCasinoBrowserBridge(casinoMenuBrowser);
        return casinoMenuBrowser;
    }

    if (startPage) {
        try {
            casinoMenuBrowser.url = url;
        } catch (e) {}
    }
    ensureCasinoBrowserInput(casinoMenuBrowser);
    initCasinoBrowserBridge(casinoMenuBrowser);
    return casinoMenuBrowser;
}

function getCasinoBrowserPage() {
    if (!casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) return '';
    try {
        const url = String(casinoMenuBrowser.url || '');
        if (url.includes('luckywheel')) return 'luckywheel.html';
        if (url.includes('roulette')) return 'roulette.html';
    } catch (e) {}
    return '';
}

function navigateCasinoSite(site) {
    const page = resolveCasinoPage(site);
    if (!casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) {
        ensureCasinoMenuBrowser(page);
        return;
    }
    try {
        casinoMenuBrowser.url = `package://interface/lifehud/CasinoMenu/${page}`;
    } catch (e) {}
}

// Временная диагностика сайт-колеса: метим reqId и логируем ответы в client_tc.
const casinoDbgReqIds = new Set();
function casinoDbgTrace(callback, msg) {
    try { mp.events.callRemote('client_trycatch', 'casinoDbg', callback, String(msg)); } catch (e) {}
}

function handleCasinoServerResponse(json) {
    try {
        const data = typeof json === 'string' ? JSON.parse(json) : json;
        const reqId = Number(data.reqId);
        if (casinoDbgReqIds.has(reqId)) {
            casinoDbgReqIds.delete(reqId);
            casinoDbgTrace('siteResp', `reqId=${reqId} pending=${casinoPending.has(reqId)} err=${data && data.error ? data.error : 'null'}`);
        }
        const pending = casinoPending.get(reqId);
        if (!pending) return;
        casinoPending.delete(reqId);

        if (data.error) {
            const payload = data.data;
            const hasRouletteCases = Array.isArray(payload)
                && Array.isArray(payload[0])
                && payload[0].length > 0;
            if (!hasRouletteCases) {
                pending.reject(String(data.error));
                return;
            }
        }

        pending.resolve(data.data);
    } catch (e) {}
}

function getCasinoServerTimeout(eventName) {
    return String(eventName) === 'server_gRoulette_spin' ? CASINO_SPIN_TIMEOUT : CASINO_REQUEST_TIMEOUT;
}

function callCasinoServerAsync(eventName, args, timeoutMs) {
    const timeout = timeoutMs || getCasinoServerTimeout(eventName);
    return new Promise((resolve, reject) => {
        const reqId = ++casinoReqId;
        if (String(eventName).indexOf('server_casino_site_') === 0) {
            casinoDbgReqIds.add(reqId);
            casinoDbgTrace('siteReq', `${eventName} reqId=${reqId} timeout=${timeout}`);
        }
        const timer = setTimeout(() => {
            if (!casinoPending.has(reqId)) return;
            casinoPending.delete(reqId);
            if (casinoDbgReqIds.has(reqId)) {
                casinoDbgReqIds.delete(reqId);
                casinoDbgTrace('siteTimeout', `reqId=${reqId}`);
            }
            reject('Таймаут запроса');
        }, timeout);

        casinoPending.set(reqId, {
            resolve: (data) => {
                clearTimeout(timer);
                resolve(data);
            },
            reject: (err) => {
                clearTimeout(timer);
                reject(err);
            },
        });

        try {
            const payload = JSON.stringify(args == null ? [] : args);
            mp.events.callRemote('server.casinoMenu.request', reqId, String(eventName || ''), payload);
        } catch (e) {
            clearTimeout(timer);
            casinoPending.delete(reqId);
            reject(String(e));
        }
    });
}

function mapRouletteCases(raw) {
    if (!raw || !Array.isArray(raw[0])) return [];
    return raw[0].map((row) => ({
        id: row[0],
        name: row[1],
        desc: row[2],
        image: row[3],
        donatePrice: row[4],
        bpPrice: row[5],
        donateCount: row[6],
        moneyCount: row[7],
        prizeList: (row[8] || []).map((p) => ({
            name: p[0],
            image: p[1],
            imageClass: p[2],
            weight: Number(p[3]) || 1,
        })),
        specialName: row[9],
        specialPrice: row[10],
    }));
}

function buildRoulettePayload(raw) {
    const cases = mapRouletteCases(raw);
    if (!cases.length) return null;
    return {
        roulette: cases,
        donate: raw[1],
        bp: raw[2],
        special: raw[3],
    };
}

function refreshCasinoRouletteFromServer() {
    callCasinoServerAsync('server_gRoulette_getData', [])
        .then((raw) => {
            const payload = buildRoulettePayload(raw);
            if (!payload || !casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) return;
            casinoRouletteCache = payload.roulette;
            injectCasinoRouletteData(casinoMenuBrowser, payload);
        })
        .catch(() => {});
}

async function fetchCasinoRouletteData(forceReload) {
    if (forceReload) {
        casinoRouletteCache = null;
        casinoFetchPromise = null;
    }

    if (casinoRouletteCache !== null) {
        const balances = getPlayerMenuBalances();
        try {
            const money = await callCasinoServerAsync('server_gRoulette_getMoney', []);
            return {
                roulette: casinoRouletteCache,
                donate: money[0],
                bp: money[1],
                special: money[2],
            };
        } catch (e) {
            return {
                roulette: casinoRouletteCache,
                donate: balances.donate,
                bp: balances.bp,
                special: balances.special,
            };
        }
    }

    if (casinoFetchPromise) return casinoFetchPromise;

    casinoFetchPromise = (async () => {
        try {
            const raw = await callCasinoServerAsync('server_gRoulette_getData', []);
            const payload = buildRoulettePayload(raw);
            if (payload) {
                casinoRouletteCache = payload.roulette;
                return payload;
            }
        } catch (e) {
            mp.console.logError(`[casinoMenu] server data: ${e}`);
        }

        const fallback = await waitForDonateRouletteSnapshot(2500);
        if (fallback) {
            casinoRouletteCache = fallback.roulette;
            return fallback;
        }

        throw 'Кейсы не загружены';
    })();

    try {
        return await casinoFetchPromise;
    } finally {
        casinoFetchPromise = null;
    }
}

async function fetchCasinoWheelData() {
    return callCasinoServerAsync('server_casino_site_get', []);
}

global.fetchCasinoWheelData = fetchCasinoWheelData;

function pushLuckyWheelStateToHud(waitSec) {
    const sec = Math.max(0, Math.floor(Number(waitSec) || 0));
    try {
        mp.gui.emmit(`try { if (typeof mainHud !== 'undefined' && typeof mainHud.setLuckyWheelState === 'function') mainHud.setLuckyWheelState(${sec}); } catch(e) {}`);
    } catch (e) {}
}

async function refreshLuckyWheelHud() {
    if (!global.loggedin) return;
    try {
        const data = await fetchCasinoWheelData();
        if (Array.isArray(data) && data.length >= 2) {
            const waitSec = Math.max(0, Number(data[1]) || 0);
            pushLuckyWheelStateToHud(waitSec);
        }
    } catch (e) {
        setTimeout(() => { if (global.loggedin) refreshLuckyWheelHud(); }, 5000);
    }
}
global.refreshLuckyWheelHud = refreshLuckyWheelHud;

function scheduleLuckyWheelHudRefresh(delayMs = 0) {
    setTimeout(() => {
        if (typeof global.refreshLuckyWheelHud === 'function') {
            global.refreshLuckyWheelHud();
        }
    }, delayMs);
}

function resetLuckyWheelHud() {
    try {
        mp.gui.emmit(`try{if(typeof mainHud!=='undefined'){mainHud.luckyWheelKnown=false;mainHud.luckyWheelWaitSec=0;if(mainHud.luckyWheelInterval){clearInterval(mainHud.luckyWheelInterval);mainHud.luckyWheelInterval=null;}}}catch(e){}`);
    } catch (e) {}
}
global.resetLuckyWheelHud = resetLuckyWheelHud;

function resetCasinoWheelClientState() {
    wheelInjectDone = false;
    rouletteInjectDone = false;
    if (casinoMenuOpen) {
        try {
            closeCasinoMenu();
        } catch (e) {}
    }
}

// Сброс при выборе другого персонажа
gm.events.add('client:OnSelectCharacterv2', (...args) => {
    resetLuckyWheelHud();
    resetCasinoWheelClientState();
});
gm.events.add('client.auth', (...args) => {
    resetLuckyWheelHud();
    resetCasinoWheelClientState();
});
gm.events.add('client.inventory.stats', () => {
    scheduleLuckyWheelHudRefresh(500);
});

const luckyWheelHudInitTimer = setInterval(() => {
    if (!global.loggedin) return;
    clearInterval(luckyWheelHudInitTimer);
    scheduleLuckyWheelHudRefresh(0);
}, 1000);

setInterval(() => {
    refreshLuckyWheelHud();
}, 5 * 60 * 1000);

mp.events.add('client.casinoMenu.wheelHudRefresh', (sec) => {
    pushLuckyWheelStateToHud(sec);
    scheduleLuckyWheelHudRefresh(1500);
});

gm.events.add('client.lifeHud.ready', () => scheduleLuckyWheelHudRefresh(0));
gm.events.add('client.lifeHud.revealed', () => scheduleLuckyWheelHudRefresh(100));
mp.events.add('client.lifeHud.ready', () => scheduleLuckyWheelHudRefresh(0));
mp.events.add('client.lifeHud.revealed', () => scheduleLuckyWheelHudRefresh(100));

const CASINO_INJECT_CHUNK = 12000;

function utf8ToBase64(str) {
    try {
        if (typeof Buffer !== 'undefined') {
            return Buffer.from(String(str), 'utf8').toString('base64');
        }
    } catch (e) {}
    try {
        return btoa(unescape(encodeURIComponent(String(str))));
    } catch (e) {
        return '';
    }
}

function escapeJsonForExecute(str) {
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function buildCasinoApplyScript(applyFn, jsonVar) {
    return '(function(){' +
        'var tries=0;' +
        'var timer=setInterval(function(){' +
        'tries++;' +
        'try{' +
        `var d=JSON.parse(${jsonVar});` +
        `if(typeof ${applyFn}==='function'&&${applyFn}(d)){clearInterval(timer);return;}` +
        'if(typeof vueApp!=="undefined"&&d){' +
        'if(Array.isArray(d.roulette)&&d.roulette.length){' +
        'vueApp.roulette=d.roulette;vueApp.donate=Number(d.donate)||0;vueApp.bp=Number(d.bp)||0;vueApp.special=Number(d.special)||0;vueApp.load=true;clearInterval(timer);return;}' +
        'if(Array.isArray(d)&&d.length>=4){' +
        'vueApp.spinTime=Number(d[1])||0;vueApp.spin=vueApp.spinTime>0;vueApp.spinVip=!!d[2];vueApp.spinTimeVip=Number(d[3])||0;vueApp.spinVipReason=d[4]?String(d[4]):"";vueApp.load=true;clearInterval(timer);return;}' +
        '}' +
        '}catch(e){}' +
        'if(tries>=100)clearInterval(timer);' +
        '},100);' +
        '})();';
}

function injectCasinoJson(browser, applyFn, data) {
    if (!browser || !mp.browsers.exists(browser) || !data) return false;
    try {
        const json = JSON.stringify(data);
        if (json.length <= CASINO_INJECT_CHUNK) {
            browser.execute(buildCasinoApplyScript(applyFn, `'${escapeJsonForExecute(json)}'`));
            return true;
        }

        const chunkId = Date.now();
        browser.execute(`window.__casinoInjectChunks=window.__casinoInjectChunks||{};window.__casinoInjectChunks[${chunkId}]='';`);
        for (let i = 0; i < json.length; i += CASINO_INJECT_CHUNK) {
            const part = escapeJsonForExecute(json.slice(i, i + CASINO_INJECT_CHUNK));
            browser.execute(`window.__casinoInjectChunks[${chunkId}]+='${part}';`);
        }
        browser.execute(buildCasinoApplyScript(applyFn, `window.__casinoInjectChunks[${chunkId}]`));
        return true;
    } catch (e) {
        mp.console.logError(`[casinoMenu] inject failed: ${e}`);
        return false;
    }
}

function injectCasinoRouletteData(browser, data) {
    return injectCasinoJson(browser, 'applyCasinoRouletteData', data);
}

function injectCasinoWheelData(browser, data) {
    return injectCasinoJson(browser, 'applyCasinoWheelData', data);
}

function resolveCasinoCefRequest(reqId, data, error) {
    if (!casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) return;
    const pending = casinoCefPending.get(reqId);
    if (pending) {
        clearTimeout(pending.timer);
        casinoCefPending.delete(reqId);
    }

    try {
        // Always base64: RAGE CEF mangling of Cyrillic/' in JSON.stringify(execute)
        // left spins charged with no reel/modal. B64 is ASCII-safe.
        const payload = { reqId, data, error: error || null };
        const b64 = utf8ToBase64(JSON.stringify(payload));
        if (!b64) {
            casinoMenuBrowser.execute(
                `(function(){try{if(typeof __casinoResolveRequest==='function')__casinoResolveRequest({reqId:${Number(reqId)},data:null,error:'encode fail'});}catch(e){}})();`
            );
            return;
        }
        if (b64.length <= CASINO_INJECT_CHUNK) {
            casinoMenuBrowser.execute(
                `(function(){try{if(typeof __casinoResolveRequestB64==='function')__casinoResolveRequestB64(${Number(reqId)},'${b64}',null);else if(typeof __casinoResolveRequest==='function')__casinoResolveRequest(JSON.parse(decodeURIComponent(escape(atob('${b64}')))));}catch(e){}})();`
            );
            return;
        }
        const chunkId = Date.now() + Math.floor(Math.random() * 1000);
        const expected = b64.length;
        casinoMenuBrowser.execute(`window.__casinoRespB64=${chunkId};window.__casinoRespB64Chunks=window.__casinoRespB64Chunks||{};window.__casinoRespB64Chunks[${chunkId}]='';`);
        for (let i = 0; i < b64.length; i += CASINO_INJECT_CHUNK) {
            casinoMenuBrowser.execute(`window.__casinoRespB64Chunks[${chunkId}]+='${b64.slice(i, i + CASINO_INJECT_CHUNK)}';`);
        }
        casinoMenuBrowser.execute(
            `(function(){try{var s=window.__casinoRespB64Chunks[${chunkId}];if(!s||s.length!==${expected})return;delete window.__casinoRespB64Chunks[${chunkId}];if(typeof __casinoResolveRequestB64==='function')__casinoResolveRequestB64(${Number(reqId)},s,null);else if(typeof __casinoResolveRequest==='function')__casinoResolveRequest(JSON.parse(decodeURIComponent(escape(atob(s)))));}catch(e){}})();`
        );
    } catch (e) {
        mp.console.logError(`[casinoMenu] resolveCef: ${e}`);
    }
}

async function handleCasinoCefRequest(reqId, eventName, argsJson) {
    let args = [];
    try {
        args = argsJson ? JSON.parse(argsJson) : [];
        if (!Array.isArray(args)) args = [args];
    } catch (e) {
        args = [];
    }

    const event = String(eventName || '');

    try {
        if (event === '__client_casinoRoulette_data') {
            const result = await fetchCasinoRouletteData(false);
            resolveCasinoCefRequest(reqId, result, null);
            return;
        }

        if (event === '__client_casinoWheel_data') {
            const result = await fetchCasinoWheelData();
            resolveCasinoCefRequest(reqId, result, null);
            return;
        }

        const result = await callCasinoServerAsync(event, args);
        resolveCasinoCefRequest(reqId, result, null);
    } catch (e) {
        resolveCasinoCefRequest(reqId, null, String(e));
    }
}

function scheduleCasinoRouletteInject(browser, forceReload) {
    if (forceReload) rouletteInjectDone = false;
    if (rouletteInjectDone) return;

    const push = async () => {
        try {
            const data = await fetchCasinoRouletteData(forceReload);
            if (data && injectCasinoRouletteData(browser, data)) {
                rouletteInjectDone = true;
            }
        } catch (e) {
            mp.console.logError(`[casinoMenu] inject: ${e}`);
        }
    };

    [0, 400, 900, 1600, 2600, 4000].forEach((ms) => {
        setTimeout(() => {
            if (rouletteInjectDone) return;
            push();
        }, ms);
    });
}

function scheduleCasinoWheelInject(browser, forceReload) {
    if (forceReload) wheelInjectDone = false;
    if (wheelInjectDone) return;

    const push = async () => {
        try {
            const data = await fetchCasinoWheelData();
            if (!data) return;
            if (injectCasinoWheelData(browser, data)) {
                wheelInjectDone = true;
                const waitSec = Math.max(0, Number(Array.isArray(data) ? data[1] : data && data[1]) || 0);
                pushLuckyWheelStateToHud(waitSec);
            }
        } catch (e) {
            // Don't stamp [0] cooldown / mark done — retry below must still run
            mp.console.logError(`[casinoMenu] wheel inject: ${e}`);
        }
    };

    [0, 50, 150, 300, 800, 1600, 3000].forEach((ms) => {
        setTimeout(() => {
            if (wheelInjectDone) return;
            push();
        }, ms);
    });
}

function scheduleCasinoPageLoad(browser, page, forceReload) {
    if (page === 'roulette.html') {
        scheduleCasinoRouletteInject(browser, forceReload);
    } else if (page === 'luckywheel.html') {
        scheduleCasinoWheelInject(browser, forceReload);
    }
}

function registerCasinoMenuRpc() {
    if (!global.rpc || typeof global.rpc.register !== 'function') return false;
    if (global.__lifeHudCasinoMenuRpcRegistered) return true;

    global.rpc.register('lifehud.casinoMenu.server', async (eventName, args) => {
        // Never reject — RAGE shows Client-side Script Error on rejected rpc promises.
        // Cooldown / business errors must return {error,errorText} for CEF catch.
        try {
            let event = eventName;
            let payload = args;
            if (Array.isArray(eventName) && typeof eventName[0] === 'string') {
                event = eventName[0];
                payload = eventName.length > 1 ? eventName[1] : args;
            }
            return await callCasinoServerAsync(event, payload);
        } catch (e) {
            return { error: true, errorText: String(e && e.message ? e.message : e) };
        }
    });

    global.rpc.register('__client_casinoRoulette_data', async () => {
        try {
            return await fetchCasinoRouletteData(false);
        } catch (e) {
            mp.console.logError(`[casinoMenu] roulette data: ${e}`);
            return { roulette: [], donate: 0, bp: 0, special: 0, error: String(e) };
        }
    });

    global.rpc.register('__client_casinoWheel_data', async () => {
        try {
            return await fetchCasinoWheelData();
        } catch (e) {
            mp.console.logError(`[casinoMenu] wheel data: ${e}`);
            return [false, 0, false, 0];
        }
    });

    global.__lifeHudCasinoMenuRpcRegistered = true;
    return true;
}

global.callCasinoServerAsync = callCasinoServerAsync;

function closePlayerMenuForCasino() {
    try {
        if (typeof global.closePlayerMenuForCasino === 'function') {
            global.closePlayerMenuForCasino();
        }
    } catch (e) {}
}

function ensureDonateRouletteLoaded() {
    try {
        mp.events.callRemote('server.donate.load');
    } catch (e) {}
}

async function waitForDonateRouletteSnapshot(timeoutMs) {
    const limit = timeoutMs || 2500;
    const started = Date.now();
    while (Date.now() - started < limit) {
        const snapshot = getDonateFallbackRouletteData();
        if (snapshot && snapshot.roulette && snapshot.roulette.length) {
            return snapshot;
        }
        await new Promise((resolve) => setTimeout(resolve, 120));
    }
    return getDonateFallbackRouletteData();
}

function openCasinoMenu(site) {
    try {
        if (!global.loggedin) return;

        const startPage = site ? resolveCasinoPage(site) : 'index.html';

        if (casinoMenuOpen) {
            closePlayerMenuForCasino();
            setLifeHudOverlayVisible(false);
            if (site) {
                const page = resolveCasinoPage(site);
                const browser = ensureCasinoMenuBrowser(page, true);
                browser.active = true;
                ensureCasinoBrowserInput(browser);
                scheduleCasinoBrowserWake(browser);
                scheduleCasinoPageLoad(browser, page, true);
            }
            mp.gui.cursor.show(true, true);
            mp.gui.cursor.visible = true;
            return;
        }

        const fromPlayerMenu = !!(global.isPlayerMenuOpen);
        closePlayerMenuForCasino();

        ensureDonateRouletteLoaded();
        registerCasinoMenuRpc();
        rouletteInjectDone = false;
        wheelInjectDone = false;
        casinoMenuOpen = true;
        casinoMenuFromPlayerMenu = fromPlayerMenu;

        global.menuOpen();
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;

        setLifeHudOverlayVisible(false);
        try {
            mp.events.call('showHUD', false);
        } catch (e) {}

        const browser = ensureCasinoMenuBrowser(startPage, true);
        browser.active = true;
        ensureCasinoBrowserInput(browser);
        scheduleCasinoBrowserWake(browser);

        scheduleCasinoPageLoad(browser, startPage, true);
    } catch (e) {
        mp.console.logError(`[casinoMenu] open: ${e}`);
        casinoMenuOpen = false;
        casinoMenuFromPlayerMenu = false;
    }
}

function closeCasinoMenu() {
    if (!casinoMenuOpen) return;
    const keepPlayerMenu = casinoMenuFromPlayerMenu;
    casinoMenuOpen = false;
    casinoMenuFromPlayerMenu = false;
    rouletteInjectDone = false;
    wheelInjectDone = false;

    if (casinoMenuBrowser && mp.browsers.exists(casinoMenuBrowser)) {
        try {
            casinoMenuBrowser.execute(
                `(function(){try{if(typeof __casinoDeferPendingPrizeModal==='function')__casinoDeferPendingPrizeModal();}catch(e){}})();`
            );
        } catch (e) {}
    }

    destroyCasinoMenuBrowser();

    setLifeHudOverlayVisible(true);
    try {
        mp.events.call('showHUD', true);
    } catch (e) {}

    setTimeout(() => { refreshLuckyWheelHud(); }, 1500);

    if (keepPlayerMenu) {
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;
    } else {
        global.menuClose();
        mp.gui.cursor.visible = false;
    }
}

global.openCasinoMenu = openCasinoMenu;
global.closeCasinoMenu = closeCasinoMenu;
global.isCasinoMenuOpen = () => casinoMenuOpen;

function onCasinoMenuOpen(site) {
    openCasinoMenu(site);
}

function onCasinoMenuPullData() {
    if (!casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) return;
    scheduleCasinoPageLoad(casinoMenuBrowser, getCasinoBrowserPage(), false);
}

function onCasinoCefRequest(reqId, eventName, argsJson) {
    const id = Number(reqId);
    if (!id) return;
    if (casinoCefPending.has(id)) return;

    const timeout = getCasinoServerTimeout(eventName);
    const timer = setTimeout(() => {
        if (!casinoCefPending.has(id)) return;
        casinoCefPending.delete(id);
        resolveCasinoCefRequest(id, null, 'Таймаут запроса');
    }, timeout);

    casinoCefPending.set(id, { timer });
    handleCasinoCefRequest(id, eventName, argsJson);
}

function showCasinoWheelSideNotify(text, isError = false) {
    const message = String(text || '').trim();
    if (!message) return;
    try {
        mp.events.call('notify', isError ? 2 : 1, 9, message, 5000);
    } catch (e) {
        try {
            mp.game.graphics.notify(message);
        } catch (err) {}
    }
}

gm.events.add('client.casinoMenu.open', onCasinoMenuOpen);
gm.events.add('client.casinoMenu.openSite', (site) => onCasinoMenuOpen(site || 'diamond-casino.com'));
mp.events.add('client.casinoMenu.open', onCasinoMenuOpen);
mp.events.add('client.casinoMenu.openSite', (site) => onCasinoMenuOpen(site || 'diamond-casino.com'));

gm.events.add('client.casinoMenu.close', () => closeCasinoMenu());

gm.events.add('client.casinoMenu.openShop', () => {
    closeCasinoMenu();
    try {
        if (typeof global.openPlayerMenuForced === 'function') {
            global.openPlayerMenuForced(4);
        }
    } catch (e) {}
});

mp.events.add('__client_menu_playerMenu_endDonate', () => {
    closeCasinoMenu();
    try {
        if (typeof global.openPlayerMenuForced === 'function') {
            global.openPlayerMenuForced(4);
        }
    } catch (e) {}
});

gm.events.add('client.casinoMenu.response', handleCasinoServerResponse);
mp.events.add('client.casinoMenu.response', handleCasinoServerResponse);

mp.events.add('__client_menu_browserOpenSite', (site) => {
    const s = String(site || '');
    // Donate / external checkout must stay in RP browser, not casino/phone shell.
    if (/^https?:\/\//i.test(s) || /\/donate(?:[?#]|$)/i.test(s)) return;
    openCasinoMenu(s || 'diamond-casino.com');
});

gm.events.add('__client_menu_browserOpenSite', (site) => {
    const s = String(site || '');
    if (/^https?:\/\//i.test(s) || /\/donate(?:[?#]|$)/i.test(s)) return;
    openCasinoMenu(s || 'diamond-casino.com');
});

mp.keys.bind(0x1b, false, () => {
    if (casinoMenuOpen) closeCasinoMenu();
});

mp.events.add('client.casinoMenu.pullData', onCasinoMenuPullData);
gm.events.add('client.casinoMenu.pullData', onCasinoMenuPullData);

mp.events.add('client.casinoMenu.cefRequest', onCasinoCefRequest);
gm.events.add('client.casinoMenu.cefRequest', onCasinoCefRequest);
mp.events.add('casinoMenuReq', onCasinoCefRequest);
gm.events.add('casinoMenuReq', onCasinoCefRequest);
mp.events.add('client.casinoMenu.wheelNotify', (text) => showCasinoWheelSideNotify(text, false));
gm.events.add('client.casinoMenu.wheelNotify', (text) => showCasinoWheelSideNotify(text, false));
mp.events.add('client.casinoMenu.wheelNotifyError', (text) => showCasinoWheelSideNotify(text, true));
gm.events.add('client.casinoMenu.wheelNotifyError', (text) => showCasinoWheelSideNotify(text, true));

gm.events.add('render', () => {
    if (!casinoMenuOpen || !casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) return;
    try {
        if (!casinoMenuBrowser.active) casinoMenuBrowser.active = true;
        ensureCasinoBrowserInput(casinoMenuBrowser);
    } catch (e) {}
});

function onDonateInitForCasino() {
    setTimeout(() => {
        if (!casinoMenuOpen || !casinoMenuBrowser || !mp.browsers.exists(casinoMenuBrowser)) return;
        if (casinoRouletteCache || rouletteInjectDone) return;
        scheduleCasinoPageLoad(casinoMenuBrowser, getCasinoBrowserPage(), false);
    }, 0);
}

gm.events.add('client.donate.init', onDonateInitForCasino);
mp.events.add('client.donate.init', onDonateInitForCasino);

registerCasinoMenuRpc();
