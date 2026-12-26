/**
 * Neptune-style key binder shim for legacy menu.js (PlayerMenu/Menu).
 * Provides global.binder API expected by the old menu system.
 */
const STORAGE_KEY = 'neptuneBinderKeys';

const registrations = new Map();
const blockedKeys = new Set();
const activeBinds = new Map();

function loadStoredKeys() {
    try {
        const stored = mp.storage.data[STORAGE_KEY];
        return stored && typeof stored === 'object' ? stored : {};
    } catch (e) {
        return {};
    }
}

function persistKeys() {
    try {
        const data = {};
        registrations.forEach((entry, action) => {
            data[action] = {
                key: entry.key,
                isShiftEnable: entry.isShiftEnable,
                isCtrlEnable: entry.isCtrlEnable,
                isAltEnable: entry.isAltEnable,
            };
        });
        mp.storage.data[STORAGE_KEY] = data;
        mp.storage.flush();
    } catch (e) {}
}

function modifiersMatch(entry) {
    if (entry.isShiftEnable && !mp.keys.isDown(16)) return false;
    if (entry.isCtrlEnable && !mp.keys.isDown(17)) return false;
    if (entry.isAltEnable && !mp.keys.isDown(18)) return false;
    return true;
}

function unbindAction(action) {
    const binds = activeBinds.get(action);
    if (!binds) return;
    binds.forEach(({ keyCode, triggers, handler }) => {
        try {
            mp.keys.unbind(keyCode, triggers, handler);
        } catch (e) {}
    });
    activeBinds.delete(action);
}

function bindAction(action) {
    const entry = registrations.get(action);
    if (!entry) return;

    unbindAction(action);

    const keyCode = Number(entry.key);
    if (!Number.isFinite(keyCode) || keyCode < 0) return;

    const handler = () => {
        if (blockedKeys.has(keyCode)) return;
        if (!modifiersMatch(entry)) return;
        if (typeof entry.func === 'function') entry.func();
    };

    const binds = [];
    try {
        mp.keys.bind(keyCode, false, handler);
        binds.push({ keyCode, triggers: false, handler });
    } catch (e) {}

    if (binds.length) activeBinds.set(action, binds);
}

function toListEntry(entry) {
    return {
        actionCode: entry.actionCode,
        desc: entry.desc,
        key: entry.key,
        isShiftEnable: entry.isShiftEnable,
        isCtrlEnable: entry.isCtrlEnable,
        isAltEnable: entry.isAltEnable,
    };
}

if (!global.binder) {
    const storedKeys = loadStoredKeys();

    global.binder = {
        register({ action, desc, defaultKey, func }) {
            if (!action) return;

            const saved = storedKeys[action] || {};
            const entry = {
                actionCode: action,
                desc: desc || action,
                key: saved.key !== undefined ? saved.key : defaultKey,
                defaultKey,
                isShiftEnable: !!saved.isShiftEnable,
                isCtrlEnable: !!saved.isCtrlEnable,
                isAltEnable: !!saved.isAltEnable,
                func,
            };

            registrations.set(action, entry);
            bindAction(action);
            persistKeys();
        },

        changeKey({ action, key, comb }) {
            const entry = registrations.get(action);
            if (!entry) return;

            entry.key = Number(key);
            const combination = comb && typeof comb === 'object' ? comb : {};
            entry.isShiftEnable = !!combination.shift;
            entry.isCtrlEnable = !!combination.ctrl;
            entry.isAltEnable = !!combination.alt;

            bindAction(action);
            persistKeys();
        },

        getList() {
            return Array.from(registrations.values()).map(toListEntry);
        },

        blockKey(keyCode) {
            blockedKeys.add(Number(keyCode));
        },

        unBlockKey(keyCode) {
            blockedKeys.delete(Number(keyCode));
        },
    };
}

if (!global.actionAntiFlood && typeof global.antiFlood === 'function') {
    global.actionAntiFlood = global.antiFlood;
}

if (!global.actionAntiFlood) {
    const floodCache = {};
    global.actionAntiFlood = (name, time) => {
        const now = Date.now();
        if (floodCache[name] > now) return false;
        floodCache[name] = now + (Number(time) || 0);
        return true;
    };
}

if (typeof global.showCursor !== 'function') {
    global.showCursor = (visible) => {
        try {
            mp.gui.cursor.show(!!visible, !!visible);
        } catch (e) {}
    };
}

if (!global.rpc) {
    try {
        global.rpc = require('./rage-rpc.min.js');
    } catch (e) {}
}
