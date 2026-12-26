/**
 * Life5RP client anticheat (ported/improved from LeetDM + legacy RedAge checks).
 * Server handlers: NeptuneEvo.Anticheat.Controller
 */
const player = mp.players.local;
let antiCheatDisableCounter = 0;

const callRemote = (name, ...args) => {
    if (antiCheatDisableCounter === 0)
        mp.events.callRemoteUnreliable(name, ...args);
};

// ─── Movement / teleport / fly (legacy + tightened) ───────────────────────────
(() => {
    let lastPosition = new mp.Vector3(0, 0, 0);
    let lastDimension = 0;
    let lastTime = 0;
    let spawnTime = 0;
    let noclipCount = 0;
    let vehiclesControll = [];
    let gravityCount = 0;

    const resetMovementSample = () => {
        lastPosition = player.position;
        lastDimension = player.dimension;
        lastTime = Date.now();
        noclipCount = 0;
    };

    // Server legitimate TPs (TK / arena / admin) — mute client reports briefly.
    gm.events.add('client.anticheat.disable', (ms) => {
        const wait = Math.max(1000, Number(ms) || 10000);
        antiCheatDisableCounter++;
        resetMovementSample();
        setTimeout(() => {
            antiCheatDisableCounter = Math.max(0, antiCheatDisableCounter - 1);
            resetMovementSample();
        }, wait);
    });

    setInterval(() => {
        if (global.adminLevel > 0 || !global.isAuth) return;

        const time = Date.now();
        const position = player.position;
        const dimension = player.dimension;
        const vehicle = player.vehicle;

        if (antiCheatDisableCounter > 0) {
            lastPosition = position;
            lastDimension = dimension;
            lastTime = time;
            noclipCount = 0;
            return;
        }

        // Falling through unloaded map geometry is not a noclip signal.
        if (position.z < -30) {
            noclipCount = 0;
            lastPosition = position;
            lastDimension = dimension;
            lastTime = time;
            return;
        }

        if (dimension !== lastDimension) {
            lastTime = time;
            lastPosition = position;
            lastDimension = dimension;
            return;
        }

        const dist = Math.hypot(position.x - lastPosition.x, position.y - lastPosition.y);

        if (
            dimension === 0 &&
            dist >= 650 &&
            time - lastTime > 10000 &&
            time - spawnTime > 2500 &&
            global.antiFlood('s_ac_teleport', 25000)
        ) {
            callRemote(
                's_ac_teleport',
                `${mp.api.location.getZoneName(lastPosition.x, lastPosition.y, lastPosition.z)} - ${mp.api.location.getZoneName(position.x, position.y, position.z)} - ${Math.round(dist)}m`
            );
            lastPosition = position;
            lastTime = time;
            return;
        }

        const groundGap =
            Math.abs(position.z - mp.game.gameplay.getGroundZFor3dCoord(position.x, position.y, position.z + 3, 0, false));
        const airSample =
            (dist > 25 || Math.abs(lastPosition.z - position.z) < 1) &&
            !mp.raycasting.testPointToPoint(position, new mp.Vector3(position.x, position.y, position.z - 10), player.handle, 17) &&
            groundGap > 10 &&
            !mp.raycasting.testPointToPoint(new mp.Vector3(position.x + 1, position.y, position.z), new mp.Vector3(position.x + 1, position.y, position.z - 10), player.handle, 17) &&
            !mp.raycasting.testPointToPoint(new mp.Vector3(position.x - 1, position.y, position.z), new mp.Vector3(position.x - 1, position.y, position.z - 10), player.handle, 17) &&
            !mp.raycasting.testPointToPoint(new mp.Vector3(position.x, position.y + 1, position.z), new mp.Vector3(position.x, position.y + 1, position.z - 10), player.handle, 17) &&
            !mp.raycasting.testPointToPoint(new mp.Vector3(position.x, position.y - 1, position.z), new mp.Vector3(position.x, position.y - 1, position.z - 10), player.handle, 17);

        if (dimension === 0 && airSample) {
            const nearBoat = (() => {
                let hit = false;
                mp.vehicles.forEachInStreamRange((v) => {
                    if (!hit && v.getClass() === 14 && global.vdist2(position, v.position) < 15) hit = true;
                });
                return hit;
            })();
            const airVeh = vehicle && [14, 15, 16, 17, 18, 19, 20].includes(vehicle.getClass());
            if (
                !player.isSwimming() &&
                !player.isSwimmingUnderWater() &&
                !player.isClimbing() &&
                !airVeh &&
                !nearBoat &&
                ![0, 1, 2].includes(player.getParachuteState())
            ) {
                noclipCount += 1;
            }
            if (noclipCount > 15 && global.antiFlood('s_ac_noclip', 10000)) callRemote('s_ac_noclip');
        } else {
            noclipCount = 0;
        }

        if (dimension === 0) {
            if (vehicle) {
                vehiclesControll = [];
            } else {
                const vehicles = mp.vehicles.streamed.filter((v) => v.controller === player);
                vehiclesControll = vehiclesControll.filter(
                    (v) => mp.vehicles.exists(v) && v.handle !== 0 && v.controller === player
                );
                for (const v of vehicles) {
                    if (vehiclesControll.indexOf(v) === -1) {
                        v.__acLastCoords = v.getCoords(true);
                        v.__acLastSpeed = v.getSpeed();
                        vehiclesControll.push(v);
                    } else {
                        const vp = v.getCoords(true);
                        const vs = v.getSpeed();
                        const vd = global.vdist2(vp, v.__acLastCoords);
                        const diffSpeed = Math.abs(vs - v.__acLastSpeed);
                        if (diffSpeed > 110) {
                            if (global.antiFlood('s_ac_veh_gravity', 600000)) callRemote('s_ac_veh_gravity', v);
                        } else if (vs < 1 && vd > 1) {
                            if (++gravityCount > 10 && global.antiFlood('s_ac_veh_gravity', 600000))
                                callRemote('s_ac_veh_gravity', v);
                        } else {
                            gravityCount = 0;
                        }
                        v.__acLastCoords = vp;
                        v.__acLastSpeed = vs;
                    }
                }
            }
        }

        lastPosition = position;
        lastDimension = dimension;
        lastTime = time;
    }, 250);

    gm.events.add('playerSpawn', (p) => {
        if (p === mp.players.local) spawnTime = Date.now();
    });
})();

