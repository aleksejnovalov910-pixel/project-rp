// Life5RP — мост GTA5 RP Smartphone2 (client)

const localPlayer = mp.players.local;

global.__mazeBankArenaFirstOpen = true;
global.isSmartphoneOpen = false;
global.smartphoneBrowser = null;
global.smartphoneCallPlayerId = -1;

function getSmartphoneBrowser() {
    return global.phoneBrowser || global.smartphoneBrowser || null;
}

function smartphoneExecute(code) {
    if (!code) return;
    if (typeof global.smartphoneBrowserExecute === 'function') {
        global.smartphoneBrowserExecute(code);
        return;
    }
    const browser = getSmartphoneBrowser();
    if (!browser || !mp.browsers.exists(browser)) return;
    try {
        browser.execute(code);
    } catch (e) {}
}

gm.events.add('client.factionNews.adPrice', (price) => {
    const value = Math.max(25, Number(price) || 25);
    smartphoneExecute(`
        (function () {
            try {
                if (typeof smartphoneAppVue !== 'undefined' && smartphoneAppVue.$refs && smartphoneAppVue.$refs.currentApp) {
                    smartphoneAppVue.$refs.currentApp.adPrice = ${value};
                }
                if (typeof window.lifeHudPhoneSetNewsPrice === 'function') {
                    window.lifeHudPhoneSetNewsPrice(${value});
                }
            } catch (e) {}
        })();
    `);
});

