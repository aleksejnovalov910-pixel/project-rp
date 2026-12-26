const GMENU_VEHICLE_INDEX = {
    client_vehicle_toggleDoor: 2,
    server_vehicle_toggleHood: 0,
    server_vehicle_openBag: 1,
    server_vehicle_openBagSave: 13,
    server_vehicle_closeBag: 1,
    server_vehicle_openInventory: 3,
    server_vehicle_goToTrunk: 10,
    server_vehicle_useRepairKit: 7,
    server_carTheft_crack: 6,
    server_vehicle_checkHood: 0,
};

const GMENU_PSELECTED = {
    server_player_sendFriendRequest: 'handshake',
    server_tradeSystem_sendRequest: 'offer',
    server_house_sendGuestRequest: 'invitehouse',
    server_vehicle_sellCarToPlayer: 'sellcar',
    server_house_sellToPlayer: 'sellhouse',
    server_faction_police_escort: 'leadaway',
    server_faction_police_search: 'search',
    server_faction_police_removeMask: 'takemask',
    server_faction_police_fine: 'ticket',
    server_faction_police_takeLic: 'takeLic',
    server_faction_army_escort: 'leadaway',
    server_faction_army_search: 'search',
    server_faction_gang_rob: 'rob',
    server_faction_gang_escort: 'leadaway',
    server_faction_gang_bag: 'pocket',
    server_faction_mafia_rob: 'rob',
    server_faction_mafia_escort: 'leadaway',
    server_faction_mafia_bag: 'pocket',
    server_faction_cityHall_escort: 'leadaway',
    server_faction_cityHall_search: 'search',
    server_faction_prison_escort: 'leadaway',
    server_faction_prison_search: 'search',
    server_faction_ems_heal: 'heal',
    server_faction_ems_superHeal: 'epinephrine',
    server_faction_ems_sellMask: 'offerheal',
    server_playerTarget_useBandage: 'heal',
    server_playerTarget_useAidKit: 'heal',
    server_playerTarget_useMedicBox: 'heal',
};

const GMENU_DOCS_REMOTE = {
    server_playerDoc_reqestTo: 'passport',
    server_vehicle_showPassTo: 'vehiclePassport',
    server_faction_police_sendDocRequest: 'certificate',
    server_faction_army_sendDocRequest: 'certificate',
    server_faction_army_militaryCard: 'server_faction_army_militaryCard',
    server_faction_news_sendDocRequest: 'certificate',
    server_faction_cityHall_sendDocRequest: 'certificate',
    server_faction_ems_sendDocRequest: 'certificate',
    server_faction_prison_doc: 'certificate',
};

const GMENU_CUFF_ACTIONS = new Set([
    'server_faction_police_cuff',
    'server_faction_army_cuff',
    'server_faction_gang_cuff',
    'server_faction_mafia_cuff',
    'server_faction_cityHall_cuff',
    'server_faction_prison_cuff',
    'server_faction_police_save',
    'server_faction_army_save',
    'server_faction_prison_save',
    'server_faction_gang_cuffCrack',
    'server_faction_mafia_cuffCrack',
]);

const GMENU_PUT_IN_CAR = new Set([
    'server_faction_police_putToveh',
    'server_faction_army_putToveh',
    'server_faction_gang_putToveh',
    'server_faction_mafia_putToveh',
    'server_faction_cityHall_putToveh',
    'server_faction_prison_putToveh',
]);

const GMENU_PULL_FROM_CAR = new Set([
    'client_vehicle_ejectPlayer',
]);

const GMENU_TRUNK_PLAYER_ACTIONS = {
    server_faction_police_removeFromTrunk: 11,
    server_faction_gang_removeFromTrunk: 11,
    server_faction_mafia_removeFromTrunk: 11,
    server_faction_gang_putToTrunk: 10,
    server_faction_mafia_putToTrunk: 10,
};

const GMENU_TRADE_PROPERTY = {
    server_business_control_sellToPlayer: 'business',
    server_apartment_sellToPlayer: 'house',
};

const GMENU_PAIRED = {
    server_player_sendKissRequest: 'PAIRED_KISS',
};

const GMENU_FAMILY_ORG = {
    server_family_rob: 1,
    server_family_cuff: 0,
    server_family_escort: 4,
};