// ─── Client physics state → server grace (LeetDM anticheatState, actually used) ─
(() => {
    let lastSentAt = 0;
    let lastPayload = '';

    const safe = (fn) => {
        try {
            return !!fn();
        } catch (e) {
            return false;
        }
    };

    const detectSurfing = () => {
        if (player.vehicle || player.isInWater()) return false;
        const pos = player.position;
        let surfing = false;
        mp.vehicles.forEachInStreamRange((veh) => {
            if (surfing || !veh || !mp.vehicles.exists(veh)) return;
            const dx = pos.x - veh.position.x;
            const dy = pos.y - veh.position.y;
            const dz = pos.z - veh.position.z;
            if (dx * dx + dy * dy > 9) return;
            if (dz < 0.6 || dz > 3.8) return;
            let speed = 0;
            try {
                speed = Number(mp.game.entity.getEntitySpeed(veh.handle) || 0);
            } catch (e) {
                speed = 0;
            }
            if (speed >= 6) surfing = true;
        });
        return surfing;
    };

    setInterval(() => {
        if (!global.isAuth || global.adminLevel > 0) return;
        const ragdoll = safe(() => player.isRagdoll());
        const falling = safe(() => player.isFalling());
        const surfing = detectSurfing();
        const climbing =
            safe(() => player.isClimbing()) ||
            safe(() => player.isClimbingLadder()) ||
            safe(() => player.isJumping()) ||
            safe(() => player.isVaulting());
        const payload = `${ragdoll | 0}|${falling | 0}|${surfing | 0}|${climbing | 0}`;
        const now = Date.now();
        if (payload !== lastPayload || now - lastSentAt >= 2000) {
            mp.events.callRemote('anticheat:noclipState', ragdoll, falling, surfing, climbing);
            lastPayload = payload;
            lastSentAt = now;
        }
    }, 250);
})();

