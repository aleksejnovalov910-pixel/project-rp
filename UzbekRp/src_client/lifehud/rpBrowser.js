// Life5RP — in-game RP browser (отдельный CEF, как телефон и казино)

const RP_BROWSER_URL = 'package://interface/lifehud/RPBrowser/index.html';

let rpBrowserBrowser = null;
let rpBrowserReady = false;
let rpBrowserClosing = false;
let rpBrowserMenuOpened = false;
let rpBrowserPendingSite = null;
let fiveVitoFavoriteList = [];

function ensureRpBrowserInput(browser) {
    if (!browser || !mp.browsers.exists(browser)) return;
    try {
        browser.markAsChat = false;
        browser.active = true;
        if (typeof browser.mouseInputEnabled !== 'undefined') browser.mouseInputEnabled = true;
        if (typeof browser.inputEnabled !== 'undefined') browser.inputEnabled = true;
    } catch (e) {}
}

function destroyRpBrowser() {
    if (rpBrowserBrowser && mp.browsers.exists(rpBrowserBrowser)) {
        try {
            rpBrowserBrowser.active = false;
            rpBrowserBrowser.destroy();
        } catch (e) {}
    }
    rpBrowserBrowser = null;
    rpBrowserReady = false;
    global.rpBrowserBrowser = null;
}

function ensureRpBrowserBrowser(recreate) {
    if (!recreate && rpBrowserBrowser && mp.browsers.exists(rpBrowserBrowser)) {
        ensureRpBrowserInput(rpBrowserBrowser);
        return rpBrowserBrowser;
    }

    destroyRpBrowser();
    rpBrowserBrowser = mp.browsers.new(`${RP_BROWSER_URL}?v=${Date.now()}`);
    global.rpBrowserBrowser = rpBrowserBrowser;
    ensureRpBrowserInput(rpBrowserBrowser);
    return rpBrowserBrowser;
}

function execRpBrowser(code) {
    if (!code) return false;
    if (!rpBrowserBrowser || !mp.browsers.exists(rpBrowserBrowser)) return false;
    try {
        rpBrowserBrowser.active = true;
        ensureRpBrowserInput(rpBrowserBrowser);
        rpBrowserBrowser.execute(code);
        return true;
    } catch (e) {
        return false;
    }
}

