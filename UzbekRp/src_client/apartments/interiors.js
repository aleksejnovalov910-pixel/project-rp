const { LOBBY_TEMPLATE_IDS, LOBBY_TEMPLATES, UNIT_TEMPLATES, GARAGE_TEMPLATE } = require('./config.js');

const INTERACTION_RADIUS = 1.2;
// Координаты в config уже на уровне пола у двери.
const MARKER_Z_OFFSET = 0.08;
const DOOR_LABEL_Z_OFFSET = 1.15;
const LABEL_Z_OFFSET = 0.45;
const MARKER_COLOR_FREE = [46, 204, 113, 200];
const MARKER_COLOR_OWNED = [231, 76, 60, 200];
const MARKER_COLOR_DEFAULT = [52, 152, 219, 200];
const EXIT_MARKER_COLOR = [245, 200, 25, 200];
const ELEVATOR_MARKER_COLOR = [241, 196, 15, 200];
const FLOOR_BLOCK_MODEL = mp.game.joaat('cls_floorstop1');

const CLASS_NAMES = ['Эконом', 'Стандарт', 'Комфорт', 'Люкс', 'Премиум'];

let lobbyActive = false;
let unitActive = false;
let garageActive = false;
let lobbyDimension = 0;
let lobbyBuildingId = -1;
let serverInteractShape = null;

let currentTemplate = null;
let floorCount = 0;
let currentFloor = 1;
let hasGarage = false;
let ownsApartmentInBuilding = false;
let unitStates = [];
let activePickup = null;
let activeHintText = '';

const pickupList = [];
const colshapeList = [];
let floorBlockObject = null;

class ApartmentPickup {
    constructor({ position, labelText, hintText, onUse, dimension, markerColor, unitIndex, showMarker = true, labelZOffset }) {
        this.position = position;
        this.hintText = hintText;
        this.onUse = onUse;
        this.unitIndex = unitIndex != null ? parseInt(unitIndex, 10) : -1;
        const dim = dimension != null ? dimension : mp.players.local.dimension;

        this.colshape = mp.colshapes.newSphere(position.x, position.y, position.z, INTERACTION_RADIUS, dim);
        this.colshape.apartmentPickup = this;
        colshapeList.push(this.colshape);

        if (showMarker) {
            const color = markerColor || MARKER_COLOR_DEFAULT;
            this.marker = mp.markers.new(1, new mp.Vector3(position.x, position.y, position.z + MARKER_Z_OFFSET), 0.75, {
                color,
                dimension: dim,
                visible: true,
            });
        }

        if (labelText) {
            const zOffset = labelZOffset != null ? labelZOffset : LABEL_Z_OFFSET;
            this.label = mp.labels.new(labelText, new mp.Vector3(position.x, position.y, position.z + zOffset), {
                color: [255, 255, 255, 255],
                dimension: dim,
                drawDistance: 12,
                font: 4,
                los: false,
            });
        }
    }

    destroy() {
        if (this.colshape) {
            this.colshape.destroy();
            this.colshape = null;
        }
        if (this.marker) {
            this.marker.destroy();
            this.marker = null;
        }
        if (this.label && mp.labels.exists(this.label)) {
            this.label.destroy();
            this.label = null;
        }
    }
}

function canUseApartmentPickup() {
    if (!global.loggedin || global.chatActive || global.editing) return false;
    if (global.menuCheck && global.menuCheck()) return false;
    if (mp.gui.cursor.visible) return false;
    if (global.isDeath === true || global.isDemorgan === true || global.cuffed) return false;
    if (global.disableAllAction || global.disableKeys) return false;
    if (global.localplayer.vehicle) return false;
    return true;
}

function clearActivePickup() {
    if (activePickup) {
        global.notifyKeyHelpHide();
        activePickup = null;
        activeHintText = '';
    }
}

function destroyPickups() {
    clearActivePickup();
    pickupList.forEach((pickup) => pickup.destroy());
    pickupList.length = 0;
    colshapeList.length = 0;
}

