/*const colorHudIds = [
    9,
    18,
    143,
    144,
    145,
]

gm.events.add('playerReady', () => {
    colorHudIds.forEach((id) => {
        Natives.ReplaceHudColourWithRgba (id, 43, 182, 168, 255);
    })
});*/

let isMerger = false;
global.authBrowser = null;
let authServerId = 1;
let authServerName = "";
let authSelectCharCameraSet = false;
let authNewCharData = null;
let authLastServerData = null;
global.authConnectToken = null;
global.authSlotsPending = false;

const AUTH_FRACTION_NAMES = {
    1: 'Families',
    2: 'Ballas',
    3: 'Vagos',
    4: 'Marabunta',
    5: 'Bloods',
    6: 'Goverment',
    7: 'LSPD',
    8: 'EMS',
    9: 'FIB',
    10: 'Итальянская Мафия',
    11: 'Русская Мафия',
    12: 'Японская Мафия',
    13: 'Армянская Мафия',
    14: 'LS Army',
    15: 'Weazel News',
    16: 'Мексиканская Мафия',
    17: 'Sheriff',
    18: 'SASPA',
    19: 'MPRI International',
};

const getAuthFractionName = (fractionId, organizationName = '') => {
    const id = parseInt(fractionId, 10);
    if (id > 0 && AUTH_FRACTION_NAMES[id]) return AUTH_FRACTION_NAMES[id];
    return String(organizationName || 'Нет');
};

const getAuthCharEntry = (chars, uuid) => {
    if (!chars || uuid == null) return null;
    const slotUuid = parseInt(uuid, 10);
    if (!slotUuid || slotUuid <= 0) return null;
    return chars[slotUuid] || chars[String(slotUuid)] || null;
};

const AUTH_CHAR_PREVIEW_POS = [-1702.35, -1090.2, 13.15];
const AUTH_CHAR_PREVIEW_HEADING = 49;
const AUTH_CHAR_CAM_POS = [-1705.48, -1087.88, 14];
const AUTH_CHAR_CAM_ROT = [0, 0, 0];
const AUTH_CHAR_CAM_FOV = 60;

const focusStreamingAt = (x, y, z) => {
    mp.game.streaming.requestCollisionAtCoord(x, y, z);
    mp.game.streaming.setFocusArea(x, y, z, 0, 0, 0);
};

let authLockVisualApplied = false;
let authLoginCamReady = false;

global.enforceAuthSessionLock = () => {
    if (global.loggedin || global.inCharCreator) {
        authLockVisualApplied = false;
        return;
    }
    try {
        const lp = global.localplayer;
        lp.freezePosition(true);
        if (!authLockVisualApplied) {
            lp.setVisible(false, false);
            global.setEntityAlpha(lp, 0);
            authLockVisualApplied = true;
        }
    } catch (e) {}
};

global.beginAuthSession = () => {
    try {
        const loginX = 809.11414;
        const loginY = -19.974813;
        const loginZ = 97.08313;
        focusStreamingAt(loginX, loginY, loginZ);
        global.localplayer.setCoordsNoOffset(loginX, loginY, loginZ, false, false, false);
    } catch (e) {}
    global.enforceAuthSessionLock();
};

/* ponytail: index.js sets freezePosition(false) at load — re-lock every frame until logged in */
gm.events.add(global.renderName['500ms'], () => {
    if (!global.loggedin && !global.inCharCreator) global.enforceAuthSessionLock();
});

global.resetAuthCameras = () => {
    try {
        mp.events.call('e-dev.intro.stop');
        ['authentication', 'authCharSelect', 'char', 'charCreatorStatic', 'createCharacter'].forEach((name) => {
            if (global.cameraManager.hasCamera(name))
                global.cameraManager.deleteCamera(name, false, 0);
        });
        global.cameraManager.stopCamera(false, 0);
        mp.game.cam.renderScriptCams(false, false, 0, false, false);
        mp.game.streaming.clearFocus();
        if (global.authCharSelectCam && mp.cameras.exists(global.authCharSelectCam)) {
            try { global.authCharSelectCam.setActive(false); } catch (e) {}
            try { global.authCharSelectCam.destroy(); } catch (e) {}
        }
        global.authCharSelectCam = null;
        if (global.authFallbackCam && mp.cameras.exists(global.authFallbackCam)) {
            try { global.authFallbackCam.setActive(false); } catch (e) {}
            try { global.authFallbackCam.destroy(); } catch (e) {}
        }
        global.authFallbackCam = null;
        if (global.cameraInfo) {
            global.cameraInfo.toggled = false;
            global.cameraInfo.activeMovementCamera = false;
            global.cameraInfo.init = false;
        }
        authSelectCharCameraSet = false;
        authLoginCamReady = false;
        authLockVisualApplied = false;
    } catch (e) {}
};

