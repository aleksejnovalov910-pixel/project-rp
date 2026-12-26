// Smartphone2 — гонки (client bridge из дампа GTA5 RP)

const localPlayer = mp.players.local;

function smartphoneExecute(code) {
    try {
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(code);
        }
    } catch (e) {}
}

function raceAppStartRace(raceId, bet, playerIds, pointsRaw) {
    const pow = Math.pow;
    let checkpoint = 1;
    let routeBlip = null;
    const points = pointsRaw;

    const stopRace = () => {
        mp.events.remove('render', onRender);
        if (routeBlip && mp.blips.exists(routeBlip)) {
            routeBlip.destroy();
        }
        routeBlip = null;
    };

    const onRender = () => {
        if (global.isDeath || localPlayer.dimension !== 0) {
            stopRace();
            mp.events.callRemote('server_raceApp_endRace', raceId, false);
            return;
        }

        const pos = localPlayer.position;
        const target = points[checkpoint];
        if (!target) return;

        if (!routeBlip) {
            routeBlip = mp.blips.new(
                checkpoint === points.length - 1 ? 38 : 270,
                new mp.Vector3(target[0], target[1], -10),
                { shortRange: false, name: '', color: 64, dimension: 0 }
            );
            routeBlip.setRoute(true);
            routeBlip.setRouteColour(64);
        }

        mp.game.graphics.drawMarker(
            1, target[0], target[1], -10,
            0, 0, 0, 0, 0, 0,
            20, 20, 2500,
            255, 255, 255, 125,
            false, false, 2, false, '', '', false
        );

        const dist = Math.sqrt(pow(target[0] - pos.x, 2) + pow(target[1] - pos.y, 2));
        if (dist < 12) {
            checkpoint += 1;
            if (checkpoint === points.length) {
                mp.events.callRemote('server_raceApp_endRace', raceId, true);
                stopRace();
            } else if (routeBlip && mp.blips.exists(routeBlip)) {
                routeBlip.destroy();
                routeBlip = null;
            }
        }
    };

    mp.events.add('render', onRender);

    try {
        if (typeof global.setCameraToPlayer === 'function') {
            global.setCameraToPlayer(1, new mp.Vector3(0, 0, 0), new mp.Vector3(0, 0, 0), 0, 0, 80);
            global.resetCamera();
        }
        mp.gui.emmit('typeof startGameCounterSec === "function" && startGameCounterSec(5)');
    } catch (e) {}

    const blockWeapon = () => {
        mp.game.invoke('0xA41BCD7213805AAC', true);
    };
    mp.events.add('render', blockWeapon);

    const vehicle = localPlayer.vehicle;
    if (vehicle) {
        vehicle.setWheelsCanBreak(false);
        vehicle.setBurnout(true);
    }

    setTimeout(async () => {
        mp.events.remove('render', blockWeapon);
        if (vehicle && mp.vehicles.exists(vehicle) && vehicle.handle) {
            vehicle.setWheelsCanBreak(true);
            vehicle.setBurnout(false);
        }
    }, 4900);
}

let raceAppBlips = [];
let raceAppBlipsTimeout = null;

mp.events.add('client_raceApp_startRace', (json) => {
    smartphoneExecute('typeof smartphoneAppVue !== "undefined" && smartphoneAppVue.taskClose && smartphoneAppVue.taskClose()');
    try {
        const data = JSON.parse(json);
        const points = String(data[3] || '')
            .split('|')
            .map((row) => {
                const parts = row.split('%');
                return [parseFloat(parts[0]), parseFloat(parts[1])];
            });
        raceAppStartRace(parseInt(data[0], 10), parseInt(data[1], 10), data[2], points);
    } catch (e) {}
});

mp.events.add('clent_raceApp_cancel', () => {
    smartphoneExecute('typeof smartphone_raceApp_sync_cancel === "function" && smartphone_raceApp_sync_cancel()');
});

mp.events.add('clent_raceApp_join', (id, name) => {
    smartphoneExecute(`typeof smartphone_raceApp_sync_join === "function" && smartphone_raceApp_sync_join(${parseInt(id, 10)}, ${JSON.stringify(String(name || ''))})`);
});

mp.events.add('clent_raceApp_left', (id) => {
    smartphoneExecute(`typeof smartphone_raceApp_sync_left === "function" && smartphone_raceApp_sync_left(${parseInt(id, 10)})`);
});

