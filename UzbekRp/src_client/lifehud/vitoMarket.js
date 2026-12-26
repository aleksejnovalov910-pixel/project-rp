/* 5VITO / DarkVito — dedicated CEF (phone closed). */
const VITO_BASE = 'package://interface/lifehud/VitoMarket/';
const VITO_TIMEOUT = 20000;

let vitoBrowser = null;
let vitoOpen = false;
let vitoMode = '5vito';
let vitoReqId = 0;
const vitoPending = new Map();
const vitoCefPending = new Map();

function ensureVitoBrowser(page) {
    const url = VITO_BASE + page + '/index.html';
    if (vitoBrowser && mp.browsers.exists(vitoBrowser)) {
        try { vitoBrowser.url = url; } catch (e) {}
        return vitoBrowser;
    }
    vitoBrowser = mp.browsers.new(url);
    vitoBrowser.active = true;
    try { vitoBrowser.inputEnabled = true; } catch (e) {}
    return vitoBrowser;
}

function destroyVitoBrowser() {
    if (vitoBrowser && mp.browsers.exists(vitoBrowser)) {
        try { vitoBrowser.destroy(); } catch (e) {}
    }
    vitoBrowser = null;
}

function openVitoMarket(mode) {
    try {
        vitoMode = mode === 'darkvito' ? 'darkvito' : '5vito';
        try { mp.events.call('client.phone.close'); } catch (e) {}
        vitoOpen = true;
        global.menuOpen();
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;
        ensureVitoBrowser(vitoMode);
        setTimeout(function () {
            if (!vitoBrowser || !mp.browsers.exists(vitoBrowser)) return;
            try {
                vitoBrowser.execute(
                    '(function(){try{if(typeof __vitoBoot===\'function\')__vitoBoot(' +
                    JSON.stringify(vitoMode) +
                    ');}catch(e){}})();'
                );
            } catch (e) {}
        }, 250);
    } catch (e) {
        try { mp.console.logError('[vitoMarket] open: ' + e); } catch (e2) {}
        vitoOpen = false;
    }
}

function closeVitoMarket() {
    if (!vitoOpen) return;
    vitoOpen = false;
    destroyVitoBrowser();
    global.menuClose();
    mp.gui.cursor.visible = false;
}

function callVitoServerAsync(eventName, args, timeoutMs) {
    const timeout = timeoutMs || VITO_TIMEOUT;
    return new Promise(function (resolve, reject) {
        const reqId = ++vitoReqId;
        const timer = setTimeout(function () {
            if (!vitoPending.has(reqId)) return;
            vitoPending.delete(reqId);
            reject('Таймаут запроса');
        }, timeout);
        vitoPending.set(reqId, {
            resolve: function (data) { clearTimeout(timer); resolve(data); },
            reject: function (err) { clearTimeout(timer); reject(err); },
        });
        try {
            mp.events.callRemote(
                'server.vitoMarket.request',
                reqId,
                String(eventName || ''),
                JSON.stringify(args == null ? [] : args)
            );
        } catch (e) {
            clearTimeout(timer);
            vitoPending.delete(reqId);
            reject(String(e));
        }
    });
}

function handleVitoServerResponse(json) {
    try {
        const data = typeof json === 'string' ? JSON.parse(json) : json;
        const reqId = Number(data.reqId);
        const pending = vitoPending.get(reqId);
        if (!pending) return;
        vitoPending.delete(reqId);
        if (data.error) {
            pending.reject(String(data.error));
            return;
        }
        pending.resolve(data.data);
    } catch (e) {}
}

function resolveVitoCef(reqId, data, error) {
    if (!vitoBrowser || !mp.browsers.exists(vitoBrowser)) return;
    const pending = vitoCefPending.get(reqId);
    if (pending) {
        clearTimeout(pending.timer);
        vitoCefPending.delete(reqId);
    }
    try {
        const payload = JSON.stringify({ reqId: reqId, data: data, error: error || null })
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        vitoBrowser.execute(
            "(function(){try{var s='" + payload +
            "';if(typeof __vitoResolve==='function')__vitoResolve(JSON.parse(s));}catch(e){}})();"
        );
    } catch (e) {}
}

