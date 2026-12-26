const BUILDING_KEYS = [
    'lom-bank',
    'maze-bank-west',
    'rockford-hills-bc',
    'maze-bank-building',
    'arcadius',
    'total-bankers-bc',
];

const SCREEN_FILES = {
    info: '01-info-zdaniya.html',
    variants: '02-vybor-varianta.html',
    confirm: '03-podtverzhdenie.html',
};

const OFFICE_FLOOR_PROPS = [];
for (let i = 1; i <= 12; i++) {
    OFFICE_FLOOR_PROPS.push(`floor_vinyl_${String(i).padStart(2, '0')}`);
}

let orgOfficeBrowser = null;
let orgOfficeCursorCounter = 0;
let orgOfficeUiActive = false;
let orgOfficePreview = null;
let orgOfficePreviewRender = null;
let orgOfficeInterior = null;
let orgOfficeCurrentKey = null;
let orgOfficeCurrentScreen = null;

function resolveBuildingKey(payload) {
    if (payload && payload.key && BUILDING_KEYS.includes(payload.key)) return payload.key;
    const index = parseInt(payload && payload.buildingIndex, 10);
    if (!Number.isNaN(index) && BUILDING_KEYS[index]) return BUILDING_KEYS[index];
    return 'arcadius';
}

function getOfficePageUrl(key, screen, variant) {
    const file = SCREEN_FILES[screen] || SCREEN_FILES.info;
    const params = [`v=${Date.now()}`];
    if (variant != null) params.unshift(`variant=${variant}`);
    return `package://OrgOffices/pages/${key}/${file}?${params.join('&')}`;
}

function destroyOrgOfficeBrowser() {
    if (orgOfficeBrowser && mp.browsers.exists(orgOfficeBrowser)) {
        try {
            orgOfficeBrowser.destroy();
        } catch (e) {}
    }
    orgOfficeBrowser = null;
}

function orgOfficeShowCursor(show) {
    if (typeof global.menuOpen === 'function' && show) {
        global.menuOpen();
    } else if (typeof global.menuClose === 'function' && !show) {
        global.menuClose();
    }
    mp.gui.cursor.show(show, show);
}

function orgOfficeHideUI(hide) {
    if (hide) {
        mp.gui.emmit('window.syncLifeHudLogoOnly && window.syncLifeHudLogoOnly(true)');
        mp.gui.emmit('window.hudStore.isHudVisible (false)');
        mp.game.ui.displayAreaName(false);
        mp.game.ui.displayRadar(false);
        mp.game.ui.displayHud(false);
        return;
    }

    mp.gui.emmit('window.syncLifeHudLogoOnly && window.syncLifeHudLogoOnly(false)');
    mp.events.call('showHUD', global.showhud !== false);
}

function orgOfficeDisableChatAndKeys(disable) {
    global.disableKeys = disable;
}

const orgOfficeBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 51, true);
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function orgOfficeAcquireCursor() {
    if (orgOfficeCursorCounter === 0) {
        orgOfficeShowCursor(true);
        mp.events.add('render', orgOfficeBlockMapKey);
    }
    orgOfficeCursorCounter++;
}

function orgOfficeReleaseCursor() {
    orgOfficeCursorCounter--;
    if (orgOfficeCursorCounter <= 0) {
        orgOfficeCursorCounter = 0;
        orgOfficeShowCursor(false);
        mp.events.remove('render', orgOfficeBlockMapKey);
    }
}

function openOrgOfficePage(key, screen, variant) {
    const url = getOfficePageUrl(key, screen, variant);
    destroyOrgOfficeBrowser();
    orgOfficeBrowser = mp.browsers.new(url);

    try {
        orgOfficeBrowser.markAsChat = false;
        orgOfficeBrowser.active = true;
        if (typeof orgOfficeBrowser.mouseInputEnabled !== 'undefined') {
            orgOfficeBrowser.mouseInputEnabled = true;
        }
        if (typeof orgOfficeBrowser.inputEnabled !== 'undefined') {
            orgOfficeBrowser.inputEnabled = true;
        }
    } catch (e) {}

    orgOfficeCurrentKey = key;
    orgOfficeCurrentScreen = screen;
    orgOfficeUiActive = true;
    orgOfficeDisableChatAndKeys(true);
    orgOfficeHideUI(true);
    orgOfficeAcquireCursor();
}

