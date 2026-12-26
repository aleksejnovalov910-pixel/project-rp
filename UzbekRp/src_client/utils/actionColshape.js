const localPlayer = mp.players.local;
const actionColshapeList = new Set;

class ActionColshape {
    constructor(position, dimension, range, text, onPlayerUse) {
        this.position = position;
        this.dimension = dimension;
        this.range = range;
        this.text = text;
        this.onPlayerUse = onPlayerUse;
        this.active = true;
        this.colshape = mp.colshapes.newCircle(this.position.x, this.position.y, this.range, this.dimension);
        this.colshape.actionColshape = this;
        this.onceMode = false;
        this.isPlayerCanUse = () => true;
        this.getText = () => this.text;
    }

    destroy() {
        if (!mp.colshapes.exists(this.colshape)) return;

        this.colshape.destroy();

        if (actionColshapeList.has(this)) {
            actionColshapeList.delete(this);
            updateActionColshapeHint();
        }
    }
}

class TriggerColshape {
    constructor(position, dimension, range, onEnter, onLeave) {
        this.position = position;
        this.dimension = dimension;
        this.range = range;
        this.onEnter = onEnter;
        this.onLeave = onLeave;
        this.active = true;
        this.colshape = mp.colshapes.newCircle(this.position.x, this.position.y, this.range, this.dimension);
        this.colshape.triggerColshape = this;
    }

    destroy() {
        if (mp.colshapes.exists(this.colshape)) {
            this.colshape.destroy();
        }
    }
}

gm.events.add('playerEnterColshape', (shape) => {
    if (shape.actionColshape !== undefined) {
        if (localPlayer.vehicle) return;
        if (Math.abs(shape.actionColshape.position.z - localPlayer.position.z) > 16) return;
        if (!shape.actionColshape.active || !shape.actionColshape.isPlayerCanUse()) return;
        if (typeof global.isShopSessionActive === 'function' && global.isShopSessionActive()) return;

        actionColshapeList.add(shape.actionColshape);
        updateActionColshapeHint();
        return;
    }

    if (shape.triggerColshape !== undefined) {
        shape.triggerColshape.onEnter();
    }
});

gm.events.add('playerExitColshape', (shape) => {
    if (shape.actionColshape !== undefined) {
        actionColshapeList.delete(shape.actionColshape);
        updateActionColshapeHint();
        return;
    }

    if (shape.triggerColshape !== undefined) {
        shape.triggerColshape.onLeave();
    }
});

mp.keys.bind(69, true, () => {
    if (mp.gui.cursor.visible || global.isChatOpen || global.disableKeys) return;

    const count = actionColshapeList.size;
    if (count === 0) return;

    const shape = Array.from(actionColshapeList)[count - 1];
    shape.onPlayerUse();

    if (shape.onceMode) {
        actionColshapeList.clear();
        updateActionColshapeHint();
    }
});

let lastNotifyKeyText = '';

function updateActionColshapeHint() {
    if (actionColshapeList.size === 0) {
        if (typeof global.notifyKeyHelpHide === 'function') {
            global.notifyKeyHelpHide('E', lastNotifyKeyText);
        }
        return;
    }

    const text = Array.from(actionColshapeList)[actionColshapeList.size - 1].getText();
    lastNotifyKeyText = text;

    if (text.length > 0 && typeof global.notifyKeyHelpShow === 'function') {
        global.notifyKeyHelpShow('E', text);
    } else if (typeof global.notifyKeyHelpHide === 'function') {
        global.notifyKeyHelpHide('E', lastNotifyKeyText);
    }
}

global.ActionColshape = ActionColshape;
global.TriggerColshape = TriggerColshape;

// Clear hints when a shop/menu session starts so stale "Press E" doesn't persist.
gm.events.add('client.shop.open', () => {
    actionColshapeList.clear();
    updateActionColshapeHint();
});