function destroyFloorBlock() {
    if (floorBlockObject && mp.objects.exists(floorBlockObject)) {
        floorBlockObject.destroy();
    }
    floorBlockObject = null;
}

function updateFloorBlock(count) {
    destroyFloorBlock();
    if (!currentTemplate || typeof currentTemplate.getFloorBlockPosition !== 'function') return;

    const [position, rotationZ] = currentTemplate.getFloorBlockPosition(count);
    floorBlockObject = mp.objects.new(FLOOR_BLOCK_MODEL, position, {
        rotation: new mp.Vector3(0, 0, rotationZ || 0),
        dimension: lobbyDimension || mp.players.local.dimension,
    });
}

function openElevatorMenu() {
    mp.events.call('client.apartments.elevator.open', JSON.stringify({
        floorCount,
        hasGarage,
        currentFloor,
    }));
}

function formatPrice(value) {
    const num = parseInt(value, 10) || 0;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function getUnitState(unitIndex) {
    if (!unitStates || !unitStates.length) return null;
    for (let i = 0; i < unitStates.length; i++) {
        const item = unitStates[i];
        if (!Array.isArray(item)) continue;
        if (parseInt(item[0], 10) === unitIndex) {
            return {
                unitIndex,
                isOwned: item[1] === 1,
                classType: parseInt(item[2], 10) || 0,
                price: parseInt(item[3], 10) || 0,
            };
        }
    }
    return null;
}

function callEnterApartmentUnit(unitIndex, buildingId) {
    const index = parseInt(unitIndex, 10);
    if (Number.isNaN(index) || index < 0) return;

    let building = buildingId != null && buildingId !== '' ? parseInt(buildingId, 10) : lobbyBuildingId;
    if (Number.isNaN(building) || building < 0) {
        const dim = mp.players.local.dimension;
        if (dim >= 600000) building = dim - 600000;
    }

    if (building >= 0) {
        mp.events.callRemote('server_apartments_enter', index, building);
        return;
    }

    mp.events.callRemote('server_apartments_enter', index);
}

function findNearestApartmentPickup(maxDist = 2.2) {
    if (!pickupList.length) return null;

    const pos = mp.players.local.position;
    let nearest = null;
    let minDist = maxDist;

    pickupList.forEach((pickup) => {
        if (!pickup || !pickup.position) return;

        const dx = pos.x - pickup.position.x;
        const dy = pos.y - pickup.position.y;
        const horizontalDist = Math.sqrt(dx * dx + dy * dy);
        if (horizontalDist >= minDist) return;
        if (Math.abs(pos.z - pickup.position.z) > 3.5) return;

        minDist = horizontalDist;
        nearest = pickup;
    });

    return nearest;
}

function callServerApartmentInteract(shape) {
    if (!shape || !shape.type) return false;
    // ponytail: one path via server.useEvent — interactUse + Interaction both fired before
    mp.events.callRemote('server.useEvent');
    return true;
}

const APARTMENT_HINTS = {
    ApartmentEntrance: 'войти в подъезд',
    ApartmentUnit: 'осмотреть',
    ApartmentLobbyElevator: 'воспользоваться лифтом',
    ApartmentLobbyExit: 'выйти',
    ApartmentLobbyGarage: 'войти в парковку',
    ApartmentInteriorExit: 'выйти',
    ApartmentGarageExit: 'выйти',
};

function showApartmentInteractHint(type) {
    const hint = APARTMENT_HINTS[type];
    if (hint && typeof global.notifyKeyHelpShow === 'function') {
        global.notifyKeyHelpShow('E', hint);
    }
}

function executeApartmentInteract() {
    if (serverInteractShape && serverInteractShape.type) {
        return callServerApartmentInteract(serverInteractShape);
    }

    const nearest = findNearestApartmentPickup();
    if (nearest && typeof nearest.onUse === 'function') {
        nearest.onUse();
        return true;
    }

    return false;
}

function buildUnitPickupMeta(unitIndex) {
    const state = getUnitState(unitIndex);
    const aptNumber = unitIndex + 1;
    const className = state ? (CLASS_NAMES[state.classType] || '') : '';
    const classSuffix = className ? ` (${className})` : '';

    return {
        labelText: `Квартира ${aptNumber}${classSuffix}`,
        hintText: state && state.isOwned ? 'войти' : 'осмотреть',
        showMarker: false,
        labelZOffset: DOOR_LABEL_Z_OFFSET,
    };
}

function handleElevatorFloor(floor) {
    const floorNum = parseInt(floor, 10);

    if (floorNum === -1) {
        mp.events.callRemote('server_apartmentsEntrance_exit');
        return;
    }

    if (floorNum === -2) {
        if (!hasGarage) return;
        mp.events.callRemote('server_apartments_garage_enter');
        return;
    }

    if (floorNum > 0 && (floorCount <= 0 || floorNum <= floorCount)) {
        global.disableAllAction = true;
        mp.game.cam.doScreenFadeOut(900);
        setTimeout(() => {
            mp.events.callRemote('server_apartments_elevatorFloor', floorNum);
            global.disableAllAction = false;
            mp.game.cam.doScreenFadeIn(1000);
        }, 950);
    }
}

global.apartmentsHandleElevatorFloor = handleElevatorFloor;

function getApartmentsPerFloor(template) {
    return template.apartmentsPerFloor || 10;
}

function getFloorCountFromTemplate(template) {
    if (template.floorCount > 0) return template.floorCount;
    const perFloor = getApartmentsPerFloor(template);
    if (!template.apartmentDoors.length || !perFloor) return 1;
    return Math.ceil(template.apartmentDoors.length / perFloor);
}

function getDoorFloorGroups(template) {
    const perFloor = getApartmentsPerFloor(template);
    const groups = [];
    for (let i = 0; i < template.apartmentDoors.length; i += perFloor) {
        groups.push({
            floor: groups.length + 1,
            z: template.apartmentDoors[i].z,
            startIndex: i,
            endIndex: Math.min(i + perFloor, template.apartmentDoors.length),
        });
    }
    return groups;
}

function detectFloorFromPosition(template, playerZ) {
    const groups = getDoorFloorGroups(template);
    if (!groups.length) return 1;

    let closest = groups[0];
    let minDist = Math.abs(playerZ - closest.z);
    for (let i = 1; i < groups.length; i++) {
        const dist = Math.abs(playerZ - groups[i].z);
        if (dist < minDist) {
            minDist = dist;
            closest = groups[i];
        }
    }
    return closest.floor;
}

let lastFloorCheckAt = 0;

function updateLobbyFloorFromPlayer(force) {
    if (!lobbyActive || !currentTemplate || currentTemplate.hasElevator) return;

    const now = Date.now();
    if (!force && now - lastFloorCheckAt < 500) return;
    lastFloorCheckAt = now;

    const detectedFloor = detectFloorFromPosition(currentTemplate, mp.players.local.position.z);
    if (detectedFloor === currentFloor) return;

    currentFloor = detectedFloor;
    rebuildLobbyDoorPickups(lobbyDimension);
}

function getVisibleDoorIndices(template) {
    const doors = template.apartmentDoors;
    if (!doors.length) return [];

    const perFloor = getApartmentsPerFloor(template);

    if (template.hasElevator) {
        const startIndex = (currentFloor - 1) * perFloor;
        const endIndex = Math.min(startIndex + perFloor, doors.length);
        const indices = [];
        for (let index = startIndex; index < endIndex; index++) indices.push(index);
        return indices;
    }

    const playerZ = mp.players.local.position.z;
    const nearby = [];
    doors.forEach((position, index) => {
        if (Math.abs(position.z - playerZ) <= 2.8) nearby.push(index);
    });
    if (nearby.length) return nearby;

    const startIndex = (currentFloor - 1) * perFloor;
    const endIndex = Math.min(startIndex + perFloor, doors.length);
    const fallback = [];
    for (let index = startIndex; index < endIndex; index++) fallback.push(index);
    return fallback;
}

function rebuildLobbyDoorPickups(dimension) {
    if (!lobbyActive || !currentTemplate) return;
    const dim = getPickupDimension(dimension);

    pickupList.filter((pickup) => pickup.isDoorPickup).forEach((pickup) => pickup.destroy());
    for (let i = pickupList.length - 1; i >= 0; i--) {
        if (pickupList[i].isDoorPickup) pickupList.splice(i, 1);
    }

    getVisibleDoorIndices(currentTemplate).forEach((index) => {
        const position = currentTemplate.apartmentDoors[index];
        const meta = buildUnitPickupMeta(index);
        const pickup = new ApartmentPickup({
            position,
            labelText: meta.labelText,
            hintText: meta.hintText,
            showMarker: meta.showMarker,
            labelZOffset: meta.labelZOffset,
            dimension: dim,
            unitIndex: index,
            onUse: () => callEnterApartmentUnit(index, lobbyBuildingId),
        });
        pickup.isDoorPickup = true;
        pickupList.push(pickup);
    });
}

function getPickupDimension(explicitDimension) {
    if (explicitDimension != null && explicitDimension !== '') {
        return parseInt(explicitDimension, 10) || 0;
    }
    if (lobbyActive || unitActive || garageActive) {
        return lobbyDimension || mp.players.local.dimension;
    }
    return mp.players.local.dimension;
}

function buildLobbyPickups(template) {
    const dim = getPickupDimension(lobbyDimension);
    rebuildLobbyDoorPickups(dim);

    if (template.exit) {
        pickupList.push(new ApartmentPickup({
            position: template.exit,
            labelText: '~w~Выход',
            hintText: 'выйти',
            markerColor: EXIT_MARKER_COLOR,
            dimension: dim,
            onUse: () => mp.events.callRemote('server_apartmentsEntrance_exit'),
        }));
    }

    if (template.garage && hasGarage && ownsApartmentInBuilding) {
        pickupList.push(new ApartmentPickup({
            position: template.garage,
            labelText: '~w~Парковка',
            hintText: 'войти',
            markerColor: [52, 73, 94, 200],
            dimension: dim,
            onUse: () => mp.events.callRemote('server_apartments_garage_enter'),
        }));
    }

    if (template.hasElevator && template.elevatorPositions && template.elevatorPositions.length) {
        const floors = getFloorCountFromTemplate(template);
        const elevatorsPerFloor = Math.max(1, Math.ceil(template.elevatorPositions.length / floors));
        const elevatorStart = (currentFloor - 1) * elevatorsPerFloor;
        const elevatorEnd = Math.min(elevatorStart + elevatorsPerFloor, template.elevatorPositions.length);

        for (let i = elevatorStart; i < elevatorEnd; i++) {
            const position = template.elevatorPositions[i];
            pickupList.push(new ApartmentPickup({
                position,
                labelText: '~y~Лифт',
                hintText: 'воспользоваться лифтом',
                markerColor: ELEVATOR_MARKER_COLOR,
                dimension: dim,
                onUse: openElevatorMenu,
            }));
        }
    }
}

function resolveLobbyTemplate(templateId) {
    if (templateId == null) return null;

    const numericId = parseInt(templateId, 10);
    if (!Number.isNaN(numericId) && numericId >= 0 && numericId < LOBBY_TEMPLATE_IDS.length) {
        return LOBBY_TEMPLATES[LOBBY_TEMPLATE_IDS[numericId]] || null;
    }

    if (LOBBY_TEMPLATES[templateId]) return LOBBY_TEMPLATES[templateId];

    const keys = Object.keys(LOBBY_TEMPLATES);
    if (!Number.isNaN(numericId) && numericId >= 0 && numericId < keys.length) {
        return LOBBY_TEMPLATES[keys[numericId]];
    }
    return null;
}

function resolveUnitTemplate(templateId) {
    const numericId = parseInt(templateId, 10);
    if (Number.isNaN(numericId) || numericId < 0 || numericId >= UNIT_TEMPLATES.length) {
        return UNIT_TEMPLATES[0];
    }
    return UNIT_TEMPLATES[numericId];
}

function enterLobby(templateId, initialFloorCount, lobbyHasGarage, units, dimension, buildingId, ownsApartment) {
    const template = resolveLobbyTemplate(templateId);
    if (!template) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'enterLobby', `Unknown template: ${templateId}`);
        return;
    }

    exitLobby();
    exitUnit();
    exitGarage();

    currentTemplate = template;
    lobbyActive = true;
    lobbyBuildingId = buildingId != null && buildingId !== '' ? parseInt(buildingId, 10) : -1;
    if (Number.isNaN(lobbyBuildingId)) lobbyBuildingId = -1;
    lobbyDimension = dimension != null && dimension !== '' ? parseInt(dimension, 10) : mp.players.local.dimension;
    if (lobbyBuildingId < 0 && lobbyDimension >= 600000) {
        lobbyBuildingId = lobbyDimension - 600000;
    }
    currentFloor = 1;
    hasGarage = lobbyHasGarage === true || lobbyHasGarage === 1 || lobbyHasGarage === '1';
    ownsApartmentInBuilding = ownsApartment === true || ownsApartment === 1 || ownsApartment === '1';
    unitStates = Array.isArray(units) ? units : [];
    floorCount = initialFloorCount != null && initialFloorCount !== ''
        ? parseInt(initialFloorCount, 10)
        : (template.floorCount || 0);

    mp.game.cam.doScreenFadeOut(400);
    setTimeout(() => {
        if (!template.hasElevator) {
            currentFloor = detectFloorFromPosition(template, mp.players.local.position.z);
        }
        buildLobbyPickups(template);

        if (template.needFloorCheck) {
            mp.events.callRemote('server_apartments_getFloorCount');
        } else if (template.hasElevator && typeof template.getFloorBlockPosition === 'function' && floorCount > 0) {
            updateFloorBlock(floorCount);
        }

        mp.game.cam.doScreenFadeIn(800);

        if (typeof gm.discord === 'function') {
            gm.discord('Стоит в подъезде');
        }
    }, 450);
}

