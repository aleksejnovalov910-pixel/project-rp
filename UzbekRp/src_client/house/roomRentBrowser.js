const ROOM_RENT_BASE_URL = 'package://cef/room-rent-dump/';
const ROOM_RENT_LOCATIONS = [
    { id: 0, position: new mp.Vector3(500.40, -1965.33, 24.98) },
    { id: 1, position: new mp.Vector3(891.68, -2538.74, 28.44) },
    { id: 2, position: new mp.Vector3(-1070.80, -2003.50, 14.79) },
    { id: 3, position: new mp.Vector3(895.18, -882.86, 26.11) },
    { id: 4, position: new mp.Vector3(51.69, 6486.11, 31.43) }
];
const roomRentActionColshapes = [];
const roomRentBlips = new Map();

function clearRoomRentBlips() {
    roomRentBlips.forEach((blip) => {
        try {
            if (blip && mp.blips.exists(blip)) blip.destroy();
        } catch (e) {}
    });
    roomRentBlips.clear();
}

function syncRoomRentBlips(data) {
    clearRoomRentBlips();
    let points = data;
    if (typeof points === 'string') {
        try { points = JSON.parse(points); } catch (e) { points = []; }
    }
    if (!Array.isArray(points)) return;

    points.forEach((point) => {
        if (!point || point.id == null || !point.pos) return;
        const pos = new mp.Vector3(Number(point.pos.x), Number(point.pos.y), Number(point.pos.z || 0));
        const blip = mp.blips.new(374, pos, {
            alpha: 255,
            color: 5,
            name: point.title || 'Аренда помещения',
            shortRange: false,
            scale: 0.85
        });
        roomRentBlips.set(Number(point.id), blip);
    });
}

mp.events.add('client.roomRent.syncBlips', syncRoomRentBlips);
gm.events.add('client.roomRent.syncBlips', syncRoomRentBlips);

function setupRoomRentActionColshapes() {
    if (typeof global.ActionColshape !== 'function' || roomRentActionColshapes.length > 0) return;

    ROOM_RENT_LOCATIONS.forEach((location) => {
        const action = new global.ActionColshape(
            location.position,
            0,
            3.5,
            'Аренда помещения',
            () => mp.events.callRemote('server.roomRent.open', location.id)
        );
        roomRentActionColshapes.push(action);
    });
}

setupRoomRentActionColshapes();
mp.events.add('playerReady', setupRoomRentActionColshapes);



let roomRentBrowser = null;

let roomRentOpen = false;

let roomRentBrowserReady = false;

let roomRentState = null;



function parseRoomRentPayload(data) {

    if (data == null || data === '') return null;

    if (typeof data === 'object') return data;

    try {

        return JSON.parse(data);

    } catch (e) {

        return null;

    }

}



function buildRoomRentData(state) {

    const data = state || {};

    return {

        page: data.page || 'index.html',

        locationId: data.locationId != null ? data.locationId : -1,

        locationTitle: data.locationTitle || '',

        factionType: data.factionType || 'none',

        roomId: data.roomId || 'warehouse',

        balance: data.balance != null ? data.balance : 0,

        rent: data.rent != null ? data.rent : 1000,

        slotUpgrades: data.slotUpgrades != null ? data.slotUpgrades : 0,

        maxPayDays: data.maxPayDays != null ? data.maxPayDays : 7,

        ownedModules: data.ownedModules || {

            equipment: false,

            security: false,

            assistant: false,

        },

    };

}



function buildRoomRentQuery(data) {

    const params = new URLSearchParams();

    if (data.locationId != null && data.locationId >= 0) {

        params.set('locationId', String(data.locationId));

    }

    params.set('factionType', String(data.factionType || 'none'));

    if (data.roomId) params.set('roomId', String(data.roomId));

    if (data.balance != null) params.set('balance', String(data.balance));

    if (data.rent != null) params.set('rent', String(data.rent));

    if (data.slotUpgrades != null) params.set('slotUpgrades', String(data.slotUpgrades));

    if (data.maxPayDays != null) params.set('maxPayDays', String(data.maxPayDays));

    if (data.ownedModules) {

        params.set('equipment', data.ownedModules.equipment ? '1' : '0');

        params.set('security', data.ownedModules.security ? '1' : '0');

        params.set('assistant', data.ownedModules.assistant ? '1' : '0');

    }

    return params.toString();

}