global.setupAuthCharSelectCamera = () => {
    try {
        if (authSelectCharCameraSet && global.authCharSelectCam && mp.cameras.exists(global.authCharSelectCam))
            return global.authCharSelectCam;

        mp.events.call('e-dev.intro.stop');

        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
            global.authBrowser.execute(`document.body.classList.remove('server-bg-' + vueApp.serverData.serverId); document.body.style.background = 'transparent';`);
        }

        focusStreamingAt(AUTH_CHAR_PREVIEW_POS[0], AUTH_CHAR_PREVIEW_POS[1], AUTH_CHAR_PREVIEW_POS[2]);
        global.localplayer.freezePosition(true);
        global.localplayer.setCoordsNoOffset(AUTH_CHAR_PREVIEW_POS[0], AUTH_CHAR_PREVIEW_POS[1], AUTH_CHAR_PREVIEW_POS[2], false, false, false);
        global.localplayer.setHeading(AUTH_CHAR_PREVIEW_HEADING);
        global.setEntityAlpha(global.localplayer, 0);
        global.localplayer.setVisible(false, false);

        if (global.cameraManager.hasCamera('authentication'))
            global.cameraManager.deleteCamera('authentication', false, 0);
        if (global.cameraManager.hasCamera('authCharSelect'))
            global.cameraManager.deleteCamera('authCharSelect', false, 0);
        if (global.cameraManager.hasCamera('char'))
            global.cameraManager.deleteCamera('char', false, 0);

        if (global.authCharSelectCam && mp.cameras.exists(global.authCharSelectCam)) {
            try { global.authCharSelectCam.destroy(); } catch (e) {}
        }
        if (global.authFallbackCam && mp.cameras.exists(global.authFallbackCam)) {
            try { global.authFallbackCam.destroy(); } catch (e) {}
        }

        if (global.cameraInfo) {
            global.cameraInfo.activeMovementCamera = false;
            global.cameraInfo.init = false;
            global.cameraInfo.toggled = false;
        }

        global.authCharSelectCam = mp.cameras.new('default',
            new mp.Vector3(AUTH_CHAR_CAM_POS[0], AUTH_CHAR_CAM_POS[1], AUTH_CHAR_CAM_POS[2]),
            new mp.Vector3(AUTH_CHAR_CAM_ROT[0], AUTH_CHAR_CAM_ROT[1], AUTH_CHAR_CAM_ROT[2]),
            AUTH_CHAR_CAM_FOV
        );
        global.authCharSelectCam.pointAtCoord(AUTH_CHAR_PREVIEW_POS[0], AUTH_CHAR_PREVIEW_POS[1], AUTH_CHAR_PREVIEW_POS[2]);
        global.authCharSelectCam.setActive(true);
        mp.game.cam.renderScriptCams(true, false, 0, false, false);
        authSelectCharCameraSet = true;
        return global.authCharSelectCam;
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/auth", "setupAuthCharSelectCamera", e.toString());
        return null;
    }
};

global.focusAuthCharSelectOnSlot = () => {
    global.setupAuthCharSelectCamera();
};

global.transitionToAuthCharSelectCamera = () => {
    try {
        global.setupAuthCharSelectCamera();
        setTimeout(() => {
            try {
                if (!global.loggedin && authSelectCharCameraSet)
                    global.FadeScreen(false, 500);
            } catch (e) {}
        }, 500);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/auth", "transitionToAuthCharSelectCamera", e.toString());
    }
};

global.cleanupAuthCharSelectVisuals = () => {
    if (typeof global.hideAllAuthPreviewPeds === 'function')
        global.hideAllAuthPreviewPeds();
    try {
        authSelectCharCameraSet = false;
        global.setEntityAlpha(global.localplayer, 0);
        global.localplayer.setVisible(false, false);
    } catch (e) {}
};

global.teardownAuthSession = (resetCameras = true) => {
    global.cleanupAuthCharSelectVisuals();
    if (resetCameras)
        global.resetAuthCameras();
};

global.rpc.register("rpc.isMerger", () => isMerger);

const resetAuthClientState = (destroyBrowser = true) => {
    global.loggedin = false;
    global.authConnectToken = null;
    global.authSlotsPending = false;
    authSelectCharCameraSet = false;
    authLastServerData = null;
    global.authCharsCache = null;
    if (typeof global.hideAllAuthPreviewPeds === 'function')
        global.hideAllAuthPreviewPeds();
    if (destroyBrowser && global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.destroy();
        global.authBrowser = null;
    }
};

const AUTH_BROWSER_URL = "package://auth/index.html";

const ensureAuthBrowser = (forceNew = false) => {
    if (forceNew && global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.destroy();
        global.authBrowser = null;
    }
    if (!global.authBrowser || !mp.browsers.exists(global.authBrowser)) {
        global.authBrowser = mp.browsers.new(AUTH_BROWSER_URL);
        global.authBrowser.active = true;
        if (typeof global.authBrowser.inputEnabled !== 'undefined')
            global.authBrowser.inputEnabled = true;
        if (typeof global.authBrowser.mouseInputEnabled !== 'undefined')
            global.authBrowser.mouseInputEnabled = true;
        if (global.mainBrowser && mp.browsers.exists(global.mainBrowser)) {
            global.mainBrowser.active = false;
            if (typeof global.mainBrowser.mouseInputEnabled !== 'undefined')
                global.mainBrowser.mouseInputEnabled = false;
        }
        mp.gui.cursor.show(true, true);
    }
    return global.authBrowser;
};

