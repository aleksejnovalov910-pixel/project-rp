const GMENU_FACTION = {

    POLICE: 1,

    ARMY: 2,

    GANG: 3,

    MAFIA: 4,

    NEWS: 5,

    CITY: 6,

    EMS: 7,

    PRISON: 9,

};



const GANG_FRACTIONS = new Set([1, 2, 3, 4, 5, 19]);

const MAFIA_FRACTIONS = new Set([10, 11, 12, 13, 16]);

const POLICE_FRACTIONS = new Set([7, 9, 18]);



const FRACTION_CODE = {

    6: 'F_LSCITYHALL',

    7: 'F_LSPD',

    8: 'F_EMS',

    9: 'F_FIB',

    14: 'F_LSARMY',

    15: 'F_NEWS',

    17: 'F_PRISON',

    18: 'F_LSSD',

};



function fractionToGMenu(fractionId) {

    const id = Number(fractionId) || 0;

    if (!id) return { playerFaction: '', playerFactionType: 0 };



    if (POLICE_FRACTIONS.has(id)) {

        return { playerFaction: FRACTION_CODE[id] || 'F_LSPD', playerFactionType: GMENU_FACTION.POLICE };

    }

    if (id === 14) {

        return { playerFaction: FRACTION_CODE[14], playerFactionType: GMENU_FACTION.ARMY };

    }

    if (GANG_FRACTIONS.has(id)) {

        return { playerFaction: 'F_GANG', playerFactionType: GMENU_FACTION.GANG };

    }

    if (MAFIA_FRACTIONS.has(id)) {

        return { playerFaction: 'F_MAFIA', playerFactionType: GMENU_FACTION.MAFIA };

    }

    if (id === 15) {

        return { playerFaction: FRACTION_CODE[15], playerFactionType: GMENU_FACTION.NEWS };

    }

    if (id === 6) {

        return { playerFaction: FRACTION_CODE[6], playerFactionType: GMENU_FACTION.CITY };

    }

    if (id === 8) {

        return { playerFaction: FRACTION_CODE[8], playerFactionType: GMENU_FACTION.EMS };

    }

    if (id === 17) {

        return { playerFaction: FRACTION_CODE[17], playerFactionType: GMENU_FACTION.PRISON };

    }



    return { playerFaction: '', playerFactionType: 0 };

}



function readEntityFlag(entity, key, fallback = false) {

    try {

        if (!entity || !entity.doesExist || !entity.doesExist()) return fallback;

        const value = entity.getVariable ? entity.getVariable(key) : undefined;

        if (value === undefined || value === null) return fallback;

        return !!value;

    } catch (e) {

        return fallback;

    }

}



function readVehicleDoorOpen(vehicle, doorIndex) {

    try {

        if (!vehicle || !vehicle.doesExist || !vehicle.doesExist()) return false;

        let data = vehicle.getVariable('vDoor');

        if (global.IsJsonString && global.IsJsonString(data)) {

            data = JSON.parse(data);

            if (data && data[doorIndex] !== undefined) return data[doorIndex] === 1;

        }

        if (vehicle.handle) return vehicle.getDoorAngleRatio(doorIndex) > 0.1;

    } catch (e) {}

    return false;

}



function isAtGasStation() {
    try {
        if (global.atGasStationColshape) return true;
        if (global.isEnter === 'GasStation') return true;
        if (typeof global.isNearGasStationZone === 'function' && global.isNearGasStationZone()) return true;
        return false;
    } catch (e) {
        return false;
    }
}
global.isAtGasStation = isAtGasStation;



global.atGasStationColshape = false;

gm.events.add('client.gasStation.at', (state) => {

    global.atGasStationColshape = !!state;

});



let gmenuActive = false;
global.lifeHudGMenuOpen = false;

let gmenuSuppressUiClosed = false;

function setGMenuActive(active) {
	gmenuActive = !!active;
	global.lifeHudGMenuOpen = gmenuActive;
	// OpenCircle kept HUD via isPopup; GMenu must too (render hides on menuOpened).
	global.isPopup = gmenuActive;
	global.lifeHudKeepHudWhileMenu = gmenuActive;
	// CEF flag only — do NOT call showHUD / isHudVisible (that's o_hud's job).
	mp.gui.emmit(
		gmenuActive
			? 'window.__lifeHudGMenuOpen=true;document.body.classList.add("lifehud-gmenu-open");if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);'
			: 'window.__lifeHudGMenuOpen=false;document.body.classList.remove("lifehud-gmenu-open");'
	);
}