function forceClearOrgOfficeUiState() {
    orgOfficeUiActive = false;
    global.disableKeys = false;
    orgOfficeCursorCounter = 0;
    orgOfficeShowCursor(false);
    mp.events.remove('render', orgOfficeBlockMapKey);
}

function closeOrgOfficePage(destroyBrowser = true) {
    if (!orgOfficeUiActive && !orgOfficeBrowser) return;

    orgOfficeUiActive = false;
    orgOfficeDisableChatAndKeys(false);
    orgOfficeHideUI(false);
    orgOfficeReleaseCursor();

    if (destroyBrowser) {
        destroyOrgOfficeBrowser();
        orgOfficeCurrentKey = null;
        orgOfficeCurrentScreen = null;
    }
}

function isNearOfficeConfirmPos() {
    if (!orgOfficePreview) return false;
    const pos = orgOfficePreview.confirmPos;
    const playerPos = global.localplayer.position;
    const dx = playerPos.x - pos.x;
    const dy = playerPos.y - pos.y;
    const dz = playerPos.z - pos.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) <= 2.5;
}

global.tryOrgOfficePreviewConfirm = () => {
    if (!orgOfficePreview || orgOfficeUiActive) return false;
    if (!isNearOfficeConfirmPos()) return false;
    if (global.antiFlood && !global.antiFlood('orgOffice.requestConfirm', 800)) return true;
    mp.events.callRemote('server.org.office.requestConfirm');
    return true;
};

function requestOfficeIpl(iplName) {
    if (!iplName) return;
    const name = String(iplName);
    mp.game.streaming.requestIpl(name);
    if (!name.endsWith('a') && !name.endsWith('b') && !name.endsWith('c')) {
        mp.game.streaming.requestIpl(`${name}a`);
    }
}

function getOfficeInteriorId(x, y, z, iplType) {
    let intId = 0;
    if (iplType) {
        try {
            intId = mp.game.interior.getInteriorAtCoordsWithType(x, y, z, iplType) | 0;
        } catch (e) {}
        if (!intId && !String(iplType).endsWith('a')) {
            try {
                intId = mp.game.interior.getInteriorAtCoordsWithType(x, y, z, `${iplType}a`) | 0;
            } catch (e) {}
        }
    }
    if (!intId) {
        try {
            intId = mp.game.interior.getInteriorAtCoords(x, y, z) | 0;
        } catch (e) {}
    }
    return intId;
}

function applyOfficeFloorVariant(x, y, z, iplType, variantIndex) {
    requestOfficeIpl(iplType);
    const intId = getOfficeInteriorId(x, y, z, iplType);
    if (!intId) return 0;

    for (const prop of OFFICE_FLOOR_PROPS) {
        if (mp.game.interior.isInteriorPropEnabled(intId, prop)) {
            mp.game.interior.disableInteriorProp(intId, prop);
        }
    }

    const prop = OFFICE_FLOOR_PROPS[variantIndex] || OFFICE_FLOOR_PROPS[0];
    mp.game.interior.enableInteriorProp(intId, prop);
    mp.game.invoke('0xC1F1920BAF281317', intId, prop, 1);
    mp.game.interior.refreshInterior(intId);
    return intId;
}

function setPreviewEnterHint(show) {
    if (show) {
        mp.gui.emmit(`window.applyLifeHudEnterHint && window.applyLifeHudEnterHint('купить офис')`);
    } else {
        mp.gui.emmit(`window.applyLifeHudEnterHint && window.applyLifeHudEnterHint(-1)`);
    }
}

function stopOfficePreview() {
    if (orgOfficePreviewRender) {
        mp.events.remove('render', orgOfficePreviewRender);
        orgOfficePreviewRender = null;
    }
    setPreviewEnterHint(false);
    orgOfficePreview = null;
}

function startOfficePreviewRender() {
    if (orgOfficePreviewRender) return;

    orgOfficePreviewRender = () => {
        if (!orgOfficePreview || orgOfficeUiActive) return;

        const pos = orgOfficePreview.confirmPos;
        mp.game.graphics.drawMarker(
            1,
            pos.x, pos.y, pos.z - 0.99,
            0, 0, 0,
            0, 0, 0,
            0.9, 0.9, 0.9,
            245, 200, 25, 180,
            false, false, 2, false, null, null, false
        );

        const near = isNearOfficeConfirmPos();

        if (near !== orgOfficePreview.nearConfirm) {
            orgOfficePreview.nearConfirm = near;
            setPreviewEnterHint(near);
        }
    };

    mp.events.add('render', orgOfficePreviewRender);
}