function escapeJsonForSmartphoneExecute(str) {
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function pushRpBrowserCallClientResult(reqId, payload) {
    try {
        if (!rpBrowserBrowser || !mp.browsers.exists(rpBrowserBrowser)) return;
        const json = escapeJsonForSmartphoneExecute(JSON.stringify(payload));
        const id = Number(reqId) || 0;
        rpBrowserBrowser.execute(
            `(function(){try{var s='${json}';if(window.__rpBrowserOnCallClientResult)window.__rpBrowserOnCallClientResult(${id}, JSON.parse(s));}catch(e){}})();`
        );
    } catch (e) {}
}

function getRpBrowserPlayerData() {
    const fractionId = Number(global.fractionId) || 0;
    let playerFactionType = -1;
    if (fractionId === 7 || fractionId === 9 || fractionId === 18) playerFactionType = 7;
    else if (fractionId >= 1 && fractionId <= 5) playerFactionType = 1;
    else if (fractionId > 0) playerFactionType = 6;
    return {
        playerFaction: fractionId,
        playerFactionType,
    };
}

function parseRpBrowserCallClientArgs(argsJson) {
    try {
        return JSON.parse(argsJson || 'null');
    } catch (e) {
        return argsJson;
    }
}

async function resolveRpBrowserCallClient(eventName, argsJson) {
    const ev = String(eventName || '');
    const args = parseRpBrowserCallClientArgs(argsJson);

    if (ev === 'client_rpBrowser_getPlayerData') {
        return getRpBrowserPlayerData();
    }

    if (ev === 'lifehud.rpBrowser.server') {
        let bridgeEvent = args;
        let bridgeArgs = null;
        if (Array.isArray(args)) {
            bridgeEvent = args[0];
            bridgeArgs = args.length > 1 ? args[1] : null;
        }
        if (typeof global.handleBrowserServerBridge === 'function') {
            return await global.handleBrowserServerBridge(String(bridgeEvent || ''), bridgeArgs);
        }
        throw new Error('Browser server bridge unavailable');
    }

    // Local 5vito helpers — rpc.call does not invoke rpc.register handlers
    if (ev === '__client_5vito_fList_get') {
        return fiveVitoFavoriteList;
    }
    if (ev === '__client_5vito_fList_add') {
        if (args && args.uId != null) fiveVitoFavoriteList.push(args);
        return true;
    }
    if (ev === '__client_5vito_fList_delete') {
        if (args && args.uId != null) {
            fiveVitoFavoriteList = fiveVitoFavoriteList.filter((entry) => entry.uId !== args.uId);
        }
        return true;
    }
    if (ev === '__client_5vito_getStreetName') {
        try {
            const pos = Array.isArray(args) ? args : [];
            const x = Number(pos[0]) || 0;
            const y = Number(pos[1]) || 0;
            const z = Number(pos[2]) || 0;
            const street = mp.game.pathfind.getStreetNameAtCoord(x, y, z, 0, 0);
            return mp.game.ui.getStreetNameFromHashKey(street.streetName) || '';
        } catch (e) {
            return '';
        }
    }

    if (ev === '__client_casinoRoulette_data') {
        if (typeof global.callCasinoServerAsync !== 'function') {
            throw new Error('Казино не готово');
        }
        if (!global.__rpBrowserCasinoRouletteCache) {
            const raw = await global.callCasinoServerAsync('server_gRoulette_getData', []);
            if (!raw || !Array.isArray(raw[0])) throw new Error('Кейсы не загружены');
            global.__rpBrowserCasinoRouletteCache = raw[0].map((row) => ({
                id: row[0],
                name: row[1],
                desc: row[2],
                image: row[3],
                donatePrice: row[4],
                bpPrice: row[5],
                donateCount: row[6],
                moneyCount: row[7],
                prizeList: (row[8] || []).map((p) => ({
                    name: p[0],
                    image: p[1],
                    imageClass: p[2],
                    weight: Number(p[3]) || 1,
                })),
                specialName: row[9],
                specialPrice: row[10],
            }));
            return {
                roulette: global.__rpBrowserCasinoRouletteCache,
                donate: raw[1],
                bp: raw[2],
                special: raw[3],
            };
        }
        const money = await global.callCasinoServerAsync('server_gRoulette_getMoney', []);
        return {
            roulette: global.__rpBrowserCasinoRouletteCache,
            donate: money && money[0],
            bp: money && money[1],
            special: money && money[2],
        };
    }

    throw new Error(`callClient unavailable: ${ev}`);
}

async function onRpBrowserCallClient(reqId, eventName, argsJson) {
    try {
        const data = await resolveRpBrowserCallClient(eventName, argsJson);
        pushRpBrowserCallClientResult(reqId, { data });
    } catch (e) {
        pushRpBrowserCallClientResult(reqId, { error: true, errorText: String(e) });
    }
}

mp.events.add('client.rpBrowser.callClient', onRpBrowserCallClient);
gm.events.add('client.rpBrowser.callClient', onRpBrowserCallClient);

function openRpBrowserUi() {
    let opened = false;
    opened = execRpBrowser(`
        (function () {
            try {
                document.body.classList.add('rp-browser-visible');
                document.body.classList.add('lifehud-rpbrowser-open');
                if (typeof browserOpen === 'function') {
                    browserOpen();
                    return !!(window.browserApp && window.browserApp.opened);
                }
                if (window.browserApp && typeof window.browserApp.open === 'function') {
                    window.browserApp.open();
                    document.body.classList.add('rp-browser-visible');
                    document.body.classList.add('lifehud-rpbrowser-open');
                    return !!window.browserApp.opened;
                }
            } catch (e) {}
            return false;
        })();
    `);

    // RAGE CEF can accept execute() before the page has finished loading but
    // not run it. The native RPC event is the reliable fallback in that case.
    if ((!opened || !rpBrowserReady)
        && rpBrowserBrowser
        && mp.browsers.exists(rpBrowserBrowser)
        && global.rpc
        && typeof global.rpc.triggerBrowser === 'function') {
        try {
            global.rpc.triggerBrowser(rpBrowserBrowser, 'client_browser_rpBrowser_open');
        } catch (e) {}
    }
}

function openRpBrowserSite(site) {
    const siteName = String(site || '');
    const safeSite = siteName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    execRpBrowser(`
        (function () {
            try {
                if (window.mainBrowser && typeof window.mainBrowser.openSite === 'function') {
                    window.mainBrowser.openSite('${safeSite}');
                }
            } catch (e) {}
        })();
    `);
}

function suspendPhoneForRpBrowser() {
    try {
        const phoneOpen =
            (typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen()) ||
            !!global.isPhoneOpen;
        global.__rpBrowserPhoneWasOpen = phoneOpen;
        if (!phoneOpen) return;

        global.__rpBrowserPhoneSuspended = true;

        if (typeof global.setMainHudInputForPhone === 'function') {
            global.setMainHudInputForPhone(false);
        }

        /* ponytail: dual phone+RP CEF crashes client — destroy phone, recreate on close */
        if (typeof global.destroyPhoneBrowserForRp === 'function') {
            global.destroyPhoneBrowserForRp();
        } else {
            const phone = global.phoneBrowser;
            if (phone && mp.browsers.exists(phone)) {
                phone.active = false;
                if (typeof phone.mouseInputEnabled !== 'undefined') phone.mouseInputEnabled = false;
            }
        }
    } catch (e) {}
}

function restorePhoneAfterRpBrowser() {
    try {
        if (!global.__rpBrowserPhoneWasOpen) {
            global.__rpBrowserPhoneSuspended = false;
            return;
        }

        global.__rpBrowserPhoneWasOpen = false;
        global.__rpBrowserPhoneSuspended = false;

        if (typeof global.openPhoneBrowser === 'function') {
            global.openPhoneBrowser();
        } else {
            const phone = global.phoneBrowser;
            if (phone && mp.browsers.exists(phone)) {
                phone.active = true;
                if (typeof phone.mouseInputEnabled !== 'undefined') phone.mouseInputEnabled = true;
            }
            if (typeof global.setMainHudInputForPhone === 'function') {
                global.setMainHudInputForPhone(true);
            }
        }

        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;
    } catch (e) {}
}

function flushRpBrowserPendingSite() {
    if (!rpBrowserPendingSite || !global.isGameBrowserOpen) return;
    const site = rpBrowserPendingSite;
    rpBrowserPendingSite = null;
    openRpBrowserSite(site);
}

function openRpBrowserInner(phoneWasOpen) {
    try {
        global.isGameBrowserOpen = true;
        rpBrowserMenuOpened = false;
        if (!phoneWasOpen) {
            global.menuOpen();
            rpBrowserMenuOpened = true;
        }

        const browser = ensureRpBrowserBrowser(false);
        browser.active = true;
        ensureRpBrowserInput(browser);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
        ensureRpBrowserInput(browser);

        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;

        if (rpBrowserReady) {
            openRpBrowserUi();
            flushRpBrowserPendingSite();
        }
    } catch (e) {
        const needMenuClose = rpBrowserMenuOpened;
        global.isGameBrowserOpen = false;
        rpBrowserPendingSite = null;
        rpBrowserMenuOpened = false;
        if (needMenuClose) {
            try { global.menuClose(); } catch (e2) {}
        }
        if (typeof global.lifeHudRestoreGameHud === 'function') {
            try { global.lifeHudRestoreGameHud(); } catch (e2) {}
        }
        restorePhoneAfterRpBrowser();
        mp.events.callRemote('client_trycatch', 'lifehud/rpBrowser', 'openRpBrowser', e.toString());
    }
}

function openRpBrowser() {
    try {
        if (global.isGameBrowserOpen || rpBrowserClosing) return;

        const phoneWasOpen = typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen();

        suspendPhoneForRpBrowser();

        /* ponytail: wait for phone CEF destroy before creating RP CEF */
        const delay = phoneWasOpen ? 250 : 0;
        setTimeout(() => {
            if (global.isGameBrowserOpen || rpBrowserClosing) return;
            openRpBrowserInner(phoneWasOpen);
        }, delay);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/rpBrowser', 'openRpBrowser', e.toString());
    }
}

function closeRpBrowser() {
    if (!global.isGameBrowserOpen || rpBrowserClosing) return;

    rpBrowserClosing = true;

    const phoneWasOpen = !!global.__rpBrowserPhoneWasOpen;
    const menuWasOpened = rpBrowserMenuOpened;

    global.isGameBrowserOpen = false;
    global.__rpBrowserPhoneSuspended = false;
    rpBrowserPendingSite = null;
    rpBrowserMenuOpened = false;

    execRpBrowser(`
        (function () {
            try {
                if (window.browserApp) window.browserApp.close();
                document.body.classList.remove('rp-browser-visible');
                document.body.classList.remove('lifehud-rpbrowser-open');
            } catch (e) {}
        })();
    `);
    destroyRpBrowser();

    restorePhoneAfterRpBrowser();

    if (phoneWasOpen) {
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;
    } else if (menuWasOpened) {
        try { global.menuClose(); } catch (e) {}
        mp.gui.cursor.show(false, false);
        mp.gui.cursor.visible = false;
        try { mp.events.call('showHUD', true); } catch (e) {}
        if (typeof global.lifeHudRestoreGameHud === 'function') {
            try { global.lifeHudRestoreGameHud(); } catch (e) {}
        }
    } else {
        mp.gui.cursor.show(false, false);
        mp.gui.cursor.visible = false;
    }

    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }

    setTimeout(() => {
        rpBrowserClosing = false;
    }, 200);
}

