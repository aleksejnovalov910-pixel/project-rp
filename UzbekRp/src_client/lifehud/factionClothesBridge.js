// LifeHud bridge for faction_clothes (раздевалка гос-фракций).

let factionClothesOpen = false;
let factionClothesSessionId = 0;
let factionClothesLastCameraType = null;
let factionClothesHiddenMarkers = [];
let factionOutfitNameBrowser = null;
let factionOutfitNamePending = null;
const FACTION_CLOTHES_HEADING = 180;
const FACTION_OUTFIT_NAME_URL = 'package://cef/FactionOutfitSetName/faction_outfit_set_name.html';

const factionClothesState = {
    saveClothes: [],
    saveProp: [],
    isPlayerMan: true,
    lastGlovesTorso: -1,
    lastGlovesColor: -1,
    lastGlovesData: [],
    clothesTypeList: [],
    currentSelect: [],
};

function parseFactionClothesPayload(raw) {
    if (raw == null) return null;
    if (typeof raw === 'object') return raw;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

function factionOutfitNameBrowserExists() {
    try {
        return !!(factionOutfitNameBrowser && mp.browsers.exists(factionOutfitNameBrowser));
    } catch (e) {
        return false;
    }
}

function closeFactionOutfitNameBrowser() {
    if (factionOutfitNameBrowserExists()) {
        try { factionOutfitNameBrowser.destroy(); } catch (e) {}
    }
    factionOutfitNameBrowser = null;
    factionOutfitNamePending = null;
}

function openFactionOutfitNameBrowser(setIndex, selectionJson) {
    closeFactionOutfitNameBrowser();
    factionOutfitNamePending = {
        sessionId: factionClothesSessionId,
        setIndex: Number(setIndex),
        selectionJson: String(selectionJson || '[]'),
    };
    factionOutfitNameBrowser = mp.browsers.new(`${FACTION_OUTFIT_NAME_URL}?v=${Date.now()}`);
    try {
        factionOutfitNameBrowser.active = true;
        factionOutfitNameBrowser.markAsChat = false;
        factionOutfitNameBrowser.mouseInputEnabled = true;
    } catch (e) {}
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);
    const initScript = `window.__factionOutfitNameInit&&window.__factionOutfitNameInit(${JSON.stringify({
        setIndex: Number(setIndex),
        defaultName: 'Патруль',
    })})`;
    [100, 300, 600].forEach((delay) => {
        setTimeout(() => {
            if (!factionOutfitNameBrowserExists()) return;
            try { factionOutfitNameBrowser.execute(initScript); } catch (e) {}
        }, delay);
    });
}

function normalizeClothesEntry(entry) {
    if (entry == null) return entry;
    if (Array.isArray(entry)) {
        const out = [];
        for (let i = 0; i < entry.length; i++) {
            out.push(normalizeClothesEntry(entry[i]));
        }
        return out;
    }
    if (typeof entry === 'object') {
        const keys = Object.keys(entry);
        if (keys.length > 0 && keys.every((k) => /^\d+$/.test(k))) {
            const out = [];
            const sorted = keys.map(Number).sort((a, b) => a - b);
            for (let i = 0; i < sorted.length; i++) {
                out.push(normalizeClothesEntry(entry[sorted[i]]));
            }
            return out;
        }
    }
    return entry;
}

function resetFactionClothesPreviewState() {
    factionClothesState.saveClothes = [];
    factionClothesState.saveProp = [];
    factionClothesState.lastGlovesTorso = -1;
    factionClothesState.lastGlovesColor = -1;
    factionClothesState.lastGlovesData = [];
    factionClothesState.clothesTypeList = [];
    factionClothesState.currentSelect = [];
    factionClothesLastCameraType = null;
}

function normalizeClothesGroup(group) {
    if (!group) return null;
    const normalized = {
        type: Number(group.type),
        clothes: [],
    };
    if (Array.isArray(group.clothes)) {
        normalized.clothes = group.clothes.map((entry) => normalizeClothesEntry(entry));
    } else if (group.clothes && typeof group.clothes === 'object') {
        normalized.clothes = Object.keys(group.clothes)
            .filter((key) => /^\d+$/.test(key))
            .sort((a, b) => Number(a) - Number(b))
            .map((key) => normalizeClothesEntry(group.clothes[key]));
    }
    return normalized;
}

function normalizeClothesTypeList(list) {
    if (!Array.isArray(list)) return [];
    return list.map((group) => normalizeClothesGroup(group)).filter(Boolean);
}

