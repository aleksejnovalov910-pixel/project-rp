/**
 * Красное кольцо на земле (GTA5RP marker type 27) с автоматическим срабатыванием при въезде.
 * Размеры: ~0.7 как маленький жёлтый маркер, ~4.5 как на скрине сдачи авто.
 */

const localPlayer = mp.players.local;

const MARKER_TYPE = 27;
const MARKER_COLOR = [255, 0, 0, 150];
const zoneMap = new Map();

function resolvePosition(position) {
    if (position instanceof mp.Vector3) return position;
    return new mp.Vector3(Number(position.x), Number(position.y), Number(position.z));
}

function defaultMarkerZOffset(markerScale) {
    return markerScale <= 1 ? 0.6 : 1.0;
}

function canTriggerVehicle(maxSpeedKmh) {
    const vehicle = localPlayer.vehicle;
    if (!vehicle) return false;
    if (vehicle.getPedInSeat(-1) !== localPlayer.handle) return false;
    return (3.6 * vehicle.getSpeed()) <= maxSpeedKmh;
}

function canTriggerPlayer(maxHeightDiff, position) {
    if (localPlayer.vehicle) return false;
    return Math.abs(localPlayer.position.z - position.z) <= maxHeightDiff;
}

function callRemoteSafe(remoteEvent, floodKey, floodMs) {
    const antiFlood = typeof global.actionAntiFlood === 'function'
        ? global.actionAntiFlood
        : global.antiFlood;

    if (typeof antiFlood === 'function' && floodKey) {
        if (!antiFlood(floodKey, floodMs)) return false;
    }

    if (remoteEvent) {
        mp.events.callRemote(remoteEvent);
    }

    return true;
}

class RedTriggerZone {
    constructor(options) {
        const {
            id = null,
            position,
            dimension = 0,
            radius = 3,
            markerScale = 4.5,
            markerZOffset = null,
            mode = 'vehicle',
            remoteEvent = '',
            floodKey = '',
            floodMs = 5000,
            maxSpeedKmh = 60,
            maxHeightDiff = 3,
            onEnter = null,
            showMarker = true,
            color = MARKER_COLOR,
            bobUpAndDown = true,
        } = options;

        this.id = id;
        this.position = resolvePosition(position);
        this.dimension = dimension;
        this.radius = radius;
        this.markerScale = markerScale;
        this.markerZOffset = markerZOffset != null ? markerZOffset : defaultMarkerZOffset(markerScale);
        this.mode = mode;
        this.remoteEvent = remoteEvent;
        this.floodKey = floodKey || remoteEvent || `redTriggerZone_${id != null ? id : Date.now()}`;
        this.floodMs = floodMs;
        this.maxSpeedKmh = maxSpeedKmh;
        this.maxHeightDiff = maxHeightDiff;
        this.onEnter = onEnter;
        this.marker = null;

        if (showMarker) {
            this.marker = mp.markers.new(
                MARKER_TYPE,
                new mp.Vector3(
                    this.position.x,
                    this.position.y,
                    this.position.z + this.markerZOffset,
                ),
                this.markerScale,
                {
                    color,
                    rotation: new mp.Vector3(0, 0, 0),
                    bobUpAndDown,
                    dimension: this.dimension,
                    visible: true,
                },
            );
        }

        this.triggerColshape = new global.TriggerColshape(
            this.position,
            this.dimension,
            this.radius,
            () => this.handleEnter(),
            () => {},
        );
    }

    handleEnter() {
        if (this.mode === 'vehicle') {
            if (!canTriggerVehicle(this.maxSpeedKmh)) return;
        } else if (!canTriggerPlayer(this.maxHeightDiff, this.position)) {
            return;
        }

        if (typeof this.onEnter === 'function') {
            this.onEnter(this);
            return;
        }

        callRemoteSafe(this.remoteEvent, this.floodKey, this.floodMs);
    }

    destroy() {
        if (this.triggerColshape) {
            this.triggerColshape.destroy();
            this.triggerColshape = null;
        }

        if (this.marker && mp.markers.exists(this.marker)) {
            this.marker.destroy();
            this.marker = null;
        }

        if (this.id != null) {
            zoneMap.delete(this.id);
        }
    }
}

function destroyZone(id) {
    const zone = zoneMap.get(id);
    if (zone) zone.destroy();
}

function createZone(options) {
    if (options.id != null) {
        destroyZone(options.id);
    }

    const zone = new RedTriggerZone(options);

    if (options.id != null) {
        zoneMap.set(options.id, zone);
    }

    return zone;
}

global.RedTriggerZone = RedTriggerZone;
global.createRedTriggerZone = createZone;
global.destroyRedTriggerZone = destroyZone;

gm.events.add('client_redTriggerZone_show', (
    id,
    x,
    y,
    z,
    radius,
    markerScale,
    dimension,
    mode,
    remoteEvent,
    floodMs,
) => {
    createZone({
        id,
        position: new mp.Vector3(Number(x), Number(y), Number(z)),
        radius: Number(radius) || 3,
        markerScale: Number(markerScale) || 4.5,
        dimension: Number(dimension) || 0,
        mode: mode === 'player' ? 'player' : 'vehicle',
        remoteEvent: remoteEvent || '',
        floodMs: Number(floodMs) || 5000,
    });
});

gm.events.add('client_redTriggerZone_hide', (id) => {
    destroyZone(Number(id));
});
