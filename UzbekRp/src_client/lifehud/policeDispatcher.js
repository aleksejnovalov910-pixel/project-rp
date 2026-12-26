const POLICE_DISPATCHER_URL = 'package://cef/FactionPoliceDispatcher/index.html';

let policeDispatcherBrowser = null;
let policeDispatcherOpen = false;
let policeDispatcherCalls = [];
let policeDispatcherOverlayKeepAlive = null;

function policeDispatcherBrowserExists() {
    try {
        return !!policeDispatcherBrowser && mp.browsers.exists(policeDispatcherBrowser);
    } catch (e) {
        return false;
    }
}

function ensurePoliceDispatcherInput() {
    if (!policeDispatcherBrowserExists()) return;
    try {
        policeDispatcherBrowser.active = true;
        policeDispatcherBrowser.markAsChat = false;
        policeDispatcherBrowser.mouseInputEnabled = true;
        if (typeof policeDispatcherBrowser.inputEnabled !== 'undefined') {
            policeDispatcherBrowser.inputEnabled = true;
        }
    } catch (e) {}
}

function keepPoliceDispatcherOnTop() {
    if (!policeDispatcherOpen) return;
    // Keep main CEF active (HUD) — only steal mouse to overlay
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
    ensurePoliceDispatcherInput();
}

function startPoliceDispatcherOverlayKeepAlive() {
    if (policeDispatcherOverlayKeepAlive) return;
    keepPoliceDispatcherOnTop();
    policeDispatcherOverlayKeepAlive = setInterval(keepPoliceDispatcherOnTop, 250);
}

function stopPoliceDispatcherOverlayKeepAlive() {
    if (!policeDispatcherOverlayKeepAlive) return;
    clearInterval(policeDispatcherOverlayKeepAlive);
    policeDispatcherOverlayKeepAlive = null;
}

function parsePoliceCalls(raw) {
    let data = raw;
    if (Array.isArray(data) && data.length === 1 && typeof data[0] === 'string') data = data[0];
    if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) { data = []; }
    }
    return Array.isArray(data) ? data : [];
}

function pushCallsToBrowser(calls) {
    policeDispatcherCalls = parsePoliceCalls(calls);
    if (!policeDispatcherOpen) return;
    const json = JSON.stringify(policeDispatcherCalls);
    [0, 50, 150, 350, 700].forEach((delay) => {
        setTimeout(() => {
            if (!policeDispatcherOpen || !policeDispatcherBrowserExists()) return;
            try {
                ensurePoliceDispatcherInput();
                policeDispatcherBrowser.execute(
                    `window.factionPoliceDispatcherSetCalls && window.factionPoliceDispatcherSetCalls(${json})`
                );
            } catch (e) {}
        }, delay);
    });
}

function openPoliceDispatcher(raw) {
    try {
        // Defensive: clear leftover circle blur if user came from M-menu
        try { mp.game.graphics.transitionFromBlurred(0); } catch (e) {}
        if (global.circleOpen && typeof global.CloseCircle === 'function') {
            try { global.CloseCircle(true); } catch (e) {}
        }

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        policeDispatcherOpen = true;

        if (!policeDispatcherBrowserExists()) {
            policeDispatcherBrowser = mp.browsers.new(`${POLICE_DISPATCHER_URL}?v=${Date.now()}`);
        }
        ensurePoliceDispatcherInput();
        // Overlay only — keep game HUD visible (no hide / no dim)
        if (typeof global.menuOpen === 'function') global.menuOpen();
        else global.menuOpened = true;
        global.lifeHudKeepHudWhileMenu = true;
        startPoliceDispatcherOverlayKeepAlive();
        mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);
        // Push after browser has time to boot MenuManager
        pushCallsToBrowser(raw);
        setTimeout(() => pushCallsToBrowser(raw), 400);
        setTimeout(() => pushCallsToBrowser(raw), 1000);
    } catch (e) {
        policeDispatcherOpen = false;
        stopPoliceDispatcherOverlayKeepAlive();
        global.lifeHudKeepHudWhileMenu = false;
        global.menuOpened = false;
        mp.gui.cursor.visible = false;
        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
        mp.events.callRemote('client_trycatch', 'lifehud/policeDispatcher', 'open', e.toString());
    }
}