function escapeJsonForSmartphoneExecute(str) {
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function smartphonePushJsonCallback(callbackName, json) {
    try {
        const escaped = escapeJsonForSmartphoneExecute(String(json == null ? 'null' : json));
        smartphoneExecute(
            `(function(){try{var d=JSON.parse('${escaped}');if(window.${callbackName})window.${callbackName}(d);}catch(e){}})();`
        );
    } catch (e) {}
}

function smartphonePushActionResult(ok, text) {
    try {
        const escaped = escapeJsonForSmartphoneExecute(String(text || ''));
        smartphoneExecute(
            `(function(){try{if(window.phoneActionResult)window.phoneActionResult(${ok ? 'true' : 'false'},'${escaped}');}catch(e){}})();`
        );
    } catch (e) {}
}

mp.events.add('client_phone_load_cars', () => {
    try { mp.events.callRemote('server_phone_load_cars'); } catch (e) {}
});
mp.events.add('client_phone_cars_data', (json) => {
    smartphonePushJsonCallback('phoneApplyCarList', json);
});

mp.events.add('client_phone_load_contracts', () => {
    try { mp.events.callRemote('server_phone_load_contracts'); } catch (e) {}
});
mp.events.add('client_phone_contracts_data', (json) => {
    smartphonePushJsonCallback('phoneApplyContracts', json);
});

mp.events.add('client_phone_load_sim', () => {
    try { mp.events.callRemote('server_phone_load_sim'); } catch (e) {}
});
mp.events.add('client_phone_sim_data', (json) => {
    smartphonePushJsonCallback('phoneApplySim', json);
});

mp.events.add('client_phone_load_spawn', () => {
    try { mp.events.callRemote('server_phone_load_spawn'); } catch (e) {}
});
mp.events.add('client_phone_spawn_data', (json) => {
    smartphonePushJsonCallback('phoneApplyCarSpawn', json);
});

mp.events.add('client_phone_call_car', (number) => {
    try { mp.events.callRemote('server_phone_call_car', String(number || '')); } catch (e) {}
});
mp.events.add('client_phone_save_spawn', (payloadJson) => {
    try { mp.events.callRemote('server_phone_save_spawn', String(payloadJson || '[]')); } catch (e) {}
});
mp.events.add('client_phone_action_result', (ok, text) => {
    // Только UI телефона — игровой notify шлёт сервер (Notify.Send), иначе дубль
    smartphonePushActionResult(!!ok, text);
});

mp.events.add('client.smartphone.direct.request', (reqId, eventName, argsJson) => {
    try {
        mp.events.callRemote(
            'server.smartphone.direct',
            Number(reqId) || 0,
            String(eventName || ''),
            String(argsJson || 'null'));
    } catch (e) {}
});

mp.events.add('client.smartphone.direct.result', (reqId, resultJson) => {
    try {
        const json = escapeJsonForSmartphoneExecute(resultJson || '{}');
        const id = Number(reqId) || 0;
        smartphoneExecute(
            `(function(){try{var r=JSON.parse('${json}');if(window.__smartphoneDirectResult)window.__smartphoneDirectResult(${id},r);}catch(e){}})();`
        );
    } catch (e) {}
});

function smartphonePushServerResult(reqId, payload) {
    try {
        const json = escapeJsonForSmartphoneExecute(JSON.stringify(payload));
        const id = Number(reqId) || 0;
        smartphoneExecute(
            `(function(){try{var s='${json}';if(window.__smartphoneOnServerResult)window.__smartphoneOnServerResult(${id}, JSON.parse(s));}catch(e){}})();`
        );
    } catch (e) {}
}

function smartphonePushCallClientResult(reqId, payload) {
    try {
        const json = escapeJsonForSmartphoneExecute(JSON.stringify(payload));
        const id = Number(reqId) || 0;
        smartphoneExecute(
            `(function(){try{var s='${json}';if(window.__smartphoneOnCallClientResult)window.__smartphoneOnCallClientResult(${id}, JSON.parse(s));}catch(e){}})();`
        );
    } catch (e) {}
}

function parseSmartphoneCallClientArgs(argsJson) {
    try {
        return JSON.parse(argsJson || 'null');
    } catch (e) {
        return argsJson;
    }
}

async function resolveSmartphoneCallClient(eventName, argsJson) {
    const ev = String(eventName || '');
    const args = parseSmartphoneCallClientArgs(argsJson);

    if (ev === 'smartphone.serverBridge') {
        let bridgeEvent = args;
        let bridgeArgs = null;
        if (Array.isArray(args)) {
            bridgeEvent = args[0];
            bridgeArgs = args.length > 1 ? args[1] : null;
        }
        const data = await smartphoneRpcCall(String(bridgeEvent || ''), JSON.stringify(bridgeArgs));
        return { data };
    }

    if (ev === 'smartphone.httpBridge') {
        let path = args;
        let body = {};
        if (Array.isArray(args)) {
            path = args[0];
            body = args[1] || {};
        }
        return await smartphoneRpcCall('smartphone.http', JSON.stringify({
            path: String(path || ''),
            body: body || {},
        }));
    }

    if (ev === 'client_mazeBankArena_isFirstOpen') {
        return !!global.__mazeBankArenaFirstOpen;
    }

    if (ev === 'client_rpBrowser_open') {
        if (typeof global.openRpBrowser === 'function') {
            global.openRpBrowser();
            return true;
        }
        return false;
    }

    if (ev === 'client_smartphone_sms_getPos') {
        if (args === 0 || args === '0') return localPlayer.position;
        const blip = mp.game.invoke('0x1DD1F58F493F1DA5');
        const first = mp.game.invoke('0x186E5D252FA50E7D');
        let i = mp.game.invoke('0x1BEDE233E6CD2A1F', first);
        let next = mp.game.invoke('0x14F96AA50D6FBEA7', first);
        for (; i !== 0; i = next) {
            if (mp.game.invoke('0xBE9B0959FFD0779B', i) === 4 && blip) {
                return mp.game.ui.getBlipInfoIdCoord(i);
            }
            next = mp.game.invoke('0x14F96AA50D6FBEA7', i);
        }
        return { x: 0, y: 0, z: 0 };
    }

    if (global.rpc && typeof global.rpc.call === 'function') {
        return await global.rpc.call(ev, args);
    }

    throw new Error(`callClient unavailable: ${ev}`);
}

async function onSmartphoneCallClient(reqId, eventName, argsJson) {
    try {
        const data = await resolveSmartphoneCallClient(eventName, argsJson);
        smartphonePushCallClientResult(reqId, { data });
    } catch (e) {
        smartphonePushCallClientResult(reqId, { error: true, errorText: String(e) });
    }
}

async function onSmartphoneServerRequest(reqId, eventName, argsJson) {
    try {
        const data = await smartphoneRpcCall(String(eventName || ''), argsJson || 'null');
        smartphonePushServerResult(reqId, { data });
    } catch (e) {
        smartphonePushServerResult(reqId, { error: true, errorText: String(e) });
    }
}

function smartphoneRpcCall(eventName, argsJson) {
    return new Promise((resolve, reject) => {
        const reqId = (global.__smartphoneRpcReqId = (global.__smartphoneRpcReqId || 0) + 1);
        if (!global.__smartphoneRpcPending) global.__smartphoneRpcPending = {};
        global.__smartphoneRpcPending[reqId] = { resolve, reject };
        try {
            mp.events.callRemote('server.smartphone.rpc', reqId, eventName, argsJson);
        } catch (e) {
            delete global.__smartphoneRpcPending[reqId];
            reject(e);
        }
        setTimeout(() => {
            if (global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId]) {
                delete global.__smartphoneRpcPending[reqId];
                reject('timeout');
            }
        }, 15000);
    });
}