function exitLobby() {
    if (!lobbyActive && !currentTemplate) return;

    destroyPickups();
    destroyFloorBlock();
    currentTemplate = null;
    lobbyActive = false;
    lobbyDimension = 0;
    lobbyBuildingId = -1;
    floorCount = 0;
    currentFloor = 1;
    hasGarage = false;
    ownsApartmentInBuilding = false;
    unitStates = [];

    if (typeof gm.discord === 'function') {
        gm.discord();
    }
}

function parseUnitPayload(arg) {
    if (typeof arg === 'string' && (arg.startsWith('{') || arg.startsWith('['))) {
        try {
            return JSON.parse(arg);
        } catch (e) {
            return null;
        }
    }
    if (typeof arg === 'object' && arg != null) return arg;
    const unitIndex = parseInt(arg, 10);
    return Number.isNaN(unitIndex) ? null : { unitIndex };
}

function enterUnit(payload) {
    const data = parseUnitPayload(payload);
    const unitIndex = data && data.unitIndex != null ? parseInt(data.unitIndex, 10) : 0;
    const interiorType = data && data.interiorType != null ? parseInt(data.interiorType, 10) : unitIndex;
    const isPreview = !!(data && data.preview);
    const isOwner = !!(data && data.isOwner);

    global.canOpenApartmentMenu = !isPreview && isOwner;

    exitUnit();
    exitGarage();
    destroyPickups();

    const template = resolveUnitTemplate(Number.isNaN(interiorType) ? unitIndex : interiorType);
    unitActive = true;

    mp.game.cam.doScreenFadeOut(400);
    setTimeout(() => {
        const dim = mp.players.local.dimension;
        pickupList.push(new ApartmentPickup({
            position: template.exit,
            labelText: 'Выход',
            hintText: 'выйти',
            markerColor: EXIT_MARKER_COLOR,
            dimension: dim,
            onUse: () => mp.events.callRemote('server_apartments_exit'),
        }));

        if (!isPreview && mp.players.local.dimension > mp.players.local.remoteId + 1) {
            mp.events.callRemote('server_apartments_tryLoadObject');
        }

        mp.game.cam.doScreenFadeIn(800);

        if (typeof gm.discord === 'function') {
            gm.discord('Отдыхает дома');
        }
    }, 450);
}