const GMENU_SEATS = {
    seat_1: -1,
    seat_2: 0,
    seat_3: 1,
    seat_4: 2,
    seat_5: 3,
    seat_6: 4,
    seat_driver: -1,
    seat_front: 0,
    seat_rear1: 1,
    seat_rear2: 2,
    seat_rear3: 3,
    seat_rear4: 4,
};

const GMENU_POLICE_FRACTIONS = new Set([7, 9, 18]);

const TRUNK_VEHICLE_INDEXES = new Set([1, 3, 10, 11, 13]);

let pendingTrunkNotify = null;

function isPoliceFraction() {
    return GMENU_POLICE_FRACTIONS.has(Number(global.fractionId) || 0);
}

function validateTrunkAccess(vehicle, vehicleIndex) {
    if (!vehicle || !vehicle.doesExist || !vehicle.doesExist()) {
        return { ok: false, msg: 'Вы не можете смотреть багажник данной машины' };
    }

    if (vehicleIndex === 3 || vehicleIndex === 13) {
        if (vehicle.getClass && vehicle.getClass() === 13) {
            return { ok: false, msg: 'У этого транспорта нет багажника' };
        }
    }

    return { ok: true };
}

function isTrunkRelatedAction(vehicleIndex, notify) {
    return (notify && notify.kind === 'trunk') || TRUNK_VEHICLE_INDEXES.has(vehicleIndex);
}

function beginTrunkSuccessWatch(vehicle) {
    pendingTrunkNotify = {
        remoteId: vehicle.remoteId,
        wasOpen: readVehicleDoorOpen(vehicle, 5),
    };
    setTimeout(() => {
        if (pendingTrunkNotify && pendingTrunkNotify.remoteId === vehicle.remoteId) {
            pendingTrunkNotify = null;
        }
    }, 2500);
}

mp.events.addDataHandler('vDoor', (entity) => {
    try {
        if (!pendingTrunkNotify || !entity || entity.type !== 'vehicle') return;
        if (entity.remoteId !== pendingTrunkNotify.remoteId) return;

        const open = readVehicleDoorOpen(entity, 5);
        if (open === pendingTrunkNotify.wasOpen) return;

        lifeHudNotify('success', open ? 'Багажник открыт' : 'Багажник закрыт');
        pendingTrunkNotify = null;
    } catch (e) {}
});

const GMENU_PAY = {
    pay_100: 100,
    pay_250: 250,
    pay_500: 500,
    pay_1000: 1000,
};

function lifeHudNotify(type, msg) {
    try {
        if (typeof global.pushLifeHudDefaultNotify === 'function') {
            global.pushLifeHudDefaultNotify(type, translateText(msg));
            return;
        }
        const safe = String(translateText(msg)).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ');
        mp.gui.emmit(`window.UI_notify_send&&window.UI_notify_send('${type}','${safe}')`);
    } catch (e) {}
}

function gmenuNotify(type, msg) {
    lifeHudNotify(type, msg);
}

global.lifeHudNotify = lifeHudNotify;

function isValidPlayerEntity(player) {
    return !!(player && player.type === 'player' && mp.players.exists(player));
}

function isValidVehicleEntity(vehicle) {
    return !!(vehicle && vehicle.type === 'vehicle' && mp.vehicles.exists(vehicle));
}

function resolveGMenuPlayerTarget(data) {
    if (global.__gmenuTargetEntity && isValidPlayerEntity(global.__gmenuTargetEntity)) {
        return global.__gmenuTargetEntity;
    }

    if (global.entity && isValidPlayerEntity(global.entity)) {
        return global.entity;
    }

    const rid = data && data.targetRemoteId != null ? Number(data.targetRemoteId) : NaN;
    if (!Number.isNaN(rid)) {
        const player = mp.players.atRemoteId(rid);
        if (isValidPlayerEntity(player)) return player;
    }

    if (global.__gmenuLastContext && global.__gmenuLastContext.type === 'player' && global.__gmenuLastContext.targetRemoteId != null) {
        const ctxRid = Number(global.__gmenuLastContext.targetRemoteId);
        if (!Number.isNaN(ctxRid)) {
            const player = mp.players.atRemoteId(ctxRid);
            if (isValidPlayerEntity(player)) return player;
        }
    }

    let nearest = null;
    let nearestDist = 3.5;
    mp.players.forEachInStreamRange((p) => {
        try {
            if (!isValidPlayerEntity(p) || p === global.localplayer) return;
            const dist = global.localplayer.position.subtract(p.position).length();
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = p;
            }
        } catch (e) {}
    });
    return nearest;
}

