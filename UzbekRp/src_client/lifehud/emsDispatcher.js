const EMS_DISPATCHER_URL = 'package://cef/FactionEmsDispatcher/index.html';

let emsDispatcherBrowser = null;
let emsDispatcherOpen = false;
let emsDispatcherCalls = [];
let emsDispatcherOverlayKeepAlive = null;

function emsDispatcherBrowserExists() {
    try {
        return !!emsDispatcherBrowser && mp.browsers.exists(emsDispatcherBrowser);
    } catch (e) {
        return false;
    }
}

function ensureEmsDispatcherInput() {
    if (!emsDispatcherBrowserExists()) return;
    try {
        emsDispatcherBrowser.active = true;
        emsDispatcherBrowser.markAsChat = false;
        emsDispatcherBrowser.mouseInputEnabled = true;
        if (typeof emsDispatcherBrowser.inputEnabled !== 'undefined') {
            emsDispatcherBrowser.inputEnabled = true;
        }
    } catch (e) {}
}

function keepEmsDispatcherOnTop() {
    if (!emsDispatcherOpen) return;
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
    ensureEmsDispatcherInput();
}

function startEmsDispatcherOverlayKeepAlive() {
    if (emsDispatcherOverlayKeepAlive) return;
    keepEmsDispatcherOnTop();
    emsDispatcherOverlayKeepAlive = setInterval(keepEmsDispatcherOnTop, 250);
}

function stopEmsDispatcherOverlayKeepAlive() {
    if (!emsDispatcherOverlayKeepAlive) return;
    clearInterval(emsDispatcherOverlayKeepAlive);
    emsDispatcherOverlayKeepAlive = null;
}

function parseEmsDispatcherPayload(raw) {
    let data = raw;
    if (Array.isArray(data) && data.length === 1 && typeof data[0] === 'string') {
        data = data[0];
    }
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch (e) {
            data = [];
        }
    }
    return Array.isArray(data) ? data : [];
}

function enrichEmsDispatcherCall(call) {
    const item = call && typeof call === 'object' ? call : {};
    const localPlayer = global.localplayer || (mp.players && mp.players.local);
    let distance = Number(item.dist) || 0;
    let streetName = String(item.streetName || '');

    if (localPlayer && item.x != null && item.y != null && item.z != null) {
        const position = localPlayer.position;
        const dx = Number(position.x) - Number(item.x);
        const dy = Number(position.y) - Number(item.y);
        const dz = Number(position.z) - Number(item.z);
        distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

        try {
            const street = mp.game.pathfind.getStreetNameAtCoord(
                Number(item.x), Number(item.y), Number(item.z), 0, 0
            );
            streetName = mp.game.ui.getStreetNameFromHashKey(street.streetName) || streetName;
        } catch (e) {}
    }

    return {
        ...item,
        name: String(item.name || 'Пациент'),
        streetName: streetName || 'Неизвестная улица',
        dist: Math.max(0, Math.round(distance)),
        medic: String(item.medic || ''),
        canCancel: item.canCancel !== false,
    };
}

function setEmsDispatcherCalls(raw) {
    emsDispatcherCalls = parseEmsDispatcherPayload(raw).map(enrichEmsDispatcherCall);
    if (!emsDispatcherOpen) return;
    const json = JSON.stringify(emsDispatcherCalls);
    [0, 50, 150, 350, 700].forEach((delay) => {
        setTimeout(() => {
            if (!emsDispatcherOpen || !emsDispatcherBrowserExists()) return;
            try {
                ensureEmsDispatcherInput();
                emsDispatcherBrowser.execute(
                    `window.factionEmsDispatcherSetCalls && window.factionEmsDispatcherSetCalls(${json})`
                );
            } catch (e) {}
        }, delay);
    });
}

function openEmsDispatcher(raw) {
    try {
        try { mp.game.graphics.transitionFromBlurred(0); } catch (e) {}
        if (global.circleOpen && typeof global.CloseCircle === 'function') {
            try { global.CloseCircle(true); } catch (e) {}
        }

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        emsDispatcherOpen = true;
        setEmsDispatcherCalls(raw);

        if (!emsDispatcherBrowserExists()) {
            emsDispatcherBrowser = mp.browsers.new(`${EMS_DISPATCHER_URL}?v=${Date.now()}`);
        }
        ensureEmsDispatcherInput();
        // Overlay only — keep game HUD visible (same as police dispatcher)
        global.menuOpened = true;
        global.lifeHudKeepHudWhileMenu = true;
        startEmsDispatcherOverlayKeepAlive();
        mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);
    } catch (e) {
        emsDispatcherOpen = false;
        stopEmsDispatcherOverlayKeepAlive();
        global.lifeHudKeepHudWhileMenu = false;
        global.menuOpened = false;
        mp.gui.cursor.visible = false;
        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
        mp.events.callRemote('client_trycatch', 'lifehud/emsDispatcher', 'open', e.toString());
    }
}

function closeEmsDispatcher() {
    if (!emsDispatcherOpen) return;
    emsDispatcherOpen = false;
    stopEmsDispatcherOverlayKeepAlive();
    if (emsDispatcherBrowserExists()) {
        try {
            emsDispatcherBrowser.execute(
                'window.factionEmsDispatcherClose && window.factionEmsDispatcherClose()'
            );
            emsDispatcherBrowser.active = false;
            emsDispatcherBrowser.mouseInputEnabled = false;
        } catch (e) {}
    }
    global.menuOpened = false;
    global.lifeHudKeepHudWhileMenu = false;
    mp.gui.cursor.visible = false;
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
    try { mp.game.graphics.transitionFromBlurred(0); } catch (e) {}
}

function selectEmsDispatcherCall(targetId) {
    if (!emsDispatcherOpen) return;
    const id = Number(targetId);
    if (!Number.isFinite(id)) return;
    mp.events.callRemote('server_faction_ems_dispatcher_select', id);
}

function bindEmsDispatcherEvent(name, handler) {
    mp.events.add(name, handler);
    gm.events.add(name, handler);
}

bindEmsDispatcherEvent('client.faction_ems_dispatcher.open', openEmsDispatcher);
bindEmsDispatcherEvent('client.faction_ems_dispatcher.update', (payload) => {
    if (emsDispatcherOpen) setEmsDispatcherCalls(payload);
});
bindEmsDispatcherEvent('client.faction_ems_dispatcher.close', closeEmsDispatcher);
bindEmsDispatcherEvent('client.faction_ems_dispatcher.select', selectEmsDispatcherCall);
bindEmsDispatcherEvent('client_faction_ems_dispatcher_close', closeEmsDispatcher);
bindEmsDispatcherEvent('client_faction_ems_dispatcher_select', selectEmsDispatcherCall);
bindEmsDispatcherEvent('client_faction_ems_dispatcher_ready', () => {
    setEmsDispatcherCalls(emsDispatcherCalls);
});

mp.events.add('client_lscMenu_taskClose', (page) => {
    if (String(page) === 'faction_ems_dispatcher') closeEmsDispatcher();
});

global.openEmsDispatcher = openEmsDispatcher;
global.closeEmsDispatcher = closeEmsDispatcher;
