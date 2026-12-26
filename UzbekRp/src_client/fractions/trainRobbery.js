const localPlayer = mp.players.local;

const TRAIN_ROB_QUEST_ID = 'train_robbery';
const MAX_CRATES = 240;
const MAX_TRUCK_CRATES = 150;
const COMBAT_HALF = 300;

const state = {
    active: false,
    fractionId: 0,
    trainStopped: false,
    firstShot: false,
    stopProgress: 0,
    heistBlip: null,
    truckRemoteId: 0,
    cratesLoaded: 0,
    pos: null,
    heading: 180,
    lastSyncAt: 0,
    lastShotReportAt: 0,
    carryingCrate: false,
    progressVisible: false,
    lastShownProgress: -1,
    crateQuestVisible: false,
};

const interactionKeyStyle = {
    font: 4,
    color: [255, 255, 255, 200],
    scale: [0.4, 0.4],
    outline: true,
};

function getSectorName(pos) {
    try {
        if (typeof mp.api !== 'undefined' && mp.api.location && typeof mp.api.location.getZoneName === 'function') {
            return mp.api.location.getZoneName(pos.x, pos.y, pos.z);
        }
        const zone = mp.game.zone.getNameOfZone(pos.x, pos.y, pos.z);
        const label = mp.game.ui.getLabelText(zone);
        return label && label !== 'NULL' ? label : zone;
    } catch (e) {
        return 'неизвестный сектор';
    }
}

function isInsideCombatBox(pos) {
    const center = state.pos;
    if (!center) return false;
    return Math.abs(pos.x - center.x) <= COMBAT_HALF
        && Math.abs(pos.y - center.y) <= COMBAT_HALF
        && Math.abs(pos.z - center.z) <= COMBAT_HALF;
}

global.trainRobberyAllowsSafezoneDamage = () => state.active && state.firstShot && isInsideCombatBox(localPlayer.position);

global.trainRobberyCombatCanHit = (targetEntity) => {
    if (!state.active || !state.firstShot || !targetEntity || targetEntity.type !== 'player') return true;
    const targetPos = targetEntity.position;
    return isInsideCombatBox(localPlayer.position) === isInsideCombatBox(targetPos);
};

function getTrainPositionVector() {
    if (typeof global.worldTrain === 'object' && typeof global.worldTrain.getState === 'function') {
        const wt = global.worldTrain.getState();
        if (wt) return new mp.Vector3(wt.x, wt.y, wt.z);
    }
    if (state.pos) return state.pos;
    return null;
}

function getTrainHeading() {
    if (typeof global.worldTrain === 'object' && typeof global.worldTrain.getState === 'function') {
        const wt = global.worldTrain.getState();
        if (wt && typeof wt.heading === 'number') return wt.heading;
    }
    return state.heading;
}

function isNearTrain(maxDist = 200) {
    const trainPos = getTrainPositionVector();
    if (!trainPos) return false;
    return global.vdist2(localPlayer.position, trainPos) <= maxDist;
}

function isAimedAtTrain(targetPosition) {
    const trainPos = getTrainPositionVector();
    if (!trainPos) return false;

    if (targetPosition && targetPosition.x !== undefined) {
        const hitDist = global.vdist2(targetPosition, trainPos);
        if (hitDist <= 35) return true;
    }

    const forward = localPlayer.getForwardVector();
    const dx = trainPos.x - localPlayer.position.x;
    const dy = trainPos.y - localPlayer.position.y;
    const dz = trainPos.z - localPlayer.position.z;
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const dot = forward.x * (dx / len) + forward.y * (dy / len) + forward.z * (dz / len);
    return dot > 0.2;
}

function isActivelyShootingTrain(targetPosition) {
    if (!state.active || state.trainStopped) return false;
    if (global.fractionId !== state.fractionId) return false;
    if (!isNearTrain()) return false;
    if (targetPosition !== undefined) {
        return isAimedAtTrain(targetPosition);
    }
    return localPlayer.isShooting() && isAimedAtTrain(null);
}

