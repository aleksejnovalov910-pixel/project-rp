let taxiBootstrapInjected = false;

function injectTaxiMenusBootstrap() {
    if (taxiBootstrapInjected) return;
    taxiBootstrapInjected = true;
    try {
        mp.gui.emmit(`(function(){
            if (window.ensureLifeHudTaxiMenus) return;
            var s = document.createElement('script');
            s.src = 'package://interface/lifehud/taxiMenusBootstrap.js?r=' + Date.now();
            document.body.appendChild(s);
        })()`);
    } catch (e) {}
}

function ensureTaxiMenusBoot() {
    injectTaxiMenusBootstrap();
    try {
        if (typeof global.lifeHudForceBoot === 'function') {
            global.lifeHudForceBoot(0);
        }
        mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
    } catch (e) {}
}

function emitKpkUpdate(json) {
    try {
        const payload = typeof json === 'string' ? json : JSON.stringify(json || { list: [], my: -1 });
        mp.gui.emmit(`window.rpc && window.rpc.trigger && window.rpc.trigger('__client_menu_taxiMenu_update', JSON.parse(${JSON.stringify(payload)}))`);
    } catch (e) {}
}

function enrichKpkPayload(rawJson) {
    let payload;
    try {
        payload = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    } catch (e) {
        payload = { list: [], my: -1 };
    }

    const playerPos = global.localplayer.position;
    (payload.list || []).forEach((item) => {
        if (!item || !item.position) return;
        const pos = new mp.Vector3(item.position.x, item.position.y, item.position.z);
        item.dist = Math.round(global.vdist2(pos, playerPos, true));
        item.street = global.getStreetName(pos.x, pos.y, pos.z);
        if (!item.street) item.street = global.getAreaName(pos.x, pos.y, pos.z);
    });

    return payload;
}

function openTaxiMenu(menu, payload) {
    ensureTaxiMenusBoot();
    if (typeof global.cefPrepareForMenu === 'function') {
        global.cefPrepareForMenu();
    }
    const payloadJson = JSON.stringify(payload || {});
    mp.gui.emmit(`(async function(){
        try {
            if (typeof window.__lifeHudForceBoot === 'function') await window.__lifeHudForceBoot();
            if (typeof window.ensureLifeHudTaxiMenus === 'function') await window.ensureLifeHudTaxiMenus();
            if (typeof window.lifeHud_openEmbeddedMenu === 'function') {
                window.lifeHud_openEmbeddedMenu(${JSON.stringify(menu)}, ${JSON.stringify(payloadJson)});
            }
        } catch (e) {
            console.error('[LifeHud] openTaxiMenu failed', e);
        }
    })()`);
    if (typeof global.lifeHudSetActiveMenu === 'function') {
        global.lifeHudSetActiveMenu(menu);
    }
    global.menuOpen(true);
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
}

function openTaxiKpkMenu(json) {
    const data = enrichKpkPayload(json);
    openTaxiMenu('taxiListMenu', data);
}

function openTaxiAcceptMenu(json) {
    let payload;
    try {
        payload = typeof json === 'string' ? JSON.parse(json) : json;
    } catch (e) {
        return;
    }

    if (payload.position && Array.isArray(payload.position)) {
        const pos = new mp.Vector3(payload.position[0], payload.position[1], payload.position[2]);
        payload.street = global.getStreetName(pos.x, pos.y, pos.z) + ' - ' + global.getAreaName(pos.x, pos.y, pos.z);
        if (!payload.dist) {
            payload.dist = Math.round(global.vdist2(pos, global.localplayer.position, true)) + ' м';
        }
    }

    openTaxiMenu('taxiAcceptMenu', payload);
}

function openTaxiEndWorkDialog() {
    openTaxiMenu('taxiEndWork', {});
}

gm.events.add('client.taxi.kpk.update', (json) => {
    const payload = enrichKpkPayload(json);
    global.isInitTaxiList = true;
    emitKpkUpdate(JSON.stringify(payload));
});

gm.events.add('client.taxi.openAcceptMenu', openTaxiAcceptMenu);
gm.events.add('client.taxi.endWorkDialog', openTaxiEndWorkDialog);

global.lifeHudOpenTaxiKpk = () => {
    if (!global.isInitTaxiList) {
        mp.events.call('notify', 4, 9, translateText('Сначала арендуйте такси и начните смену'), 4000);
        return;
    }
    if (typeof global.taxiKpkBuildPayload === 'function') {
        openTaxiKpkMenu(global.taxiKpkBuildPayload());
    }
};