function registerRpBrowserSiteHandlers() {
    if (!global.rpc || typeof global.rpc.register !== 'function') return;
    if (global.__lifeHudRpBrowserSitesRegistered) return;
    global.__lifeHudRpBrowserSitesRegistered = true;

    global.rpc.register('__client_5vito_fList_get', () => fiveVitoFavoriteList);
    global.rpc.register('__client_5vito_fList_add', (item) => {
        fiveVitoFavoriteList.push(item);
    });
    global.rpc.register('__client_5vito_fList_delete', (item) => {
        fiveVitoFavoriteList = fiveVitoFavoriteList.filter((entry) => entry.uId !== item.uId);
    });
    global.rpc.register('__client_5vito_getStreetName', (pos) => {
        try {
            const x = Number(pos[0]) || 0;
            const y = Number(pos[1]) || 0;
            const z = Number(pos[2]) || 0;
            const street = mp.game.pathfind.getStreetNameAtCoord(x, y, z, 0, 0);
            return mp.game.ui.getStreetNameFromHashKey(street.streetName) || '';
        } catch (e) {
            return '';
        }
    });

    global.rpc.on('__client_5vito_startTestDrive', (vehData) => {
        try {
            if (!vehData || !vehData.model) return;
            const veh = mp.vehicles.new(mp.game.joaat(vehData.model), mp.players.local.position);
            const speedTimer = setInterval(() => {
                if (mp.vehicles.exists(veh)) {
                    mp.gui.emmit(`(function(){try{if(window.mainHud&&mainHud.vehicleData)mainHud.vehicleData.speed=${Math.round(3.6 * veh.getSpeed())};}catch(e){}})();`);
                }
            }, 250);

            mp.gui.emmit(`(function(){try{if(window.mainHud&&mainHud.vehicleData){mainHud.vehicleData.enable=true;mainHud.vehicleData.speed=0;mainHud.vehicleData.fuel=0;mainHud.vehicleData.engine=true;mainHud.vehicleData.lock=false;mainHud.vehicleData.indicatorLeft=false;mainHud.vehicleData.indicatorRight=false;}}catch(e){}})();`);

            let renderTicks = 0;
            let maxSpeed = -1;
            let engineBoost = 1;

            const onRender = () => {
                if (!mp.vehicles.exists(veh) || (++renderTicks > 2000 && mp.players.local.vehicle !== veh)) {
                    mp.events.remove('render', onRender);
                    clearInterval(speedTimer);
                    if (mp.vehicles.exists(veh)) veh.destroy();
                    mp.gui.emmit(`(function(){try{if(window.mainHud&&mainHud.vehicleData)mainHud.vehicleData.enable=false;}catch(e){}})();`);
                    mp.events.callRemote('server_5vito_endVehTestDrive');
                    return;
                }
                if (maxSpeed !== -1) veh.setMaxSpeed(maxSpeed);
            };

            setTimeout(() => {
                if (!mp.vehicles.exists(veh) || !veh.handle) return;
                const a = vehData;
                veh.setCustomPrimaryColour(a.color[0][0], a.color[0][1], a.color[0][2]);
                veh.setCustomSecondaryColour(a.color[1][0], a.color[1][1], a.color[1][2]);
                veh.setModColor1(a.colorType[0], 0, 0);
                veh.setModColor2(a.colorType[1], 0);
                veh.setExtraColours(a.pColor, a.wColor);
                if (a.neon && a.neon[0] !== -1) {
                    veh.setNeonLightsColour(a.neon[0], a.neon[1], a.neon[2]);
                    veh.setNeonLightEnabled(0, true);
                    veh.setNeonLightEnabled(1, true);
                    veh.setNeonLightEnabled(2, true);
                    veh.setNeonLightEnabled(3, true);
                }
                (a.mods || []).forEach((mod) => {
                    if (mod[0] === 55) veh.setWindowTint(mod[1] + 1);
                    else if (mod[0] === 22) {
                        veh.setLights(2);
                        if (mod[1] < 0) {
                            veh.toggleMod(22, false);
                            mp.game.invoke('0xE41033B25D003A07', veh.handle, 255);
                        } else {
                            veh.toggleMod(22, true);
                            mp.game.invoke('0xE41033B25D003A07', veh.handle, mod[1]);
                        }
                    } else if (mod[0] === 11) {
                        if (mod[1] === 0) engineBoost = 2;
                        else if (mod[1] === 1) engineBoost = 5;
                        else if (mod[1] === 2) engineBoost = 10;
                        else if (mod[1] === 3) engineBoost = 15;
                        veh.setMod(mod[0], mod[1]);
                    } else {
                        veh.setMod(mod[0], mod[1]);
                    }
                });

                mp.players.local.taskEnterVehicle(veh.handle, 1000, -1, 2, 16, 0);
                if (typeof global.getVehicleSpeedDataByModel === 'function') {
                    const speedData = global.getVehicleSpeedDataByModel(veh.getModel());
                    if (speedData && speedData.maxSpeed) maxSpeed = speedData.maxSpeed + engineBoost - 1;
                    if (speedData && speedData.enginePowerMultiplier) engineBoost += speedData.enginePowerMultiplier;
                }
                veh.setEnginePowerMultiplier(engineBoost);
                mp.events.add('render', onRender);
            }, 100);
        } catch (e) {
            mp.events.callRemote('client_trycatch', 'lifehud/rpBrowser', '__client_5vito_startTestDrive', e.toString());
        }
    });
}

