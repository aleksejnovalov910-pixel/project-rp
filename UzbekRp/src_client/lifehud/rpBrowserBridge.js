const RP_BROWSER_REQUEST_TIMEOUT = 30000;
let rpBrowserReqId = 0;
const rpBrowserPending = new Map();

const RP_BROWSER_SERVER_EVENTS = new Set([
    'server_forbes_get',
    'server_arrest_get',
    'server_arrest_delete',
    'server_faction_sendGovNews',
    'server_5vito_getLast',
    'server_5vito_get',
    'server_5vito_getSearch',
    'server_5vito_sellList',
    'server_5vito_myAd',
    'server_5vito_createAd',
    'server_5vito_deleteAd',
    'server_5vito_taskVehTestDrive',
    'server_5vito_endVehTestDrive',
]);

const CASINO_BROWSER_EVENTS = new Set([
    'server_gRoulette_getData',
    'server_gRoulette_getMoney',
    'server_gRoulette_spin',
    'server_gRoulette_getPrizeList',
    'server_playerGift_got',
    'server_playerGift_claim',
    'server_playerGift_sell',
    'server_casino_site_get',
    'server_casino_site_spin',
]);

function isRpBrowserServerEvent(event) {
    return RP_BROWSER_SERVER_EVENTS.has(String(event || ''));
}

function isCasinoBrowserEvent(event) {
    return CASINO_BROWSER_EVENTS.has(String(event || ''));
}

function onRpBrowserResponse(json) {
    try {
        const payload = typeof json === 'string' ? JSON.parse(json) : json;
        const reqId = Number(payload && payload.reqId);
        if (!reqId || !rpBrowserPending.has(reqId)) return;

        const pending = rpBrowserPending.get(reqId);
        rpBrowserPending.delete(reqId);
        clearTimeout(pending.timer);

        if (payload.error) {
            pending.reject(String(payload.error));
            return;
        }

        pending.resolve(payload.data);
    } catch (e) {
        mp.console.logError(`[rpBrowserBridge] response: ${e}`);
    }
}

gm.events.add('client.rpBrowser.response', onRpBrowserResponse);
mp.events.add('client.rpBrowser.response', onRpBrowserResponse);

function callRpBrowserServerAsync(eventName, args, timeoutMs) {
    const timeout = timeoutMs || RP_BROWSER_REQUEST_TIMEOUT;
    return new Promise((resolve, reject) => {
        const reqId = ++rpBrowserReqId;
        const timer = setTimeout(() => {
            if (!rpBrowserPending.has(reqId)) return;
            rpBrowserPending.delete(reqId);
            reject('Таймаут запроса');
        }, timeout);

        rpBrowserPending.set(reqId, {
            resolve: (data) => {
                clearTimeout(timer);
                resolve(data);
            },
            reject: (err) => {
                clearTimeout(timer);
                reject(err);
            },
            timer,
        });

        try {
            const payload = JSON.stringify(args == null ? [] : args);
            mp.events.callRemote('server.rpBrowser.request', reqId, String(eventName || ''), payload);
        } catch (e) {
            clearTimeout(timer);
            rpBrowserPending.delete(reqId);
            reject(String(e));
        }
    });
}

async function handleBrowserServerBridge(event, args) {
    if (isCasinoBrowserEvent(event)) {
        if (typeof global.callCasinoServerAsync === 'function') {
            return global.callCasinoServerAsync(event, args);
        }
        throw new Error('Казино не готово');
    }

    if (isRpBrowserServerEvent(event)) {
        return callRpBrowserServerAsync(event, args);
    }

    return null;
}

global.callRpBrowserServerAsync = callRpBrowserServerAsync;
global.isRpBrowserServerEvent = isRpBrowserServerEvent;
global.isCasinoBrowserEvent = isCasinoBrowserEvent;
global.handleBrowserServerBridge = handleBrowserServerBridge;

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('lifehud.rpBrowser.server', (eventName, args) => {
        if (Array.isArray(eventName) && typeof eventName[0] === 'string') {
            const payload = eventName.length > 1 ? eventName[1] : args;
            return handleBrowserServerBridge(eventName[0], payload);
        }
        return handleBrowserServerBridge(eventName, args);
    });
}

gm.events.add('client.lifehud.govNews.send', (line1, line2, line3) => {
    try {
        callRpBrowserServerAsync('server_faction_sendGovNews', [String(line1 || ''), String(line2 || ''), String(line3 || '')])
            .then(() => {
                if (typeof global.lifeHudNotify === 'function') global.lifeHudNotify('success', '??????? ????????????');
            })
            .catch((err) => {
                if (typeof global.lifeHudNotify === 'function') global.lifeHudNotify('error', String(err || '?????? ??????????'));
            });
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/rpBrowserBridge', 'govNews.send', e.toString());
    }
});