let authVueLoadGen = 0;

// CEF may not have vueApp yet right after mp.browsers.new — retry until load sticks.
const pushAuthVueLoad = (data, attempt = 0, gen = authVueLoadGen) => {
    const browser = global.authBrowser;
    if (!browser || !mp.browsers.exists(browser) || !data) return;
    if (gen !== authVueLoadGen) return;
    const payload = JSON.stringify(data);
    browser.execute(`(function(){try{if(typeof vueApp!=='undefined'&&vueApp&&typeof vueApp.load==='function'){vueApp.load(${payload});mp.trigger('client_auth_vue_loaded');}}catch(e){}})();`);
    if (attempt < 8) {
        setTimeout(() => pushAuthVueLoad(data, attempt + 1, gen), 250);
    }
};

gm.events.add('client_auth_vue_loaded', () => {
    authVueLoadGen++; // cancel pending retries
});

gm.events.add('client_auth_cef_ready', () => {
    if (authLastServerData)
        pushAuthVueLoad(authLastServerData);
});

gm.events.add('client.init', function (serverId, serverName, donatMultiplier, donateDoubleConvert, merger) {

    resetAuthClientState(true);
    isMerger = merger;

    mp.events.call("setTraffic", 0);
    mp.events.call("cleartraffic");

    authServerId = parseInt(serverId) || 1;
    authServerName = serverName || "";
    global.authServerName = authServerName;
    global.donatMultiplier = Math.max(1, Number(donatMultiplier) || 1);
    authSelectCharCameraSet = false;

    mp.game.gxt.set('PM_PAUSE_HDR', `UzbekRP`);
    mp.gui.emmit(`window.setServerName (${JSON.stringify(String(serverName || ''))})`);
    mp.gui.emmit(`window.serverStore.serverId (${parseInt(serverId)})`);
    mp.gui.emmit(`window.serverStore.serverDonatMultiplier (${donatMultiplier})`);
    mp.gui.emmit(`window.serverStore.serverDonateDoubleConvert (${donateDoubleConvert})`);
    global.donateConvertRate = 100;
    if (typeof global.menuOpen === 'function') global.menuOpen();

    // Открываем авторизацию через Svelte CEF (main_browser уже создан в cef.js)
    mp.gui.emmit(`window.router.close()`);
    mp.gui.emmit(`window.hudStore.isHudVisible (false)`);
    mp.events.call('showHUD', false);

    if (typeof global.beginAuthSession === 'function') global.beginAuthSession();

    // If server never sends client.auth (DB wipe / connect exception), still show login
    setTimeout(() => {
        try {
            if (global.loggedin) return;
            if (global.authBrowser && mp.browsers.exists(global.authBrowser)) return;
            if (global.authConnectToken) return;
            mp.events.call('client.auth', -1, '');
        } catch (e) {}
    }, 3500);
});

gm.events.add('client.closeAll', () => {
    global.FadeScreen (false, 500);
	mp.gui.emmit(`window.router.close()`);
});

let cameraIndex = 0;

global.setStartCam = async () => {
    try
    {
        if (authLoginCamReady && global.cameraManager && global.cameraManager.hasCamera('authentication')) {
            const loginX = 809.11414;
            const loginY = -19.974813;
            const loginZ = 97.08313;
            focusStreamingAt(loginX, loginY, loginZ);
            global.enforceAuthSessionLock();
            try { mp.game.cam.renderScriptCams(true, false, 0, false, false); } catch (e) {}
            return;
        }
        if (typeof global.resetAuthCameras === 'function')
            global.resetAuthCameras();
        cameraIndex = 0;
        const loginX = 809.11414;
        const loginY = -19.974813;
        const loginZ = 97.08313;
        focusStreamingAt(loginX, loginY, loginZ);
        let camera = null;
        try {
            camera = global.cameraManager.createCamera("authentication", new mp.Vector3(loginX, loginY, loginZ), new mp.Vector3(0, 0, -97.68315), 70);
        } catch (e) {}
        cameraIndex = 1
        global.localplayer.setCoordsNoOffset(loginX, loginY, loginZ, false, false, false);
        cameraIndex = 2;
        global.localplayer.freezePosition(true);
        cameraIndex = 3;
        global.setEntityAlpha(global.localplayer, 0);
        global.localplayer.setVisible(false, false);
        cameraIndex = 4;
        if (global.cameraInfo) {
            global.cameraInfo.activeMovementCamera = false;
            global.cameraInfo.init = false;
            global.cameraInfo.toggled = false;
        }
        if (camera) {
            global.cameraManager.setActiveCamera(camera, true);
            mp.game.cam.renderScriptCams(true, false, 0, false, false);
        } else {
            if (global.authFallbackCam && mp.cameras.exists(global.authFallbackCam)) {
                try { global.authFallbackCam.destroy(); } catch (e) {}
            }
            global.authFallbackCam = mp.cameras.new('default', new mp.Vector3(loginX, loginY, loginZ), new mp.Vector3(0, 0, -97.68315), 70);
            global.authFallbackCam.setActive(true);
            mp.game.cam.renderScriptCams(true, false, 0, false, false);
        }
        cameraIndex = 5;
        authLoginCamReady = true;
    }
    catch (e)
    {
        mp.events.callRemote("client_trycatch", "player/auth", "setStartCam - " + cameraIndex, e.toString());
        global.FadeScreen (false, 2500);
    }
}