function hideProgress() {
    if (!state.progressVisible) return;
    state.progressVisible = false;
    state.lastShownProgress = -1;
    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressStop==='function')h.progressStop();else if(typeof h.$set==='function')h.$set(h,'progress',null);else h.progress=null;}catch(e){}})();`);
}

function hideCrateQuest() {
    if (!state.crateQuestVisible) return;
    state.crateQuestVisible = false;
    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.questEnd==='function')h.questEnd(${JSON.stringify(TRAIN_ROB_QUEST_ID)});else if(Array.isArray(h.questData))h.questData=h.questData.filter(function(q){return q.id!==${JSON.stringify(TRAIN_ROB_QUEST_ID)};});}catch(e){}})();`);
}

function updateCrateQuestHud() {
    if (!isCrimeParticipant() || !state.trainStopped) {
        hideCrateQuest();
        return;
    }

    const loaded = Math.max(0, Math.min(MAX_TRUCK_CRATES, Number(state.cratesLoaded) || 0));
    const name = 'Ограбление поезда';
    const desc = 'Загрузите ящики в Mule';

    if (!state.crateQuestVisible) {
        state.crateQuestVisible = true;
        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;h.uiEnableQuestBox=true;if(typeof h.questStart==='function'){h.questStart(${JSON.stringify(TRAIN_ROB_QUEST_ID)},${JSON.stringify(name)},${JSON.stringify(desc)},${MAX_TRUCK_CRATES},${loaded});}else{if(!Array.isArray(h.questData))h.questData=[];h.questData=h.questData.filter(function(q){return q.id!==${JSON.stringify(TRAIN_ROB_QUEST_ID)};});h.questData.push({id:${JSON.stringify(TRAIN_ROB_QUEST_ID)},name:${JSON.stringify(name)},desc:${JSON.stringify(desc)},need:${MAX_TRUCK_CRATES},progress:${loaded}});} }catch(e){}})();`);
        return;
    }

    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.questProgress==='function')h.questProgress(${JSON.stringify(TRAIN_ROB_QUEST_ID)},${loaded});else if(Array.isArray(h.questData)){var q=h.questData.find(function(x){return x.id===${JSON.stringify(TRAIN_ROB_QUEST_ID)};});if(q)q.progress=${loaded};}}catch(e){}})();`);
}

function showProgress(value) {
    const clamped = Math.max(0, Math.min(100, Number(value) || 0));
    if (state.progressVisible && state.lastShownProgress === clamped) return;

    state.lastShownProgress = clamped;
    if (!state.progressVisible) {
        state.progressVisible = true;
        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;var p={desc:'Остановка поезда',value:${clamped},interval:200};if(typeof h.progressStart==='function'){h.progressStart(p.desc,p.value,p.interval);}else if(typeof h.$set==='function'){h.$set(h,'progress',p);}else{h.progress=p;}}catch(e){}})();`);
        return;
    }
    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressValue==='function'){h.progressValue(${clamped});}else if(h.progress&&typeof h.$set==='function'){h.$set(h.progress,'value',${clamped});}else if(h.progress){h.progress.value=${clamped};}}catch(e){}})();`);
}

function freezeWorldTrainAtStop() {
    if (typeof global.worldTrain?.stopAt !== 'function') return;
    if (state.pos) {
        global.worldTrain.stopAt(state.pos.x, state.pos.y, state.pos.z, state.heading);
        return;
    }
    if (typeof global.worldTrain.stop === 'function') {
        global.worldTrain.stop();
    }
}

function updateProgressFromCombat() {
    if (!state.active || state.trainStopped || !state.firstShot || state.stopProgress <= 0) {
        hideProgress();
        return;
    }
    showProgress(state.stopProgress);
}