mp.events.add('client.smartphone.serverRequest', onSmartphoneServerRequest);
mp.events.add('client.smartphone.callClient', (reqId, eventName, argsJson) => {
    onSmartphoneCallClient(reqId, eventName, argsJson);
});

mp.events.add('client.smartphone.rpc.result', (reqId, resultJson) => {
    const pending = global.__smartphoneRpcPending && global.__smartphoneRpcPending[reqId];
    if (!pending) return;
    delete global.__smartphoneRpcPending[reqId];
    try {
        const parsed = typeof resultJson === 'string' ? JSON.parse(resultJson) : resultJson;
        if (parsed && parsed.error) pending.reject(parsed.errorText || 'error');
        else pending.resolve(parsed ? parsed.data : null);
    } catch (e) {
        pending.reject(e.toString());
    }
});

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('smartphone.serverBridge', async (payload) => {
        let eventName = payload;
        let args = null;
        if (Array.isArray(payload)) {
            eventName = payload[0];
            args = payload.length > 1 ? payload[1] : null;
        }
        try {
            const data = await smartphoneRpcCall(String(eventName || ''), JSON.stringify(args));
            return { data: data };
        } catch (e) {
            return { error: true, errorText: String(e) };
        }
    });

    global.rpc.register('smartphone.httpBridge', async (payload) => {
        let path = payload;
        let body = {};
        if (Array.isArray(payload)) {
            path = payload[0];
            body = payload[1] || {};
        }
        try {
            const data = await smartphoneRpcCall('smartphone.http', JSON.stringify({ path: String(path || ''), body: body || {} }));
            return data;
        } catch (e) {
            throw String(e);
        }
    });

    global.rpc.register('smartphone.cefTrigger', (payload) => {
        let eventName = payload;
        let args = [];
        if (Array.isArray(payload)) {
            eventName = payload[0];
            args = payload.slice(1);
        }
        try {
            mp.events.call(String(eventName || ''), ...args);
        } catch (e) {}
        return true;
    });

    global.rpc.register('clientFunc_notifyError', (text) => {
        mp.events.call('notify', 4, 9, String(text || ''), 3000);
        return true;
    });

    global.rpc.register('clientFunc_notifySuccess', (text) => {
        mp.events.call('notify', 2, 9, String(text || ''), 3000);
        return true;
    });

    global.rpc.register('client_mazeBankArena_isFirstOpen', () => {
        try {
            return !!global.__mazeBankArenaFirstOpen;
        } catch (e) {
            return false;
        }
    });

    global.rpc.register('client_rpBrowser_open', () => {
        try {
            if (typeof global.openRpBrowser === 'function') {
                global.openRpBrowser();
                return true;
            }
        } catch (e) {}
        return false;
    });
}

// --- Cursor / finger ---
mp.events.add('client_smartphone_cursor', (visible, keepMenu) => {
    try {
        const show = !!visible;
        mp.gui.cursor.show(show, show);
        mp.gui.cursor.visible = show;
        if (!show && keepMenu === true) return;
    } catch (e) {}
});