setTimeout(() => {
    try {
        global.localplayer.freezePosition(true);
        global.localplayer.setVisible(false, false);
        global.setEntityAlpha(global.localplayer, 0);
    } catch (e) {}
    gm.discord(translateText("Восхищается окном логина"));
}, 150)

/* gm.events.add('client.auth', async (login) => {
    global.load = mp.browsers.new('package://disclaimer/index.htm');
    setTimeout(function () {
        global.load.destroy();
        mp.gui.emmit(`window.listernEvent ('queueText', false);`);
        mp.gui.emmit(`window.accountStore.accountLogin('${login}')`);
    }, 10000);
}); */

gm.events.add('client.auth', async (...args) => {
    resetAuthClientState(false);
    global.loggedin = false;
    const login = args[0];
    const authToken = args[1];
    global.authConnectToken = String(authToken || '');
    mp.gui.emmit(`window.listernEvent ('queueText', false);`);
    mp.gui.emmit(`window.accountStore.accountLogin('${login}')`);
    mp.gui.emmit(`window.accountStore.accountIsSession(false)`);
    mp.gui.emmit(`window.router.close()`);
    mp.gui.emmit(`window.hudStore.isHudVisible (false)`);
    mp.events.call('showHUD', false);
    if (typeof global.beginAuthSession === 'function') global.beginAuthSession();
    if (typeof global.menuOpen === 'function') global.menuOpen();

    mp.gui.emmit(`window.accountStore.authConnectToken('${String(global.authConnectToken).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')`);
    authVueLoadGen++;
    authLastServerData = {
        login: String(login || ''),
        authConnectToken: global.authConnectToken,
        enableServerPass: false,
        customLogo: '',
        serverId: authServerId,
        serverName: authServerName,
    };

    ensureAuthBrowser(false);
    pushAuthVueLoad(authLastServerData, 0, authVueLoadGen);

    if (typeof global.setStartCam === 'function')
        global.setStartCam();
});

global.pushAuthCharsToAuthBrowser = (dataStr) => {
    try {
        global.FadeScreen(true, 0);
        if (typeof global.transitionToAuthCharSelectCamera === 'function')
            global.transitionToAuthCharSelectCamera();
        if (typeof global.hideAllAuthPreviewPeds === 'function')
            global.hideAllAuthPreviewPeds();
    } catch (e) {}
    if (!global.authBrowser || !mp.browsers.exists(global.authBrowser)) {
        global.authBrowser = mp.browsers.new(AUTH_BROWSER_URL);
        mp.gui.cursor.show(true, true);
        if (authLastServerData) {
            global.authBrowser.execute(`vueApp.load(${JSON.stringify(authLastServerData)})`);
        }
    }
    try {
        const accountData = JSON.parse(dataStr);
        // Кэшируем данные персонажей для системы выбора спавна
        if (accountData && accountData.chars) {
            global.authCharsCache = accountData.chars;
        }
        const charList = [];
        if (accountData.charsSlot && accountData.chars) {
            accountData.charsSlot.forEach((slot, index) => {
                const slotUuid = parseInt(slot, 10);
                if (!slotUuid || slotUuid <= 0) return;
                const charEntry = getAuthCharEntry(accountData.chars, slotUuid);
                if (!charEntry) return;
                const c = charEntry.Data || charEntry.data;
                if (!c) return;
                const isBan = charEntry.Type === 'ban';
                const banInfo = charEntry.ban || {};
                charList.push({
                    id: String(c.UUID || slotUuid),
                    slotIndex: index,
                    name: ((c.FirstName || '') + ' ' + (c.LastName || '')).trim(),
                    level: typeof c.LVL === 'number' ? c.LVL : (parseInt(c.LVL, 10) || 0),
                    cash: c.Money || 0,
                    bank: c.BankMoney || 0,
                    faction: String(c.FractionName || getAuthFractionName(c.FractionID, c.OrganizationName)),
                    fractionId: parseInt(c.FractionID, 10) || 0,
                    isBan,
                    banDateTime: banInfo.Time || '',
                    unBanDateTime: banInfo.Until || '',
                    banAdminNick: banInfo.Admin || '',
                    banReason: banInfo.Reason || ''
                });
            });
        }
        const mainLogin = accountData.Login || '';
        const mainDonate = accountData.Redbucks || 0;
        const charsSlotArr = Array.isArray(accountData.charsSlot) ? accountData.charsSlot.slice(0, 3) : [];
        while (charsSlotArr.length < 3) charsSlotArr.push(-1);
        for (let i = 0; i < 3; i++) if (charsSlotArr[i] === -2) charsSlotArr[i] = -1;
        const charsSlotStr = JSON.stringify(charsSlotArr);
        const freeCharacterSlots = charsSlotArr
            .map((value, index) => value === -1 ? index : -1)
            .filter(index => index !== -1);
        global.authBrowser.execute(`vueApp.characterList = ${JSON.stringify(charList)}; vueApp.mainLogin = '${mainLogin}'; vueApp.mainDonate = ${mainDonate}; vueApp.charsSlot = ${charsSlotStr}; vueApp.freeCharacterSlots = ${JSON.stringify(freeCharacterSlots)}; vueApp.authStep = 1; vueApp.authBlock = false; vueApp.selectBlock = false; vueApp.selectedCharacter = null; vueApp.loaded = true; document.body.classList.remove('server-bg-' + vueApp.serverData.serverId); document.body.style.background = 'transparent';`);
        global.authSlotsPending = false;
        mp.events.call('client_playerAuth_startSelectCharatcer');
        mp.gui.emmit(`window.router.close()`);
        mp.gui.emmit(`window.hudStore.isHudVisible (false)`);
        mp.events.call('showHUD', false);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/auth", "pushAuthCharsToAuthBrowser", e.toString());
    }
};

