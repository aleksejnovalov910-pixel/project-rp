import './hit';
import './pet';

import customDamagesData from './customDamagesData'
import { getRegProfile } from './customRegProfiles'


const damagesData = {}
for (const weaponHash in customDamagesData)
    damagesData[weaponHash >> 0] = customDamagesData[weaponHash];

import damageController from './damageController'
import { getWeaponZoneDamage } from './zoneDamage'
import {
    resolveRageBoneId,
    sendPlayerToPlayerDamage,
    getShotDistance,
} from './damageQueue'

// Дамп `рега`: включаем local outgoing damage, урон режем через cancel + server apply
mp.events.add('ready', () => {
    setTimeout(() => {
        try {
            if (typeof mp.game.weapon.setEnableLocalOutgoingDamage === 'function') {
                mp.game.weapon.setEnableLocalOutgoingDamage(true);
            }
        } catch (_e) {}
    }, 1000);
});

damageController.addBone(0,			    1); // 0 - ╤В╨░╨╖
damageController.addBone(11816,          1); // 1 - ╨╜╨╛╨│╨░
damageController.addBone(58271,          1); // 2 - ╨│╨╛╨╗╨╡╨╜╤М
damageController.addBone(63931,          1); // 3 - ╤Б╤В╤Г╨┐╨╜╤П
damageController.addBone(14201,          1); // 4 - ╨╜╨╛╨│╨░
damageController.addBone(2108,           1); // 5 - ╨│╨╛╨╗╨╡╨╜╤М
damageController.addBone(65245,          1); // 6 - ╤Б╤В╤Г╨┐╨╜╤П
damageController.addBone(57717,	        1); // 7 - ╨╢╨╕╨▓╨╛╤В-╤В╨░╨╖
damageController.addBone(64157,		    1); // 8 - ╨╢╨╕╨▓╨╛╤В
damageController.addBone(60734,			1); // 9 - ╨│╤А╤Г╨┤╤М
damageController.addBone(4115, 		    1); // 10 - ╨│╤А╤Г╨┤╤М-╨│╨╛╤А╨╗╨╛
damageController.addBone(46078,		    1); // 11 - ╨┐╤А╨░╨▓╨╛╨╡ ╨┐╨╗╨╡╤З╨╛
damageController.addBone(50201,		    1); // 12 - ╨┐╤А╨░╨▓╨╛╨╡ ╨┐╤А╨╡╨┤╨┐╨╗╨╡╤З╤М╨╡
damageController.addBone(24589,		    1); // 13 - ╨┐╤А╨░╨▓╨░╤П ╤А╤Г╨║╨░
damageController.addBone(51826,		    1); // 14 - ╨┐╤А╨░╨▓╨░╤П ╨╗╨░╨┤╨╛╨╜╤М
damageController.addBone(36864,			1); // 15 - ╨╗╨╡╨▓╨╛╨╡ ╨┐╨╗╨╡╤З╨╛
damageController.addBone(52301,			1); // 16 - ╨╗╨╡╨▓╨╛╨╡ ╨┐╤А╨╡╨┤╨┐╨╗╨╡╤З╤М╨╡
damageController.addBone(20781,			1); // 17 - ╨╗╨╡╨▓╨░╤П ╤А╤Г╨║╨░
damageController.addBone(35502,			1); // 18 - ╨╗╨╡╨▓╨░╤П ╨╗╨░╨┤╨╛╨╜╤М
damageController.addBone(24806,			1); // 19 - ╨│╨╛╤А╨╗╨╛
damageController.addBone(34414,			1); // 20 - ╨│╨╛╨╗╨╛╨▓╨░

const WEAPON_STUNGAN = mp.game.joaat("weapon_stungun");

const isPlayerDamageTargetBlocked = (targetEntity, weaponHash) => {
    if (global.localplayer['PlayerAirsoftTeam'] && global.localplayer['PlayerAirsoftTeam'] >= 0 && global.localplayer['PlayerAirsoftTeam'] == targetEntity['PlayerAirsoftTeam'])
        return true;
    if (targetEntity['AGM'])
        return true;
    if (targetEntity['SZ'])
        return true;
    if (targetEntity['DMGDisable'])
        return true;

    if (isZoneAirDrop) {
        const playerOrganization = targetEntity['organization'];
        if (global.organizationId != 0 && playerOrganization != 0 && global.organizationId === playerOrganization)
            return true;
    }

    const damageData = damagesData[weaponHash >> 0];
    if (!damageData)
        return true;
    if (global.weaponCategory > 0 && damageData.category != global.weaponCategory)
        return true;

    return false;
};

