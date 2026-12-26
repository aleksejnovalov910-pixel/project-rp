require('./config.js');
require('./entrances.js');
require('./interiors.js');
require('./doorMenuBrowser.js');
require('./menus.js');
require('./furniture.js');

global.canOpenApartmentMenu = false;

function bindApartmentClientEvent(name, handler) {
    gm.events.add(name, handler);
}

bindApartmentClientEvent('client.apartments.setInteractShape', (type, index, listId) => {
    try {
        if (typeof global.apartmentsSetInteractShape === 'function') {
            global.apartmentsSetInteractShape(type, index, listId);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/index', 'setInteractShape', e.toString());
    }
});

bindApartmentClientEvent('client.apartments.clearInteractShape', () => {
    try {
        if (typeof global.apartmentsClearInteractShape === 'function') {
            global.apartmentsClearInteractShape();
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/index', 'clearInteractShape', e.toString());
    }
});

function cleanupApartmentMenus() {
    if (typeof global.closeApartmentsDoorMenu === 'function') global.closeApartmentsDoorMenu();
    if (typeof global.closeApartmentsHouseMenu === 'function') global.closeApartmentsHouseMenu();
    if (typeof global.closeApartmentsMenu === 'function') global.closeApartmentsMenu();
    if (typeof global.closeApartmentsElevatorMenu === 'function') global.closeApartmentsElevatorMenu();
}

gm.events.add('client.apartments.exitLobby', () => {
    try {
        if (typeof global.apartmentsExitLobby === 'function') global.apartmentsExitLobby();
        cleanupApartmentMenus();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/index', 'exitLobby', e.toString());
    }
});

bindApartmentClientEvent('client.apartments.exitUnit', () => {
    try {
        global.canOpenApartmentMenu = false;
        if (typeof global.apartmentsExitUnit === 'function') global.apartmentsExitUnit();
        cleanupApartmentMenus();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/index', 'exitUnit', e.toString());
    }
});

gm.events.add('client.apartments.cleanup', () => {
    try {
        if (typeof global.apartmentsExitLobby === 'function') global.apartmentsExitLobby();
        if (typeof global.apartmentsExitUnit === 'function') global.apartmentsExitUnit();
        if (typeof global.apartmentsExitGarage === 'function') global.apartmentsExitGarage();
        cleanupApartmentMenus();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/index', 'cleanup', e.toString());
    }
});