// События от global.authBrowser (дамп)
const resetVueAuthSigninError = (message) => {
    global.authSlotsPending = false;
    try { global.FadeScreen(false, 0); } catch (e) {}
    const safeMsg = String(message || 'Ошибка входа').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.execute(`try{vueApp.authBlock=false;vueApp.formAuth.error='${safeMsg}';}catch(e){}`);
    }
};

gm.events.add('client_auth_signin_fail', (message) => {
    resetVueAuthSigninError(message);
});

gm.events.add('client_auth_signin', (username, password, authToken, serverPass) => {
    if (global.loggedin) return;
    password = String(password || '').trim();
    if (password.length < 3) return;
    const token = String(authToken || global.authConnectToken || '');
    if (!token || token !== global.authConnectToken) {
        resetVueAuthSigninError('Сессия устарела. Переподключитесь к серверу (F1).');
        return;
    }
    mp.events.call('client:OnSignInv2', username, password, token, String(serverPass || '').trim());
});

gm.events.add('client_auth_signup', (username, email, pass1, pass2, serverPass) => {
    if (!global.authBrowser || !mp.browsers.exists(global.authBrowser)) return;
    mp.events.call('client:OnSignUpv2', username, email, "", pass1, pass2, String(serverPass || '').trim());
});

// ─── SpawnSelect (handled in auth/index.html authStep=2) ─────────────────────

gm.events.add('client_auth_selectchar', (uuid, spawnid) => {
    if (typeof global.cleanupAuthCharSelectVisuals === 'function')
        global.cleanupAuthCharSelectVisuals();
    mp.events.call('client:OnSelectCharacterv2', parseInt(uuid), parseInt(spawnid));
});

gm.events.add('client_auth_createchar', (slot, firstName, lastName) => {
    firstName = String(firstName || '').trim();
    lastName = String(lastName || '').trim();

    if (global.checkName(firstName) || !global.checkName2(firstName) || firstName.length > 25 || firstName.length < 3) {
        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
            global.authBrowser.execute(`vueApp.onCreateError('${translateText("Правильный формат имени: 3-25 символов и первая буква имени заглавная").replace(/'/g, "\\'")}')`);
        }
        return;
    }

    if (global.checkName(lastName) || !global.checkName2(lastName) || lastName.length > 25 || lastName.length < 3) {
        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
            global.authBrowser.execute(`vueApp.onCreateError('${translateText("Правильный формат фамилии: 3-25 символов и первая буква фамилии заглавная").replace(/'/g, "\\'")}')`);
        }
        return;
    }

    // Плавное затемнение экрана, затем открываем редактор внешности
    try { mp.game.cam.doScreenFadeOut(400); } catch (e) {}
    setTimeout(() => {
        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
            global.authBrowser.destroy();
            global.authBrowser = null;
        }
        mp.gui.cursor.show(false, false);
        global.authNewCharData = { slot: parseInt(slot), firstName, lastName };
        const data = JSON.stringify({
            slot: parseInt(slot),
            firstName: firstName,
            lastName: lastName,
            defaultSex: true,
            defalutData: {},
            defaultHair: [-1, -1, -1],
            changeSex: true,
            changeParents: true,
            changeFace: true,
            changeHair: true,
            changeSkin: true,
            changeClothes: true,
        });
        gm.events.call('client_character_startEdit', data);
    }, 450);
});