function savePlayerOutfit() {
    const lp = global.localplayer;
    factionClothesState.isPlayerMan = lp.model !== mp.game.joaat('mp_f_freemode_01');
    factionClothesState.saveClothes = [];
    factionClothesState.saveProp = [];
    for (let n = 0; n < 11; n++) {
        factionClothesState.saveClothes.push([
            n + 1,
            lp.getDrawableVariation(n + 1),
            lp.getTextureVariation(n + 1),
        ]);
    }
    [0, 1, 2, 6, 7].forEach((slot) => {
        factionClothesState.saveProp.push([
            slot,
            lp.getPropIndex(slot),
            lp.getPropTextureIndex(slot),
        ]);
    });
}

function getFactionClothesPreviewEntity() {
    return global.localplayer;
}

function getFactionClothesCameraEntity() {
    return getFactionClothesPreviewEntity();
}

function hideFactionClothesMarkers() {
    restoreFactionClothesMarkers();
    const player = global.localplayer;
    factionClothesHiddenMarkers = [];
    mp.markers.forEach((marker) => {
        if (!marker || marker.dimension !== player.dimension) return;
        const dx = marker.position.x - player.position.x;
        const dy = marker.position.y - player.position.y;
        const dz = marker.position.z - player.position.z;
        if (dx * dx + dy * dy + dz * dz > 4 || marker.visible === false) return;
        marker.visible = false;
        factionClothesHiddenMarkers.push(marker);
    });
}

function restoreFactionClothesMarkers() {
    factionClothesHiddenMarkers.forEach((marker) => {
        try { marker.visible = true; } catch (e) {}
    });
    factionClothesHiddenMarkers = [];
}

function restorePlayerOutfit() {
    const lp = global.localplayer;
    // Clear ALL prop slots first — preview may have added props that
    // weren't in the saved outfit (e.g. hat from locker try-on).
    [0, 1, 2, 6, 7].forEach((slot) => { try { lp.clearProp(slot); } catch (e) {} });
    factionClothesState.saveClothes.forEach((entry) => {
        lp.setComponentVariation(entry[0], entry[1], entry[2], 2);
    });
    factionClothesState.saveProp.forEach((entry) => {
        if (entry[1] === -1) lp.clearProp(entry[0]);
        else lp.setPropIndex(entry[0], entry[1], entry[2], true);
    });
}

function setupFactionClothesCamera() {
    try {
        const entity = getFactionClothesCameraEntity();
        if (typeof global.resetClothesShopCameraBone === 'function') {
            global.resetClothesShopCameraBone();
        }
        if (typeof global.createCamera === 'function') {
            global.createCamera('tattooshop', entity);
        }
        factionClothesLastCameraType = null;
    } catch (e) {}
}

function setFactionClothesCameraByDumpType(dumpType, force) {
    if (!factionClothesOpen) return;
    const type = Number(dumpType);
    if (!force && factionClothesLastCameraType === type) return;
    const entity = getFactionClothesCameraEntity();
    if (!entity) return;
    factionClothesLastCameraType = type;
    if (typeof global.setClothesShopCameraPreset === 'function') {
        global.__factionClothesCamOrbit = false;
        global.setClothesShopCameraPreset(entity, type);
        global.clothesShopCameraLocked = true;
    }
}

function setFactionClothesCameraByCategoryIndex(typeIndex) {
    const group = factionClothesState.clothesTypeList[typeIndex];
    if (!group) return;
    setFactionClothesCameraByDumpType(group.type, false);
}

function resetFactionClothesCamera() {
    try {
        factionClothesLastCameraType = null;
        if (typeof global.resetClothesShopCameraBone === 'function') {
            global.resetClothesShopCameraBone();
        }
        if (global.cameraManager && typeof global.cameraManager.stopCamera === 'function') {
            global.cameraManager.stopCamera();
        }
    } catch (e) {}
}

function getRemoveTypeFromGroup(group) {
    const first = group && group.clothes && group.clothes[0];
    return first ? first[0] : null;
}