function exitUnit() {
    if (!unitActive) return;

    global.canOpenApartmentMenu = false;

    destroyPickups();
    unitActive = false;

    if (currentTemplate && (lobbyActive || lobbyBuildingId >= 0)) {
        lobbyActive = true;
        lobbyDimension = mp.players.local.dimension;
        buildLobbyPickups(currentTemplate);
    }

    if (typeof gm.discord === 'function') {
        gm.discord();
    }
}

function enterGarage() {
    destroyPickups();
    destroyFloorBlock();
    lobbyActive = false;
    unitActive = false;
    currentTemplate = null;
    garageActive = true;

    mp.game.cam.doScreenFadeOut(400);
    setTimeout(() => {
        const dim = mp.players.local.dimension;
        pickupList.push(new ApartmentPickup({
            position: GARAGE_TEMPLATE.exit,
            labelText: 'Выход',
            hintText: 'выйти',
            markerColor: EXIT_MARKER_COLOR,
            dimension: dim,
            onUse: () => mp.events.callRemote('server_apartments_garage_exit'),
        }));
        mp.game.cam.doScreenFadeIn(800);
    }, 450);
}

function exitGarage() {
    if (!garageActive) return;

    destroyPickups();
    garageActive = false;

    if (currentTemplate) {
        lobbyActive = true;
        buildLobbyPickups(currentTemplate);
    }
}