gm.events.add('client_auth_deletechar', (slot, pass) => {
    mp.events.call('client.char.delete', parseInt(slot), String(pass || ''));
});

gm.events.add('client_playerAuth_showPlayer', function (slotIndex) {
    try {
        const index = slotIndex !== undefined && slotIndex !== null ? parseInt(slotIndex) : NaN;
        if (!isNaN(index) && index >= 0) {
            if (typeof global.showAuthPreviewPed === 'function')
                global.showAuthPreviewPed(index);
            else
                mp.events.call('client.characters.customization.updateIndex', index);
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/auth", "client_playerAuth_showPlayer", e.toString());
    }
});

gm.events.add('client_playerAuth_hidePlayer', function () {
    try {
        global.setEntityAlpha(global.localplayer, 0);
        if (typeof global.hideAllAuthPreviewPeds === 'function')
            global.hideAllAuthPreviewPeds();
    } catch (e) {}
});

gm.events.add('client_playerAuth_startSelectCharatcer', function () {
    if (!authSelectCharCameraSet && typeof global.setupAuthCharSelectCamera === 'function')
        global.setupAuthCharSelectCamera();
});

gm.events.add('client_auth_destroy', () => {
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.destroy();
        global.authBrowser = null;
    }
    mp.gui.cursor.show(false, false);
});



var lastButAuth = 0;
var lastButSlots = 0;

// events from cef
gm.events.add('client:OnSignInv2', function (username, password, authToken, serverPass) {
    try
    {
        if (new Date().getTime() - lastButAuth < 500) {
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        const token = String(authToken || global.authConnectToken || '');
        if (!token || token !== global.authConnectToken) return;
        lastButAuth = new Date().getTime();
        global.FadeScreen(true, 0);
        global.authSlotsPending = true;
        mp.events.callRemote('signin', username, password, token, String(serverPass || '').trim());
    }
    catch (e) 
    {
        global.authSlotsPending = false;
        mp.events.callRemote("client_trycatch", "player/auth", "client:OnSignInv2", e.toString());
    }
});

gm.events.add('restorepass', function (state, authData) {
    try
    {
        if (new Date().getTime() - lastButAuth < 1000) {
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        lastButAuth = new Date().getTime();

        var nameorcode = authData;
        mp.events.callRemote('restorepass', state, nameorcode);
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "restorepass", e.toString());
    }
});

gm.events.add('restorepassstep', function (state) {
	mp.gui.emmit(`window.events.callEvent("cef.authentication.restoreStep", ${state})`);
});

gm.events.add('client:OnSignUpv2', function (username, email, promo, pass1, pass2, serverPass) {
    try
    {
        if (new Date().getTime() - lastButAuth < 500) {
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        lastButAuth = new Date().getTime();

        if (global.isInvalidLogin(username)) {
            mp.events.call('notify', 1, 9, translateText("Логин не соответствует формату или слишком длинный!"), 3000);
            return;
        }

        if (global.isInvalidEmail(email)) {
            mp.events.call('notify', 1, 9, translateText("Электронная почта не соответствует формату!"), 3000);
            return;
        }

        if(pass1 != pass2) {
            mp.events.call('notify', 1, 9, translateText("Пароли не совпадают!"), 3000);
            return;
        }
        
        if(pass1.length < 3) {
            mp.events.call('notify', 1, 9, translateText("Слишком короткий пароль!"), 3000);
            return;
        }

        global.authSlotsPending = true;
        mp.events.callRemote('signup', username, pass1, email, promo, String(serverPass || '').trim());
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "client:OnSignUpv2", e.toString());
    }
});

gm.events.add('client.registration.error', function (message) {
    mp.events.call('notify', 1, 9, message, 3000);
    mp.gui.emmit(`window.listernEvent ('isSendEmailMessage', false);`);
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.execute(`vueApp.authBlock = false; vueApp.formReg.error = '${message.replace(/'/g, "\\'")}';`);
    }
});

gm.events.add('client.registration.sendEmail', function () {
    mp.gui.emmit(`window.listernEvent ('isSendEmailMessage', true);`);
});

gm.events.add('client:OnSelectCharacterv2', function (...args) {
    try
    {
        const uuid = args[0];
        const spawnid = args[1];
        const fromSpawnMenu = !!(global.spawnMenuSkipReadyFade || (typeof global.spawnMenuActive === 'function' && global.spawnMenuActive()));
        if (!fromSpawnMenu && new Date().getTime() - lastButSlots < 500) {
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        lastButSlots = new Date().getTime();
        if (typeof global.cleanupAuthCharSelectVisuals === 'function')
            global.cleanupAuthCharSelectVisuals();
        if (typeof global.hideAuthBrowserForSpawn === 'function')
            global.hideAuthBrowserForSpawn();
        else if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
            global.authBrowser.destroy();
            global.authBrowser = null;
        }
        mp.gui.emmit(`window.router.close()`);
        mp.gui.emmit(`window.hudStore.isHudVisible (false)`);
        mp.events.call('showHUD', false);
        mp.gui.cursor.show(false, false);
        global.FadeScreen(true, 0);
        mp.events.call('client.charcreate.close', true);
        /* Stay frozen until server 'ready' — early unfreeze caused dummy-on-void-map */
        mp.events.callRemote('selectchar', uuid, spawnid);
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "client:OnSelectCharacterv2", e.toString());
    }
});