mp.events.add('client_raceApp_checkPlayers', (x, y, idsJson) => {
    const pow = Math.pow;
    const ids = JSON.parse(idsJson || '[]');
    for (const characterId of ids) {
        let found = false;
        mp.players.forEachInStreamRange((player) => {
            if (found) return;
            if (player.getVariable('characterId') === characterId) {
                const dist = Math.sqrt(pow(x - player.position.x, 2) + pow(y - player.position.y, 2));
                if (dist < 50) found = true;
            }
        });
        if (!found) {
            mp.events.call('clent_raceApp_left', characterId);
        }
    }
});

mp.events.add('client_raceApp_blips', (json) => {
    raceAppBlips.forEach((blip) => {
        if (blip && mp.blips.exists(blip)) blip.destroy();
    });
    raceAppBlips = [];
    if (raceAppBlipsTimeout) {
        clearTimeout(raceAppBlipsTimeout);
        raceAppBlipsTimeout = null;
    }

    for (const row of JSON.parse(json || '[]')) {
        raceAppBlips.push(
            mp.blips.new(
                row[2] === 0 ? 488 : 490,
                new mp.Vector3(row[0], row[1], 0),
                { color: 1, shortRange: false, dimension: 0, scale: 1 }
            )
        );
    }

    raceAppBlipsTimeout = setTimeout(() => {
        raceAppBlips.forEach((blip) => {
            if (blip && mp.blips.exists(blip)) blip.destroy();
        });
        raceAppBlips = [];
        raceAppBlipsTimeout = null;
    }, 1500);
});

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('client_raceApp_checkStart', (players) => {
        const pow = Math.pow;
        if (!localPlayer.vehicle) {
            return { error: true, errorText: 'Вы должны быть в машине' };
        }

        const findPlayerByCharacterId = (characterId) => {
            let found = null;
            mp.players.forEachInStreamRange((player) => {
                if (!found && player.getVariable('characterId') === characterId) {
                    found = player;
                }
            });
            return found;
        };

        const getVehicleRear = (vehicle) => {
            const dims = mp.game.gameplay.getModelDimensions(vehicle.getModel());
            const pos = vehicle.position;
            return mp.game.object.getObjectOffsetFromCoords(
                pos.x, pos.y, pos.z,
                vehicle.getHeading(),
                0, dims.max.y,
                dims.min.z + 0
            );
        };

        const dist2d = (a, b) => Math.sqrt(pow(a.x - b.x, 2) + pow(a.y - b.y, 2));

        const { x, y } = localPlayer.position;
        const heading = localPlayer.vehicle.getHeading();
        const myRear = getVehicleRear(localPlayer.vehicle);

        for (const playerInfo of players || []) {
            const other = findPlayerByCharacterId(playerInfo.id);
            if (!other) {
                return { error: true, errorText: `${playerInfo.name} слишком далеко от вас` };
            }
            if (dist2d({ x, y }, { x: other.position.x, y: other.position.y }) > 50) {
                return { error: true, errorText: `${playerInfo.name} слишком далеко от вас` };
            }
            if (!other.vehicle) {
                return { error: true, errorText: `${playerInfo.name} должен быть в машине` };
            }
            if (!mp.game.pathfind.isPointOnRoad(other.vehicle.position.x, other.vehicle.position.y, other.vehicle.position.z, 0)) {
                return { error: true, errorText: `${playerInfo.name} должен быть на дороге` };
            }
            if (Math.abs(heading - other.vehicle.getHeading()) > 15) {
                return { error: true, errorText: `${playerInfo.name} должен смотреть туда же, куда и вы` };
            }

            const otherRear = getVehicleRear(other.vehicle);
            const gap = dist2d(myRear, otherRear);
            const sideA = mp.game.object.getObjectOffsetFromCoords(myRear.x, myRear.y, myRear.z, heading + 180, gap, 0, 0);
            const sideB = mp.game.object.getObjectOffsetFromCoords(myRear.x, myRear.y, myRear.z, heading, gap, 0, 0);
            if (dist2d(sideA, otherRear) > 0.5 && dist2d(sideB, otherRear) > 0.5) {
                return { error: true, errorText: `${playerInfo.name} должен стоять с вами на одной линии` };
            }
        }

        return { data: true };
    });
}