mp.events.add('__client_smartphone_finger', (direction) => {
    mp.events.call('client.phone.finger', direction);
});

mp.events.addDataHandler('characterId', (entity, value) => {
    if (entity !== localPlayer) return;
    smartphoneExecute(`myCharacterId = ${parseInt(value, 10) || 0};`);
});

// --- Open / close sync ---
mp.events.add('client_smartphone_open', () => {
    if (typeof global.openPhoneBrowser === 'function') {
        global.openPhoneBrowser();
        return;
    }
    smartphoneExecute('typeof lifeHudSmartphoneOpen === "function" ? lifeHudSmartphoneOpen() : (typeof smartphoneAppVue !== "undefined" && smartphoneAppVue.open())');
});

mp.events.add('client_smartphone_close', () => {
    if (global.isGameBrowserOpen || global.__openingRpBrowserFromPhone) {
        return;
    }
    if (global.isPhoneOpen) {
        mp.events.call('client.phone.close');
        return;
    }
    if (typeof global.closePhoneBrowser === 'function') {
        global.closePhoneBrowser();
    }
    try {
        mp.gui.cursor.show(false, false);
        mp.gui.cursor.visible = false;
    } catch (e) {}
});

mp.events.add('client_smartphone_taskOpen', () => {
    if (global.cuffed || global.isDeath || global.phoneCameraOpen) return;
    if (typeof global.hasPortBox === 'function' && global.hasPortBox()) return;
    mp.events.call('client.phone.open');
});

gm.events.add('client.phone.onOpen', () => {
    global.isSmartphoneOpen = true;
    pushCharacterIdToPhone();
});

gm.events.add('client.phone.close', () => {
    global.isSmartphoneOpen = false;
    global.smartphoneCallPlayerId = -1;
});

function pushCharacterIdToPhone() {
    try {
        const id = parseInt(localPlayer.getVariable('characterId'), 10) || 0;
        if (id <= 0) return;
        smartphoneExecute(`
            (function () {
                try {
                    myCharacterId = ${id};
                    if (typeof smartphone_setHttpServerData === 'function') {
                        smartphone_setHttpServerData('life5rp://smartphone', ${id}, 'local');
                    }
                    if (typeof window.smartphoneInstallHttpBridge === 'function') {
                        window.smartphoneInstallHttpBridge();
                    }
                } catch (e) {}
            })();
        `);
    } catch (e) {}
}