gm.events.add('client:OnCreateCharacterv2', function (slot, name, lastname) {
    try
    {
        if (global.checkName(name) || !global.checkName2(name) || name.length > 25 || name.length <= 2) {
            mp.events.call('notify', 1, 9, translateText("Правильный формат имени: 3-25 символов и первая буква имени заглавная"), 3000);
            return;
        }

        if (global.checkName(lastname) || !global.checkName2(lastname) || lastname.length > 25 || lastname.length <= 2) {
            mp.events.call('notify', 1, 9, translateText("Правильный формат фамилии: 3-25 символов и первая буква фамилии заглавная"), 3000);
            return;
        }

        if (new Date().getTime() - lastButSlots < 500) {
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        lastButSlots = new Date().getTime();

        mp.events.callRemote('newchar', slot, name, lastname);
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "client:OnCreateCharacterv2", e.toString());
    }
});

gm.events.add('buyNewSlot', function (slotId) {
    try
    {
        if (new Date().getTime() - lastButSlots < 500) {
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        lastButSlots = new Date().getTime();
        mp.events.callRemote('server.buySlots', Number (slotId));
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "buyNewSlot", e.toString());
    }
});

//***********************************Удаление */

gm.events.add('client.char.delete', function (slot, pass) {
    mp.events.callRemote('server.character.delete', slot, pass);
});

gm.events.add('client.character.canceldelete', function (slot) {
    mp.gui.emmit(`window.accountStore.deleteCharacter(${slot}, "-")`);
});

gm.events.add('client.character.delete', function (slot, data) {
    mp.gui.emmit(`window.accountStore.deleteCharacter(${slot}, ${JSON.stringify(data)})`);
});

gm.events.add('client.character.delete.success', function (slot) {
    mp.gui.emmit(`window.accountStore.deleteSuccessCharacter(${slot})`);
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.execute(`vueApp.onDeleteSuccess(${slot})`);
    }
    mp.events.call('notify', 1, 9, translateText("Персонаж успешно удален"), 3000);
});

gm.events.add('client.character.delete.error', function (msg) {
    mp.events.call('notifyClear', true);
    const safeMsg = String(msg || 'Ошибка удаления персонажа').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.execute(`vueApp.onDeleteError('${safeMsg}')`);
        mp.gui.cursor.show(true, true);
    } else {
        mp.events.call('notify', 1, 9, String(msg || 'Ошибка удаления персонажа'), 3000);
    }
});

gm.events.add('client.character.deleteSuccess', function (slot) {
    mp.gui.emmit(`window.accountStore.deleteSuccessCharacter(${slot})`);
});

gm.events.add('client.character.accountIsSession', function (isSession) {
    mp.gui.emmit(`window.accountStore.accountIsSession(${!!isSession})`);
});
//****************************************** */


gm.events.add('queue.text', (withkick, data) => {
    mp.gui.emmit(`window.listernEvent ('queueText', '${data}');`);
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.execute(`vueApp.limitError = true; vueApp.queue = '${data}';`);
    }
	if(withkick == true)
        mp.events.callRemote('kickclient');
});

gm.events.add('unlockSlot', function (slotId) {
    mp.gui.emmit(`window.accountStore.unlockSlots(${slotId})`);
});

let useModel = -1;

gm.events.add(global.renderName ["2.5ms"], () => {
    if (global.loggedin && useModel !== global.localplayer.model) {
        useModel = global.localplayer.model;
        global.localplayer.setConfigFlag (429, true);
    }
});

