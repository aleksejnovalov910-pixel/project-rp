let deliveryPoints = [];
let deliveryBlips = [];
let hasMafiaDeliveryBlips = false;

const MAFIA_BLIP_SPRITE = 501;
const MAFIA_BLIP_COLOR = 0;
const CONTRABAND_BLIP_DISPLAY = 2; // minimap + full map, only when nearby (short range)

function stabilizeContrabandStreamPed(entity) {
    if (!entity || !mp.peds.exists(entity)) return;

    const questName = entity.getVariable('questName');
    if (typeof questName !== 'string' || !questName.startsWith('npc_contraband_')) return;

    entity.setLodDist(100);
    entity.freezePosition(true);
    entity.setInvincible(true);
    entity.setAlpha(255);
    entity.setVisible(true, false);
    entity.setBlockingOfNonTemporaryEvents(true);
}

function clearDeliveryBlips() {
    deliveryBlips.forEach((blip) => {
        if (blip != null) {
            try {
                if (typeof blip.destroy === 'function') blip.destroy();
                else mp.game.ui.removeBlip(blip);
            } catch (e) {}
        }
    });
    deliveryBlips = [];
}

function stopContrabandClient() {
    deliveryPoints = [];
    clearDeliveryBlips();
    hasMafiaDeliveryBlips = false;
    mp.events.call('deleteWorkBlip');
}

function applyContrabandBlipStyle(blip) {
    if (!blip) return;
    try {
        if (typeof blip.setAsShortRange === 'function') blip.setAsShortRange(true);
        else blip.shortRange = true;
        if (typeof blip.setDisplay === 'function') blip.setDisplay(CONTRABAND_BLIP_DISPLAY);
    } catch (e) {}
}

function createBlipsForPoints(points, targetArray) {
    points.forEach((point, index) => {
        try {
            const blip = mp.blips.new(
                MAFIA_BLIP_SPRITE,
                new mp.Vector3(point.x, point.y, point.z),
                {
                    name: point.name || 'Контрабанда',
                    color: MAFIA_BLIP_COLOR,
                    scale: 0.85,
                    shortRange: true,
                    alpha: 255,
                }
            );
            applyContrabandBlipStyle(blip);
            targetArray[index] = blip;
        } catch (e) {}
    });
}

function updateBlipNamesForPoints(points, targetArray) {
    points.forEach((point, index) => {
        const blip = targetArray[index];
        if (blip == null) return;
        try {
            blip.name = point.name || 'Контрабанда';
        } catch (e) {}
    });
}

function createDeliveryBlips() {
    clearDeliveryBlips();
    createBlipsForPoints(deliveryPoints, deliveryBlips);
}

function updateBlipNames() {
    updateBlipNamesForPoints(deliveryPoints, deliveryBlips);
}

gm.events.add('client.contraband.start', (pointsJson) => {
    try {
        stopContrabandClient();
        deliveryPoints = JSON.parse(pointsJson) || [];
        hasMafiaDeliveryBlips = deliveryPoints.length > 0;
        createDeliveryBlips();
        mp.events.call('notify', 2, 9, 'На карте отмечены точки сдачи контрабанды. Цена зависит от спроса.', 7000);
    } catch (e) {
        stopContrabandClient();
    }
});

gm.events.add('client.contraband.updatePrices', (pointsJson) => {
    try {
        const points = JSON.parse(pointsJson) || [];
        if (!points.length) return;

        deliveryPoints = points;
        updateBlipNames();
    } catch (e) {}
});

gm.events.add('client.contraband.stop', () => {
    stopContrabandClient();
});

gm.events.add('client.contraband.mafiaBlips', (pointsJson) => {
    try {
        deliveryPoints = JSON.parse(pointsJson) || [];
        hasMafiaDeliveryBlips = deliveryPoints.length > 0;
    } catch (e) {
        stopContrabandClient();
    }
});

gm.events.add('client.contraband.mafiaBlips.stop', () => {
    stopContrabandClient();
});

gm.events.add('pedStreamIn', (entity) => {
    stabilizeContrabandStreamPed(entity);
});

gm.events.add('client.spawnMenu.afterReady', () => {
    try {
        mp.events.callRemote('server.clientBlips.request');
    } catch (e) {}
});
