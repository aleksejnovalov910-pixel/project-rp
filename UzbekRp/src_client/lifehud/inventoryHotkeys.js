const BINDER_KEY_INFO = [
    { key: '1', js: 49 }, { key: '2', js: 50 }, { key: '3', js: 51 }, { key: '4', js: 52 }, { key: '5', js: 53 },
    { key: '6', js: 54 }, { key: '7', js: 55 }, { key: '8', js: 56 }, { key: '9', js: 57 }, { key: '0', js: 48 },
    { key: 'A', js: 65 }, { key: 'B', js: 66 }, { key: 'C', js: 67 }, { key: 'D', js: 68 }, { key: 'E', js: 69 },
    { key: 'F', js: 70 }, { key: 'G', js: 71 }, { key: 'H', js: 72 }, { key: 'I', js: 73 }, { key: 'J', js: 74 },
    { key: 'K', js: 75 }, { key: 'L', js: 76 }, { key: 'M', js: 77 }, { key: 'N', js: 78 }, { key: 'O', js: 79 },
    { key: 'P', js: 80 }, { key: 'Q', js: 81 }, { key: 'R', js: 82 }, { key: 'S', js: 83 }, { key: 'T', js: 84 },
    { key: 'U', js: 85 }, { key: 'V', js: 86 }, { key: 'W', js: 87 }, { key: 'X', js: 88 }, { key: 'Y', js: 89 },
    { key: 'Z', js: 90 },
    { key: 'F2', js: 113 }, { key: 'F3', js: 114 }, { key: 'F4', js: 115 }, { key: 'F5', js: 116 },
    { key: 'F6', js: 117 }, { key: 'F7', js: 118 }, { key: 'F8', js: 119 }, { key: 'F9', js: 120 },
    { key: 'F10', js: 121 }, { key: 'F11', js: 122 }, { key: 'F12', js: 123 },
    { key: 'N1', js: 97 }, { key: 'N2', js: 98 }, { key: 'N3', js: 99 }, { key: 'N4', js: 100 }, { key: 'N5', js: 101 },
    { key: 'N6', js: 102 }, { key: 'N7', js: 103 }, { key: 'N8', js: 104 }, { key: 'N9', js: 105 }, { key: 'N0', js: 96 },
    { key: 'SPACE', js: 32 },
    { key: 'TAB', js: 9 },
    { key: 'CAPS', js: 20 },
];

const STORAGE_KEY = 'lifehudInvSlotBinds';

let slotBinds = {};
const activeBindHandlers = [];

function parseBindKeyName(keyName) {
    if (!keyName || keyName === '-') return null;
    let name = String(keyName);
    const shift = name.indexOf('Sh+') === 0;
    const ctrl = name.indexOf('Ct+') === 0 || name.indexOf('Ct+') > -1;
    const alt = name.indexOf('Al+') === 0 || name.indexOf('Al+') > -1;
    name = name.replace(/^Sh\+/, '').replace(/^Ct\+/, '').replace(/^Al\+/, '');
    const info = BINDER_KEY_INFO.find((row) => row.key === name);
    if (!info) return null;
    return { js: info.js, shift, ctrl, alt };
}

function canUseInventoryHotkey() {
    return (
        global.loggedin &&
        !global.chatActive &&
        !global.editing &&
        !global.cuffed &&
        global.isDeath !== true &&
        !global.isDemorgan &&
        !global.lifeHudInventoryOpen &&
        !(global.menuCheck && global.menuCheck())
    );
}

function fireInventoryHotkey(slotKey) {
    if (!canUseInventoryHotkey()) return;
    if (typeof global.isConsumableAnimInProgress === 'function' && global.isConsumableAnimInProgress()) return;
    const key = String(slotKey);
    if (key.charAt(0) === 'w') {
        const idx = global.pInt(key.slice(1));
        if (typeof global.tryUseLifeHudInventorySlot === 'function') {
            global.tryUseLifeHudInventorySlot('fastSlots', idx);
        }
        return;
    }
    if (typeof global.useInventoryCellByGridIndex === 'function') {
        global.useInventoryCellByGridIndex(global.pInt(key));
        return;
    }
}

function clearInventoryHotkeys() {
    while (activeBindHandlers.length) {
        const row = activeBindHandlers.pop();
        try {
            mp.keys.unbind(row.js, row.triggers, row.handler);
        } catch (e) {}
    }
}

function persistSlotBinds(data) {
    try {
        mp.storage.data[STORAGE_KEY] = data || {};
        mp.storage.flush();
    } catch (e) {}
}

function pushBindsToCef() {
    try {
        const json = JSON.stringify(slotBinds || {});
        mp.gui.emmit(`window.lifeHud_applyInventoryBinds && window.lifeHud_applyInventoryBinds(${JSON.stringify(json)})`);
    } catch (e) {}
}

function applyInventoryHotkeys(json) {
    clearInventoryHotkeys();
    try {
        slotBinds = typeof json === 'string' ? JSON.parse(json) : (json || {});
    } catch (e) {
        slotBinds = {};
    }
    persistSlotBinds(slotBinds);
    Object.keys(slotBinds).forEach((slotKey) => {
        const row = slotBinds[slotKey];
        if (!row || !row.keyName) return;
        const parsed = parseBindKeyName(row.keyName);
        if (!parsed) return;
        const handler = () => fireInventoryHotkey(slotKey);
        const triggers = false;
        try {
            mp.keys.bind(parsed.js, triggers, handler);
            activeBindHandlers.push({ js: parsed.js, triggers, handler });
        } catch (e) {}
    });
}

function loadStoredBinds() {
    try {
        const stored = mp.storage.data[STORAGE_KEY];
        if (stored && typeof stored === 'object') {
            applyInventoryHotkeys(stored);
            return;
        }
    } catch (e) {}
    applyInventoryHotkeys({});
}

global.applyInventoryHotkeys = applyInventoryHotkeys;
global.getInventorySlotBinds = () => slotBinds;
global.pushInventoryBindsToCef = pushBindsToCef;

loadStoredBinds();

function bindInventoryHotkeyEvent(name, handler) {
    gm.events.add(name, handler);
}

bindInventoryHotkeyEvent('client.lifehud.inventory.saveBinds', (json) => {
    applyInventoryHotkeys(json);
    pushBindsToCef();
});

bindInventoryHotkeyEvent('client.lifehud.inventory.requestBinds', () => {
    pushBindsToCef();
});

let bindsRequested = false;
gm.events.add(global.renderName['500ms'], () => {
    if (!global.loggedin || bindsRequested) return;
    bindsRequested = true;
    pushBindsToCef();
});