const isPetWeapon = [
    -100946242,
    -440934790,
    861723357,
    -495648874,
    148160082,
    94548753,
    1161062353,
    -188319074,
    -1263987253,
    955837630,
    -96609051,
    743550225,
    -1148198339,
    1205296881,
    -1501041657,
]

mp.events.add('outgoingDamage', (sourceEntity, targetEntity, sourcePlayer, weapon, boneIndex, damage) => {
    if (sourceEntity === global.localplayer && global.shouldBlockShootingDuringConsumableAnim && global.shouldBlockShootingDuringConsumableAnim()) {
        mp.game.weapon.cancelCurrentDamageEvent();
        return true;
    }
    if (sourceEntity === global.localplayer && (global.cuffed || global.isDeath === true || global.isDemorgan || global.dmgdisabled || (weapon !== WEAPON_STUNGAN && global.isInSafeZone && global.inMazeBankArenaMatch !== true && !(typeof global.trainRobberyAllowsSafezoneDamage === 'function' && global.trainRobberyAllowsSafezoneDamage()))))
        return true;

    const weaponHash = sourceEntity !== global.localplayer && isPetWeapon.includes(weapon >> 0) ?
        sourceEntity.model >> 0 :
        weapon >> 0;

    const rageBoneId = resolveRageBoneId(boneIndex),
        damageData = damagesData[weaponHash];

    if (!damageData)
        return; // don't cancel unknown weapons — let native apply

    if (global.weaponCategory > 0 && damageData.category != global.weaponCategory)
        return true;

    const customDamage = getWeaponZoneDamage(weaponHash, rageBoneId, getShotDistance(targetEntity));

    if (targetEntity.type === "player") {
        if (isPlayerDamageTargetBlocked(targetEntity, weaponHash))
            return true;
        if (typeof global.trainRobberyCombatCanHit === 'function' && !global.trainRobberyCombatCanHit(targetEntity))
            return true;
        if (targetEntity.getVariable && targetEntity.getVariable('ArenaSpawnProtect'))
            return true;

        if (targetEntity['InDeath']) {
            if (!global.antiFlood("finishOff_" + targetEntity.remoteId, 500)) return true;
            sendPlayerToPlayerDamage(targetEntity, rageBoneId, weaponHash);
            mp.game.weapon.cancelCurrentDamageEvent();
            return;
        }

        if (damageData.isPet) {
            mp.events.callRemote("server.damage.petToPlayer", targetEntity, sourceEntity, customDamage);
        } else {
            // always send before cancel — cancel-without-send = ghost hit
            sendPlayerToPlayerDamage(targetEntity, rageBoneId, weaponHash);
            mp.game.weapon.cancelCurrentDamageEvent();
        }
        return;
    }

    //if (targetEntity.type === "vehicle") {
    //}
    if (sourceEntity !== global.localplayer && sourceEntity && sourceEntity.type === "ped") {
        if (targetEntity && targetEntity.type === "ped" && targetEntity.isPet) {
            if (global.isGreenZone (targetEntity.position))
                return;

            mp.events.callRemoteUnreliable("server.damage.petToPet", targetEntity, sourceEntity, customDamage);
            return true;
        }

    }
    if (targetEntity && targetEntity.type === "ped" && targetEntity.isPet) {
        if (global.isGreenZone (targetEntity.position))
            return;

        mp.events.callRemoteUnreliable("server.damage.playerToPet", targetEntity, rageBoneId);
        return true;
    }

    if (sourceEntity === global.localplayer && targetEntity && targetEntity.type === "ped")
        mp.game.weapon.setCurrentDamageEventAmount(customDamage);
});

const clearArmour = () => {
    if (global.localplayer.getArmour() <= 0 && global.isArmor === true) {
        mp.events.callRemote('deletearmor');
        global.isArmor = false;
    }
}