function parseOfficePayload(data) {
    return typeof data === 'string' ? JSON.parse(data) : data;
}

function openOfficeUi(payload, screen) {
    const key = resolveBuildingKey(payload);
    const variant = payload && payload.variant != null ? payload.variant : null;
    openOrgOfficePage(key, screen, variant);
}

gm.events.add('client.org.office.openInfo', (data) => {
    try {
        openOfficeUi(parseOfficePayload(data), 'info');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/officeBuy', 'client.org.office.openInfo', e.toString());
    }
});

gm.events.add('client.org.office.openVariants', (data) => {
    try {
        openOfficeUi(parseOfficePayload(data), 'variants');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/officeBuy', 'client.org.office.openVariants', e.toString());
    }
});

gm.events.add('client.org.office.openConfirm', (data) => {
    try {
        openOfficeUi(parseOfficePayload(data), 'confirm');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/officeBuy', 'client.org.office.openConfirm', e.toString());
    }
});

gm.events.add('client.org.office.close', () => {
    closeOrgOfficePage(true);
});

mp.events.add('client_orgOffice_closeConfirm', () => {
    closeOrgOfficePage(true);
});

gm.events.add('client.org.office.startPreview', (key, variantIndex, interiorIpl, cx, cy, cz, ix, iy, iz) => {
    try {
        forceClearOrgOfficeUiState();
        closeOrgOfficePage(true);

        const px = parseFloat(ix);
        const py = parseFloat(iy);
        const pz = parseFloat(iz);
        const useServerPos = Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz);
        const pos = useServerPos
            ? { x: px, y: py, z: pz }
            : global.localplayer.position;

        applyOfficeFloorVariant(pos.x, pos.y, pos.z, interiorIpl, 0);

        orgOfficePreview = {
            key,
            variantIndex: 0,
            interiorIpl,
            confirmPos: new mp.Vector3(parseFloat(cx), parseFloat(cy), parseFloat(cz)),
            nearConfirm: false,
        };

        orgOfficeInterior = {
            ipl: interiorIpl,
            variantIndex: 0,
        };

        startOfficePreviewRender();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/officeBuy', 'client.org.office.startPreview', e.toString());
    }
});

gm.events.add('client.org.office.endPreview', () => {
    stopOfficePreview();
    orgOfficeInterior = null;
    forceClearOrgOfficeUiState();
});

gm.events.add('client.org.office.enterInterior', (key, variantIndex, interiorIpl, money, drugs, med, materials, ix, iy, iz) => {
    try {
        const px = parseFloat(ix);
        const py = parseFloat(iy);
        const pz = parseFloat(iz);
        const useServerPos = Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz);
        const pos = useServerPos
            ? { x: px, y: py, z: pz }
            : global.localplayer.position;

        const intId = applyOfficeFloorVariant(
            pos.x, pos.y, pos.z,
            interiorIpl,
            parseInt(variantIndex, 10) || 0
        );

        orgOfficeInterior = {
            ipl: interiorIpl,
            variantIndex: parseInt(variantIndex, 10) || 0,
            intId,
        };

        if (intId) {
            mp.events.call(
                'OfficeAllPropLoad',
                intId,
                parseInt(money, 10) || 0,
                parseInt(drugs, 10) || 0,
                parseInt(med, 10) || 0,
                parseInt(materials, 10) || 0
            );
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/officeBuy', 'client.org.office.enterInterior', e.toString());
    }
});

gm.events.add('client.org.office.leaveInterior', () => {
    orgOfficeInterior = null;
});

gm.events.add('client.org.office.buyFailed', () => {
    if (!orgOfficeBrowser || !mp.browsers.exists(orgOfficeBrowser)) return;
    try {
        orgOfficeBrowser.execute(`
            var btn = document.getElementById('btn-buy');
            if (btn) { btn.textContent = 'Купить'; btn.disabled = false; }
            var btnContinue = document.getElementById('btn-continue');
            if (btnContinue) btnContinue.disabled = false;
        `);
    } catch (e) {}
});

mp.keys.bind(0x1B, false, () => {
    if (!orgOfficePreview) return;
    if (orgOfficeUiActive) closeOrgOfficePage(true);
    mp.events.callRemote('server.org.office.cancel');
});

global.orgOfficePreviewActive = () => !!orgOfficePreview && !orgOfficeUiActive;
global.orgOfficeUiActive = () => orgOfficeUiActive;