function applyFactionClothesRemove(typeIndex, group, entity) {
    const target = entity || getFactionClothesPreviewEntity();
    const removeType = getRemoveTypeFromGroup(group);
    if (removeType === 0 || removeType === -0) target.clearProp(0);
    else if (removeType === -1) target.clearProp(1);
    else if (removeType === -2) target.clearProp(2);
    else if (removeType === -6) target.clearProp(6);
    else if (removeType === -7) target.clearProp(7);
    else if (removeType === 3) {
        if (factionClothesState.lastGlovesTorso !== -1) {
            target.setComponentVariation(3, factionClothesState.lastGlovesTorso, 0, 0);
        } else {
            target.setComponentVariation(3, factionClothesState.isPlayerMan ? 15 : 4, 0, 0);
        }
        factionClothesState.lastGlovesTorso = -1;
        factionClothesState.lastGlovesColor = -1;
        factionClothesState.lastGlovesData = [];
    } else if (removeType === 7) target.setComponentVariation(7, 0, 0, 0);
    else if (removeType === 8) target.setComponentVariation(8, factionClothesState.isPlayerMan ? 15 : 2, 0, 0);
    else if (removeType === 10) target.setComponentVariation(10, 0, 0, 0);
    else if (removeType === 11) {
        target.setComponentVariation(11, factionClothesState.isPlayerMan ? 15 : 18, 0, 0);
        target.setComponentVariation(3, factionClothesState.isPlayerMan ? 15 : 4, 0, 0);
    } else if (removeType === 4) target.setComponentVariation(4, factionClothesState.isPlayerMan ? 14 : 15, 0, 0);
    else if (removeType === 6) target.setComponentVariation(6, factionClothesState.isPlayerMan ? 34 : 35, 0, 0);
    else if (removeType === 1) target.setComponentVariation(1, 0, 0, 0);
    else if (typeof removeType === 'number' && removeType > 0) target.setComponentVariation(removeType, 0, 0, 0);
}

function clothesIndexIsRemove(clothesIndex) {
    return clothesIndex === -1;
}

function applyFactionClothesEntry(t, entity) {
    const target = entity || getFactionClothesPreviewEntity();
    t = normalizeClothesEntry(t);
    if (!t || t[1] === 'Убрать') return;
    if (t[0] === 11) {
        target.setComponentVariation(11, t[2], t[4], 0);
        target.setComponentVariation(3, t[3], 0, 0);
        const gloveEntry = factionClothesState.lastGlovesData.find((e) => e[0] === t[3]);
        if (gloveEntry) {
            factionClothesState.lastGlovesTorso = t[3];
            target.setComponentVariation(3, gloveEntry[1], factionClothesState.lastGlovesColor, 0);
        }
    } else if (t[0] === 8) {
        if (t[2] === -1) {
            target.setComponentVariation(8, t[3], t[5], 0);
        } else {
            target.setComponentVariation(11, t[2], t[5], 0);
            target.setComponentVariation(8, t[3], t[5], 0);
            target.setComponentVariation(3, t[3], 0, 0);
            const gloveEntry = factionClothesState.lastGlovesData.find((e) => e[0] === t[3]);
            if (gloveEntry) {
                factionClothesState.lastGlovesTorso = t[3];
                target.setComponentVariation(3, gloveEntry[1], factionClothesState.lastGlovesColor, 0);
            }
        }
    } else if (t[0] === 3) {
        if (Number.isFinite(Number(t[2]))) {
            target.setComponentVariation(3, Number(t[2]), Number(t[3]) || 0, 0);
            return;
        }
        const glovesData = normalizeClothesEntry(t[2]) || [];
        const currentTorso = target.getDrawableVariation(3);
        const byTorso = glovesData.find((a) => a[0] === currentTorso);
        if (byTorso) {
            target.setComponentVariation(3, byTorso[1], t[3], 0);
            factionClothesState.lastGlovesTorso = currentTorso;
        } else {
            const byDrawable = glovesData.find((a) => a[1] === currentTorso);
            if (byDrawable) target.setComponentVariation(3, byDrawable[1], t[3], 0);
        }
        factionClothesState.lastGlovesColor = t[3];
        factionClothesState.lastGlovesData = glovesData;
    } else if (t[0] <= 0) {
        const propSlot = t[0] === 0 ? 0 : -1 * t[0];
        target.setPropIndex(propSlot, t[2], t[3], true);
    } else {
        target.setComponentVariation(t[0], t[2], t[3], 0);
    }
}

function rebuildFactionClothesPreview() {
    const lp = global.localplayer;
    restorePlayerOutfit();
    factionClothesState.lastGlovesTorso = -1;
    factionClothesState.lastGlovesColor = -1;
    factionClothesState.lastGlovesData = [];
    const selection = factionClothesState.currentSelect;
    for (let typeIndex = 0; typeIndex < selection.length; typeIndex++) {
        const pick = Number(selection[typeIndex]);
        if (pick === -1 || Number.isNaN(pick)) continue;
        const group = factionClothesState.clothesTypeList[typeIndex];
        if (!group || !Array.isArray(group.clothes)) continue;
        if (clothesIndexIsRemove(pick)) {
            applyFactionClothesRemove(typeIndex, group, lp);
            continue;
        }
        const t = normalizeClothesEntry(group.clothes[pick]);
        if (!t || t[1] === 'Убрать') {
            applyFactionClothesRemove(typeIndex, group, lp);
            continue;
        }
        applyFactionClothesEntry(t, lp);
    }
}

