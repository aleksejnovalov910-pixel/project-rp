const localPlayer = mp.players.local;

const state = {
    carryingLoot: false,
    garageColshape: null,
    garageLocked: false,
    garageX: 0,
    garageY: 0,
    garageZ: 0,
    houseBlip: null,
    unloadBlip: null,
};

function destroyGarageColshape() {
    if (state.garageColshape) {
        state.garageColshape.destroy();
        state.garageColshape = null;
    }
}

function destroyHouseBlip() {
    if (state.houseBlip) {
        try { state.houseBlip.destroy(); } catch (e) {}
        state.houseBlip = null;
    }
}

function destroyUnloadBlip() {
    if (state.unloadBlip) {
        try { state.unloadBlip.destroy(); } catch (e) {}
        state.unloadBlip = null;
    }
}

function createGarageColshape(x, y, z, locked) {
    destroyGarageColshape();
    state.garageX = Number(x);
    state.garageY = Number(y);
    state.garageZ = Number(z);
    state.garageLocked = locked === true;

    const text = state.garageLocked
        ? 'Вскрыть гараж отмычкой'
        : 'Войти в гараж';

    state.garageColshape = new global.ActionColshape(
        new mp.Vector3(state.garageX, state.garageY, state.garageZ),
        0,
        2.5,
        text,
        () => {
            if (!global.actionAntiFlood('jacobHouseGarage', 1500)) return;
            mp.events.callRemote('server_jacobHouseRobbery_enterGarage');
        },
    );
}

function createHouseBlip(x, y, z) {
    destroyHouseBlip();
    // sprite 40 = house, color 66 = yellow
    state.houseBlip = mp.blips.new(40, new mp.Vector3(Number(x), Number(y), Number(z)), {
        name: 'Ограбление дома',
        color: 66,
        scale: 1.0,
        shortRange: false,
        dimension: 0,
    });
}

function createUnloadMapBlip(x, y, z, radius) {
    destroyUnloadBlip();
    const r = Math.max(Number(radius) || 25, 10);
    try {
        // Красный радиус на карте
        state.unloadBlip = mp.blips.new(9, new mp.Vector3(Number(x), Number(y), Number(z)), {
            name: 'Сдача награбленного',
            color: 1,
            alpha: 160,
            shortRange: false,
            dimension: 0,
            radius: r,
        });
    } catch (e) {
        state.unloadBlip = mp.blips.new(1, new mp.Vector3(Number(x), Number(y), Number(z)), {
            name: 'Сдача награбленного',
            color: 1,
            scale: 1.1,
            shortRange: false,
            dimension: 0,
        });
    }
}

gm.events.add('client_jacobHouseRobbery.missionStart', (
    x, y, z, garageId, locked,
    hx, hy, hz,
    ux, uy, uz, unloadRadius
) => {
    try {
        createGarageColshape(x, y, z, locked);
        if (hx != null && hy != null)
            createHouseBlip(hx, hy, hz);
        if (ux != null && uy != null)
            createUnloadMapBlip(ux, uy, uz, unloadRadius);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'missionStart', e.toString());
    }
});

gm.events.add('client_jacobHouseRobbery.showUnloadBlip', (x, y, z, radius) => {
    try {
        createUnloadMapBlip(x, y, z, radius);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'showUnloadBlip', e.toString());
    }
});

gm.events.add('client_jacobHouseRobbery.missionEnd', () => {
    try {
        destroyGarageColshape();
        destroyHouseBlip();
        destroyUnloadBlip();
        state.carryingLoot = false;
        state.garageLocked = false;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'missionEnd', e.toString());
    }
});

gm.events.add('client_jacobHouseRobbery.garageEntered', (missionComplete, unlocked) => {
    try {
        if (missionComplete) {
            destroyGarageColshape();
            destroyHouseBlip();
            return;
        }
        // After lockpick / free re-enter: marker becomes "Войти" for the 10-min window.
        if (unlocked && state.garageX) {
            createGarageColshape(state.garageX, state.garageY, state.garageZ, false);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'garageEntered', e.toString());
    }
});

gm.events.add('client_jacobHouseRobbery.setCarrying', (value) => {
    state.carryingLoot = value === true;
});

const LOOT_COLLECT_MS = 7000;
let lootCollectBusy = false;

gm.events.add('client_jacobHouseRobbery.collectLoot', async (lootIndex) => {
    if (lootCollectBusy) return;
    lootCollectBusy = true;
    let done = false;
    try {
        const idx = parseInt(lootIndex, 10) || 0;

        try {
            const animDict = 'anim@heists@money_grab@duffel';
            // Load the dictionary before starting the collection animation.  Without
            // this the task can be silently ignored on a fresh client/resource load.
            if (typeof global.requestAnimDict === 'function') {
                const request = global.requestAnimDict(animDict);
                if (request && typeof request.then === 'function')
                    await request.catch(() => {});
            } else {
                mp.game.streaming.requestAnimDict(animDict);
            }
            localPlayer.taskPlayAnim(animDict, 'loop', 8.0, -8.0, LOOT_COLLECT_MS, 1, 0, false, false, false);
        } catch (e) {}

        if (typeof global.notifyKeyHelpShow === 'function')
            global.notifyKeyHelpShow('E', 'Сбор предметов...');

        await mp.game.waitAsync(LOOT_COLLECT_MS);

        try { localPlayer.clearTasksImmediately(); } catch (e) {}
        if (typeof global.notifyKeyHelpHide === 'function') global.notifyKeyHelpHide();

        mp.events.callRemote('server_jacobHouseRobbery_collectLootDone', idx);
        done = true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'collectLoot', e.toString());
    } finally {
        if (!done) mp.events.callRemote('server_jacobHouseRobbery_collectLootCancel');
        lootCollectBusy = false;
    }
});

gm.events.add('client_jacobHouseRobbery.geoSms', (number, text, x, y, z) => {
    try {
        const num = parseInt(number, 10) || 0;
        const msg = String(text || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        const px = parseFloat(x) || 0;
        const py = parseFloat(y) || 0;
        const pz = parseFloat(z) || 0;

        if (global.smartphoneBrowser) {
            global.smartphoneBrowser.execute(`
                if (typeof smartphone_pushGeoSms === 'function')
                    smartphone_pushGeoSms(${num}, "${msg}", ${px}, ${py}, ${pz});
            `);
        }

        mp.events.call('client_smartphone_sms_notifyNew');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'geoSms', e.toString());
    }
});

global.jacobHouseRobberyTryLoad = () => {
    try {
        if (!global.loggedin || global.chatActive || global.menuCheck()) return false;
        if (!state.carryingLoot) return false;

        mp.events.callRemote('server_jacobHouseRobbery_loadLoot');
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/jacobHouseRobbery', 'jacobHouseRobberyTryLoad', e.toString());
        return false;
    }
};