function syncTrainToServer(force = false) {
    const trainPos = getTrainPositionVector();
    if (!trainPos) return;
    if (global.fractionId !== state.fractionId && state.fractionId !== 0) return;

    const now = Date.now();
    if (!force && now - state.lastSyncAt < 1000) return;
    state.lastSyncAt = now;

    state.pos = trainPos;
    state.heading = getTrainHeading();
    mp.events.callRemote('server.trainRobbery.syncTrain', trainPos.x, trainPos.y, trainPos.z, state.heading);
}

function deleteHeistBlip() {
    if (state.heistBlip) {
        state.heistBlip.destroy();
        state.heistBlip = null;
    }
}

function isCrimeParticipant() {
    return state.active && state.fractionId > 0 && global.fractionId === state.fractionId;
}

function isGovParticipant() {
    return state.active && state.fractionId === 0;
}

function shouldShowTrainBlip() {
    if (!state.active) return false;
    if (state.fractionId > 0) return isCrimeParticipant();
    return isGovParticipant() && state.trainStopped;
}

function updateHeistBlip() {
    if (!shouldShowTrainBlip()) {
        deleteHeistBlip();
        return;
    }

    if (state.heistBlip && state.trainStopped) return;

    const trainPos = getTrainPositionVector();
    if (!trainPos) return;

    if (!state.heistBlip) {
        state.heistBlip = mp.blips.new(285, trainPos, {
            name: translateText('Поезд'),
            color: state.fractionId === global.fractionId ? 5 : 1,
            scale: 1,
            shortRange: false,
        });
    } else {
        state.heistBlip.setCoords(trainPos);
    }
}

function getHeistTruck() {
    if (!state.truckRemoteId) return null;
    const veh = mp.vehicles.atRemoteId(state.truckRemoteId);
    if (!veh || !mp.vehicles.exists(veh)) return null;
    return veh;
}

function onHeistStart() {
    hideProgress();
    if (typeof global.worldTrain === 'object' && typeof global.worldTrain.setBlipHidden === 'function') {
        global.worldTrain.setBlipHidden(true);
    }
    if (!state.trainStopped) {
        syncTrainToServer(true);
    }
    updateHeistBlip();
}

function onHeistEnd() {
    hideProgress();
    hideCrateQuest();
    deleteHeistBlip();
    if (typeof global.worldTrain === 'object') {
        if (typeof global.worldTrain.resume === 'function') {
            global.worldTrain.resume();
        }
        if (typeof global.worldTrain.setBlipHidden === 'function') {
            global.worldTrain.setBlipHidden(true);
        }
    }
}

global.trainRobberyTryLoad = () => {
    try {
        if (!global.loggedin || global.chatActive || global.menuCheck()) return false;
        if (!state.active || !state.trainStopped) return false;
        if (!state.carryingCrate) return false;

        const truck = getHeistTruck();
        if (!truck) return false;

        const dist = localPlayer.position.subtract(truck.position).length();
        if (dist > 6) return false;

        mp.events.callRemote('server.trainRobbery.loadCrate');
        return true;
    } catch (e) {
        return false;
    }
};

gm.events.add('client.trainRobbery.sync', (fractionId, x, y, z, heading, stopped, progress, firstShot, truckRemoteId, cratesLoaded) => {
    try {
        state.active = true;
        state.fractionId = Number(fractionId) || 0;
        state.trainStopped = !!stopped;
        state.firstShot = !!firstShot;
        state.stopProgress = Number(progress) || 0;
        state.truckRemoteId = Number(truckRemoteId) || 0;
        state.cratesLoaded = Number(cratesLoaded) || 0;
        state.pos = new mp.Vector3(Number(x), Number(y), Number(z));
        state.heading = Number(heading) || 180;

        if (state.trainStopped) {
            freezeWorldTrainAtStop();
        }

        onHeistStart();
        updateCrateQuestHud();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/trainRobbery', 'client.trainRobbery.sync', e.toString());
    }
});