function readMissionTheftFlag(entity) {
    try {
        if (!entity || !entity.doesExist || !entity.doesExist()) return false;
        const value = entity.getVariable('MissionTheft');
        if (value === undefined || value === null || value === false || value === 0 || value === '0' || value === 'false') {
            return false;
        }
        return true;
    } catch (e) {
        return false;
    }
}

function isCrimeGMenuFaction(factionInfo) {
    return factionInfo.playerFactionType === GMENU_FACTION.GANG
        || factionInfo.playerFactionType === GMENU_FACTION.MAFIA;
}

function resolveGMenuVehicle(entity) {
    if (entity && entity.type === 'vehicle' && entity.doesExist && entity.doesExist()) {
        return entity;
    }
    if (global.localplayer.vehicle && mp.vehicles.exists(global.localplayer.vehicle)) {
        return global.localplayer.vehicle;
    }
    if (global.__gmenuTargetEntity && global.__gmenuTargetEntity.type === 'vehicle'
        && global.__gmenuTargetEntity.doesExist && global.__gmenuTargetEntity.doesExist()) {
        return global.__gmenuTargetEntity;
    }

    let nearest = null;
    let nearestDist = 6;
    const pos = mp.players.local.position;

    mp.vehicles.forEachInStreamRange((veh) => {
        try {
            if (!readMissionTheftFlag(veh)) return;
            const dist = mp.game.system.vdist(
                pos.x, pos.y, pos.z,
                veh.position.x, veh.position.y, veh.position.z,
            );
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = veh;
            }
        } catch (e) {}
    });

    return nearest;
}



function buildVehicleGMenuContext(entity) {

    const vehicle = resolveGMenuVehicle(entity);

    const factionInfo = fractionToGMenu(global.fractionId);

    let maxSeatCount = 4;



    try {

        if (vehicle && vehicle.doesExist && vehicle.doesExist()) {

            maxSeatCount = Math.max(2, (vehicle.getMaxNumberOfPassengers ? vehicle.getMaxNumberOfPassengers() : 3) + 1);

        }

    } catch (e) {}



    return {

        type: 'vehicle',

        ...factionInfo,

        jobId: Number(global.jobId) || -1,

        familyId: global.organizationId > 0 ? 1 : -1,

        familyFuncs: [],

        isPlayerInPrison: false,

        isTargetDeath: false,

        isTargetInCuff: false,

        itemInHandOffers: [],

        door: vehicle ? !readEntityFlag(vehicle, 'vLock', false) : false,

        trunk: vehicle ? readVehicleDoorOpen(vehicle, 5) : false,

        hood: vehicle ? readVehicleDoorOpen(vehicle, 4) : false,

        maxSeatCount,

        dimension: mp.players.local.dimension || 0,

        isTheftForPlayer: isCrimeGMenuFaction(factionInfo)
            && !!vehicle
            && readMissionTheftFlag(vehicle),

        isBoatTrailer: false,

        isPlayerInWater: false,

        atGasStation: isAtGasStation(),

        // Fallback: seated in own target car — tab visible; OpenPetrol still validates AZS colshape.
        inVehicle: !!(mp.players.local.vehicle && vehicle
            && mp.players.local.vehicle === vehicle),

        targetRemoteId: vehicle && vehicle.remoteId != null ? Number(vehicle.remoteId) : null,

    };

}



function buildPlayerGMenuContext(entity) {

    const factionInfo = fractionToGMenu(global.fractionId);

    let isTargetDeath = false;

    let isTargetInCuff = false;



    try {

        if (entity && entity.doesExist && entity.doesExist()) {

            isTargetDeath = entity.getHealth() <= 0;

            isTargetInCuff = readEntityFlag(entity, 'CUFFED', false) || readEntityFlag(entity, 'cuffed', false);

        }

    } catch (e) {}



    return {

        type: 'player',

        ...factionInfo,

        jobId: Number(global.jobId) || -1,

        familyId: global.organizationId > 0 ? 1 : -1,

        familyFuncs: [],

        isPlayerInPrison: !!global.isDemorgan,

        isTargetDeath,

        isTargetInCuff,

        itemInHandOffers: [],

        door: false,

        trunk: false,

        hood: false,

        maxSeatCount: 4,

        dimension: mp.players.local.dimension || 0,

        isTheftForPlayer: false,

        isBoatTrailer: false,

        isPlayerInWater: false,

        targetRemoteId: entity && entity.remoteId != null ? Number(entity.remoteId) : null,

        canFractionInvite: !!global.fractionCanInvite,

    };

}



function buildGMenuContext(entity) {

    if (entity && entity.type === 'player') {

        return buildPlayerGMenuContext(entity);

    }

    if (entity && entity.type === 'vehicle') {

        return buildVehicleGMenuContext(entity);

    }

    return null;

}



