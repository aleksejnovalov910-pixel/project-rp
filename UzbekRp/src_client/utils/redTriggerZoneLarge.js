/**
 * БОЛЬШАЯ красная точка — сдача на машине.
 */

const localPlayer = mp.players.local;

const MARKER_TYPE = 1; // цилиндр — виден как круг
const DEFAULT_RADIUS = 4.5;
const MARKER_Z_OFFSET = 0.2;
const MARKER_COLOR = [255, 0, 0, 140];
const zoneMap = new Map();

function resolvePosition(position) {
    if (position instanceof mp.Vector3) return position;
    return new mp.Vector3(Number(position.x), Number(position.y), Number(position.z));
}

function canTriggerVehicle() {
    const vehicle = localPlayer.vehicle;
    if (!vehicle) return false;
    if (vehicle.getPedInSeat(-1) !== localPlayer.handle) return false;
    return true;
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

class RedTriggerZoneLarge {
    constructor(options) {
        const {
            id = null,
            position,
            dimension = 0,
            remoteEvent = '',
            floodKey = '',
            floodMs = 5000,
            onEnter = null,
            radius = DEFAULT_RADIUS,
        } = options;

        this.id = id;
        this.position = resolvePosition(position);
        this.dimension = dimension;
        this.remoteEvent = remoteEvent;
        this.floodKey = floodKey || remoteEvent || `redTriggerZoneLarge_${id != null ? id : Date.now()}`;
        this.floodMs = floodMs;
        this.onEnter = onEnter;
        this.radius = Math.max(Number(radius) || DEFAULT_RADIUS, 2);

        this.marker = mp.markers.new(
            MARKER_TYPE,
            new mp.Vector3(
                this.position.x,
                this.position.y,
                this.position.z + MARKER_Z_OFFSET,
            ),
            this.radius,
            {
                color: MARKER_COLOR,
                rotation: new mp.Vector3(0, 0, 0),
                bobUpAndDown: false,
                dimension: this.dimension,
                visible: true,
            },
        );

        this.triggerColshape = new global.TriggerColshape(
            this.position,
            this.dimension,
            this.radius,
            () => this.handleEnter(),
            () => {},
        );
    }

    handleEnter() {
        if (!canTriggerVehicle()) return;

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

function destroyLargeZone(id) {
    const zone = zoneMap.get(id);
    if (zone) zone.destroy();
}

function createLargeZone(options) {
    if (options.id != null) {
        destroyLargeZone(options.id);
    }

    const zone = new RedTriggerZoneLarge(options);

    if (options.id != null) {
        zoneMap.set(options.id, zone);
    }

    return zone;
}

global.RedTriggerZoneLarge = RedTriggerZoneLarge;
global.createRedTriggerZoneLarge = createLargeZone;
global.destroyRedTriggerZoneLarge = destroyLargeZone;

gm.events.add('client_redTriggerZone_large_show', (id, x, y, z, dimension, remoteEvent, floodMs, radius) => {
    createLargeZone({
        id: Number(id),
        position: new mp.Vector3(Number(x), Number(y), Number(z)),
        dimension: Number(dimension) || 0,
        remoteEvent: remoteEvent || '',
        floodMs: Number(floodMs) || 5000,
        radius: Number(radius) > 0 ? Number(radius) : DEFAULT_RADIUS,
    });
});

gm.events.add('client_redTriggerZone_large_hide', (id) => {
    destroyLargeZone(Number(id));
});