function parseEnterPayload(arg1, arg2, arg3) {
    if (typeof arg1 === 'string' && (arg1.startsWith('{') || arg1.startsWith('['))) {
        try {
            const parsed = JSON.parse(arg1);
            return {
                templateId: parsed.templateId != null ? parsed.templateId : parsed.id,
                buildingId: parsed.buildingId,
                floorCount: parsed.floorCount,
                hasGarage: parsed.hasGarage,
                ownsApartment: parsed.ownsApartment,
                units: parsed.units,
                dimension: parsed.dimension,
            };
        } catch (e) {
            return { templateId: arg1, floorCount: arg2 };
        }
    }

    return { templateId: arg1, floorCount: arg2, dimension: arg3 };
}

gm.events.add('client.apartments.enterLobby', (arg1, arg2, arg3) => {
    try {
        const payload = parseEnterPayload(arg1, arg2, arg3);
        enterLobby(payload.templateId, payload.floorCount, payload.hasGarage, payload.units, payload.dimension, payload.buildingId, payload.ownsApartment);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'client.apartments.enterLobby', e.toString());
    }
});

gm.events.add('client.apartments.enterUnit', (payload) => {
    try {
        enterUnit(payload);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'client.apartments.enterUnit', e.toString());
    }
});

gm.events.add('client.apartments.enterGarage', () => {
    try {
        enterGarage();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'client.apartments.enterGarage', e.toString());
    }
});

