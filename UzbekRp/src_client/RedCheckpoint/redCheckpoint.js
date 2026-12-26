const DEFAULT_SCALE = 3.5;
const CYLINDER_COLOR = [255, 0, 0, 120];
const RING_COLOR = [255, 0, 0, 180];
const checkpoints = new Map();

class RedCheckpoint {
    constructor(config) {
        const {
            id = null,
            position,
            scale = DEFAULT_SCALE,
            dimension = 0,
            bobUpAndDown = true,
        } = config;

        this.id = id;
        this.position = position instanceof mp.Vector3
            ? position
            : new mp.Vector3(Number(position.x), Number(position.y), Number(position.z));
        this.scale = Number(scale) > 0 ? Number(scale) : DEFAULT_SCALE;
        this.dimension = Number(dimension) || 0;

        const cylinderOffset = Math.max(0, 0.25 * (this.scale - 1));
        const cylinderPos = new mp.Vector3(this.position.x, this.position.y, this.position.z - 1 + cylinderOffset);
        const ringScale = Math.max(0.8, 0.55 * this.scale);

        this.cylinder = mp.markers.new(1, cylinderPos, this.scale, {
            color: CYLINDER_COLOR,
            rotation: new mp.Vector3(0, 0, 0),
            bobUpAndDown,
            dimension: this.dimension,
            visible: true,
        });

        this.ring = mp.markers.new(27, new mp.Vector3(this.position.x, this.position.y, this.position.z + 0.05), ringScale, {
            color: RING_COLOR,
            rotation: new mp.Vector3(0, 0, 0),
            bobUpAndDown: false,
            dimension: this.dimension,
            visible: true,
        });
    }

    destroy() {
        if (this.cylinder && mp.markers.exists(this.cylinder)) {
            this.cylinder.destroy();
            this.cylinder = null;
        }
        if (this.ring && mp.markers.exists(this.ring)) {
            this.ring.destroy();
            this.ring = null;
        }
        if (this.id != null)
            checkpoints.delete(this.id);
    }
}

function destroyRedCheckpoint(id) {
    const checkpoint = checkpoints.get(id);
    if (checkpoint)
        checkpoint.destroy();
}

function createRedCheckpoint(config) {
    if (config.id != null)
        destroyRedCheckpoint(config.id);

    const checkpoint = new RedCheckpoint(config);
    if (config.id != null)
        checkpoints.set(config.id, checkpoint);
    return checkpoint;
}

global.RedCheckpoint = RedCheckpoint;
global.createRedCheckpoint = createRedCheckpoint;
global.destroyRedCheckpoint = destroyRedCheckpoint;

gm.events.add('client_redCheckpoint_show', (id, x, y, z, scale, dimension) => {
    createRedCheckpoint({
        id: Number(id),
        position: new mp.Vector3(Number(x), Number(y), Number(z)),
        scale: Number(scale) > 0 ? Number(scale) : DEFAULT_SCALE,
        dimension: Number(dimension) || 0,
    });
});

gm.events.add('client_redCheckpoint_hide', (id) => {
    destroyRedCheckpoint(Number(id));
});