registerRpBrowserSiteHandlers();

global.openRpBrowser = openRpBrowser;
global.closeRpBrowser = closeRpBrowser;
global.execRpBrowser = execRpBrowser;

// Donate must be a top-level CEF page. RAGE iframe→https://life5rp.ru paints blank
// (only RPBrowser chrome #e8e9ea shows). Same pattern as soundapi / adminCinema.
let donatePaymentBrowser = null;
let donatePaymentMenuOpened = false;

function closeDonatePaymentBrowser() {
    const had = !!(donatePaymentBrowser && mp.browsers.exists(donatePaymentBrowser));
    if (donatePaymentBrowser && mp.browsers.exists(donatePaymentBrowser)) {
        try {
            donatePaymentBrowser.active = false;
            donatePaymentBrowser.destroy();
        } catch (e) {}
    }
    donatePaymentBrowser = null;
    if (!had && !donatePaymentMenuOpened) return;
    if (donatePaymentMenuOpened) {
        donatePaymentMenuOpened = false;
        try { global.menuClose(); } catch (e) {}
    }
    mp.gui.cursor.show(false, false);
    mp.gui.cursor.visible = false;
    try { mp.events.call('showHUD', true); } catch (e) {}
    if (typeof global.lifeHudRestoreGameHud === 'function') {
        try { global.lifeHudRestoreGameHud(); } catch (e) {}
    }
}

