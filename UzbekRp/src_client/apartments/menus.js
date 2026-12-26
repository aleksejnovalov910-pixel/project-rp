const APARTMENT_MENUS = ['apartmentsHouseMenu', 'apartmentsMenu', 'apartmentsElevator', 'apartmentsDoorMenu', 'apartmentsBuyMenu'];

const rpcOk = (data) => ({ error: false, data: data == null ? true : data });
const rpcErr = (text) => ({ error: true, errorText: String(text || 'Ошибка') });

function parseMenuData(data) {
    if (data == null || data === '') return {};
    if (typeof data === 'object') return data;
    try {
        return JSON.parse(data);
    } catch (e) {
        return data;
    }
}

function ensureApartmentMenusBoot() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function closeApartmentMenu(menuName) {
    if (menuName === 'apartmentsDoorMenu' || menuName === 'apartmentsBuyMenu') {
        if (typeof global.closeApartmentsDoorMenu === 'function') {
            global.closeApartmentsDoorMenu();
            return;
        }
    }
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu(menuName);
    }
    global.menuClose();
}

function bindApartmentTrigger(name, handler) {
    // gm.events.add wraps mp._events.add once — don't also mp.events.add (double fire).
    gm.events.add(name, handler);
}

function registerApartmentRpc(name, handler) {
    try {
        if (!global.rpc || typeof global.rpc.register !== 'function') return;
        global.rpc.register(name, async (...args) => {
            try {
                return await handler(...args);
            } catch (e) {
                return rpcErr(e);
            }
        });
    } catch (e) {}
}

function handleElevatorFloor(floor) {
    if (typeof global.apartmentsHandleElevatorFloor === 'function') {
        global.apartmentsHandleElevatorFloor(floor);
        return;
    }

    const floorNum = parseInt(floor, 10);
    if (floorNum === -1) {
        mp.events.callRemote('server_apartmentsEntrance_exit');
    } else if (floorNum === -2) {
        mp.events.callRemote('server_apartments_garage_enter');
    } else if (floorNum > 0) {
        mp.events.callRemote('server_apartments_elevatorFloor', floorNum);
    }
}