// --- Calls bridge (Neptune phone -> smartphone UI) ---
function openOutgoingCallUi(number) {
    const safeNumber = String(number || '').replace(/'/g, "\\'");
    if (!safeNumber) return;
    if (typeof global.openPhoneBrowser === 'function') global.openPhoneBrowser();
    smartphoneExecute(`
        (function () {
            if (typeof smartphoneAppVue === 'undefined' || typeof phoneAppCall === 'undefined') return;
            if (typeof lifeHudSmartphoneOpen === 'function' && !smartphoneAppVue.isOpen) lifeHudSmartphoneOpen();
            else if (!smartphoneAppVue.isOpen) smartphoneAppVue.open();
            smartphoneAppVue.openApp(phoneAppCall, { callTo: '${safeNumber}', skipServer: true });
        })();
    `);
}

function bridgePhoneCallEvent(status) {
    smartphoneExecute(`if (typeof appPhoneCallStore !== 'undefined') appPhoneCallStore.state.status = ${status};`);
}

gm.events.add('client.phone.callStart', (number) => {
    bridgePhoneCallEvent(0);
    openOutgoingCallUi(number);
});
gm.events.add('client.phone.callAccept', () => {
    bridgePhoneCallEvent(1);
    global.smartphoneCallPlayerId = 1;
});
gm.events.add('client.phone.callError', () => {
    bridgePhoneCallEvent(5);
    global.smartphoneCallPlayerId = -1;
});
gm.events.add('client.phone.put', () => {
    bridgePhoneCallEvent(2);
    global.smartphoneCallPlayerId = -1;
});

mp.events.add('__client_smartphone_hangup', () => {
    try {
        mp.events.call('sounds.stop', 'call');
    } catch (e) {}
});

gm.events.add('client.phone.bell', (number) => {
    if (typeof global.openPhoneBrowser === 'function') global.openPhoneBrowser();
    try { mp.events.call('phone:incoming', number); } catch (e) {}
    smartphoneExecute(`
        if (typeof lifeHudSmartphoneOpen === 'function') lifeHudSmartphoneOpen();
        else if (typeof smartphoneAppVue !== 'undefined') smartphoneAppVue.open();
        if (typeof smartphoneAppVue !== 'undefined') {
            smartphoneAppVue.openApp(phoneAppCall, { callFrom: "${String(number)}", id: "${String(number)}" });
        }
    `);
    try {
        mp.events.call('sounds.playAmbient', 'cloud/sound/iphone/call.ogg', { id: 'call', volume: 0.25, loop: true });
    } catch (e) {}
});

mp.events.add('client_smartphone_callFrom', (name, id) => {
    smartphoneExecute(`smartphoneAppVue.openApp(phoneAppCall, { callFrom: "${name}", id: "${id}" });`);
});

mp.events.add('client_smartphone_call_newStatus', (status, playerId) => {
    if (status === 1) {
        global.smartphoneCallPlayerId = playerId;
    } else {
        global.smartphoneCallPlayerId = -1;
    }
    smartphoneExecute(`appPhoneCallStore.state.status = ${parseInt(status, 10) || 0};`);
});

mp.events.add('client_smartphone_callErrorNotify', (number) => {
    smartphoneExecute(`
        appPhoneStore.commit('addNumberToHistory', ${parseInt(number, 10) || 0});
        UI_smartphoneNotify('app_phone_ico.png', 'Телефон', '${number} попытался вам позвонить');
    `);
});

mp.events.add('client_smartphone_startCallTo', (number) => {
    const safeNumber = String(number || '').replace(/'/g, "\\'");
    if (typeof global.openPhoneBrowser === 'function') global.openPhoneBrowser();
    smartphoneExecute(`
        (function () {
            if (typeof smartphoneAppVue === 'undefined' || typeof phoneAppCall === 'undefined') return;
            if (typeof lifeHudSmartphoneOpen === 'function' && !smartphoneAppVue.isOpen) lifeHudSmartphoneOpen();
            else if (!smartphoneAppVue.isOpen) smartphoneAppVue.open();
            smartphoneAppVue.openApp(phoneAppCall, { callTo: '${safeNumber}' });
        })();
    `);
});

// --- SMS bridge ---
mp.events.add('client_smartphone_sms_notifyNew', () => {
    UI_smartphoneNotifyBridge('app_sms_ico.png', 'Новое сообщение', 'У вас новое сообщение');
});

mp.events.add('client_smartphone_sms_new', (chatId, text) => {
    smartphoneExecute(`smartphone_sms_new(${parseInt(chatId, 10) || 0}, "${String(text).replace(/"/g, '\\"')}");`);
});

mp.events.add('client_smartphone_startSmsTo', (number) => {
    smartphoneExecute(`smartphoneAppVue.openAppAndPhone(phoneAppMessanger, '${number}');`);
});

gm.events.add('client.phone.msgAdd', (number) => {
    if (global.isPhoneOpen) return;
    UI_smartphoneNotifyBridge('app_sms_ico.png', 'Сообщение', `Новое сообщение от ${number}`);
});

function UI_smartphoneNotifyBridge(icon, title, text) {
    // Телефонные тосты отключены — деньги/банк идут в HUD Notify снизу.
}

function pushHudInfoNotify(title, text) {
    const safeTitle = String(title || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeText = String(text || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`window.UI_notify_send && window.UI_notify_send('info', '${safeTitle}: ${safeText}')`);
}

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('client_smartphone_sms_getPos', (mode) => {
        if (mode === 0 || mode === '0') return localPlayer.position;
        const blip = mp.game.invoke('0x1DD1F58F493F1DA5');
        const first = mp.game.invoke('0x186E5D252FA50E7D');
        let i = mp.game.invoke('0x1BEDE233E6CD2A1F', first);
        let next = mp.game.invoke('0x14F96AA50D6FBEA7', first);
        for (; i !== 0; i = next) {
            if (mp.game.invoke('0xBE9B0959FFD0779B', i) === 4 && blip) {
                return mp.game.ui.getBlipInfoIdCoord(i);
            }
            next = mp.game.invoke('0x14F96AA50D6FBEA7', i);
        }
        return { x: 0, y: 0, z: 0 };
    });
}

// --- GPS ---
let isGPSEnable = false;
let gpsBlip = null;
let gpsInterval = null;
let gpsPos = new mp.Vector3(0, 0, 0);

function disableGPS() {
    isGPSEnable = false;
    clearInterval(gpsInterval);
    gpsInterval = null;
    if (gpsBlip != null && mp.blips.exists(gpsBlip)) {
        gpsBlip.setRoute(false);
        gpsBlip.destroy();
    }
    gpsBlip = null;
    smartphoneExecute('if (typeof gpsAppStore !== "undefined") gpsAppStore.state.enable = false;');
}

function setGPSToPoint(name, x, y, z) {
    if (isGPSEnable) disableGPS();
    isGPSEnable = true;
    gpsBlip = mp.blips.new(162, new mp.Vector3(x, y, z), {
        name: `GPS ( ${name} )`,
        color: 3,
        scale: 1.3,
        shortRange: false
    });
    gpsPos = new mp.Vector3(x, y, z);
    gpsInterval = setInterval(() => {
        const pos = localPlayer.position;
        const dist = mp.game.pathfind.calculateTravelDistanceBetweenPoints(
            gpsPos.x, gpsPos.y, gpsPos.z, pos.x, pos.y, pos.z
        );
        if (dist < 15) {
            disableGPS();
            UI_smartphoneNotifyBridge('app_gps_ico.svg', 'GPS', 'Вы закончили маршрут!');
            return;
        }
        smartphoneExecute(`if (typeof gpsAppStore !== "undefined") gpsAppStore.state.gpsDist = ${Math.floor(dist)};`);
    }, 1000);
    gpsBlip.setRoute(true);
    gpsBlip.setRouteColour(3);

    const street = mp.game.ui.getStreetNameFromHashKey(
        mp.game.pathfind.getStreetNameAtCoord(x, y, z, 0, 0).streetName
    );
    const startDist = mp.game.pathfind.calculateTravelDistanceBetweenPoints(
        x, y, z, localPlayer.position.x, localPlayer.position.y, localPlayer.position.z
    );
    smartphoneExecute(`
        if (typeof gpsAppStore !== "undefined") {
            gpsAppStore.state.enable = true;
            gpsAppStore.state.gpsName = '${String(name).replace(/'/g, "\\'")}';
            gpsAppStore.state.gpsStreet = '${String(street).replace(/'/g, "\\'")}';
            gpsAppStore.state.gpsDist = ${Math.floor(startDist)};
        }
    `);
}

mp.events.add('client_smartphone_gps_start', setGPSToPoint);
mp.events.add('client_smartphone_gps_off', disableGPS);

mp.events.add('clientFunc_setWaypoint', (x, y) => {
    try {
        mp.events.call('createWaypoint', x, y);
    } catch (e) {}
});

// --- Remote events from CEF ---
function isPlayerNearArenaLobby() {
    try {
        if (typeof global.lifeHudPhoneIsInArenaLobby === 'function') {
            return global.lifeHudPhoneIsInArenaLobby();
        }
    } catch (e) {}
    return false;
}

function openArenaMenuFromPhone() {
    if (!isPlayerNearArenaLobby()) {
        mp.events.call('notify', 4, 9, 'Меню арены доступно только на территории арены', 3000);
        return;
    }

    try {
        if (typeof global.lifeHudForceBoot === 'function') global.lifeHudForceBoot(0);
        mp.events.callRemote('server.mazeBankArena.openMenu');
    } catch (e) {}
}

mp.events.add('__call_remote_event', (eventName, ...args) => {
    const ev = String(eventName || '');
    try {
        if (ev === 'server_mazeBankArena_open') {
            if (typeof global.lifeHudPhoneHandleAction === 'function') {
                global.lifeHudPhoneHandleAction('arena');
                return;
            }
            openArenaMenuFromPhone();
            return;
        }
        mp.events.callRemote(ev, ...args);
    } catch (e) {}
});

let smartphoneCarBlipTimer = null;
mp.events.add('client_smartphone_car_blip', (x, y, z) => {
    if (smartphoneCarBlipTimer) clearTimeout(smartphoneCarBlipTimer);
    mp.events.call('deleteBlip', 'smartphoneCar');
    mp.events.call(
        'createBlip',
        'smartphoneCar',
        'Мой транспорт',
        225,
        new mp.Vector3(Number(x), Number(y), Number(z)),
        1.25,
        4);
    smartphoneCarBlipTimer = setTimeout(() => {
        mp.events.call('deleteBlip', 'smartphoneCar');
        smartphoneCarBlipTimer = null;
    }, 60000);
});

// --- Bank notify ---
mp.events.add('client_smartphone_bankNotify', (amount) => {
    const val = parseInt(amount, 10) || 0;
    if (!val) return;
    const type = val > 0 ? 'bank+' : 'bank-';
    const text = (val > 0 ? '+' : '-') + Math.abs(val).toLocaleString('ru-RU') + '$';
    const safe = text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`window.UI_notify_send && window.UI_notify_send('${type}', '${safe}')`);
});

// --- Camera: см. smartphoneCamera.js ---

mp.events.add('client_smartphone_openBrowser', () => {
    try {
        if (typeof global.openRpBrowser === 'function') {
            global.openRpBrowser();
            return;
        }
        mp.events.call('notify', 4, 9, 'Браузер временно недоступен', 3000);
    } catch (e) {}
});

mp.events.add('client_menu_atm_find', () => {
    try {
        const blip = mp.game.invoke('0x1DD1F58F493F1DA5');
        const first = mp.game.invoke('0x186E5D252FA50E7D');
        let i = mp.game.invoke('0x1BEDE233E6CD2A1F', first);
        let next = mp.game.invoke('0x14F96AA50D6FBEA7', first);
        const pos = mp.players.local.position;
        let best = null;
        let bestDist = 99999999;
        for (; i !== 0; i = next) {
            if (mp.game.invoke('0xBE9B0959FFD0779B', i) === 4 && blip) {
                const coord = mp.game.ui.getBlipInfoIdCoord(i);
                const dist = mp.game.system.vdist(pos.x, pos.y, pos.z, coord.x, coord.y, coord.z);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = coord;
                }
            }
            next = mp.game.invoke('0x14F96AA50D6FBEA7', i);
        }
        if (!best) {
            mp.events.call('notify', 4, 9, 'Банкомат не найден', 3000);
            return;
        }
        setGPSToPoint('Банкомат', best.x, best.y, best.z);
    } catch (e) {}
});

