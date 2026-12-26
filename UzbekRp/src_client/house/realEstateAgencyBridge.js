let agencyRemotePending = new Map();
let agencyRemoteReqId = 0;
const AGENCY_REMOTE_TIMEOUT = 20000;

function parseAgencyPayload(json) {
    if (json == null || json === '') return null;
    if (typeof json === 'object') return json;
    try {
        return JSON.parse(json);
    } catch (e) {
        return null;
    }
}

function resolveAgencyRemote(reqId, data, error) {
    const pending = agencyRemotePending.get(reqId);
    if (!pending) return;
    agencyRemotePending.delete(reqId);
    clearTimeout(pending.timer);
    if (error) {
        pending.reject(error);
        return;
    }
    pending.resolve(data);
}

function callAgencyServerAsync(eventName, args) {
    return new Promise((resolve, reject) => {
        const reqId = ++agencyRemoteReqId;
        const timer = setTimeout(() => {
            if (!agencyRemotePending.has(reqId)) return;
            agencyRemotePending.delete(reqId);
            reject('Таймаут запроса');
        }, AGENCY_REMOTE_TIMEOUT);

        agencyRemotePending.set(reqId, { resolve, reject, timer });

        try {
            const payload = JSON.stringify(args == null ? [] : (Array.isArray(args) ? args : [args]));
            mp.events.callRemote('server.realEstateAgency.request', reqId, String(eventName || ''), payload);
        } catch (e) {
            clearTimeout(timer);
            agencyRemotePending.delete(reqId);
            reject(String(e));
        }
    });
}

let agencyBootstrapInjected = false;

function ensureAgencyMenusBoot() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function injectAgencyBootstrap() {
    if (agencyBootstrapInjected) return;
    agencyBootstrapInjected = true;
    try {
        mp.gui.emmit(`(function(){
            if (window.ensureLifeHudRealEstateAgency) return;
            var s = document.createElement('script');
            s.src = 'package://interface/lifehud/realEstateAgencyBootstrap.js?r=' + Date.now();
            document.body.appendChild(s);
        })()`);
    } catch (e) {}
}

function showAgencyMenuWrapper() {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('realEstateAgencyMenuWrapper');
        if(!wrap) return;
        wrap.style.display='flex';
        wrap.style.pointerEvents='auto';
        wrap.style.visibility='visible';
        wrap.style.opacity='1';
        wrap.classList.add('active');
        document.body.classList.add('lifehud-embedded-menu-front');
    })()`);
}

function openRealEstateAgencyMenu(json) {
    ensureAgencyMenusBoot();
    injectAgencyBootstrap();
    const payload = parseAgencyPayload(json) || {};

    installAgencyServerApi();
    showAgencyMenuWrapper();

    const payloadJson = JSON.stringify(payload);
    mp.gui.emmit(`(async function(){
        try {
            var data = ${payloadJson};
            if (typeof window.__lifeHudForceBoot === 'function') await window.__lifeHudForceBoot();
            if (typeof window.ensureLifeHudRealEstateAgency === 'function') {
                await window.ensureLifeHudRealEstateAgency();
            }
            if (window.__lifeHudInstallRealEstateAgencyServerApi) {
                window.__lifeHudInstallRealEstateAgencyServerApi();
            }
            var wrap=document.getElementById('realEstateAgencyMenuWrapper');
            if(wrap){
                wrap.style.display='flex';
                wrap.style.pointerEvents='auto';
                wrap.style.visibility='visible';
                wrap.style.opacity='1';
                wrap.classList.add('active');
                document.body.classList.add('lifehud-embedded-menu-front');
            }
            if (window.realEstateAgencyMenu && typeof window.realEstateAgencyMenu.load === 'function') {
                window.realEstateAgencyMenu.load(data);
                return;
            }
            if (window.realEstateAgencyMenu && window.realEstateAgencyMenu.vue && typeof window.realEstateAgencyMenu.vue.load === 'function') {
                window.realEstateAgencyMenu.vue.load(data);
                return;
            }
            if (typeof window.lifeHudOpenMenu === 'function') {
                window.lifeHudOpenMenu('realEstateAgencyMenu', data);
            }
        } catch (e) {
            console.error('[LifeHud] openRealEstateAgencyMenu failed', e);
        }
    })()`);

    global.menuOpen(true);
    global.suppressPauseMenuUntil = Date.now() + 999999999;
    if (typeof global.lifeHudSetActiveMenu === 'function') {
        global.lifeHudSetActiveMenu('realEstateAgencyMenu');
    }
}

function closeRealEstateAgencyMenu(isServerRemote = true) {
    if (typeof global.lifeHudSetActiveMenu === 'function') {
        global.lifeHudSetActiveMenu(null);
    }
    if (isServerRemote) {
        try { mp.events.callRemote('server.realEstateAgency.close'); } catch (e) {}
    }
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('realEstateAgencyMenu');
    }
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('realEstateAgencyMenuWrapper');
        if(wrap){
            wrap.style.display='none';
            wrap.style.pointerEvents='none';
            wrap.classList.remove('active');
        }
        document.body.classList.remove('lifehud-embedded-menu-front');
        if(window.realEstateAgencyMenu && window.realEstateAgencyMenu.vue){
            window.realEstateAgencyMenu.vue.loaded=false;
        }
    })()`);
    global.suppressPauseMenuUntil = 0;
    global.menuClose();
}