/** Clipboard fallback when Cloudflare challenge loops in RAGE CEF. */
function copyDonatePaymentUrlFallback(raw) {
    try {
        const js = `(function(){try{var t=${JSON.stringify(raw)};var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.focus();a.select();a.setSelectionRange(0,t.length);document.execCommand('copy');document.body.removeChild(a);}catch(e){}})();`;
        if (typeof mp.gui.emmit === 'function') mp.gui.emmit(js);
    } catch (e) {}
    try {
        mp.events.call(
            'notify',
            2,
            9,
            'Ссылка на оплату скопирована. Если Cloudflare зациклился — вставь в браузер (Ctrl+V).',
            9000
        );
    } catch (e) {}
}

/** F10 donate → dedicated CEF (not RPBrowser iframe), login+amount already in URL. */
global.openDonatePaymentUrl = function openDonatePaymentUrl(url) {
    const raw = String(url || '').trim();
    if (!/^https?:\/\//i.test(raw)) return false;

    try {
        if (global.isGameBrowserOpen) closeRpBrowser();
    } catch (e) {}

    closeDonatePaymentBrowser();

    /* Close F10 without menuClose — then menuOpen for payment CEF (avoids blank https load race). */
    try {
        if (typeof global.closePlayerMenuForCasino === 'function' && global.isPlayerMenuOpen) {
            global.closePlayerMenuForCasino();
        } else if (global.isPlayerMenuOpen && global.binderFunctions && typeof global.binderFunctions.c_playermenu === 'function') {
            global.binderFunctions.c_playermenu();
        }
    } catch (e) {}

    try {
        if (!global.menuOpened) global.menuOpen();
        donatePaymentMenuOpened = true;
        donatePaymentBrowser = mp.browsers.new(raw);
        donatePaymentBrowser.active = true;
        if (typeof donatePaymentBrowser.mouseInputEnabled !== 'undefined') {
            donatePaymentBrowser.mouseInputEnabled = true;
        }
        if (typeof donatePaymentBrowser.inputEnabled !== 'undefined') {
            donatePaymentBrowser.inputEnabled = true;
        }
        if (typeof global.ensureCefMouseInput === 'function') global.ensureCefMouseInput();
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;
        try { mp.events.call('showHUD', false); } catch (e2) {}
    } catch (e) {
        closeDonatePaymentBrowser();
        copyDonatePaymentUrlFallback(raw);
        if (typeof global.lifeHudRestoreGameHud === 'function') global.lifeHudRestoreGameHud();
        return false;
    }
    return true;
};

global.closeDonatePaymentBrowser = closeDonatePaymentBrowser;
global.isDonatePaymentOpen = function isDonatePaymentOpen() {
    return !!(donatePaymentBrowser && mp.browsers.exists(donatePaymentBrowser));
};

mp.events.add('browserDomReady', (browser) => {
    if (browser !== donatePaymentBrowser) return;
    try {
        if (donatePaymentBrowser && mp.browsers.exists(donatePaymentBrowser)) {
            donatePaymentBrowser.active = true;
            if (typeof donatePaymentBrowser.mouseInputEnabled !== 'undefined') {
                donatePaymentBrowser.mouseInputEnabled = true;
            }
            mp.gui.cursor.show(true, true);
            mp.gui.cursor.visible = true;
        }
    } catch (e) {}
});

gm.events.add('render', () => {
    if (!donatePaymentBrowser || !mp.browsers.exists(donatePaymentBrowser)) return;
    try {
        if (!donatePaymentBrowser.active) donatePaymentBrowser.active = true;
    } catch (e) {}
});

mp.keys.bind(global.Keys.VK_ESCAPE, false, () => {
    if (donatePaymentBrowser && mp.browsers.exists(donatePaymentBrowser)) {
        closeDonatePaymentBrowser();
    }
});

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('client_rpBrowser_open', () => {
        openRpBrowser();
        return true;
    });

    global.rpc.register('client_rpBrowser_getPlayerData', () => {
        const fractionId = Number(global.fractionId) || 0;
        let playerFactionType = -1;
        if (fractionId === 7 || fractionId === 9 || fractionId === 18) playerFactionType = 7;
        else if (fractionId >= 1 && fractionId <= 5) playerFactionType = 1;
        else if (fractionId > 0) playerFactionType = 6;
        return {
            playerFaction: fractionId,
            playerFactionType,
        };
    });
}