// ─── Illegal heavy weapons (instant strip + LAC5 report) ──────────────────────
(() => {
    // Mirrors WeaponRepository.CheckWeapons / Controller.IllegalWeaponHashes
    const BANNED = new Set(
        [
            'weapon_grenadelauncher',
            'weapon_rpg',
            'weapon_minigun',
            'weapon_firework',
            'weapon_railgun',
            'weapon_hominglauncher',
            'weapon_grenadelauncher_smoke',
            'weapon_compactlauncher',
            'weapon_rayminigun',
            'weapon_raypistol',
        ].map((n) => mp.game.joaat(n) >>> 0)
    );

    let lastChecked = 0;
    let reporting = false;

    const forceUnarmed = () => {
        const unarmed = mp.game.joaat('weapon_unarmed') >>> 0;
        try {
            if (mp.game.weapon && typeof mp.game.weapon.setCurrentPedWeapon === 'function') {
                mp.game.weapon.setCurrentPedWeapon(player.handle, unarmed, true);
                return;
            }
        } catch (e) {}
        try {
            mp.game.invoke('0xADF692B254977C0C', player.handle, unarmed, true);
        } catch (e2) {
            try {
                player.removeAllWeapons();
            } catch (e3) {}
        }
    };

    mp.events.add('render', () => {
        if (!global.isAuth || global.adminLevel > 0 || !player.handle) return;
        const hash = Number(player.weapon) >>> 0;
        if (!hash || hash === (mp.game.joaat('weapon_unarmed') >>> 0)) return;
        if (hash === lastChecked) return;
        lastChecked = hash;
        if (!BANNED.has(hash)) return;

        forceUnarmed();
        mp.game.controls.disableControlAction(0, 24, true);
        mp.game.controls.disableControlAction(0, 25, true);

        if (!reporting) {
            reporting = true;
            // signed int32 — matches GTANetworkAPI WeaponHash / C# IllegalWeaponHashes
            const signed = hash > 0x7fffffff ? hash - 0x100000000 : hash;
            mp.events.callRemote('anticheat:illegalWeaponDetected', String(signed));
            setTimeout(() => {
                reporting = false;
            }, 5000);
        }
    });
})();

// ─── Vehicle engine / door task abuse (legacy) ────────────────────────────────
(() => {
    let vehicleAntiCheatTrigger = 0;
    let vehicleAntiCheatTaskCounter = 0;
    let vehicleAntiCheatTaskLast = 0;
    let vehicleAntiCheatEngineTrigger = 0;
    let vehicleAntiCheatEngineTaskCounter = 0;
    let vehicleAntiCheatEngineTaskLast = 0;
    let vehicleAntiCheatEngine2TaskCounter = 0;
    let vehicleAntiCheatEngine2TaskLast = 0;
    let lastVehicleSeating = null;
    let lastVehicleSeatingSeat = -2;

    setInterval(() => {
        const vehicle = player.vehicle;
        if (
            vehicle == null ||
            vehicle.remoteId === 65535 ||
            lastVehicleSeatingSeat !== -1 ||
            lastVehicleSeating !== vehicle ||
            vehicle.getClass() === 13
        ) {
            return;
        }

        if (vehicle.__сEngine) {
            if (!vehicle.getIsEngineRunning()) {
                if (++vehicleAntiCheatEngineTrigger >= 2 && ++vehicleAntiCheatEngineTaskCounter >= 5) {
                    if (vehicleAntiCheatEngineTaskLast + 2500 > Date.now()) {
                        mp.events.callRemote('s_ac_veh_door');
                    } else {
                        vehicleAntiCheatEngineTaskCounter = 0;
                    }
                    player.clearTasksImmediately();
                    vehicleAntiCheatEngineTrigger = 0;
                    vehicleAntiCheatEngineTaskLast = Date.now();
                }
            }
        } else if (3.6 * vehicle.getSpeed() > 100) {
            if (++vehicleAntiCheatEngine2TaskCounter > 80) {
                if (
                    vehicleAntiCheatEngine2TaskLast + 1000 > Date.now() &&
                    global.actionAntiFlood('s_ac_veh_engine', 30000)
                ) {
                    mp.events.callRemote('s_ac_veh_engine');
                    vehicleAntiCheatEngine2TaskCounter = 0;
                }
            } else {
                vehicleAntiCheatEngine2TaskLast = Date.now();
            }
        }

        if (!vehicle.getIsEngineRunning() && vehicle.getPedInSeat(-1) === 0) {
            if (
                ++vehicleAntiCheatTrigger >= 10 &&
                ++vehicleAntiCheatTaskCounter >= 5 &&
                vehicleAntiCheatTaskLast + 2500 > Date.now()
            ) {
                mp.events.callRemote('s_ac_veh_door');
            } else if (vehicleAntiCheatTrigger >= 10) {
                vehicleAntiCheatTaskCounter = 0;
            }
            if (vehicleAntiCheatTrigger >= 10) {
                player.clearTasksImmediately();
                vehicleAntiCheatTrigger = 0;
                vehicleAntiCheatTaskLast = Date.now();
            }
            if (
                vehicleAntiCheatTrigger > 8 &&
                global.actionAntiFlood('s_ac_veh_door_f', 30000)
            ) {
                mp.events.callRemote('s_ac_veh_door_f');
            }
        }
    }, 150);

    gm.events.add('playerEnterVehicle', (veh, seat) => {
        lastVehicleSeating = veh;
        lastVehicleSeatingSeat = seat;
    });

    gm.events.add('playerLeaveVehicle', (veh) => {
        if (lastVehicleSeating === veh) {
            lastVehicleSeatingSeat = -2;
            lastVehicleSeating = null;
        }
    });
})();