function invokeRpChatCommand(commandText) {
    const text = String(commandText || '').trim();
    if (!text) return;
    try {
        mp.gui.emmit(`window.mp && window.mp.invoke && window.mp.invoke('command', ${JSON.stringify(text)})`);
    } catch (e) {}
}

function callPlayerRemote(player, remoteName) {
    if (!isValidPlayerEntity(player)) return false;
    global.entity = player;
    mp.events.callRemote(remoteName, player);
    return true;
}

function resolveGMenuEntity(data) {
    if (data && data.type === 'player') {
        return resolveGMenuPlayerTarget(data);
    }

    if (global.__gmenuLastContext && global.__gmenuLastContext.targetRemoteId != null) {
        const rid = Number(global.__gmenuLastContext.targetRemoteId);
        if (!Number.isNaN(rid)) {
            const vehicle = mp.vehicles.atRemoteId(rid);
            if (vehicle && mp.vehicles.exists(vehicle)) return vehicle;
            const player = mp.players.atRemoteId(rid);
            if (player && mp.players.exists(player)) return player;
        }
    }
    const rid = data && data.targetRemoteId != null ? Number(data.targetRemoteId) : NaN;
    if (!Number.isNaN(rid)) {
        const vehicle = mp.vehicles.atRemoteId(rid);
        if (vehicle && mp.vehicles.exists(vehicle)) return vehicle;
        const player = mp.players.atRemoteId(rid);
        if (player && mp.players.exists(player)) return player;
    }
    if (global.__gmenuTargetEntity && global.__gmenuTargetEntity.doesExist && global.__gmenuTargetEntity.doesExist()) {
        return global.__gmenuTargetEntity;
    }
    if (global.entity && global.entity.doesExist && global.entity.doesExist()) return global.entity;
    if (data && data.type !== 'player' && global.localplayer.vehicle && mp.vehicles.exists(global.localplayer.vehicle)) {
        return global.localplayer.vehicle;
    }
    return null;
}

function readVehicleDoorOpen(vehicle, doorIndex) {
    try {
        if (!vehicle || !vehicle.doesExist || !vehicle.doesExist()) return false;
        let data = vehicle.getVariable('vDoor');
        if (global.IsJsonString && global.IsJsonString(data)) {
            data = JSON.parse(data);
            if (data && data[doorIndex] !== undefined) return data[doorIndex] === 1;
        }
        if (vehicle.handle) {
            return vehicle.getDoorAngleRatio(doorIndex) > 0.1;
        }
    } catch (e) {}
    return false;
}

function isVehicleLocked(vehicle) {
    try {
        if (!vehicle || !vehicle.doesExist || !vehicle.doesExist()) return false;
        return !!vehicle.getVariable('vLock');
    } catch (e) {
        return false;
    }
}

function requireDriverSeat(vehicle) {
    if (!vehicle || global.localplayer.vehicle !== vehicle) return true;
    if (vehicle.getPedInSeat(-1) === global.localplayer.handle) return true;
    gmenuNotify('error', 'Вы должны быть на водительском месте');
    return false;
}

function callVehicleSelected(vehicle, index, notify) {
    if (!vehicle || !vehicle.doesExist || !vehicle.doesExist()) return false;
    if (global.localplayer.vehicle === vehicle && !requireDriverSeat(vehicle)) return true;

    if (isTrunkRelatedAction(index, notify)) {
        const access = validateTrunkAccess(vehicle, index);
        if (!access.ok) {
            pendingTrunkNotify = null;
            lifeHudNotify('error', access.msg);
            return true;
        }
        if (index === 1) {
            beginTrunkSuccessWatch(vehicle);
        }
    } else if (notify) {
        if (notify.kind === 'lock') {
            lifeHudNotify('success', isVehicleLocked(vehicle) ? 'Машина открыта' : 'Машина закрыта');
        } else if (notify.kind === 'hood') {
            const open = readVehicleDoorOpen(vehicle, 4);
            lifeHudNotify('success', open ? 'Капот закрыт' : 'Капот открыт');
        }
    }

    global.entity = vehicle;
    mp.events.callRemote('vehicleSelected', vehicle, index);
    return true;
}