gm.events.add('client.trainRobbery.govAlert', (x, y, z, heading, stopped, truckRemoteId) => {
    try {
        state.active = true;
        state.fractionId = 0;
        state.trainStopped = !!stopped;
        state.firstShot = false;
        state.stopProgress = 0;
        state.truckRemoteId = Number(truckRemoteId) || 0;
        state.pos = new mp.Vector3(Number(x), Number(y), Number(z));
        state.heading = Number(heading) || 180;

        hideProgress();

        if (state.trainStopped) {
            freezeWorldTrainAtStop();
        }

        if (typeof global.worldTrain === 'object' && typeof global.worldTrain.setBlipHidden === 'function') {
            global.worldTrain.setBlipHidden(true);
        }
        updateHeistBlip();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/trainRobbery', 'client.trainRobbery.govAlert', e.toString());
    }
});

gm.events.add('client.trainRobbery.blip', (show) => {
    try {
        if (!show) {
            deleteHeistBlip();
            return;
        }
        updateHeistBlip();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/trainRobbery', 'client.trainRobbery.blip', e.toString());
    }
});

gm.events.add('client.trainRobbery.trainPos', (x, y, z, heading) => {
    state.pos = new mp.Vector3(Number(x), Number(y), Number(z));
    state.heading = Number(heading) || state.heading;
    if (shouldShowTrainBlip()) {
        updateHeistBlip();
    }
});

gm.events.add('client.trainRobbery.stopProgress', (progress, stopped) => {
    state.stopProgress = Number(progress) || 0;
    state.trainStopped = !!stopped;
    if (state.stopProgress > 0) state.firstShot = true;

    if (state.trainStopped) {
        hideProgress();
        freezeWorldTrainAtStop();
        updateHeistBlip();
        updateCrateQuestHud();
        return;
    }

    updateProgressFromCombat();
});

gm.events.add('client.trainRobbery.end', () => {
    state.active = false;
    state.carryingCrate = false;
    state.firstShot = false;
    state.trainStopped = false;
    state.stopProgress = 0;
    state.cratesLoaded = 0;
    onHeistEnd();
});

gm.events.add('playerWeaponShot', (targetPosition, targetEntity) => {
    try {
        if (!isActivelyShootingTrain(targetPosition)) return;

        const trainPos = getTrainPositionVector();
        if (!trainPos) return;

        const now = Date.now();
        if (now - state.lastShotReportAt < 150) return;
        state.lastShotReportAt = now;

        state.firstShot = true;
        state.pos = trainPos;
        state.heading = getTrainHeading();

        mp.events.callRemote(
            'server.trainRobbery.trainShot',
            trainPos.x,
            trainPos.y,
            trainPos.z,
            state.heading,
            Math.min(500, 80),
            localPlayer.weapon >> 0,
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/trainRobbery', 'playerWeaponShot', e.toString());
    }
});

gm.events.add('render', () => {
    try {
        if (!global.loggedin || !state.active) return;

        if (isCrimeParticipant() && !state.trainStopped) {
            syncTrainToServer();
        }
        updateHeistBlip();

        if (state.carryingCrate && state.trainStopped) {
            const truck = getHeistTruck();
            if (truck) {
                const dist = localPlayer.position.subtract(truck.position).length();
                if (dist <= 7) {
                    const key = global.Keys[global.userBinder[31].keyCode];
                    const pos = truck.position;
                    mp.game.graphics.drawText(key, [pos.x, pos.y, pos.z + 1.3], interactionKeyStyle);
                }
            }
        }
    } catch (e) {
        // silent per-frame
    }
});

gm.events.add('client.trainRobbery.submitSector', () => {
    try {
        const trainPos = getTrainPositionVector() || state.pos;
        if (!trainPos) return;
        mp.events.callRemote('server.trainRobbery.sector', getSectorName(trainPos));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/trainRobbery', 'submitSector', e.toString());
    }
});

gm.events.add('client.trainRobbery.setCarrying', (value) => {
    state.carryingCrate = !!value;
});