gm.events.add('client.apartments.exitGarage', () => {
    try {
        exitGarage();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'client.apartments.exitGarage', e.toString());
    }
});

gm.events.add('client.apartments.setFloorCount', (count) => {
    try {
        floorCount = parseInt(count, 10) || 0;
        if (currentTemplate && currentTemplate.hasElevator) {
            updateFloorBlock(floorCount);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'client.apartments.setFloorCount', e.toString());
    }
});

gm.events.add('client.apartments.elevatorMoved', (floor) => {
    try {
        currentFloor = parseInt(floor, 10) || 1;
        if (lobbyActive && currentTemplate) {
            destroyPickups();
            buildLobbyPickups(currentTemplate);
        }
        if (currentTemplate && currentTemplate.hasElevator && typeof currentTemplate.getFloorBlockPosition === 'function') {
            updateFloorBlock(floorCount);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'client.apartments.elevatorMoved', e.toString());
    }
});

gm.events.add('playerEnterColshape', (shape) => {
    try {
        if (!global.loggedin || !shape || !shape.apartmentPickup) return;
        if (activePickup === shape.apartmentPickup) return;

        activePickup = shape.apartmentPickup;
        activeHintText = activePickup.hintText;
        global.notifyKeyHelpShow('E', activeHintText);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'playerEnterColshape', e.toString());
    }
});