function applyFactionClothesPreview(typeIndex, clothesIndex) {
    factionClothesState.currentSelect[typeIndex] = clothesIndex;
    rebuildFactionClothesPreview();
}

function applyAllFactionClothesPreview(selection) {
    if (!Array.isArray(selection) || !factionClothesState.clothesTypeList.length) return;
    factionClothesState.currentSelect = selection.slice();
    rebuildFactionClothesPreview();
}

function openFactionClothesMenu(payload) {
    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('faction_clothes', payload);
    }
}

function closeFactionClothesMenu(keepAppliedOutfit) {
    closeFactionOutfitNameBrowser();
    restoreFactionClothesMarkers();
    if (!factionClothesOpen) return;
    try {
        global.localplayer.freezePosition(false);
    } catch (e) {}
    resetFactionClothesCamera();
    restoreFactionClothesMarkers();
    // Backup restore — CEF close races sometimes leave markers hidden
    setTimeout(() => restoreFactionClothesMarkers(), 200);
    if (!keepAppliedOutfit && factionClothesState.saveClothes.length) {
        restorePlayerOutfit();
    }
    factionClothesOpen = false;
    global.__factionClothesCamOrbit = false;
    global.factionLockerHudClothesOpen = false;
    factionClothesSessionId = 0;
    resetFactionClothesPreviewState();
    if (typeof global.setBusinessShopNotify === 'function') {
        global.setBusinessShopNotify(false);
    }
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('faction_clothes');
    }
    global.menuClose();
    if (typeof global.restoreFactionLockerHud === 'function') {
        global.restoreFactionLockerHud();
    }
}

global.closeFactionClothesMenu = closeFactionClothesMenu;

function startFactionClothes(sessionId, x, y, z, heading, jsonPayload) {
    try {
        // Don't drop server session if another menu left menuOpened stuck
        if (global.menuCheck && global.menuCheck()) {
            try { global.menuClose(); } catch (e) {}
        }
        const payload = parseFactionClothesPayload(jsonPayload);
        if (!payload) return;
        factionClothesSessionId = Number(sessionId) || 0;
        factionClothesState.clothesTypeList = normalizeClothesTypeList(payload.clothesTypeList);
        factionClothesState.currentSelect = Array.isArray(payload.currentSelect)
            ? payload.currentSelect.slice()
            : [];
        const lp = global.localplayer;
        try { lp.clearTasksImmediately(); } catch (e) {}
        lp.setHeading(FACTION_CLOTHES_HEADING);
        lp.freezePosition(true);
        hideFactionClothesMarkers();
        if (typeof global.hideFactionLockerHud === 'function') {
            global.hideFactionLockerHud();
        }
        savePlayerOutfit();
        if (Array.isArray(payload.currentSelect)) {
            applyAllFactionClothesPreview(payload.currentSelect);
        } else {
            rebuildFactionClothesPreview();
        }
        if (typeof global.setBusinessShopNotify === 'function') {
            global.setBusinessShopNotify(true);
        }
        global.menuOpen();
        factionClothesOpen = true;
        global.factionLockerHudClothesOpen = true;
        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }
        mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
        setupFactionClothesCamera();
        setFactionClothesCameraByCategoryIndex(0);
        openFactionClothesMenu(payload);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'start', e.toString());
    }
}

function bindFactionClothesTrigger(name, handler) {
    // CEF mp.trigger → mp.events; LifeHud may also hit gm.events — bind both.
    gm.events.add(name, handler);
    try { mp.events.add(name, handler); } catch (e) {}
}

function onFactionClothesSelect(typeIndex, clothesIndex) {
    const idx = Number(typeIndex);
    applyFactionClothesPreview(idx, Number(clothesIndex));
    setFactionClothesCameraByCategoryIndex(idx);
}

function onFactionClothesSelectType(typeIndex) {
    setFactionClothesCameraByCategoryIndex(Number(typeIndex));
}

bindFactionClothesTrigger('__client_faction_selectClothes_select', (typeIndex, clothesIndex) => {
    try {
        onFactionClothesSelect(typeIndex, clothesIndex);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'select', e.toString());
    }
});