function closePoliceDispatcher() {
    if (!policeDispatcherOpen) return;
    policeDispatcherOpen = false;
    stopPoliceDispatcherOverlayKeepAlive();
    if (policeDispatcherBrowserExists()) {
        try {
            policeDispatcherBrowser.execute(
                'window.factionPoliceDispatcherClose && window.factionPoliceDispatcherClose()'
            );
            policeDispatcherBrowser.active = false;
            policeDispatcherBrowser.mouseInputEnabled = false;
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

function bindEvt(name, handler) {
    mp.events.add(name, handler);
    gm.events.add(name, handler);
}

bindEvt('client.faction_police_dispatcher.open', openPoliceDispatcher);
bindEvt('client.faction_police_dispatcher.update', (payload) => {
    if (policeDispatcherOpen) pushCallsToBrowser(payload);
});
bindEvt('client.faction_police_dispatcher.close', closePoliceDispatcher);
bindEvt('client.faction_police_dispatcher.searchResult', (json) => {
    if (!policeDispatcherOpen || !policeDispatcherBrowserExists()) return;
    let payload = json;
    if (typeof payload === 'string') {
        try { payload = JSON.parse(payload); } catch (e) { payload = { error: 'Ошибка данных' }; }
    }
    try {
        policeDispatcherBrowser.execute(
            `window.factionPoliceDispatcherSetSearch && window.factionPoliceDispatcherSetSearch(${JSON.stringify(payload)})`
        );
    } catch (e) {}
});
bindEvt('client.faction_police_dispatcher.gpsResult', (json, status) => {
    if (!policeDispatcherOpen || !policeDispatcherBrowserExists()) return;
    let list = json;
    if (typeof list === 'string') {
        try { list = JSON.parse(list); } catch (e) { list = []; }
    }
    try {
        policeDispatcherBrowser.execute(
            `window.factionPoliceDispatcherSetGps && window.factionPoliceDispatcherSetGps(${JSON.stringify(list || [])}, ${status ? 'true' : 'false'})`
        );
    } catch (e) {}
});

bindEvt('client_faction_police_dispatcher_ready', () => {
    pushCallsToBrowser(policeDispatcherCalls);
});
bindEvt('client_faction_police_dispatcher_close', closePoliceDispatcher);
bindEvt('client_faction_police_dispatcher_select', (id) => {
    mp.events.callRemote('server_faction_police_dispatcher_selectCall', Number(id));
});
bindEvt('client_faction_police_dispatcher_search', (type, text) => {
    mp.events.callRemote('server_faction_police_searchData', Number(type) || 0, String(text || ''));
});
bindEvt('client_faction_police_dispatcher_code', (code) => {
    mp.events.callRemote('server_policeCall_sendCode', Number(code));
});
bindEvt('client_faction_police_dispatcher_cancelCode', () => {
    mp.events.callRemote('server_policeCall_cancel');
});
bindEvt('client_faction_police_dispatcher_gpsList', () => {
    mp.events.callRemote('server_police_gpsTracker_list');
});
bindEvt('client_faction_police_dispatcher_gpsDelete', (id) => {
    mp.events.callRemote('server_police_gpsTracker_delete', Number(id));
});
bindEvt('client_faction_police_dispatcher_gpsActive', (id) => {
    // client-side track placeholder — waypoint to unit if server sends pos later
    mp.events.call('notify', 2, 9, `Слежение за юнитом #${id}`, 3000);
});
bindEvt('client_faction_police_dispatcher_gpsDisable', () => {});

const policeGpsTrackerBlips = {};
mp.events.add('client.police.gpsTracker.attach', (vehicle, id) => {
    try {
        const tid = Number(id);
        if (policeGpsTrackerBlips[tid]) {
            try { policeGpsTrackerBlips[tid].destroy(); } catch (e) {}
        }
        if (!vehicle || !mp.vehicles.exists(vehicle)) return;
        policeGpsTrackerBlips[tid] = mp.blips.new(225, vehicle.position, {
            name: `Трекер #${tid}`,
            color: 3,
            scale: 0.8,
            shortRange: false,
            dimension: 0,
        });
        try { policeGpsTrackerBlips[tid].setRoute(true); } catch (e) {}
    } catch (e) {}
});
mp.events.add('client.police.gpsTracker.detach', (id) => {
    try {
        const tid = Number(id);
        if (policeGpsTrackerBlips[tid]) {
            try { policeGpsTrackerBlips[tid].destroy(); } catch (e) {}
            delete policeGpsTrackerBlips[tid];
        }
    } catch (e) {}
});

// MenuManager may also fire this for our menu name
mp.events.add('client_lscMenu_taskClose', (page) => {
    if (String(page) === 'faction_police_dispatcher') closePoliceDispatcher();
});

global.openPoliceDispatcher = openPoliceDispatcher;
global.closePoliceDispatcher = closePoliceDispatcher;