gm.events.add('ready', async (...args) => {
    const isSpawn = args.length === 0 || args[0] !== false;
    try
    {
        if (typeof global.teardownAuthSession === 'function')
            global.teardownAuthSession();
        else if (typeof global.resetAuthCameras === 'function')
            global.resetAuthCameras();
        if (global.cameraManager && global.cameraManager.hasCamera && global.cameraManager.hasCamera('authCharSelect'))
            global.cameraManager.deleteCamera('authCharSelect', false, 0);
        if (global.cameraManager && global.cameraManager.hasCamera && global.cameraManager.hasCamera('authentication'))
            global.cameraManager.deleteCamera('authentication', false, 0);
        if (global.authCharSelectCam && mp.cameras.exists(global.authCharSelectCam)) {
            try { global.authCharSelectCam.setActive(false); } catch (e) {}
            try { global.authCharSelectCam.destroy(); } catch (e) {}
        }
        global.authCharSelectCam = null;
        authSelectCharCameraSet = false;
        mp.game.cam.renderScriptCams(false, false, 0, false, false);
        mp.events.call('client.charcreate.close', true);
        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) { global.authBrowser.destroy(); global.authBrowser = null; }
        global.loggedin = true;
        global.menuClose();
        mp.gui.emmit(`window.hudStore.isHudVisible (false)`);
        mp.events.call('showHUD', false);
        mp.gui.emmit(`window.serverStore.serverPlayerId (${global.localplayer.remoteId})`);
        mp.gui.emmit(`window.serverStore.serverOnline (${mp.players.length})`);
        global.localplayer.freezePosition(false);
        global.localplayer.setInvincible(false);
        global.SetWalkStyle(global.localplayer, null);
        global.SetFacialClipset(global.localplayer, null);
        global.setPlayerToGround();
        global.setEntityAlpha(global.localplayer, 255);
        global.localplayer.setVisible(true, false);
        mp.game.streaming.clearFocus();
        mp.gui.emmit(`document.body.style.display = '';`);
        const fromSpawnMenuReady = !!global.spawnMenuSkipReadyFade;
        if (!fromSpawnMenuReady) {
            // HUD stays hidden until LifeHUD paints once, then cefBoot reveals + fades in.
            mp.events.call('showHUD', false);
            try { global.FadeScreen(true, 0); } catch (e) {}
        }
        if (typeof global.lifeHudForceBoot === 'function') {
            if (fromSpawnMenuReady || (typeof global.spawnMenuActive === 'function' && global.spawnMenuActive())) {
                setTimeout(() => {
                    try {
                        if (typeof global.lifeHudForceBoot === 'function') global.lifeHudForceBoot(0);
                    } catch (e) {}
                }, 1500);
            } else {
                global.lifeHudForceBoot(0);
            }
        }
        global.spawnMenuSkipReadyFade = false;
        mp.events.call('client.spawnMenu.afterReady');
        // Failsafe: spawn menu must clear black fade even if freeCamera dies mid-flight
        if (fromSpawnMenuReady) {
            setTimeout(() => {
                try {
                    if (mp.game.cam.isScreenFadedOut()) mp.game.cam.doScreenFadeIn(0);
                    global.FadeScreen(false, 0);
                    mp.events.call('showHUD', true);
                } catch (e) {}
            }, 9000);
        }
        setTimeout(() => {
            try {
                if (typeof global.resetAuthCameras === 'function')
                    global.resetAuthCameras();
                mp.game.streaming.clearFocus();
            } catch (e) {}
        }, 1200);
        global.setPlayerToGround();
        if (isSpawn) {
            mp.events.callRemote('IsCompensation');
        }
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "ready", e.toString());
    }
});

gm.events.add("initAwards", async (json) => {

    if (json) {
        json = JSON.parse(json);
        const award = {
            desc: json[0],
            type: json[1],
            itemId: json[2],
            data: json[3],
            image: json[4],
            time: json[5],
        }
        mp.gui.emmit(`window.listernEvent ('hud.award', true, '${JSON.stringify(award)}');`);

        await global.wait(1000 * 15);

        mp.gui.emmit(`window.listernEvent ('hud.award', false);`);

        await global.wait(500);
    }

    await global.wait(1000 * 30);

    // re-apply war HUD from server — do not wipe local cache with initWarZone(null)
    if (typeof global.restoreLifeHudWarNotifications === 'function')
        global.restoreLifeHudWarNotifications();
    else
        try { mp.events.callRemote("server.war.requestHudRestore"); } catch (e) {}
});

// events from cef
gm.events.add('client.merger.auntification', function (password, serverId) {
    try
    {
        if (new Date().getTime() - lastButAuth < 3000) {
            mp.gui.emmit(`window.events.callEvent("cef.merger.progress", -2)`);
            mp.events.call('notify', 4, 9, translateText("Слишком быстро"), 3000);
            return;
        }
        lastButAuth = new Date().getTime();
        mp.events.callRemote('server.merger.auntification', password, serverId)
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/auth", "client.merger.auntification", e.toString());
    }
});

gm.events.add('client.merger.progress', function (value) {
    if (value === 999) {
        global.FadeScreen (true, 0);
        mp.events.call('client.charcreate.close', true);
        mp.gui.emmit(`events.callEvent("cef.authentication.setView", "Start")`);
    } else mp.gui.emmit(`window.events.callEvent("cef.merger.progress", ${value})`);
});

//

gm.events.add('client.session.update', function () {
    mp.events.callRemote('server.session.update');
});

//

gm.events.add('client.email.confirm', function (email) {
    if (global.isInvalidEmail(email)) {
        mp.events.call('notify', 1, 9, translateText("Электронная почта не соответствует формату!"), 3000);
        return;
    }

    mp.events.callRemote('server.email.confirm', email);
});