mp.events.add('client_menu_atm_find', () => {
    try {
        const blip = mp.game.invoke('0x1DD1F58F493F1DA5');
        const first = mp.game.invoke('0x186E5D252FA50E7D');
        let i = mp.game.invoke('0x1BEDE233E6CD2A1F', first);
        let next = mp.game.invoke('0x14F96AA50D6FBEA7', first);
        const pos = mp.players.local.position;
        let best = null;
        let bestDist = 99999999;
        for (; i !== 0; i = next) {
            if (mp.game.invoke('0xBE9B0959FFD0779B', i) === 4 && blip) {
                const coord = mp.game.ui.getBlipInfoIdCoord(i);
                const dist = mp.game.system.vdist(pos.x, pos.y, pos.z, coord.x, coord.y, coord.z);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = coord;
                }
            }
            next = mp.game.invoke('0x14F96AA50D6FBEA7', i);
        }
        if (!best) {
            mp.events.call('notify', 4, 9, 'Банкомат не найден', 3000);
            return;
        }
        setGPSToPoint('Банкомат', best.x, best.y, best.z);
    } catch (e) {}
});

// --- Sync anim from dump (selfie / phone in hand for other players) ---
gm.events.add('client_smartphone_sync_anim', (playerId, type) => {
    try {
        mp.events.call('client.phone.anim', playerId, type);
    } catch (e) {}
});