mp.events.add('incomingDamage', (sourceEntity, sourcePlayer, targetEntity, weapon, boneIndex, damage) => {
    // Рега из дампа: для зарегистрированного оружия отменяем нативный урон —
    // цифры применяет сервер через outgoingDamage → server.damage.playerToPlayer.
    if (targetEntity !== mp.players.local) return;

    if (mp.players.local.getVariable && mp.players.local.getVariable('ArenaSpawnProtect'))
        return true;

    if (global.isDeath === true || global.admingm || global.dmgdisabled || (weapon !== WEAPON_STUNGAN && global.isInSafeZone && global.inMazeBankArenaMatch !== true && !(typeof global.trainRobberyAllowsSafezoneDamage === 'function' && global.trainRobberyAllowsSafezoneDamage())))
        return true;

    if (mp.players.exists(sourcePlayer))
        mp.events.call('client.pet.attack', sourcePlayer.remoteId);

    if (weapon === WEAPON_STUNGAN) {
        if (!global.antiFlood("incomingDamage_stun", 1500)) return true;
        global.localplayer.setToRagdoll(4000, 4000, 0, false, false, false);
        return true;
    }

    const weaponHash = weapon >> 0;
    const damageData = damagesData[weaponHash];
    if (!damageData) return true;

    // Есть профиль регы / не мили — полный cancel (сервер применит табличный урон)
    if (getRegProfile(weaponHash) || !damageData.isMelee) return true;

    const rageBoneId = resolveRageBoneId(boneIndex);
    let customDamage = Math.round(getWeaponZoneDamage(weaponHash, rageBoneId, getShotDistance(sourcePlayer)));
    const alcoholBoostLocal = mp.players.local.getVariable('alcohol.boost');
    if (typeof alcoholBoostLocal === 'number' && alcoholBoostLocal > 0) {
        customDamage = Math.round(customDamage * (1 - alcoholBoostLocal / 100));
    }
    mp.game.weapon.setCurrentDamageEventAmount(customDamage);
});
/*
gm.events.add("projectile", (sourcePlayer, weaponHash, ammoType, position, velocity) =>  mp.players.local === sourcePlayer && (weaponHash !== mp.game.joaat("weapon_snowball") && global.weaponData.weapon >> 0 == weaponHash >> 0));//╨в╨░╨╜╨║ ╤А╨┐╨│
gm.events.add("explosion", () => true);//c4
*/
gm.events.add("explosion", function (sourcePlayer, type, pos) {
    return true;
});

gm.events.add("projectile", function (sourcePlayer, weaponHash, ammoType, position, direction) {
    weaponHash = weaponHash >> 0;

    const damageData = damagesData[weaponHash];

    if (damageData && damageData.isProjectile)
        return false;

    return true;
});

global.weaponGroup = {
    Unarmed: 2685387236,
    Melee: 3566412244,
    Pistol: 416676503,
    SMG: 3337201093,
    AssaultRifle: 970310034,
    DigiScanner: 3539449195,
    FireExtinguisher: 4257178988,
    MG: 1159398588,
    NightVision: 3493187224,
    Parachute: 431593103,
    Shotgun: 860033945,
    Sniper: 3082541095,
    Stungun: 690389602,
    Heavy: 2725924767,
    Thrown: 1548507267,
    PetrolCan: 1595662460,
}

global.getCurrentWeapon = function() {
    return mp.game.invoke(getNative("GET_SELECTED_PED_WEAPON"), global.localplayer.handle);
}

global.weaponData = {
    weapon: mp.game.joaat('weapon_unarmed'),
    group: global.weaponGroup.Unarmed,
    ammo: 0,
    isMelee: false
}

const normalizeWeaponHash = (hash) => (global.pInt(hash) | 0);
const UNARMED_WEAPON_HASH = mp.game.joaat('weapon_unarmed') | 0;