function callPlayerSelected(player, func) {
    if (!isValidPlayerEntity(player)) return false;
    global.entity = player;
    mp.events.callRemote('pSelected', player, func);
    return true;
}

function handleGMenuVehicleAction(actionId, data) {
    const vehicleIndex = GMENU_VEHICLE_INDEX[actionId];
    if (vehicleIndex == null) return false;

    const vehicle = resolveGMenuEntity(data);
    if (!vehicle || vehicle.type !== 'vehicle') return false;

    let notify = null;
    if (actionId === 'client_vehicle_toggleDoor') notify = { kind: 'lock' };
    else if (actionId === 'server_vehicle_toggleHood' || actionId === 'server_vehicle_checkHood') notify = { kind: 'hood' };
    else if (actionId === 'server_vehicle_openBag' || actionId === 'server_vehicle_openBagSave' || actionId === 'server_vehicle_closeBag') {
        notify = { kind: 'trunk' };
    }

    return callVehicleSelected(vehicle, vehicleIndex, notify);
}

function handleGMenuPlayerAction(actionId, data) {
    const player = resolveGMenuPlayerTarget(data);
    if (!isValidPlayerEntity(player)) return false;

    const docRemote = GMENU_DOCS_REMOTE[actionId];
    if (docRemote) return callPlayerRemote(player, docRemote);

    if (GMENU_CUFF_ACTIONS.has(actionId)) {
        return callPlayerRemote(player, 'server.gmenu.cuffPlayer');
    }

    const tradeType = GMENU_TRADE_PROPERTY[actionId];
    if (tradeType) {
        mp.events.callRemote('server.character.trade', player, tradeType);
        return true;
    }

    if (actionId === 'server_faction_sendInvite') {
        mp.events.callRemote('server.gmenu.invitePlayer', player);
        return true;
    }

    if (actionId === 'client_faction_police_arrestStart') {
        mp.events.callRemote('server.gmenu.arrestPlayer', player);
        return true;
    }

    const pSelected = GMENU_PSELECTED[actionId];
    if (pSelected) return callPlayerSelected(player, pSelected);

    const paired = GMENU_PAIRED[actionId];
    if (paired) {
        mp.events.callRemote('pairedAnimations', player, paired);
        return true;
    }

    if (actionId === 'server_player_attachRequest' || actionId === 'server_player_attachRob') {
        mp.events.callRemote('carryAnimations', player, actionId === 'server_player_attachRob' ? 3 : 0);
        return true;
    }

    if (GMENU_PAY[actionId] != null) {
        global.entity = player;
        mp.events.callRemote('server.gmenu.giveMoney', player, GMENU_PAY[actionId]);
        return true;
    }

    const familyIndex = GMENU_FAMILY_ORG[actionId];
    if (familyIndex != null) {
        mp.events.callRemote('pOrgSelected', player, familyIndex);
        return true;
    }

    if (actionId === 'server.prisonAttack.release') {
        return callPlayerRemote(player, 'server.prisonAttack.release');
    }

    return false;
}

function isVehicleDoorUnlocked(vehicle) {
    try {
        if (!vehicle || !vehicle.doesExist || !vehicle.doesExist()) return false;
        if (isVehicleLocked(vehicle)) return false;
        if (vehicle.getDoorLockStatus && vehicle.getDoorLockStatus() === 2) return false;
        return true;
    } catch (e) {
        return false;
    }
}

function handleGMenuSeatAction(actionId, data) {
    const seat = GMENU_SEATS[actionId];
    if (seat == null) return false;

    const vehicle = resolveGMenuEntity(data);
    if (!vehicle || vehicle.type !== 'vehicle' || !vehicle.doesExist()) return false;

    if (!isVehicleDoorUnlocked(vehicle)) {
        lifeHudNotify('error', 'Двери закрыты');
        return true;
    }

    try {
        if (!vehicle.isSeatFree(seat)) {
            lifeHudNotify('error', 'Место занято');
            return true;
        }

        global.localplayer.clearTasks();
        const speed = global.localplayer.isInWater() ? 2.0 : 1.0;
        global.localplayer.taskEnterVehicle(vehicle.handle, -1, seat, speed, 1, 0);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/gmenuActions', 'seat', e.toString());
    }
    return true;
}

