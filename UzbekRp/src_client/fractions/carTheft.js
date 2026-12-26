/**
 * Зона поиска (белый круг) и трек угнанного ТС для LSPD/LSSD.
 */

const localPlayer = mp.players.local;

let searchZoneBlip = -1;
const DEFAULT_SEARCH_RADIUS = 35;
const SEARCH_BLIP_SPRITE = 9;
const SEARCH_BLIP_COLOR = 37;
const STOLEN_CAR_BLIP_SPRITE = 229;
const STOLEN_CAR_BLIP_COLOR = 1;
const trackedVehicles = new Map();

function destroySearchZone() {
    if (searchZoneBlip !== -1) {
        try {
            if (mp.game.ui.doesBlipExist(searchZoneBlip)) {
                mp.game.ui.removeBlip(searchZoneBlip);
            }
        } catch (e) {}
        searchZoneBlip = -1;
    }
}

function removeOldSearchBlips() {
    try {
        mp.game.invoke('0xB98236CAAECEF897', true);

        let blip = mp.game.invoke('0x1BEDE233E6CD2A1F', SEARCH_BLIP_SPRITE);
        let next = mp.game.invoke('0x14F96AA50D6FBEA7', blip);

        for (; blip !== 0 && mp.game.invoke('0xA6DB27D19ECBB7DA', blip); blip = next) {
            const current = blip;
            next = mp.game.invoke('0x14F96AA50D6FBEA7', current);

            if (mp.game.invoke('0xDF729E8D20CF7327', current) === SEARCH_BLIP_COLOR) {
                mp.game.ui.removeBlip(current);
            }
        }
    } catch (e) {}
}

function showSearchZone(x, y, z, radius) {
    destroySearchZone();
    removeOldSearchBlips();

    const parsed = Number(radius);
    const r = Math.round(
        Math.min(45, Math.max(15, Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SEARCH_RADIUS)),
    );

    searchZoneBlip = mp.game.ui.addBlipForRadius(Number(x), Number(y), 1, r);

    if (global.Natives && global.Natives.SET_BLIP_SPRITE) {
        global.Natives.SET_BLIP_SPRITE(searchZoneBlip, SEARCH_BLIP_SPRITE);
        global.Natives.SET_BLIP_COLOUR(searchZoneBlip, SEARCH_BLIP_COLOR);
    } else {
        mp.game.invoke('0xDF735600A4696DAF', searchZoneBlip, SEARCH_BLIP_SPRITE);
        mp.game.invoke('0x03D7FB09E75D6B7E', searchZoneBlip, SEARCH_BLIP_COLOR);
    }

    mp.game.invoke('0x45FF974EEE1C8734', searchZoneBlip, 200);
}

gm.events.add('client_carTheft_searchZone', (show, x, y, z, radius) => {
    try {
        if (!show) {
            destroySearchZone();
            removeOldSearchBlips();
            return;
        }
        showSearchZone(x, y, z, radius);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/carTheft', 'searchZone', e.toString());
    }
});

function resolveVehicleEntity(vehicleRef) {
    if (vehicleRef && typeof vehicleRef === 'object' && mp.vehicles.exists(vehicleRef)) {
        return vehicleRef;
    }

    const id = Number(vehicleRef);
    if (!Number.isFinite(id)) return null;

    let found = null;
    mp.vehicles.forEach((veh) => {
        if (veh.remoteId === id || veh.handle === id) found = veh;
    });

    return found;
}

function destroyTrackEntry(vehicleId) {
    const entry = trackedVehicles.get(Number(vehicleId));
    if (!entry) return;

    if (entry.blip != null) {
        try {
            if (mp.blips.exists(entry.blip)) entry.blip.destroy();
        } catch (e) {}
    }

    trackedVehicles.delete(Number(vehicleId));
}

function ensureTrackBlip(entry, pos) {
    if (entry.blip == null || !mp.blips.exists(entry.blip)) {
        entry.blip = mp.blips.new(STOLEN_CAR_BLIP_SPRITE, pos, {
            name: 'Угнанное ТС',
            scale: 0.9,
            color: STOLEN_CAR_BLIP_COLOR,
            alpha: 255,
            shortRange: false,
            dimension: -1,
        });
        return;
    }
    entry.blip.setCoords(pos);
    entry.blip.setAlpha(255);
}

gm.events.add('client_carTheft_trackVehicle', (track, vehicleRef, x, y, z) => {
    const id = Number(vehicleRef);
    if (!Number.isFinite(id)) return;

    if (!track) {
        destroyTrackEntry(id);
        return;
    }

    const vehicle = resolveVehicleEntity(vehicleRef);
    const fallbackPos = new mp.Vector3(Number(x) || 0, Number(y) || 0, Number(z) || 0);
    const entry = trackedVehicles.get(id) || { vehicle: null, blip: null, fallbackPos };
    entry.vehicle = vehicle || entry.vehicle || null;
    entry.fallbackPos = fallbackPos;
    trackedVehicles.set(id, entry);

    const pos = entry.vehicle && mp.vehicles.exists(entry.vehicle)
        ? entry.vehicle.position
        : fallbackPos;
    ensureTrackBlip(entry, pos);
});

setInterval(() => {
    if (!trackedVehicles.size) return;

    trackedVehicles.forEach((entry, vehicleId) => {
        if (!entry.vehicle || !mp.vehicles.exists(entry.vehicle)) {
            entry.vehicle = resolveVehicleEntity(vehicleId);
        }

        const pos = entry.vehicle && mp.vehicles.exists(entry.vehicle)
            ? entry.vehicle.position
            : entry.fallbackPos;

        if (!pos) {
            destroyTrackEntry(vehicleId);
            return;
        }

        ensureTrackBlip(entry, pos);
    });
}, 500);

let deliveryBlip = null;

function destroyDeliveryBlip() {
    if (deliveryBlip && mp.blips.exists(deliveryBlip)) {
        try { deliveryBlip.setRoute(false); } catch (e) {}
        try { deliveryBlip.destroy(); } catch (e) {}
    }
    deliveryBlip = null;
    try { mp.events.call('deleteWorkBlip'); } catch (e) {}
}

gm.events.add('client_carTheft_deliveryBlip', (show, x, y, z) => {
    try {
        destroyDeliveryBlip();
        if (!show) {
            try { mp.events.call('clearWaypoint'); } catch (e) {}
            return;
        }

        // Delivery phase: kill leftover search-zone blips (the blinking circle).
        destroySearchZone();
        removeOldSearchBlips();

        const pos = new mp.Vector3(Number(x), Number(y), Number(z));
        deliveryBlip = mp.blips.new(1, pos, {
            name: 'Сдача угнанного ТС',
            scale: 1.0,
            color: 1,
            alpha: 255,
            shortRange: false,
            dimension: 0,
        });
        try { deliveryBlip.setRoute(true); } catch (e) {}
        try { mp.events.call('createWorkBlip', pos, 1, 1); } catch (e) {}
    } catch (e) {}
});