gm.events.add(global.renderName ["250ms"], () => {
    const weaponHash = normalizeWeaponHash(global.getCurrentWeapon());
    const expectedHash = normalizeWeaponHash(global.weaponData.weapon);

    if (weaponHash !== expectedHash) {
        switch (expectedHash) {
            case mp.game.joaat('weapon_ball') | 0:
            case mp.game.joaat('weapon_snowball') | 0:
                global.weaponData.weapon = weaponHash;
                global.weaponData.group = mp.game.weapon.getWeapontypeGroup(global.weaponData.weapon);
                global.weaponData.isMelee = [global.weaponGroup.Unarmed, global.weaponGroup.Melee].includes(global.weaponData.group);
                mp.events.callRemote('server.weapon.remove');
                break;
            default:
                if (expectedHash === UNARMED_WEAPON_HASH) break;
                if (global.localplayer.isClimbing) break;
                if (typeof global.isAlcoConsumableAnimActive === 'function' && global.isAlcoConsumableAnimActive()) {
                    break;
                }
                if (global.weaponReloadInProgress || global.weaponReloadAnimStarted) break;
                const clipAmmo = Math.max(0, global.pInt(global.weaponData.ammo));
                // Never give a dummy reserve of 1: GTA native-auto-reloads that into the clip.
                if (clipAmmo > 0) {
                    mp.game.invoke(getNative("GIVE_WEAPON_TO_PED"), global.localplayer.handle, expectedHash, clipAmmo, false, true);
                    mp.game.invoke(getNative("SET_CURRENT_PED_WEAPON"), global.localplayer.handle, expectedHash, true);
                    if (typeof global.syncWeaponClipAmmo === 'function') {
                        global.syncWeaponClipAmmo(global.localplayer.handle, expectedHash, clipAmmo);
                    }
                } else if (typeof global.holdEmptyWeapon === 'function') {
                    global.holdEmptyWeapon(global.localplayer.handle, expectedHash);
                } else {
                    mp.game.invoke(getNative("GIVE_WEAPON_TO_PED"), global.localplayer.handle, expectedHash, 0, false, true);
                    mp.game.invoke(getNative("SET_CURRENT_PED_WEAPON"), global.localplayer.handle, expectedHash, true);
                    mp.game.invoke(getNative("SET_PED_AMMO"), global.localplayer.handle, expectedHash, 0);
                    mp.game.invoke(getNative("SET_AMMO_IN_CLIP"), global.localplayer.handle, expectedHash, 0);
                }
                break;
        }
    }
    mp.game.player.setVehicleDefenseModifier(0.005);
    clearArmour ();
});

/*
setInterval(() => {
    if (!global.localplayer.vehicle) {
        mp.game.player.setWeaponDefenseModifier(-9999999);
        mp.game.ped.setAiWeaponDamageModifier(0);
    } else {
        mp.game.player.setWeaponDefenseModifier(1);
        mp.game.ped.setAiWeaponDamageModifier(dmgmodifadm);
    }
    mp.game.ped.setAiMeleeWeaponDamageModifier(0);
    mp.game.player.setMeleeWeaponDefenseModifier(0);
    mp.game.player.setWeaponDamageModifier(0); // Less Damage from Players
    global.localplayer.setSuffersCriticalHits(false); // **No Headshotkill**
    mp.game.player.setVehicleDefenseModifier(0.005);
}, 1000);*/







const meleeControls = [
    global.Inputs.MELEE_ATTACK1,
    global.Inputs.MELEE_ATTACK_LIGHT,
    global.Inputs.MELEE_ATTACK_ALTERNATE
]

const vehAttackControls = [
    global.Inputs.VEH_ATTACK,
    global.Inputs.VEH_ATTACK2,
    global.Inputs.VEH_PASSENGER_ATTACK,
]

Natives._REMOVE_STEALTH_KILL = (hash, p1) => mp.game.invoke('0xA6A12939F16D85BE', hash, p1);

const clearStealth = () => {

    const isStealthMovement = global.localplayer.getStealthMovement();

    if(isStealthMovement)
        global.localplayer.setStealthMovement(false, "DEFAULT_ACTION");

    if(global.localplayer.isPerformingStealthKill() || isStealthMovement) {
        mp.game.controls.disableControlAction(2, global.Inputs.MELEE_ATTACK_HEAVY, true);
        mp.game.controls.disableControlAction(2, global.Inputs.MELEE_ATTACK_ALTERNATE, true);
    }

}

gm.events.add("render", () => {
    if (!global.loggedin)
        return;

    if (global.weaponData.isMelee)
        clearStealth ();
});