gm.events.add('playerExitColshape', (shape) => {
    try {
        if (!shape || !shape.apartmentPickup) return;
        if (activePickup !== shape.apartmentPickup) return;
        clearActivePickup();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'playerExitColshape', e.toString());
    }
});

gm.events.add('render', () => {
    try {
        updateLobbyFloorFromPlayer(false);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/interiors', 'render', e.toString());
    }
});

global.apartmentsTryUseActivePickup = function apartmentsTryUseActivePickup() {
    if (!lobbyActive && !unitActive && !garageActive) return false;
    if (!activePickup || !canUseApartmentPickup()) return false;
    if (global.antiFlood && !global.antiFlood('apartmentPickup', 500)) return false;

    const onUse = activePickup.onUse;
    clearActivePickup();
    if (typeof onUse === 'function') onUse();
    return true;
};

global.apartmentsTryInteraction = function apartmentsTryInteraction() {
    const apartmentEnter = typeof global.isEnter === 'string' && global.isEnter.startsWith('Apartment');
    const inApartmentContext = lobbyActive || unitActive || garageActive;
    const hasServerShape = !!(serverInteractShape && serverInteractShape.type);
    const hasNearbyPickup = !!findNearestApartmentPickup(2.5);

    if (!apartmentEnter && !inApartmentContext && !hasServerShape && !hasNearbyPickup) return false;
    if (!global.loggedin || global.chatActive || global.editing) return false;
    // Stuck menu/cursor blocks E; clear for apartment shapes/pickups before checks.
    if (hasNearbyPickup || apartmentEnter || hasServerShape) {
        if (typeof global.menuClose === 'function') {
            try { global.menuClose(false); } catch (e) {}
        }
        if (mp.gui.cursor.visible) {
            try { mp.gui.cursor.visible = false; } catch (e) {}
        }
    }
    if (global.menuCheck && global.menuCheck()) return false;
    if (mp.gui.cursor.visible) return false;
    if (global.isDeath === true || global.isDemorgan === true || global.cuffed) return false;
    if (global.disableAllAction || global.disableKeys) return false;
    if (global.localplayer.vehicle) return false;

    if (typeof global.apartmentsTryUseActivePickup === 'function' && global.apartmentsTryUseActivePickup()) {
        return true;
    }

    if (executeApartmentInteract()) {
        return true;
    }

    if (apartmentEnter) {
        mp.events.callRemote('server.useEvent');
        return true;
    }

    return false;
};

global.apartmentsSetInteractShape = function apartmentsSetInteractShape(type, index, listId) {
    serverInteractShape = {
        type: String(type || ''),
        index: parseInt(index, 10),
        listId: parseInt(listId, 10),
    };
    if (Number.isNaN(serverInteractShape.index)) serverInteractShape.index = -1;
    if (Number.isNaN(serverInteractShape.listId)) serverInteractShape.listId = -1;
    showApartmentInteractHint(serverInteractShape.type);
};

global.apartmentsClearInteractShape = function apartmentsClearInteractShape() {
    serverInteractShape = null;
    if (!(lobbyActive || unitActive || garageActive) && typeof global.notifyKeyHelpHide === 'function') {
        global.notifyKeyHelpHide();
    }
};

global.apartmentsHasActivePickup = function apartmentsHasActivePickup() {
    return !!(lobbyActive || unitActive || garageActive) && !!activePickup;
};

global.apartmentsExitLobby = exitLobby;
global.apartmentsExitUnit = exitUnit;
global.apartmentsExitGarage = exitGarage;