bindFactionClothesTrigger('__client_faction_selectClothes_type', (typeIndex) => {
    try {
        onFactionClothesSelectType(typeIndex);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'type', e.toString());
    }
});

gm.events.add('client.lifehud.factionClothes.select', onFactionClothesSelect);
gm.events.add('client.lifehud.factionClothes.selectType', onFactionClothesSelectType);

bindFactionClothesTrigger('__client_faction_selectClothes_end', (selectionJson) => {
    try {
        const sessionId = factionClothesSessionId;
        let selection = [];
        if (Array.isArray(selectionJson)) {
            selection = selectionJson.slice();
        } else {
            try {
                const parsed = JSON.parse(String(selectionJson || '[]'));
                selection = Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                selection = [];
            }
        }
        if (sessionId > 0 && Array.isArray(selection) && selection.length > 0) {
            mp.events.callRemote(
                'server.factionClothes.end',
                sessionId,
                JSON.stringify(selection)
            );
        } else if (sessionId > 0) {
            mp.events.callRemote('server.factionClothes.cancel', sessionId);
        }
        global.localplayer.freezePosition(false);
        // Always restore the preview locally — the server re-applies the saved selection via ApplySelection.
        closeFactionClothesMenu(false);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'end', e.toString());
        global.localplayer.freezePosition(false);
        closeFactionClothesMenu(false);
    }
});

bindFactionClothesTrigger('__client_faction_selectClothes_cancel', () => {
    const sessionId = factionClothesSessionId;
    if (sessionId > 0) mp.events.callRemote('server.factionClothes.cancel', sessionId);
    closeFactionClothesMenu(false);
});

gm.events.add('client.lifehud.factionClothes.start', startFactionClothes);

gm.events.add('client.lifehud.factionClothes.close', () => {
    const sessionId = factionClothesSessionId;
    if (sessionId > 0) mp.events.callRemote('server.factionClothes.cancel', sessionId);
    global.localplayer.freezePosition(false);
    closeFactionClothesMenu(false);
});

bindFactionClothesTrigger('__client_faction_selectClothes_saveSet', (setIndex, selectionJson, setName) => {
    try {
        if (factionClothesSessionId <= 0) return;
        mp.events.callRemote(
            'server.factionClothes.saveSet',
            factionClothesSessionId,
            Number(setIndex),
            String(selectionJson || '[]'),
            String(setName || '')
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'saveSet', e.toString());
    }
});

bindFactionClothesTrigger('__client_faction_selectClothes_saveSetPrompt', (setIndex, selectionJson) => {
    try {
        if (factionClothesSessionId <= 0) return;
        openFactionOutfitNameBrowser(setIndex, selectionJson);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'saveSetPrompt', e.toString());
    }
});

bindFactionClothesTrigger('__client_faction_outfit_name_submit', (text) => {
    try {
        const pending = factionOutfitNamePending;
        const name = String(text || '').trim();
        if (!pending || pending.sessionId <= 0 || !name) return;
        mp.events.callRemote(
            'server.factionClothes.saveSet',
            pending.sessionId,
            pending.setIndex,
            pending.selectionJson,
            name
        );
        closeFactionOutfitNameBrowser();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'submitSetName', e.toString());
    }
});

bindFactionClothesTrigger('__client_faction_outfit_name_cancel', closeFactionOutfitNameBrowser);

bindFactionClothesTrigger('__client_faction_selectClothes_loadSet', (setIndex) => {
    try {
        if (factionClothesSessionId <= 0) return;
        mp.events.callRemote(
            'server.factionClothes.loadSet',
            factionClothesSessionId,
            Number(setIndex)
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'loadSet', e.toString());
    }
});

gm.events.add('client.lifehud.factionClothes.applySavedSet', (selectionJson) => {
    try {
        let selection = selectionJson;
        if (typeof selectionJson === 'string') {
            try {
                selection = JSON.parse(selectionJson);
            } catch (e) {
                return;
            }
        }
        applyAllFactionClothesPreview(selection);
        mp.gui.emmit(
            `window.lifeHud_applyFactionClothesSavedSet && window.lifeHud_applyFactionClothesSavedSet(${JSON.stringify(String(selectionJson || '[]'))})`
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'applySavedSet', e.toString());
    }
});

gm.events.add('client.lifehud.factionClothes.updateSets', (payloadJson) => {
    try {
        mp.gui.emmit(
            `window.lifeHud_updateFactionClothesOutfitSets && window.lifeHud_updateFactionClothesOutfitSets(${JSON.stringify(String(payloadJson || '{}'))})`
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionClothesBridge', 'updateSets', e.toString());
    }
});