function unwrapAgencyData(data) {
    if (data == null) return data;
    if (typeof data === 'string') {
        try {
            return JSON.parse(data);
        } catch (e) {
            return data;
        }
    }
    return data;
}

function agencyResponse(json) {
    try {
        const parsed = parseAgencyPayload(json);
        if (!parsed) return;
        const err = parsed.error != null && String(parsed.error).trim() !== '' ? String(parsed.error) : null;
        const payload = unwrapAgencyData(parsed.data);
        const reqId = Number(parsed.reqId) || global.pInt(parsed.reqId);
        if (err) resolveAgencyRemote(reqId, null, err);
        else resolveAgencyRemote(reqId, payload, null);
    } catch (e) {}
}

function pushAgencyItemsToCef(classKey, items, append) {
    const key = String(classKey || '').trim().toUpperCase();
    const list = Array.isArray(items) ? items : [];
    const batchSize = 15;

    if (!list.length) {
        const emptyJson = JSON.stringify({ classKey: key, items: [], append: !!append });
        mp.gui.emmit(`window.lifeHud_realEstateAgencyApplyPage && window.lifeHud_realEstateAgencyApplyPage(${emptyJson})`);
        return;
    }

    for (let i = 0; i < list.length; i += batchSize) {
        const slice = list.slice(i, i + batchSize);
        const chunkJson = JSON.stringify({ classKey: key, items: slice, append: append || i > 0 });
        mp.gui.emmit(`window.lifeHud_realEstateAgencyApplyPage && window.lifeHud_realEstateAgencyApplyPage(${chunkJson})`);
    }
}

async function fetchAgencyHouseListForCef(classKey) {
    const key = String(classKey || '').trim().toUpperCase();
    const pageSize = 50;
    let offset = 0;
    let append = false;

    try {
        while (true) {
            const page = unwrapAgencyData(await callAgencyServerAsync(
                'server_realEstateAgency_getList',
                [key, offset, pageSize]
            ));
            const items = page && Array.isArray(page.items)
                ? page.items
                : (Array.isArray(page) ? page : []);
            const hasMore = !!(page && page.hasMore);

            pushAgencyItemsToCef(key, items, append);

            if (!items.length || !hasMore) break;
            offset += items.length;
            append = true;
        }
    } catch (e) {
        const errJson = JSON.stringify(String(e && e.message ? e.message : e));
        mp.gui.emmit(`window.lifeHud_realEstateAgencyListError && window.lifeHud_realEstateAgencyListError(${errJson})`);
    } finally {
        const keyJson = JSON.stringify(key);
        mp.gui.emmit(`window.lifeHud_realEstateAgencyListDone && window.lifeHud_realEstateAgencyListDone(${keyJson})`);
    }
}

async function handleAgencyBuyInfo(houseId) {
    const id = parseInt(houseId, 10) || 0;
    if (!id) return;

    try {
        const info = unwrapAgencyData(await callAgencyServerAsync('server_realEstateAgency_getInfo', id));
        const payloadJson = JSON.stringify({ houseId: id, info });
        mp.gui.emmit(`window.lifeHud_realEstateAgencyApplyInfo && window.lifeHud_realEstateAgencyApplyInfo(${payloadJson})`);
    } catch (e) {
        const errJson = JSON.stringify(String(e && e.message ? e.message : e));
        mp.gui.emmit(`window.lifeHud_realEstateAgencyListError && window.lifeHud_realEstateAgencyListError(${errJson})`);
    }
}