function emitGMenuOpen(payload) {

    if (typeof global.ensureCefMouseInput === 'function') {

        global.ensureCefMouseInput();

    }

    const payloadJson = JSON.stringify(payload);

    // G must not touch HUD visibility (o_hud binder only). Just open the wheel.
    if (typeof global.injectGMenuI18n === 'function') {
        global.injectGMenuI18n();
    }

    mp.gui.emmit(`window.__lifeHudGMenuPayload=${payloadJson}`);
    mp.gui.emmit(`window.__gmenuIsLeader=${global.isLeader ? 'true' : 'false'};`);

    mp.gui.emmit('window.lifeHud_openGMenu&&window.lifeHud_openGMenu(window.__lifeHudGMenuPayload)');

}



function emitGMenuClose() {

    mp.gui.emmit('window.lifeHud_closeGMenu&&window.lifeHud_closeGMenu()');

}



function lifeHudOpenGMenu(entity) {

    try {

        if (!global.loggedin || global.chatActive) return false;

        // No target / wrong type → do nothing (G is aim-only).
        if (!entity || !entity.doesExist || !entity.doesExist()) return false;
        if (entity.type !== 'player' && entity.type !== 'vehicle') return false;

        if (typeof global.recoverDoorHackStuckState === 'function') {
            global.recoverDoorHackStuckState();
        }

        if (global.cuffed) {
            if (typeof global.pushLifeHudDefaultNotify === 'function')
                global.pushLifeHudDefaultNotify('error', translateText('На Вас надеты наручники.'));
            return false;
        }



        global.__gmenuTargetEntity = entity;

        const payload = buildGMenuContext(entity);
        if (!payload) return false;

        global.__gmenuLastContext = payload;

        // Flag first so CEF sync cannot hide HUD during open.
        setGMenuActive(true);
        emitGMenuOpen(payload);

        mp.gui.cursor.visible = true;

        global.menuOpen(true);

        return true;

    } catch (e) {

        mp.events.callRemote('client_trycatch', 'lifehud/gmenu', 'lifeHudOpenGMenu', e.toString());

        return false;

    }

}



function lifeHudCloseGMenu(skipMenuClose) {

    try {

        setGMenuActive(false);

        gmenuSuppressUiClosed = true;

        emitGMenuClose();

        gmenuSuppressUiClosed = false;

        mp.gui.cursor.visible = false;

        if (!skipMenuClose) global.menuClose();

        clearGMenuTargetContext();

    } catch (e) {}

}



function clearGMenuTargetContext() {

    global.__gmenuTargetEntity = null;

    global.__gmenuLastContext = null;

}

function onGMenuUiClosed() {

    if (gmenuSuppressUiClosed) return;

    setGMenuActive(false);

    mp.gui.cursor.visible = false;

    global.menuClose();

    // Контекст цели сбрасываем с задержкой — CEF успевает отправить action после close
    setTimeout(() => {
        if (!gmenuActive) clearGMenuTargetContext();
    }, 200);

}



global.lifeHudOpenGMenu = lifeHudOpenGMenu;

global.lifeHudCloseGMenu = lifeHudCloseGMenu;



gm.events.add('client.lifehud.gmenu.action', (actionId, dataJson) => {

    let data = {};

    try { data = JSON.parse(dataJson || '{}'); } catch (e) {}

    if (global.__gmenuLastContext) {
        data = Object.assign({}, global.__gmenuLastContext, data);
    }

    try {

        if (typeof global.handleGMenuAction === 'function' && global.handleGMenuAction(String(actionId), data)) {
            clearGMenuTargetContext();
            return;
        }

        gm.events.call('lifehud.serverRemote', String(actionId), data);
        clearGMenuTargetContext();

    } catch (e) {

        mp.events.callRemote('client_trycatch', 'lifehud/gmenu', 'action', e.toString());
        clearGMenuTargetContext();

    }

});



gm.events.add('client.lifehud.gmenu.uiClosed', onGMenuUiClosed);



gm.events.add('client.lifehud.gmenu.open', (json) => {

    try {

        const payload = typeof json === 'string' ? JSON.parse(json) : (json || {});

        setGMenuActive(true);
        emitGMenuOpen(payload);

        mp.gui.cursor.visible = true;

        global.menuOpen(true);

    } catch (e) {

        mp.events.callRemote('client_trycatch', 'lifehud/gmenu', 'open', e.toString());

    }

});



gm.events.add('client.lifehud.gmenu.close', () => {

    lifeHudCloseGMenu(false);

});



mp.keys.bind(global.Keys.VK_ESCAPE, false, () => {

    if (gmenuActive) {

        lifeHudCloseGMenu(false);

    }

});


