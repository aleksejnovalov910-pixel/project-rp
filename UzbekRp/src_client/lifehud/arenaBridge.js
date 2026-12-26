// LifeHud bridge for the ported "mazeBankArena" menu.

let arenaCachedPayload = null;
let arenaPrefetchSent = false;
const arenaRemotePending = new Map();
let arenaRemoteReqId = 0;
const ARENA_REMOTE_TIMEOUT = 8000;

function arenaEmitToCef(code) {
    try {
        mp.gui.emmit(code);
    } catch (e) {}
}

function parseArenaPayload(json) {
    if (json == null || json === '') return null;
    if (typeof json === 'object') return json;
    try {
        return JSON.parse(json);
    } catch (e) {
        return null;
    }
}

function cacheArenaPayload(json) {
    const data = parseArenaPayload(json);
    if (data && Array.isArray(data.typeList)) {
        arenaCachedPayload = data;
    }
    return data;
}

function ensureArenaMenusBoot() {
    try {
        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }
        mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
    } catch (e) {}
}

function requestArenaPrefetch() {
    if (arenaPrefetchSent) return;
    arenaPrefetchSent = true;
    try {
        mp.events.callRemote('server.mazeBankArena.prefetch');
    } catch (e) {}
}

function openArenaMenu(json) {
    try {
        ensureArenaMenusBoot();
        const fresh = cacheArenaPayload(json);
        const payload = fresh || arenaCachedPayload;

        if (payload && typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('mazeBankArena', payload);
        } else if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('mazeBankArena', json);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/arenaBridge', 'open', e.toString());
    }
}

function resolveArenaRemote(reqId, data, error) {
    const pending = arenaRemotePending.get(reqId);
    if (!pending) return;
    arenaRemotePending.delete(reqId);
    clearTimeout(pending.timer);
    const errText = error != null && String(error).trim() !== '' ? String(error) : null;
    if (errText) {
        pending.reject(errText);
        return;
    }
    if (data == null || data === undefined) {
        pending.reject('Пустой ответ сервера');
        return;
    }
    pending.resolve(data);
}

function callArenaServerAsync(eventName, args) {
    return new Promise((resolve, reject) => {
        const reqId = ++arenaRemoteReqId;
        const timer = setTimeout(() => {
            if (!arenaRemotePending.has(reqId)) return;
            arenaRemotePending.delete(reqId);
            reject('Таймаут запроса');
        }, ARENA_REMOTE_TIMEOUT);

        arenaRemotePending.set(reqId, { resolve, reject, timer });

        try {
            const payload = JSON.stringify(args == null ? [] : args);
            mp.events.callRemote('server.mazeBankArena.request', reqId, String(eventName || ''), payload);
        } catch (e) {
            clearTimeout(timer);
            arenaRemotePending.delete(reqId);
            reject(String(e));
        }
    });
}

function arenaResponse(json) {
    try {
        const parsed = parseArenaPayload(json);
        if (!parsed) return;

        const err = parsed.error != null && String(parsed.error).trim() !== '' ? String(parsed.error) : null;
        const payload = parsed.data;
        const reqId = global.pInt(parsed.reqId);
        if (err) {
            resolveArenaRemote(reqId, null, err);
        } else if (payload == null || payload === undefined) {
            resolveArenaRemote(reqId, null, 'Пустой ответ сервера');
        } else {
            resolveArenaRemote(reqId, payload, null);
        }

        const cefJson = JSON.stringify(parsed);
        arenaEmitToCef(
            `window.lifeHud_arenaResponse && window.lifeHud_arenaResponse(JSON.parse(${JSON.stringify(cefJson)}))`
        );
    } catch (e) {}
}

function arenaSync(method, argsJson) {
    arenaEmitToCef(
        `window.lifeHud_arenaSync && window.lifeHud_arenaSync(${JSON.stringify(String(method || ''))}, ${JSON.stringify(String(argsJson == null ? '[]' : argsJson))})`
    );
}

function arenaPrefetch(json) {
    cacheArenaPayload(json);
}

function arenaForceClose() {
    try {
        if (typeof global.closeLifeHudActiveMenu === 'function') {
            global.closeLifeHudActiveMenu();
        } else if (typeof global.lifeHudCloseMenu === 'function') {
            global.lifeHudCloseMenu('mazeBankArena');
            try { mp.events.callRemote('server.mazeBankArena.uiClosed'); } catch (e) {}
            global.menuClose();
        }
    } catch (e) {}
}

function parseArenaRpcArgs(rpcArgs) {
    let eventName = '';
    let payload = [];

    if (!rpcArgs || !rpcArgs.length) return { eventName, payload };

    const first = rpcArgs[0];

    if (Array.isArray(first) && typeof first[0] === 'string') {
        eventName = String(first[0] || '').trim();
        payload = first.length > 1 ? first[1] : [];
    } else if (typeof first === 'string') {
        eventName = String(first).trim();
        if (rpcArgs.length > 2) {
            payload = rpcArgs.slice(1);
        } else if (rpcArgs.length > 1) {
            payload = rpcArgs[1];
        }
    }

    if (!Array.isArray(payload)) payload = payload == null ? [] : [payload];
    return { eventName, payload };
}

function registerArenaRpc() {
    if (!global.rpc || typeof global.rpc.register !== 'function') return false;
    if (global.__lifeHudArenaRpcRegistered) return true;
    global.__lifeHudArenaRpcRegistered = true;

    global.rpc.register('lifehud.arena.server', (...rpcArgs) => {
        const parsed = parseArenaRpcArgs(rpcArgs);
        if (!parsed.eventName) {
            return Promise.reject('Пустой запрос арены');
        }
        return callArenaServerAsync(parsed.eventName, parsed.payload);
    });
    return true;
}

function onArenaRequest(reqId, event, argsJson) {
    try {
        mp.events.callRemote(
            'server.mazeBankArena.request',
            global.pInt(reqId),
            String(event || ''),
            String(argsJson == null ? '[]' : argsJson)
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/arenaBridge', 'request', e.toString());
    }
}

// CEF mp.trigger → mp.events; server Trigger.ClientEvent → gm/mp._events.
function addArenaClientEvent(name, handler) {
    mp.events.add(name, handler);
    gm.events.add(name, handler);
}

addArenaClientEvent('client.lifehud.arena.request', onArenaRequest);
addArenaClientEvent('client.lifehud.arena.response', arenaResponse);
gm.events.add('client.lifehud.arena.sync', arenaSync);
gm.events.add('client.lifehud.arena.open', openArenaMenu);
gm.events.add('client.lifehud.arena.prefetch', arenaPrefetch);
gm.events.add('client.lifehud.arena.forceClose', arenaForceClose);

gm.events.add('client.lifeHud.ready', () => {
    registerArenaRpc();
    ensureArenaMenusBoot();
    requestArenaPrefetch();
});

gm.events.add('ready', () => {
    registerArenaRpc();
    if (!global.loggedin) return;
    requestArenaPrefetch();
});

gm.events.add('client.done', () => {
    registerArenaRpc();
});

registerArenaRpc();
setTimeout(registerArenaRpc, 1000);
setTimeout(registerArenaRpc, 5000);

global.lifeHudArenaPrefetch = requestArenaPrefetch;
global.lifeHudArenaOpenCached = openArenaMenu;
global.lifeHudArenaCallServer = callArenaServerAsync;