async function onVitoCefRequest(reqId, eventName, argsJson) {
    const id = Number(reqId);
    if (!id || vitoCefPending.has(id)) return;
    const timer = setTimeout(function () {
        if (!vitoCefPending.has(id)) return;
        vitoCefPending.delete(id);
        resolveVitoCef(id, null, 'Таймаут запроса');
    }, VITO_TIMEOUT);
    vitoCefPending.set(id, { timer: timer });

    let args = [];
    try {
        args = argsJson ? JSON.parse(argsJson) : [];
        if (!Array.isArray(args)) args = [args];
    } catch (e) {
        args = [];
    }

    try {
        if (eventName === '__client_vito_close') {
            closeVitoMarket();
            resolveVitoCef(id, true, null);
            return;
        }
        if (eventName === '__client_vito_notify') {
            const typ = Number(args[0]) || 2;
            const text = String(args[1] || '');
            if (text) {
                try { mp.events.call('notify', typ, 9, text, 3000); } catch (e) {}
            }
            resolveVitoCef(id, true, null);
            return;
        }
        if (eventName === '__client_vito_waypoint') {
            const x = Number(args[0]);
            const y = Number(args[1]);
            if (Number.isFinite(x) && Number.isFinite(y)) mp.events.call('createWaypoint', x, y);
            resolveVitoCef(id, true, null);
            return;
        }
        if (eventName === '__client_vito_inGreenZone') {
            let inZz = false;
            try {
                inZz = typeof global.isGreenZone === 'function' && global.isGreenZone(mp.players.local.position);
            } catch (e) {}
            resolveVitoCef(id, !!inZz, null);
            return;
        }
        const result = await callVitoServerAsync(eventName, args);
        resolveVitoCef(id, result, null);
    } catch (e) {
        resolveVitoCef(id, null, String(e));
    }
}

let digBusy = false;
mp.keys.bind(0x45, false, function () {
    if (digBusy) return;
    try {
        if (global.isChatOpen || global.isPhoneOpen || vitoOpen) return;
    } catch (e) {}
    digBusy = true;
    mp.events.callRemote('server.vitoMarket.dig');
    setTimeout(function () { digBusy = false; }, 500);
});

mp.events.add('client.vitoMarket.digAnim', function (ms) {
    const duration = Math.max(10000, Math.min(20000, Number(ms) || 15000));
    try {
        mp.players.local.taskPlayAnim(
            'amb@world_human_gardener_plant@male@base',
            'base',
            8.0,
            1.0,
            duration,
            1,
            0.0,
            false,
            false,
            false
        );
    } catch (e) {}
    setTimeout(function () {
        try { mp.players.local.clearTasksImmediately(); } catch (e) {}
    }, duration + 200);
});

mp.events.add('client.vitoMarket.response', handleVitoServerResponse);
gm.events.add('client.vitoMarket.response', handleVitoServerResponse);
mp.events.add('client.vitoMarket.cefRequest', onVitoCefRequest);
gm.events.add('client.vitoMarket.cefRequest', onVitoCefRequest);
mp.events.add('client.vitoMarket.open', function (mode) { openVitoMarket(mode); });
gm.events.add('client.vitoMarket.open', function (mode) { openVitoMarket(mode); });
mp.events.add('client.vitoMarket.close', function () { closeVitoMarket(); });
gm.events.add('client.vitoMarket.close', function () { closeVitoMarket(); });
mp.keys.bind(0x1b, false, function () { if (vitoOpen) closeVitoMarket(); });

global.openVitoMarket = openVitoMarket;
global.closeVitoMarket = closeVitoMarket;
global.isVitoMarketOpen = function () { return vitoOpen; };