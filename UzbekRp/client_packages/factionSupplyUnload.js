const unloadPoints = [
    { fractionId: 6, name: 'GOV ОБ', position: new mp.Vector3(-124.22, 6287.56, 31.37) },
    { fractionId: 18, name: 'LSSD', position: new mp.Vector3(-477.72, 6002.15, 31.33) },
    { fractionId: 8, name: 'EMS БСШ', position: new mp.Vector3(1855.84, 3714.30, 33.23) },
    { fractionId: 17, name: 'SASPA', position: new mp.Vector3(1841.43, 2561.91, 45.68) },
    { fractionId: 9, name: 'FIB', position: new mp.Vector3(128.28, -708.32, 33.14) },
    { fractionId: 7, name: 'LSPD', position: new mp.Vector3(482.71, -1020.23, 27.93) },
    { fractionId: 8, name: 'EMS LS', position: new mp.Vector3(330.58, -1476.33, 29.84) },
    { fractionId: 14, name: 'ARMY', position: new mp.Vector3(-2241.39, 3305.45, 32.85) },
    { fractionId: 1, name: 'The Families', position: new mp.Vector3(-10.34, -1399.95, 29.36) },
    { fractionId: 2, name: 'Ballas', position: new mp.Vector3(166.15, -1725.89, 29.29) },
    { fractionId: 3, name: 'Vagos', position: new mp.Vector3(841.57, -2345.99, 30.33) },
    { fractionId: 5, name: 'Bloods', position: new mp.Vector3(913.36, -1556.94, 30.73) },
    { fractionId: 4, name: 'Marabunta', position: new mp.Vector3(1375.63, -2069.50, 52.00) },
    { fractionId: 13, name: 'AM', position: new mp.Vector3(-122.42, 981.77, 235.81) },
    { fractionId: 10, name: 'LCN', position: new mp.Vector3(-1891.81, 2022.25, 140.75) },
    { fractionId: 16, name: 'MM', position: new mp.Vector3(1414.12, 1119.10, 114.84) },
    { fractionId: 11, name: 'РМ', position: new mp.Vector3(-1492.78, 86.29, 54.99) },
    { fractionId: 12, name: 'YAK', position: new mp.Vector3(-965.24, 298.27, 69.90) },
];

const SUPPLY_TYPE_ANALGESIC = 2;
const trainRobberyUnloadFractions = new Set([1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 16]);
const gunShopRobberyUnloadFractions = new Set([1, 2, 3, 4, 5, 9]);

let visibleRecipient = null;
let visibleEntities = [];
let unloadBlips = [];

function isDriver() {
    const player = mp.players.local;
    const vehicle = player.vehicle;
    if (!vehicle) return false;
    try {
        return vehicle.getPedInSeat(-1) === player.handle;
    } catch (e) {
        return false;
    }
}

function fractionHasUnloadPoint(fractionId) {
    return unloadPoints.some((point) => point.fractionId === fractionId);
}

function clearUnloadMarkers() {
    for (const entity of visibleEntities) {
        if (entity) {
            try { entity.destroy(); } catch (e) {}
        }
    }
    visibleEntities = [];

    for (const blip of unloadBlips) {
        if (blip) {
            try { blip.destroy(); } catch (e) {}
        }
    }
    unloadBlips = [];

    visibleRecipient = null;
}

function showUnloadMarkers(recipient) {
    clearUnloadMarkers();
    visibleRecipient = recipient;

    let routeSet = false;

    for (const point of unloadPoints) {
        if (point.fractionId !== recipient) continue;

        visibleEntities.push(mp.markers.new(1, point.position, 3.5, {
            color: [255, 200, 0, 180],
            direction: new mp.Vector3(0, 0, 0),
            rotation: new mp.Vector3(0, 0, 0),
            visible: true,
            dimension: 0,
        }));

        visibleEntities.push(mp.labels.new(
            `~y~Разгрузка ${point.name}\n~w~Нажмите E`,
            new mp.Vector3(point.position.x, point.position.y, point.position.z + 1.2),
            {
                los: true,
                font: 4,
                drawDistance: 35,
                dimension: 0,
            }
        ));

        try {
            const blip = mp.blips.new(478, point.position, {
                name: `Разгрузка ${point.name}`,
                color: 5,
                scale: 0.85,
                shortRange: false,
            });
            if (!routeSet) {
                try { blip.setRoute(true); } catch (e) {}
                routeSet = true;
            }
            unloadBlips.push(blip);
        } catch (e) {}

        if (!routeSet) {
            try { mp.events.call('createWaypoint', point.position.x, point.position.y); } catch (e) {}
            routeSet = true;
        }
    }
}

function getActiveRecipient() {
    if (!global.loggedin || !isDriver()) return null;

    const vehicle = mp.players.local.vehicle;

    const isSupplyTruck =
        vehicle.getVariable('IS_SUPPLY_TRUCK') ||
        vehicle.getVariable('IS_ANALGESIC_TRUCK');
    if (isSupplyTruck) {
        const supplyType = Number(vehicle.getVariable('SUPPLY_TYPE'));
        if (supplyType === SUPPLY_TYPE_ANALGESIC) {
            const playerFraction = Number(global.fractionId);
            return fractionHasUnloadPoint(playerFraction) ? playerFraction : null;
        }

        const recipient = Number(vehicle.getVariable('SUPPLY_RECIPIENT'));
        return fractionHasUnloadPoint(recipient) ? recipient : null;
    }

    const isLoadedGunShopTruck =
        vehicle.getVariable('isGunShopRobberyTruck') &&
        Number(vehicle.getVariable('gunShopMats')) > 0;
    if (isLoadedGunShopTruck) {
        const playerFraction = Number(global.fractionId);
        return gunShopRobberyUnloadFractions.has(playerFraction) ? playerFraction : null;
    }

    const isLoadedTrainTruck =
        vehicle.getVariable('isTrainRobberyTruck') &&
        Number(vehicle.getVariable('trainBoxes')) > 0;
    if (!isLoadedTrainTruck) return null;

    const playerFraction = Number(global.fractionId);
    return trainRobberyUnloadFractions.has(playerFraction) ? playerFraction : null;
}

mp.events.add('render', () => {
    const recipient = getActiveRecipient();
    if (recipient === visibleRecipient) return;

    if (recipient === null) clearUnloadMarkers();
    else showUnloadMarkers(recipient);
});
