/**
 * МАЛЕНЬКАЯ красная точка — подобрать предмет пешком по E (не авто-вход).
 */

const localPlayer = mp.players.local;

const MARKER_TYPE = 27;
const MARKER_SCALE = 0.7;
const MARKER_Z_OFFSET = 0.6;
const MARKER_COLOR = [255, 0, 0, 255];
const COLSHAPE_RADIUS = 1.5;
const MAX_HEIGHT_DIFF = 3;
const zoneMap = new Map();

function resolvePosition(position) {
    if (position instanceof mp.Vector3) return position;
    return new mp.Vector3(Number(position.x), Number(position.y), Number(position.z));
}

function canTriggerPlayer(position) {
    if (localPlayer.vehicle) return false;
    return Math.abs(localPlayer.position.z - position.z) <= MAX_HEIGHT_DIFF;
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

class RedTriggerZoneSmall {
    constructor(options) {
        const {
            id = null,
            position,
            dimension = 0,
            remoteEvent = '',
            floodKey = '',
            floodMs = 1000,
            onEnter = null,
            hintText = 'собрать предметы',
        } = options;

        this.id = id;
        this.position = resolvePosition(position);
        this.dimension = dimension;
        this.remoteEvent = remoteEvent;
        this.floodKey = floodKey || remoteEvent || `redTriggerZoneSmall_${id != null ? id : Date.now()}`;
        this.floodMs = floodMs;
        this.onEnter = onEnter;

        this.marker = mp.markers.new(
            MARKER_TYPE,
            new mp.Vector3(
                this.position.x,
                this.position.y,
                this.position.z + MARKER_Z_OFFSET,
            ),
            MARKER_SCALE,
            {
                color: MARKER_COLOR,
                rotation: new mp.Vector3(0, 0, 0),
                bobUpAndDown: true,
                dimension: this.dimension,
                visible: true,
            },
        );

        // E to interact (ActionColshape), not auto on walk-in
        this.actionColshape = new global.ActionColshape(
            this.position,
            this.dimension,
            COLSHAPE_RADIUS,
            hintText,
            () => this.handleUse(),
        );
    }

    handleUse() {
        if (!canTriggerPlayer(this.position)) return;

        if (typeof this.onEnter === 'function') {
            this.onEnter(this);
            return;
        }

        callRemoteSafe(this.remoteEvent, this.floodKey, this.floodMs);
    }

    destroy() {
        if (this.actionColshape) {
            this.actionColshape.destroy();
            this.actionColshape = null;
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

function destroySmallZone(id) {
    const zone = zoneMap.get(id);
    if (zone) zone.destroy();
}

function createSmallZone(options) {
    if (options.id != null) {
        destroySmallZone(options.id);
    }

    const zone = new RedTriggerZoneSmall(options);

    if (options.id != null) {
        zoneMap.set(options.id, zone);
    }

    return zone;
}

global.RedTriggerZoneSmall = RedTriggerZoneSmall;
global.createRedTriggerZoneSmall = createSmallZone;
global.destroyRedTriggerZoneSmall = destroySmallZone;

gm.events.add('client_redTriggerZone_small_show', (id, x, y, z, dimension, remoteEvent, floodMs) => {
    createSmallZone({
        id: Number(id),
        position: new mp.Vector3(Number(x), Number(y), Number(z)),
        dimension: Number(dimension) || 0,
        remoteEvent: remoteEvent || '',
        floodMs: Number(floodMs) || 1000,
    });
});

gm.events.add('client_redTriggerZone_small_hide', (id) => {
    destroySmallZone(Number(id));
});
