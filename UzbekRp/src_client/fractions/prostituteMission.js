// Сутенёрство (GTA5RP): PedTalk → pickup G → follow/vehicle → apartment zone; police blip + intercept.
const localPlayer = mp.players.local;
const POLICE_FRACTIONS = new Set([7, 9, 18]);
const PIMP_BLIP_RANGE = 120;
const INTERACT_RADIUS = 3.5;

let missionActive = false;
let missionPhase = 'none';
let missionPed = null;
let followInterval = null;
let pedEnterCheckInterval = null;
const pimpBlips = {};
let nearPimpOwner = null;

const interactionKeyStyle = {
    font: 4,
    color: [255, 255, 255, 255],
    scale: [0.45, 0.45],
    outline: true,
};

function clearFollowInterval() {
    if (!followInterval) return;
    clearInterval(followInterval);
    followInterval = null;
}

function clearPedEnterCheck() {
    if (!pedEnterCheckInterval) return;
    clearInterval(pedEnterCheckInterval);
    pedEnterCheckInterval = null;
}

function clearPimpBlips() {
    Object.keys(pimpBlips).forEach((key) => {
        if (pimpBlips[key] != null) {
            try { mp.game.ui.removeBlip(pimpBlips[key]); } catch (e) {}
        }
        delete pimpBlips[key];
    });
}

function stopMissionClient() {
    missionActive = false;
    missionPhase = 'none';
    nearPimpOwner = null;
    clearFollowInterval();
    clearPedEnterCheck();
    clearPimpBlips();
    missionPed = null;
    mp.events.call('deleteWorkBlip');
    try { mp.events.call('clearWaypoint'); } catch (e) {}
}

function findMissionPed() {
    if (missionPed && mp.peds.exists(missionPed)) return missionPed;

    let found = null;
    mp.peds.forEachInStreamRange((ped) => {
        if (found || !ped || !mp.peds.exists(ped)) return;
        const owner = ped.getVariable('prostitute.missionOwner');
        if (owner != null && owner === localPlayer.remoteId) found = ped;
    });

    missionPed = found;
    return found;
}

function findNearbyInterceptPed() {
    let foundPed = null;
    let pimpOwner = null;

    mp.peds.forEachInStreamRange((ped) => {
        if (foundPed || !ped || !mp.peds.exists(ped)) return;

        const owner = ped.getVariable('prostitute.missionOwner');
        const phase = ped.getVariable('prostitute.phase');
        if (owner == null || owner === localPlayer.remoteId) return;
        if (phase == null || phase < 2) return; // Following+

        if (localPlayer.position.subtract(ped.position).length() > INTERACT_RADIUS) return;

        foundPed = ped;
        pimpOwner = owner;
    });

    return { ped: foundPed, pimpOwner };
}

function getFreePassengerSeat(vehicle) {
    if (!vehicle || !vehicle.handle) return -1;
    const maxPassengers = vehicle.getMaxNumberOfPassengers();
    for (let seat = 0; seat < maxPassengers; seat++) {
        if (vehicle.isSeatFree(seat)) return seat;
    }
    return -1;
}

function startFollowLoop() {
    clearFollowInterval();
    followInterval = setInterval(() => {
        try {
            const ped = findMissionPed();
            if (!ped || !mp.peds.exists(ped) || localPlayer.vehicle) return;
            ped.taskFollowToOffsetOf(localPlayer.handle, 0, -1.5, 0, 1.0, -1, 2.0, true);
        } catch (e) {}
    }, 1500);
}