function requestGMenuPetrol(data) {
    const vehicle = resolveGMenuEntity(data)
        || resolveGMenuEntity(global.__gmenuLastContext)
        || (global.localplayer && global.localplayer.vehicle);
    const vehicleId = vehicle && vehicle.type === 'vehicle' ? vehicle.remoteId : -1;
    const send = () => mp.events.callRemote('server.gmenu.openPetrol', vehicleId);
    if (global.menuOpened) global.menuClose();
    setTimeout(send, 80);
}

function handleGMenuAction(actionId, data) {
    try {
        if (handleGMenuSeatAction(actionId, data)) return true;
        if (handleGMenuVehicleAction(actionId, data)) return true;
        if (handleGMenuPlayerAction(actionId, data)) return true;

        const trunkPlayerIndex = GMENU_TRUNK_PLAYER_ACTIONS[actionId];
        if (trunkPlayerIndex != null) {
            const vehicle = resolveGMenuEntity(data);
            const player = resolveGMenuPlayerTarget(data);
            if (vehicle && vehicle.type === 'vehicle' && player) {
                global.entity = player;
                return callVehicleSelected(vehicle, trunkPlayerIndex, { kind: 'trunk' });
            }
        }

        if (GMENU_PUT_IN_CAR.has(actionId)) {
            const player = resolveGMenuPlayerTarget(data);
            if (player) return callPlayerRemote(player, 'server.gmenu.playerInCar');
            lifeHudNotify('error', 'Рядом нет игрока');
            return true;
        }

        if (GMENU_PULL_FROM_CAR.has(actionId)) {
            const player = resolveGMenuPlayerTarget(data);
            if (player) return callPlayerRemote(player, 'server.gmenu.playerOutCar');
            lifeHudNotify('error', 'Рядом нет игрока');
            return true;
        }

        if (actionId === 'server_vehicle_fuel') {
            requestGMenuPetrol(data);
            return true;
        }

        if (actionId === 'server_vehicle_openInventory') {
            const vehicle = resolveGMenuEntity(data);
            if (vehicle && vehicle.type === 'vehicle') {
                return callVehicleSelected(vehicle, 3, null);
            }
        }

        if (actionId === 'server_vehicle_showPass') {
            mp.events.callRemote('vehiclePassportView');
            return true;
        }

        if (actionId === 'server_vehicle_sellCar') {
            const vehicle = resolveGMenuEntity(data);
            if (!vehicle || vehicle.type !== 'vehicle') {
                lifeHudNotify('error', 'ТС не найдено');
                return true;
            }
            mp.events.callRemote('server.vehicle.sellToGov', vehicle);
            return true;
        }

        // Gov vehicle actions: pass real vehicle entity (fallthrough would send JSON context).
        if (actionId === 'server_faction_police_vehicle_search'
            || actionId === 'server_faction_army_vehicle_search') {
            const vehicle = resolveGMenuEntity(data);
            if (vehicle && vehicle.type === 'vehicle') {
                return callVehicleSelected(vehicle, 3, { kind: 'trunk' });
            }
        }

        if (actionId === 'server_police_gpsTracker_putToVeh'
            || actionId === 'server_faction_lspd_vehicle_addNumber'
            || actionId === 'server_faction_lspd_vehicle_removeNumber') {
            const vehicle = resolveGMenuEntity(data);
            if (vehicle && vehicle.type === 'vehicle') {
                mp.events.callRemote(actionId, vehicle);
                return true;
            }
            lifeHudNotify('error', 'ТС не найдено');
            return true;
        }

        if (actionId === 'server_carTheft_crack') {
            const vehicle = resolveGMenuEntity(data);
            if (vehicle && vehicle.type === 'vehicle') {
                return callVehicleSelected(vehicle, GMENU_VEHICLE_INDEX.server_carTheft_crack, null);
            }
        }

        return false;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/gmenuActions', 'handleGMenuAction', e.toString());
        return false;
    }
}

global.handleGMenuAction = handleGMenuAction;
