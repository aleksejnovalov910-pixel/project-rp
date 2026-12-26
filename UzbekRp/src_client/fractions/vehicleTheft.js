/**
 * Зона поиска (белый круг) и отслеживание угнанного ТС для LSPD/LSSD.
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
    if (searchZoneBlip === -1) return;

    try {
        if (mp.game.ui.doesBlipExist(searchZoneBlip)) {
            mp.game.ui.removeBlip(searchZoneBlip);
        }
    } catch (e) {}

    searchZoneBlip = -1;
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

gm.events.add('client_vehicleTheft_searchZone', (show, x, y, z, radius) => {
    try {
        if (!show) {
            destroySearchZone();
            removeOldSearchBlips();
            return;
        }

        showSearchZone(x, y, z, radius);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/vehicleTheft', 'searchZone', e.toString());
    }
});

function removeVehicleBlip(blip) {
    if (blip == null) return;

    try {
        if (typeof blip === 'number' && mp.game.ui.doesBlipExist(blip)) {
            mp.game.ui.removeBlip(blip);
            return;
        }
    } catch (e) {}

    try {
        if (blip && mp.blips.exists(blip)) blip.destroy();
    } catch (e) {}
}

function createVehicleBlip(x, y, z) {
    try {
        return mp.blips.new(
            STOLEN_CAR_BLIP_SPRITE,
            new mp.Vector3(Number(x), Number(y), Number(z)),
            {
                name: 'Угнанное ТС',
                color: STOLEN_CAR_BLIP_COLOR,
                scale: 0.9,
                alpha: 255,
                shortRange: false,
                dimension: 0,
            },
        );
    } catch (e) {
        return null;
    }
}

function destroyTrackEntry(vehicleId) {
    const entry = trackedVehicles.get(Number(vehicleId));
    if (!entry) return;

    removeVehicleBlip(entry.blip);
    trackedVehicles.delete(Number(vehicleId));
}

gm.events.add('client_vehicleTheft_trackVehicle', (track, vehicleRef, x, y, z) => {
    const id = Number(vehicleRef);
    if (!Number.isFinite(id)) return;

    if (!track) {
        destroyTrackEntry(id);
        return;
    }

    const position = new mp.Vector3(Number(x), Number(y), Number(z));
    const existing = trackedVehicles.get(id);
    if (existing) {
        try {
            if (existing.blip && mp.blips.exists(existing.blip)) {
                existing.blip.position = position;
                return;
            }
        } catch (e) {}
        removeVehicleBlip(existing.blip);
    }

    trackedVehicles.set(id, {
        position,
        blip: createVehicleBlip(position.x, position.y, position.z),
    });
});