function startPedEnterVehicleCheck() {
    clearPedEnterCheck();
    pedEnterCheckInterval = setInterval(() => {
        try {
            if (!missionActive || (missionPhase !== 'follow' && missionPhase !== 'policeFollow')) return;
            const vehicle = localPlayer.vehicle;
            if (!vehicle || vehicle.getPedInSeat(-1) !== localPlayer.handle) return;

            const ped = findMissionPed();
            if (!ped || !mp.peds.exists(ped)) return;

            if (ped.isInAnyVehicle(false)) {
                mp.events.callRemote('server.prostitute.enterVehicle');
                if (missionPhase === 'follow') missionPhase = 'deliver';
                clearFollowInterval();
                clearPedEnterCheck();
                return;
            }

            const seat = getFreePassengerSeat(vehicle);
            if (seat < 0) return;
            ped.taskEnterVehicle(vehicle.handle, 8000, seat, 2.0, 1, 0);
        } catch (e) {}
    }, 1000);
}

function drawInteractKey(pos) {
    const key = global.Keys[global.userBinder[31].keyCode];
    mp.game.graphics.drawText(key, [pos.x, pos.y, pos.z + 1.0], interactionKeyStyle);
}

gm.events.add('client.prostitute.start', (pickupX, pickupY, pickupZ, buildingName) => {
    stopMissionClient();
    missionActive = true;
    missionPhase = 'pickup';

    mp.events.call('createWaypoint', pickupX, pickupY);
    mp.events.call('createWorkBlip', new mp.Vector3(pickupX, pickupY, pickupZ), 48, 280);
    mp.events.call('notify', 2, 9, `Заберите ночную бабочку (G). Потом доставка: ${buildingName || ''}`, 7000);
});

gm.events.add('client.prostitute.follow', (delX, delY, delZ, buildingName) => {
    missionPhase = 'follow';
    mp.events.call('createWaypoint', delX, delY);
    mp.events.call('createWorkBlip', new mp.Vector3(delX, delY, delZ), 2, 475);
    startFollowLoop();
    startPedEnterVehicleCheck();
    mp.events.call('notify', 2, 9, `Доставьте к апартаментам: ${buildingName}. Сдайте в красной зоне у входа.`, 6000);
});

gm.events.add('client.prostitute.policeIntercept', (dropX, dropY, dropZ) => {
    stopMissionClient();
    missionActive = true;
    missionPhase = 'policeDeliver';
    mp.events.call('createWaypoint', dropX, dropY);
    mp.events.call('createWorkBlip', new mp.Vector3(dropX, dropY, dropZ), 3, 188);
});

gm.events.add('client.prostitute.policeFollow', () => {
    missionPhase = 'policeFollow';
    startFollowLoop();
    startPedEnterVehicleCheck();
});

gm.events.add('client.prostitute.stop', () => {
    stopMissionClient();
});

gm.events.add('client.prostitute.fixPedGround', (pedValue, x, y, z) => {
    try {
        let ped = null;
        mp.peds.forEachInStreamRange((entity) => {
            if (ped || !entity || !mp.peds.exists(entity)) return;
            if (entity.remoteId === Number(pedValue) || entity.handle === Number(pedValue)) ped = entity;
        });
        if (!ped || !mp.peds.exists(ped)) return;

        const px = Number(x);
        const py = Number(y);
        const pz = Number(z);
        let groundZ = mp.game.gameplay.getGroundZFor3dCoord(px, py, pz + 50.0, 0, false);
        if (!(groundZ > 0)) {
            groundZ = mp.game.gameplay.getGroundZFor3dCoord(px, py, pz + 5.0, 0, false);
        }
        if (!(groundZ > 0)) groundZ = pz;

        ped.setCoordsNoOffset(px, py, groundZ, false, false, false);
        ped.freezePosition(false);
        ped.setInvincible(true);
        ped.setBlockingOfNonTemporaryEvents(true);
        mp.events.callRemote('server.prostitute.applyPedGround', ped.remoteId, px, py, groundZ);
    } catch (e) {}
});

gm.events.add('playerEnterVehicle', (vehicle, seat) => {
    if (!missionActive || missionPhase !== 'follow') return;
    if (seat !== -1) return;
    startPedEnterVehicleCheck();
});