async function handleAgencyBuyContract(houseId) {
    const id = parseInt(houseId, 10) || 0;
    if (!id) return;

    try {
        await callAgencyServerAsync('server_realEstateAgency_buyContract', id);
        const payloadJson = JSON.stringify({ houseId: id });
        mp.gui.emmit(`window.lifeHud_realEstateAgencyApplyContract && window.lifeHud_realEstateAgencyApplyContract(${payloadJson})`);
    } catch (e) {
        const errJson = JSON.stringify(String(e && e.message ? e.message : e));
        mp.gui.emmit(`window.lifeHud_realEstateAgencyListError && window.lifeHud_realEstateAgencyListError(${errJson})`);
    }
}

function onAgencyFetchList(classKey) {
    fetchAgencyHouseListForCef(classKey).catch(() => {});
}

function onAgencyBuyInfo(houseId) {
    handleAgencyBuyInfo(houseId).catch(() => {});
}

function onAgencyBuyContract(houseId) {
    handleAgencyBuyContract(houseId).catch(() => {});
}

function registerAgencyRpc() {
    if (!global.rpc || typeof global.rpc.register !== 'function') return;
    if (global.__lifeHudAgencyRpcRegistered) return;
    global.__lifeHudAgencyRpcRegistered = true;

    global.rpc.register('lifehud.realEstateAgency.server', (payload) => {
        let eventName = payload;
        let args = null;
        if (Array.isArray(payload)) {
            eventName = payload[0];
            args = payload.length > 1 ? payload[1] : null;
        }
        return callAgencyServerAsync(eventName, args);
    });
}

function installAgencyServerApi() {
    mp.gui.emmit(`(function(){
        if(!window.serverAPI) window.serverAPI={};
        if (typeof window.__lifeHudInstallRealEstateAgencyServerApi === 'function') {
            window.__lifeHudInstallRealEstateAgencyServerApi();
        }
    })()`);
}

registerAgencyRpc();

global.callLifeHudAgencyServerAsync = callAgencyServerAsync;

gm.events.add('client.realEstateAgency.open', (json) => {
    try {
        if (global.menuCheck && global.menuCheck()) return;
        openRealEstateAgencyMenu(json);
        gm.discord(translateText('В риэлторском агентстве'));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/realEstateAgencyBridge', 'open', e.toString());
    }
});

gm.events.add('client.realEstateAgency.close', (isServerRemote = true) => {
    closeRealEstateAgencyMenu(isServerRemote !== false);
});

gm.events.add('client.realEstateAgency.response', agencyResponse);
mp.events.add('client.realEstateAgency.response', agencyResponse);

gm.events.add('client.lifehud.realEstateAgency.fetchList', onAgencyFetchList);
mp.events.add('client.lifehud.realEstateAgency.fetchList', onAgencyFetchList);

gm.events.add('client.lifehud.realEstateAgency.buyInfo', onAgencyBuyInfo);
mp.events.add('client.lifehud.realEstateAgency.buyInfo', onAgencyBuyInfo);

gm.events.add('client.lifehud.realEstateAgency.buyContract', onAgencyBuyContract);
mp.events.add('client.lifehud.realEstateAgency.buyContract', onAgencyBuyContract);

gm.events.add('client.realEstateAgency.addHouses', (json) => {
    const batch = parseAgencyPayload(json);
    if (!batch) return;
    const batchJson = JSON.stringify(batch);
    mp.gui.emmit(`window.lifeHud_realEstateAgencyAddHouses && window.lifeHud_realEstateAgencyAddHouses(${batchJson})`);
});

gm.events.add('clientFunc_setWaypoint', (x, y) => {
    mp.events.call('createWaypoint', x, y);
});

gm.events.add('client_menuManager_taskClose', (menuName) => {
    if (menuName !== 'realEstateAgencyMenu') return;
    closeRealEstateAgencyMenu(false);
});

global.closeRealEstateAgencyMenu = () => closeRealEstateAgencyMenu(true);

const agencyHouseBlips = {};

gm.events.add('client.rieltagency.addBlip', (blipId, color, id, posX, posY, name, setWaypoint = true) => {
    mp.events.call('client.rieltagency.delBlip', blipId, id);
    agencyHouseBlips[`${blipId}_${id}`] = mp.blips.new(blipId, new mp.Vector3(posX, posY), {
        alpha: 255,
        color: color,
        name: name,
    });
    if (setWaypoint !== false) {
        mp.events.call('createWaypoint', posX, posY);
    }
});

gm.events.add('client.rieltagency.delBlip', (blipId, id) => {
    const key = `${blipId}_${id}`;
    if (!agencyHouseBlips[key]) return;
    agencyHouseBlips[key].destroy();
    delete agencyHouseBlips[key];
});