gm.events.add(global.renderName ["render"], () => {
    if (!global.loggedin)
        return;
    //

    //mp.game.controls.disableControlAction(2, global.Inputs.DUCK, true);
    //mp.game.controls.disableControlAction(2, global.Inputs.SCRIPT_RLEFT, true);

    const weaponHash = global.weaponData.weapon >> 0;

    const damageData = damagesData[weaponHash];
    if (damageData) {
        if (!damageData.isMelee) {
            meleeControls.forEach((contolId) => {
                mp.game.controls.disableControlAction(2, contolId, true);
            });

            if (global.localplayer.isUsingActionMode())
                global.localplayer.setUsingActionMode(false, -1, "DEFAULT_ACTION")
        } else {
            mp.game.controls.disableControlAction(2, global.Inputs.MELEE_ATTACK_LIGHT, true);

            clearStealth();
        }

        //

        if (global.localplayer.vehicle) {
            mp.game.controls.disableControlAction(2, global.Inputs.VEH_MELEE_HOLD, true);

            if (global.localplayer.vehicle.getPedInSeat(-1) === global.localplayer.handle && !damageData.isMelee) {
                vehAttackControls.forEach((contolId) => {
                    mp.game.controls.disableControlAction(2, contolId, true);
                });
            }
        }
    }
})

//╨Ъ╨╛╨╜╤В╤А╨╛╨╗ ╤Б╤В╨░╨╜╨┤╨░╤А╤В╨╜╨╛╨│╨╛ ╨╕╨╜╤В╨╡╤А╤Д╨╡╨╣╤Б╨░

const weaponWheelControls = [
    global.Inputs.WEAPON_WHEEL_UD,
    global.Inputs.WEAPON_WHEEL_LR,
    global.Inputs.WEAPON_WHEEL_NEXT,
    global.Inputs.WEAPON_WHEEL_PREV,
    global.Inputs.SELECT_NEXT_WEAPON,
    global.Inputs.SELECT_PREV_WEAPON,
];

const vehSelectWeaponControls = [
    global.Inputs.VEH_SELECT_NEXT_WEAPON,
    global.Inputs.VEH_SELECT_PREV_WEAPON,
];

const selectWeaponControls = [
    global.Inputs.SELECT_WEAPON_UNARMED,
    global.Inputs.SELECT_WEAPON_MELEE,
    global.Inputs.SELECT_WEAPON_HANDGUN,
    global.Inputs.SELECT_WEAPON_SHOTGUN,
    global.Inputs.SELECT_WEAPON_SMG,
    global.Inputs.SELECT_WEAPON_AUTO_RIFLE,
    global.Inputs.SELECT_WEAPON_SNIPER,
    global.Inputs.SELECT_WEAPON_HEAVY,
    global.Inputs.SELECT_WEAPON_SPECIAL,
];

const scrollWeaponWheelControls = [
    global.Inputs.PREV_WEAPON,
    global.Inputs.NEXT_WEAPON,
];

//

gm.events.add("render", () => {
    if (!global.loggedin)
        return;

    weaponWheelControls.forEach((contolId) => {
        mp.game.controls.disableControlAction(2, contolId, true);
    });

    mp.game.controls.disableControlAction(2, global.Inputs.SELECT_WEAPON, true);

    vehSelectWeaponControls.forEach((contolId) => {
        mp.game.controls.disableControlAction(2, contolId, true);
    });

    selectWeaponControls.forEach((contolId) => {
        mp.game.controls.disableControlAction(2, contolId, true);
    });

    scrollWeaponWheelControls.forEach((contolId) => {
        mp.game.controls.disableControlAction(2, contolId, true);
    });
});

//

let isZoneAirDrop = false;
gm.events.add('client.AirDrop.isZone', (toggled) => {
    isZoneAirDrop = toggled;
})

//

const ConsoleLog = (type, message) => {

    switch (type) {
        case "info":
            mp.console.logInfo(message);
            break;
        case "error":
            mp.console.logError(message);
            break;
        case "fatal":
            mp.console.logFatal(message);
            break;
        case "warning":
            mp.console.logWarning(message);
            break;
    }
}

gm.events.add("ready", () => {
    setTimeout(() => {
        try {
            mp.game.weapon.setEnableLocalOutgoingDamage(true);
        }
        catch (e) {}
    }, 1000);
})