gm.events.add('playerLeaveVehicle', (vehicle, seat) => {
    if (!missionActive) return;

    if (seat === -1) {
        const ped = findMissionPed();
        if (ped && mp.peds.exists(ped) && ped.isInAnyVehicle(false)) {
            try {
                ped.taskLeaveVehicle(vehicle.handle, 0);
            } catch (e) {}
            mp.events.callRemote('server.prostitute.exitVehicle');
        }
    }

    if (missionPhase === 'follow' || missionPhase === 'policeFollow') {
        startFollowLoop();
    }
});

global.prostituteMissionTryInteract = () => {
    try {
        if (!global.loggedin || global.chatActive || global.menuCheck()) return false;

        if (missionActive && missionPhase === 'pickup') {
            const ped = findMissionPed();
            if (ped && mp.peds.exists(ped) && localPlayer.position.subtract(ped.position).length() <= INTERACT_RADIUS) {
                mp.events.callRemote('server.prostitute.pickup');
                return true;
            }
        }

        if (missionActive && missionPhase === 'policeDeliver') {
            const ped = findMissionPed();
            if (ped && mp.peds.exists(ped) && localPlayer.position.subtract(ped.position).length() <= INTERACT_RADIUS) {
                mp.events.callRemote('server.prostitute.policePickupPed');
                return true;
            }
        }

        if (POLICE_FRACTIONS.has(global.fractionId) && nearPimpOwner != null) {
            mp.events.callRemote('server.prostitute.policeTake', nearPimpOwner);
            return true;
        }

        return false;
    } catch (e) {
        return false;
    }
};

gm.events.add('render', () => {
    try {
        if (!global.loggedin) return;

        nearPimpOwner = null;

        if (missionActive && (missionPhase === 'pickup' || missionPhase === 'policeDeliver')) {
            const ped = findMissionPed();
            if (ped && mp.peds.exists(ped) && localPlayer.position.subtract(ped.position).length() <= INTERACT_RADIUS + 1) {
                drawInteractKey(ped.position);
            }
        }

        if (!POLICE_FRACTIONS.has(global.fractionId)) return;

        clearPimpBlips();

        mp.players.forEachInStreamRange((player) => {
            if (!player || player === localPlayer || !player.getVariable('pimp.mission')) return;
            if (localPlayer.position.subtract(player.position).length() > PIMP_BLIP_RANGE) return;

            const blip = mp.game.ui.addBlipForEntity(player.handle);
            mp.game.ui.setBlipSprite(blip, 280);
            mp.game.ui.setBlipColour(blip, 1);
            mp.game.ui.setBlipScale(blip, 0.85);
            mp.game.ui.setBlipAsShortRange(blip, false);
            pimpBlips[player.remoteId] = blip;
        });

        const intercept = findNearbyInterceptPed();
        if (intercept.ped) {
            nearPimpOwner = intercept.pimpOwner;
            drawInteractKey(intercept.ped.position);
        }
    } catch (e) {}
});

gm.events.add('pedStreamIn', (entity) => {
    if (!entity || entity.type !== 'ped') return;
    const owner = entity.getVariable('prostitute.missionOwner');
    if (owner == null || owner !== localPlayer.remoteId) return;

    missionPed = entity;
    entity.setInvincible(true);
    entity.setBlockingOfNonTemporaryEvents(true);

    // Force pickup spawn if stream placed ped elsewhere (phase GoToPickup = 1)
    const phase = entity.getVariable('prostitute.phase');
    const sx = entity.getVariable('prostitute.spawnX');
    const sy = entity.getVariable('prostitute.spawnY');
    const sz = entity.getVariable('prostitute.spawnZ');
    if (phase === 1 && sx != null && sy != null && sz != null) {
        try {
            entity.setCoordsNoOffset(Number(sx), Number(sy), Number(sz), false, false, false);
        } catch (e) {}
    }
});
