const registerQuestPed = (ped) => {
    if (!ped || ped.type !== 'ped' || !mp.peds.exists(ped))
        return;

    const questName = ped.getVariable('questName');
    if (typeof questName !== 'string' || questName.length <= 3)
        return;

    if (!global.questNameToPeds)
        global.questNameToPeds = {};

    if (!Array.isArray(global.questNameToPeds[questName]))
        global.questNameToPeds[questName] = [];

    if (global.questNameToPeds[questName].includes(ped))
        return;

    global.questNameToPeds[questName].push(ped);
};

const getNearestQuestPed = (questName) => {
    if (!questName || !global.questNameToPeds || !global.questNameToPeds[questName])
        return null;

    let nearest = null;
    const playerPos = global.localplayer.position;

    global.questNameToPeds[questName].forEach((ped) => {
        if (!ped || !mp.peds.exists(ped))
            return;

        if (!nearest || global.vdist2(ped.position, playerPos, true) < global.vdist2(nearest.position, playerPos, true))
            nearest = ped;
    });

    return nearest;
};

global.resolveDialogPed = (pedId, questName) => {
    try {
        const id = Number(pedId);
        if (!Number.isNaN(id) && id >= 0) {
            const byRemote = mp.peds.atRemoteId(id);
            if (byRemote && mp.peds.exists(byRemote))
                return byRemote;
        }

        const nearest = getNearestQuestPed(questName);
        if (nearest)
            return nearest;

        if (questName && global.questNameToPeds && global.questNameToPeds[questName]) {
            const list = global.questNameToPeds[questName];
            for (let i = list.length - 1; i >= 0; i--) {
                const ped = list[i];
                if (ped && mp.peds.exists(ped))
                    return ped;
            }
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/dialogPed', 'resolveDialogPed', e.toString());
    }
    return null;
};

global.waitPedHandle = async (ped, timeoutMs = 4000) => {
    if (!ped || !mp.peds.exists(ped)) return false;
    if (ped.handle !== 0) return true;

    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        if (!mp.peds.exists(ped)) return false;
        if (ped.handle !== 0) return true;
        if (typeof global.wait === 'function') await global.wait(0);
        else await new Promise((r) => setTimeout(r, 0));
    }
    return mp.peds.exists(ped) && ped.handle !== 0;
};

gm.events.add('entityStreamIn', (entity) => {
    if (entity && entity.type === 'ped')
        registerQuestPed(entity);
});

mp.peds.forEach((ped) => registerQuestPed(ped));