mp.events.add('client.lifehud.rpBrowser.ready', () => {
    rpBrowserReady = true;
    if (!global.isGameBrowserOpen) return;
    if (rpBrowserBrowser && mp.browsers.exists(rpBrowserBrowser)) {
        ensureRpBrowserInput(rpBrowserBrowser);
        openRpBrowserUi();
        flushRpBrowserPendingSite();
    }
});

mp.events.add('browserDomReady', (browser) => {
    if (browser !== rpBrowserBrowser) return;
    rpBrowserReady = true;
    ensureRpBrowserInput(browser);
    if (global.isGameBrowserOpen) {
        openRpBrowserUi();
        flushRpBrowserPendingSite();
    }
});

mp.events.add('client.rpBrowser.close', () => {
    closeRpBrowser();
});

// Открытие браузера из телефона — только через smartphoneBridge.js (client_smartphone_openBrowser)

mp.events.add('__client_menu_browserOpenSite', (site) => {
    const siteName = String(site || '');
    if (!global.isGameBrowserOpen && siteName.indexOf('diamond-casino') === 0) {
        return;
    }
    if (global.isGameBrowserOpen) {
        openRpBrowserSite(siteName);
        return;
    }
    rpBrowserPendingSite = siteName;
    openRpBrowser();
});

gm.events.add('__client_menu_browserOpenSite', (site) => {
    const siteName = String(site || '');
    if (!global.isGameBrowserOpen && siteName.indexOf('diamond-casino') === 0) {
        return;
    }
    mp.events.call('__client_menu_browserOpenSite', site);
});

mp.keys.bind(0x1b, false, () => {
    if (global.isGameBrowserOpen) closeRpBrowser();
});