function getRoomRentPageUrl(state) {

    const rentData = buildRoomRentData(state);

    const page = rentData.page || 'index.html';

    return `${ROOM_RENT_BASE_URL}${page}?${buildRoomRentQuery(rentData)}&v=${Date.now()}`;

}



function ensureRoomRentBrowser(state) {

    const pageUrl = getRoomRentPageUrl(state);



    if (roomRentBrowser && mp.browsers.exists(roomRentBrowser)) {

        try {

            roomRentBrowser.active = true;

            if (typeof roomRentBrowser.mouseInputEnabled !== 'undefined') {

                roomRentBrowser.mouseInputEnabled = true;

            }

            if (typeof roomRentBrowser.inputEnabled !== 'undefined') {

                roomRentBrowser.inputEnabled = true;

            }

            roomRentBrowser.execute(`window.location.href=${JSON.stringify(pageUrl)};`);

        } catch (e) {}

        return roomRentBrowser;

    }



    roomRentBrowserReady = false;

    roomRentBrowser = mp.browsers.new(pageUrl);



    try {

        roomRentBrowser.markAsChat = false;

        roomRentBrowser.active = true;

        if (typeof roomRentBrowser.mouseInputEnabled !== 'undefined') {

            roomRentBrowser.mouseInputEnabled = true;

        }

        if (typeof roomRentBrowser.inputEnabled !== 'undefined') {

            roomRentBrowser.inputEnabled = true;

        }

    } catch (e) {}



    setTimeout(() => {

        roomRentBrowserReady = true;

    }, 450);



    return roomRentBrowser;

}



function execRoomRentBrowser(code) {

    const browser = ensureRoomRentBrowser(roomRentState || {});

    if (!browser) return;

    try {

        browser.execute(code);

    } catch (e) {

        mp.events.callRemote('client_trycatch', 'house/roomRentBrowser', 'execRoomRentBrowser', e.toString());

    }

}



function bootRoomRentPage(state, attempt = 0) {

    const rentData = buildRoomRentData(state);

    roomRentState = rentData;



    const payloadJson = JSON.stringify(rentData);

    execRoomRentBrowser(`(function(){

        try {

            window.__ROOM_RENT_DATA__ = ${payloadJson};

            window.__roomRentTrigger = function(eventName, payload) {

                if (typeof mp !== 'undefined' && mp && typeof mp.trigger === 'function') {

                    if (payload === undefined || payload === null) {

                        mp.trigger(eventName);

                    } else if (typeof payload === 'string') {

                        mp.trigger(eventName, payload);

                    } else {

                        mp.trigger(eventName, JSON.stringify(payload));

                    }

                }

            };

            document.documentElement.classList.add('room-rent-ingame');

            document.body.classList.add('room-rent-ingame');

            if (window.RoomRent && typeof window.RoomRent.refreshFromServer === 'function') {

                window.RoomRent.refreshFromServer(${payloadJson});

            } else if (window.RoomRent && typeof window.RoomRent.bootSelectionPage === 'function') {

                window.RoomRent.bootSelectionPage();

            }

        } catch (e) {

            console.error('[room-rent]', e);

        }

    })()`);



    if (attempt >= 12 || roomRentBrowserReady) return;



    setTimeout(() => {

        if (!roomRentOpen) return;

        bootRoomRentPage(state, attempt + 1);

    }, 120);

}