function showApartmentMenuWrapper(wrapperId) {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('${wrapperId}');
        if(!wrap) return;
        wrap.style.display='flex';
        wrap.style.pointerEvents='auto';
        wrap.style.visibility='visible';
        wrap.style.opacity='1';
        document.body.classList.add('lifehud-embedded-menu-front');
    })()`);
}

function openApartmentMenuDirect(config) {
    const { menuName, wrapperId, globalName, data } = config;

    ensureApartmentMenusBoot();

    const payload = parseMenuData(data);
    const payloadJson = JSON.stringify(payload || {});

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu(menuName, payload);
    }

    showApartmentMenuWrapper(wrapperId);

    mp.gui.emmit(`(function(){
        var data=${payloadJson};
        function tryOpen(){
            if(window.${globalName} && typeof window.${globalName}.load==='function'){
                window.${globalName}.load(data);
                return true;
            }
            return false;
        }
        if(tryOpen()) return;
        var tries=0;
        var timer=setInterval(function(){
            tries++;
            if(tryOpen()||tries>50) clearInterval(timer);
        },100);
    })()`);

    global.menuOpen(true);
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);
}

function openApartmentDoorMenu(data) {
    if (typeof global.openApartmentDoorMenu === 'function') {
        global.openApartmentDoorMenu(data);
    }
}

function openApartmentHouseMenu(data) {
    openApartmentMenuDirect({
        menuName: 'apartmentsHouseMenu',
        wrapperId: 'apartmentsHouseMenuWrapper',
        globalName: 'apartmentsHouseMenu',
        data,
    });
}

function openApartmentElevatorMenu(data) {
    openApartmentMenuDirect({
        menuName: 'apartmentsElevator',
        wrapperId: 'apartmentsElevatorWrapper',
        globalName: 'apartmentsElevatorMenu',
        data,
    });
}

function registerApartmentDoorMenuEvents(eventName) {
    // handled in doorMenuBrowser.js
}

registerApartmentDoorMenuEvents('client.apartments.doorMenu.open');
registerApartmentDoorMenuEvents('client.apartments.buyMenu.open');

gm.events.add('client.apartments.entranceMenu.open', (data) => {
    try {
        // Entrance must open even if another HUD menu left menuCheck stuck
        if (typeof global.menuClose === 'function') {
            try { global.menuClose(false); } catch (e) {}
        }
        openApartmentHouseMenu(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', 'entranceMenu.open', e.toString());
    }
});

mp.events.add('client.apartments.entranceMenu.open', (data) => {
    try {
        if (typeof global.menuClose === 'function') {
            try { global.menuClose(false); } catch (e) {}
        }
        openApartmentHouseMenu(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', 'entranceMenu.open.mp', e.toString());
    }
});

gm.events.add('client.apartments.menu.open', (data) => {
    try {
        if (global.menuCheck && global.menuCheck()) return;
        openApartmentMenuDirect({
            menuName: 'apartmentsMenu',
            wrapperId: 'apartmentsMenuWrapper',
            globalName: 'apartmentsMenu',
            data,
        });
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', 'menu.open', e.toString());
    }
});

gm.events.add('client.apartments.elevator.open', (data) => {
    try {
        if (typeof global.menuClose === 'function') {
            try { global.menuClose(false); } catch (e) {}
        }
        openApartmentElevatorMenu(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', 'elevator.open', e.toString());
    }
});

mp.events.add('client.apartments.elevator.open', (data) => {
    try {
        if (typeof global.menuClose === 'function') {
            try { global.menuClose(false); } catch (e) {}
        }
        openApartmentElevatorMenu(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', 'elevator.open.mp', e.toString());
    }
});

gm.events.add('client.apartments.entranceMenu.close', () => {
    closeApartmentMenu('apartmentsHouseMenu');
});

gm.events.add('client.apartments.menu.close', () => {
    closeApartmentMenu('apartmentsMenu');
});

gm.events.add('client.apartments.elevator.close', () => {
    closeApartmentMenu('apartmentsElevator');
});

bindApartmentTrigger('__client_apartmentsElevator_floor', (floor) => {
    try {
        closeApartmentMenu('apartmentsElevator');
        handleElevatorFloor(floor);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', '__client_apartmentsElevator_floor', e.toString());
    }
});

bindApartmentTrigger('__client_apartmentsHouseMenu_enter', (buildingId) => {
    try {
        closeApartmentMenu('apartmentsHouseMenu');
        mp.events.callRemote('server_apartmentsEntrance_enter', parseInt(buildingId, 10) || 0);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/menus', '__client_apartmentsHouseMenu_enter', e.toString());
    }
});

bindApartmentTrigger('__client_apartmentsMenu_close', () => {
    closeApartmentMenu('apartmentsMenu');
});

registerApartmentRpc('server_apartmentsEntrance_enter', async (buildingId) => {
    mp.events.callRemote('server_apartmentsEntrance_enter', parseInt(buildingId, 10) || 0);
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_toggleDoor', async (lock) => {
    mp.events.callRemote('server_apartment_toggleDoor', lock);
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_toggleWarehouse', async (lock) => {
    mp.events.callRemote('server_apartment_toggleWarehouse', lock);
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_sellToGov', async () => {
    closeApartmentMenu('apartmentsMenu');
    mp.events.callRemote('server_apartment_sellToGov');
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_startFurnitureMenu', async () => {
    closeApartmentMenu('apartmentsMenu');
    mp.events.callRemote('server_apartment_startFurnitureMenu');
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_change', async (typeIndex) => {
    mp.events.callRemote('server_apartment_change', parseInt(typeIndex, 10) || 0);
    closeApartmentMenu('apartmentsMenu');
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_setObject', async (objectId) => {
    closeApartmentMenu('apartmentsMenu');
    mp.events.callRemote('server_apartment_setObject', objectId);
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_removeObject', async (objectId) => {
    mp.events.callRemote('server_apartment_removeObject', parseInt(objectId, 10) || 0);
    return rpcOk(true);
});

registerApartmentRpc('server_apartment_sellObject', async (objectId) => {
    mp.events.callRemote('server_apartment_sellObject', parseInt(objectId, 10) || 0);
    return rpcOk(true);
});

registerApartmentRpc('server_apartments_openMenu', async () => {
    mp.events.callRemote('server_apartments_openMenu');
    return rpcOk(true);
});

gm.events.add('client_menuManager_taskClose', (menuName) => {
    if (!APARTMENT_MENUS.includes(menuName)) return;
    closeApartmentMenu(menuName);
});

global.closeApartmentsHouseMenu = () => closeApartmentMenu('apartmentsHouseMenu');
global.closeApartmentsMenu = () => closeApartmentMenu('apartmentsMenu');
global.closeApartmentsElevatorMenu = () => closeApartmentMenu('apartmentsElevator');