mp.events.add('client_httpServer_setData', (url, playerId, token) => {
    smartphoneExecute(`smartphone_setHttpServerData(${JSON.stringify(String(url || ''))}, ${parseInt(playerId, 10) || 0}, ${JSON.stringify(String(token || ''))});`);
});

// --- Neon preview (dump event name preserved: clent_*) ---
const vehicleNeonApp = { r: -1, g: -1, b: -1, lightColor: -1, timer: null };

mp.events.add('clent_smartphone_neon_set', (sId, gId, preview, r, g, b, lightColor) => {
    if (preview) {
        vehicleNeonApp.r = r;
        vehicleNeonApp.g = g;
        vehicleNeonApp.b = b;
        vehicleNeonApp.lightColor = lightColor;
    }

    const changedNeon = vehicleNeonApp.r !== r || vehicleNeonApp.g !== g || vehicleNeonApp.b !== b;
    const changedLight = vehicleNeonApp.lightColor !== lightColor;

    if (vehicleNeonApp.timer) {
        clearTimeout(vehicleNeonApp.timer);
        vehicleNeonApp.timer = null;
    }

    const vehicle = mp.vehicles.atRemoteId(gId);
    const pos = localPlayer.position;
    if (!vehicle || !vehicle.handle) return;
    if (mp.game.gameplay.getDistanceBetweenCoords(vehicle.position.x, vehicle.position.y, vehicle.position.z, pos.x, pos.y, pos.z, true) > 25) return;

    if (!vehicle.getIsEngineRunning()) {
        vehicle.setEngineOn(true, true, true);
        vehicle.setLights(0);
    }

    if (changedNeon) {
        vehicle.setNeonLightEnabled(0, true);
        vehicle.setNeonLightEnabled(1, true);
        vehicle.setNeonLightEnabled(2, true);
        vehicle.setNeonLightEnabled(3, true);
        vehicle.setNeonLightsColour(r, g, b);
    }

    if (changedLight) {
        if (lightColor === 255) vehicle.toggleMod(22, false);
        else {
            vehicle.toggleMod(22, true);
            mp.game.invoke('0xE41033B25D003A07', vehicle.handle, lightColor);
        }
    }

    if (changedNeon || changedLight) {
        vehicleNeonApp.timer = setTimeout(() => {
            vehicleNeonApp.timer = null;
            vehicleNeonApp.r = r;
            vehicleNeonApp.g = g;
            vehicleNeonApp.b = b;
            vehicleNeonApp.lightColor = lightColor;
            try {
                if (changedNeon && changedLight) {
                    mp.events.callRemote('server_smartphone_neon_update', sId, r, g, b, lightColor);
                } else if (changedNeon) {
                    mp.events.callRemote('server_smartphone_neon_update', sId, r, g, b);
                } else if (changedLight) {
                    mp.events.callRemote('server_smartphone_neon_update', sId, lightColor);
                }
            } catch (e) {}
        }, 3000);
    }
});

// --- Close via backspace (настройки HUD: SMARTPHONE_CLOSE) ---
try {
    mp.keys.bind(0x08, true, () => {
        if (!global.isPhoneOpen || global.chatActive) return;
        if (typeof global.binderFunctions.closeSmartphone === 'function') {
            global.binderFunctions.closeSmartphone();
        }
    });
} catch (e) {}

// --- phoneEmit relay for smartphone ---
global.smartphonePhoneEmit = function (eventName, ...args) {
    if (eventName === 'phone.notify') {
        const data = args[0];
        if (data && !global.isPhoneOpen) {
            pushHudInfoNotify(data.Name || 'Уведомление', data.Text || '');
        }
        return;
    }
};

global.lifeHudSmartphoneBridgeReady = true;