function openRoomRentMenu(data) {

    try {

        if (!roomRentOpen && global.menuCheck && global.menuCheck()) {
            if (typeof global.menuClose === 'function') global.menuClose();
            mp.gui.emmit('try { if (window.router && window.router.setHud) window.router.setHud(); } catch(e) {}');
        }



        const parsed = parseRoomRentPayload(data);

        if (!parsed) return;



        if (typeof global.cefPrepareForMenu === 'function') {

            global.cefPrepareForMenu();

        }



        ensureRoomRentBrowser(parsed);

        roomRentOpen = true;
        bootRoomRentPage(parsed);



        global.menuOpen(true);
        if (typeof mp.gui.cursor !== 'undefined') mp.gui.cursor.visible = true;



        if (typeof global.ensureCefMouseInput === 'function') {

            global.ensureCefMouseInput();

        }

    } catch (e) {

        roomRentOpen = false;

        mp.events.callRemote('client_trycatch', 'house/roomRentBrowser', 'openRoomRentMenu', e.toString());

    }

}



function closeRoomRentMenu(isServerRemote = true) {

    if (!roomRentOpen) return;



    roomRentOpen = false;

    roomRentState = null;



    if (roomRentBrowser && mp.browsers.exists(roomRentBrowser)) {

        try {

            roomRentBrowser.destroy();

        } catch (e) {}

    }

    roomRentBrowser = null;
    roomRentBrowserReady = false;

    global.menuClose();
    mp.events.call('showHUD', true);

    if (isServerRemote) {

        try {

            mp.events.callRemote('server.roomRent.close');

        } catch (e) {}

    }

}



function enrichRoomRentPayload(payload) {

    const parsed = parseRoomRentPayload(payload) || {};

    if (roomRentState && parsed.locationId == null) {

        parsed.locationId = roomRentState.locationId;

    }

    if (roomRentState && !parsed.factionType) {

        parsed.factionType = roomRentState.factionType;

    }

    if (roomRentState && !parsed.roomId) {

        parsed.roomId = roomRentState.roomId;

    }

    return parsed;

}



function forwardRoomRentEvent(remoteEvent, payload) {

    const parsed = enrichRoomRentPayload(payload);

    mp.events.callRemote(remoteEvent, JSON.stringify(parsed));

}



function bindRoomRentCloseMenu() {

    const handler = () => closeRoomRentMenu(true);

    mp.events.add('client.roomRent.closeMenu', handler);

    gm.events.add('client.roomRent.closeMenu', handler);

}



bindRoomRentCloseMenu();



mp.events.add('client.roomRent.open', openRoomRentMenu);

gm.events.add('client.roomRent.open', openRoomRentMenu);



mp.events.add('client.roomRent.close', (isServerRemote) => {

    closeRoomRentMenu(isServerRemote !== false);

});

gm.events.add('client.roomRent.close', (isServerRemote) => {

    closeRoomRentMenu(isServerRemote !== false);

});



mp.events.add('client.roomRent.buy', (payload) => forwardRoomRentEvent('server.roomRent.buy', payload));

mp.events.add('client.roomRent.pay', (payload) => forwardRoomRentEvent('server.roomRent.pay', payload));

mp.events.add('client.roomRent.enter', (payload) => forwardRoomRentEvent('server.roomRent.enter', payload));

mp.events.add('client.roomRent.cancel', (payload) => forwardRoomRentEvent('server.roomRent.cancel', payload));

mp.events.add('client.roomRent.upgradeBuy', (payload) => forwardRoomRentEvent('server.roomRent.upgradeBuy', payload));

mp.events.add('client.roomRent.warehouseSort', (payload) => forwardRoomRentEvent('server.roomRent.warehouseSort', payload));



gm.events.add('client.houseinfo.close', () => {

    if (roomRentOpen) closeRoomRentMenu(false);

});



global.openRoomRentMenu = openRoomRentMenu;

global.closeRoomRentMenu = closeRoomRentMenu;

global.isRoomRentMenuOpen = () => roomRentOpen;

