import { ModIndexs, ComponentsPrice, OtherCategory } from './data';

const LSC_MENU_URL = 'package://cef/lsc-menu-dump/index.html';

const MOD_TYPE_TO_CATEGORY = {
    0: 'Spoiler',
    1: 'FrontBumper',
    2: 'RearBumper',
    3: 'SideSkirt',
    4: 'Muffler',
    5: 'Frame',
    6: 'Lattice',
    7: 'Hood',
    10: 'Roof',
    11: 'Engine',
    12: 'Brakes',
    13: 'Transmission',
    14: 'Horn',
    15: 'Suspension',
    18: 'Turbo',
    22: 'Headlights',
    23: 'FrontWheels',
    24: 'BackWheels',
    48: 'Vinyls',
    55: 'WindowTint',
};

const UNIVERSAL_MOD_CATEGORIES = ['Engine', 'Brakes', 'Transmission', 'Suspension', 'Turbo', 'Headlights'];

let lscMenuBrowser = null;
let lscMenuBrowserReady = false;
let lscMenuOpen = false;
let lscMenuRenderHandler = null;
const lscMenuMap = new Map();
let lscMenuCursorCounter = 0;

let lscPricePercent = 0;
let lscPriceVehicle = 0;
let lscEventId = 0;
let lscDefaultComponents = {};
let lscUniversalMods = [];

const localPlayer = mp.players.local;

function getLscPrice(category, index = 0) {
    if (category === 'MakeKey') return 690;
    if (category === 'ChangeLocks') return 1725;
    if (index === -1) return Math.round(lscPricePercent * lscPriceVehicle * ComponentsPrice[category] * (0.5 / 100));
    if (index === 0) index = 1;
    return Math.round(lscPricePercent * lscPriceVehicle * ComponentsPrice[category] * (index / 100));
}

function getLscEventName() {
    const eventList = ['server.custom.buy', 'server.custom.orgBuy', 'server.custom.gosBuy'];
    return eventList[lscEventId] || eventList[0];
}

function lscBuyRemote(category, index = 0, otherIndex = 0, r = 0, g = 0, b = 0) {
    mp.events.callRemote(getLscEventName(), category, index, otherIndex, r, g, b);
}

function categoryFromModType(modType) {
    return MOD_TYPE_TO_CATEGORY[parseInt(modType, 10)] || null;
}

function setMainHudInputForLscMenu(active) {
    try {
        const main = global.mainBrowser;
        if (!main || !mp.browsers.exists(main)) return;
        main.active = true;
        if (typeof main.mouseInputEnabled !== 'undefined') main.mouseInputEnabled = !active;
        if (typeof main.inputEnabled !== 'undefined') main.inputEnabled = !active;
    } catch (e) {}
}

function setLscMenuHudState(open) {
    try {
        if (open) {
            mp.events.call('showHUD', false);
            mp.gui.emmit('window.__lifeHudForceHide=true;window.__lifeHudForceShowNative=true;if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(false);');
            if (typeof global.setMainCefOverlayActive === 'function') global.setMainCefOverlayActive(false);
            setMainHudInputForLscMenu(true);
            return;
        }

        mp.gui.emmit('window.__lifeHudForceHide=false;window.__lifeHudForceShowNative=false;if(typeof window.hudStore!=="undefined")window.hudStore.isHudVisible(true);if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);');
        if (typeof global.setMainCefOverlayActive === 'function') global.setMainCefOverlayActive(true);
        setMainHudInputForLscMenu(false);
        mp.events.call('showHUD', true);
    } catch (e) {}
}

function ensureLscMenuBrowser() {
    if (lscMenuBrowser && mp.browsers.exists(lscMenuBrowser)) {
        try {
            lscMenuBrowser.markAsChat = false;
            lscMenuBrowser.active = true;
            if (typeof lscMenuBrowser.mouseInputEnabled !== 'undefined') lscMenuBrowser.mouseInputEnabled = true;
            if (typeof lscMenuBrowser.inputEnabled !== 'undefined') lscMenuBrowser.inputEnabled = true;
        } catch (e) {}
        return lscMenuBrowser;
    }

    lscMenuBrowserReady = false;
    lscMenuBrowser = mp.browsers.new(`${LSC_MENU_URL}?v=${Date.now()}`);
    try {
        lscMenuBrowser.markAsChat = false;
        lscMenuBrowser.active = true;
        if (typeof lscMenuBrowser.mouseInputEnabled !== 'undefined') lscMenuBrowser.mouseInputEnabled = true;
        if (typeof lscMenuBrowser.inputEnabled !== 'undefined') lscMenuBrowser.inputEnabled = true;
    } catch (e) {}

    setTimeout(() => {
        lscMenuBrowserReady = true;
    }, 400);

    global.lscMenuBrowser = lscMenuBrowser;
    return lscMenuBrowser;
}

function destroyLscMenuBrowser() {
    if (lscMenuBrowser && mp.browsers.exists(lscMenuBrowser)) {
        try {
            lscMenuBrowser.active = false;
            lscMenuBrowser.destroy();
        } catch (e) {}
    }
    lscMenuBrowser = null;
    lscMenuBrowserReady = false;
    global.lscMenuBrowser = null;
}

function lscMenuShowCursor(show) {
    if (typeof global.showCursor === 'function') {
        global.showCursor(show);
        return;
    }
    mp.gui.cursor.show(show, show);
}

const lscMenuBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function startLscMenuRender() {
    if (lscMenuRenderHandler) return;
    lscMenuRenderHandler = () => {
        if (!lscMenuOpen) {
            stopLscMenuRender();
            return;
        }
        if (!mp.gui.cursor.visible) mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);
        ensureLscMenuBrowser();
        setMainHudInputForLscMenu(true);
        setLscMenuHudState(true);
        lscMenuBlockMapKey();
    };
    mp.events.add('render', lscMenuRenderHandler);
}

function stopLscMenuRender() {
    if (!lscMenuRenderHandler) return;
    mp.events.remove('render', lscMenuRenderHandler);
    lscMenuRenderHandler = null;
}

function scheduleLscMenuBrowserWake() {
    [0, 80, 200, 450, 900, 1500].forEach((ms) => {
        setTimeout(() => {
            if (!lscMenuOpen) return;
            ensureLscMenuBrowser();
            setMainHudInputForLscMenu(true);
            setLscMenuHudState(true);
        }, ms);
    });
}

function openLSCMenu(menu, data) {
    const browser = ensureLscMenuBrowser();
    menu.params = data;
    if (menu.beforeOpen) menu.beforeOpen(data);
    if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(browser, 'menuManager_menu_open', { menu: menu.page, data });
    } else {
        browser.execute(`rpc.trigger("menuManager_menu_open", ${JSON.stringify({ menu: menu.page, data })});`);
    }
    if (menu.enableCursor !== false && !menu.isOpen) {
        if (lscMenuCursorCounter === 0) {
            lscMenuShowCursor(true);
            mp.events.add('render', lscMenuBlockMapKey);
            startLscMenuRender();
        }
        lscMenuCursorCounter++;
    }
    menu.isOpen = true;
    lscMenuOpen = true;
    setLscMenuHudState(true);
    scheduleLscMenuBrowserWake();
    if (menu.afterOpen) menu.afterOpen(data);
}

function closeLSCMenu(menu) {
    if (!menu.isOpen) return;
    const browser = lscMenuBrowser;
    if (browser && mp.browsers.exists(browser)) {
        if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
            rpc.triggerBrowser(browser, 'menuManager_menu_close', menu.page);
        } else {
            browser.execute(`rpc.trigger("menuManager_menu_close", ${JSON.stringify(menu.page)});`);
        }
    }
    if (menu.onClose) menu.onClose();
    menu.isOpen = false;
    lscMenuOpen = false;
    if (menu.enableCursor !== false) {
        lscMenuCursorCounter--;
        if (lscMenuCursorCounter === 0) {
            lscMenuShowCursor(false);
            mp.events.remove('render', lscMenuBlockMapKey);
            stopLscMenuRender();
        }
    }
    setLscMenuHudState(false);
    destroyLscMenuBrowser();
    mp.events.call('client.lscMenu.closed');
}

mp.events.add('client_lscMenu_taskClose', (page) => {
    const menu = lscMenuMap.get(page);
    if (menu && menu.isOpen) closeLSCMenu(menu);
});

function buildUniversalMods() {
    const mods = [];
    UNIVERSAL_MOD_CATEGORIES.forEach((category) => {
        const modType = ModIndexs[category];
        OtherCategory(category).forEach((item) => {
            const priceIndex = category === 'Headlights' ? (item.index === 0 ? -1 : item.index) : item.index;
            mods.push({
                type: modType,
                modIndex: item.index,
                name: item.name,
                price: getLscPrice(category, priceIndex),
            });
        });
    });
    lscUniversalMods = mods;
    return mods;
}

function buildModPrices() {
    const modPrice = {};
    [0, 1, 2, 3, 4, 5, 6, 7, 10, 14, 23, 48, 55].forEach((modType) => {
        const category = categoryFromModType(modType);
        if (!category) return;
        modPrice[String(modType)] = getLscPrice(category, 1);
    });
    return modPrice;
}

function buildLscMenuData(vehicle) {
    const modsCount = {};
    [0, 1, 2, 3, 4, 5, 6, 7, 10, 14, 23, 24, 48, 55].forEach((modType) => {
        const list = [-1];
        for (let i = 0; i < vehicle.getNumMods(modType); i++) list.push(i);
        modsCount[String(modType)] = list;
    });

    const primary = vehicle.getCustomPrimaryColour(0, 0, 0);
    const secondary = vehicle.getCustomSecondaryColour(0, 0, 0);
    const isMoto = vehicle.getClass() === 8 || vehicle.getClass() === 13;

    if ([mp.game.joaat('comet3'), mp.game.joaat('comet4'), mp.game.joaat('comet5'), mp.game.joaat('revolter'), mp.game.joaat('jb7002'), mp.game.joaat('savestra')].indexOf(vehicle.getModel()) !== -1) {
        modsCount['10'] = [-1];
    }

    const hasNeon = lscDefaultComponents.NeonIndex > 0;
    const neonFullPrice = getLscPrice('Xenon', 7);

    return {
        vehId: vehicle.remoteId,
        id: 'LS_CUSTOM',
        colorPrice: getLscPrice('Color1'),
        colorTypePrice: getLscPrice('Cover'),
        modPrice: buildModPrices(),
        universalMods: buildUniversalMods(),
        keyPrice: getLscPrice('MakeKey'),
        resetKeyPrice: getLscPrice('ChangeLocks'),
        neonFullPrice,
        neonPrice: hasNeon ? getLscPrice('Xenon', 7) : neonFullPrice,
        neonDeletePrice: getLscPrice('Xenon', 0),
        colorWheelPrice: getLscPrice('WheelsColor'),
        colorPPrice: getLscPrice('ColorAdditional'),
        modsCount,
        isMoto,
        firstColor: [primary.r, primary.g, primary.b],
        secondColor: [secondary.r, secondary.g, secondary.b],
    };
}

function registerLscServerRpcBridge(eventName, handler) {
    try {
        if (!global.rpc || typeof global.rpc.register !== 'function') return;
        global.rpc.register(eventName, async (...args) => {
            try {
                const ok = await handler(...args);
                if (ok === false) return { error: true, errorText: 'Ошибка покупки' };
                return { data: true };
            } catch (e) {
                return { error: true, errorText: String(e || 'Ошибка покупки') };
            }
        });
    } catch (e) {}
}

function registerLscRpcBridges() {
    registerLscServerRpcBridge('server_lsCustom_buyColor', (payload) => {
        const colors = Array.isArray(payload) ? payload : [];
        const first = colors[2] || [255, 255, 255];
        const second = colors[3] || first;
        lscBuyRemote('Color1', 0, 0, first[0], first[1], first[2]);
        lscBuyRemote('Color2', 0, 0, second[0], second[1], second[2]);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyColorType', (payload) => {
        const args = Array.isArray(payload) ? payload : [];
        lscBuyRemote('Cover', args[2] || 0, 0, args[3] || 0, 0, 0);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyColorWheel', (payload) => {
        const args = Array.isArray(payload) ? payload : [];
        lscBuyRemote('WheelsColor', 0, 0, args[2] || 0, 0, 0);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyColorP', (payload) => {
        const args = Array.isArray(payload) ? payload : [];
        lscBuyRemote('ColorAdditional', 0, 0, args[2] || 0, 0, 0);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyNeon', (payload) => {
        const args = Array.isArray(payload) ? payload : [];
        lscBuyRemote('Xenon', 7, 0, args[2] || 0, args[3] || 0, args[4] || 0);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyDeleteNeon', () => {
        lscBuyRemote('Xenon', 0, 0, 0, 0, 0);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyKey', () => {
        lscBuyRemote('MakeKey', 0, 0, 0, 0, 0);
        return true;
    });

    registerLscServerRpcBridge('server_lsCustom_buyResetKey', () => {
        lscBuyRemote('ChangeLocks', 0, 0, 0, 0, 0);
        return true;
    });

    try {
        global.rpc.on('__lsCustom_buyColor', async (payload) => {
            const colors = Array.isArray(payload) ? payload : [];
            const first = colors[2] || [255, 255, 255];
            const second = colors[3] || first;
            lscBuyRemote('Color1', 0, 0, first[0], first[1], first[2]);
            lscBuyRemote('Color2', 0, 0, second[0], second[1], second[2]);
            global.rpc.triggerClient('clientFunc_notifySuccess', 'Готово');
        });

        global.rpc.on('__lsCustom_buyMod', (payload) => {
            const args = Array.isArray(payload) ? payload : [];
            const modType = parseInt(args[2], 10);
            const modIndex = parseInt(args[3], 10);
            const category = categoryFromModType(modType);
            if (!category) return;
            lscBuyRemote(category, modIndex, 0, 0, 0, 0);
            global.rpc.triggerClient('clientFunc_notifySuccess', 'Готово');
        });

        global.rpc.on('__lsCustom_buyUniMod', (payload) => {
            const args = Array.isArray(payload) ? payload : [];
            const modListIndex = parseInt(args[2], 10);
            const item = lscUniversalMods[modListIndex];
            if (!item) return;
            const category = categoryFromModType(item.type);
            if (!category) return;
            if (category === 'Headlights') {
                lscBuyRemote(category, 0, 0, item.modIndex, 0, 0);
            } else if (category === 'Turbo') {
                lscBuyRemote(category, item.modIndex, 0, 0, 0, 0);
            } else {
                lscBuyRemote(category, item.modIndex, 0, 0, 0, 0);
            }
            global.rpc.triggerClient('clientFunc_notifySuccess', 'Готово');
        });
    } catch (e) {}
}

class LSCustomMenu {
    constructor() {
        this.page = 'shop_lsCustom';
        this.params = null;
        this.isOpen = false;
        this.enableCursor = true;
        lscMenuMap.set(this.page, this);

        this.currentVehicle = null;
        this.vehColor = [];
        this.vehData = [];
        this.vehColorWheel = 255;
        this.vehColorP = 255;

        this.camera = null;
        this.cameraData = null;
        this.cameraMode = -1;
        this.cameraEnableMouse = true;
        this.renderEvent = () => this.onCameraRender();

        mp.events.add('__lsCustom_resetVeh', () => this.resetVehData());
        mp.events.add('__lsCustom_setMod', (modType, modIndex) => this.applyMod(modType, modIndex));
        mp.events.add('__lsCustom_selectColorType', (target, paintType) => this.applyColorType(target, paintType));
        mp.events.add('__lsCustom_setColorWheel', (index) => this.applyColorWheel(index));
        mp.events.add('__lsCustom_setColorP', (index) => this.applyColorP(index));
        global.rpc.on('__lsCustom_selectColor', (colors) => this.applyColors(colors));
        global.rpc.on('__lsCustom_selectNeonColor', (color) => this.applyNeonColor(color));

        mp.events.add('__lsCustom_selectTab', (tab) => this.onSelectTab(tab));
        mp.events.add('__lsCustom_enableMouse', (enabled) => {
            this.cameraEnableMouse = enabled;
        });

        this.menuInstance = this;
    }

    applyMod(modType, modIndex) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        const mod = parseInt(modType, 10);
        const index = parseInt(modIndex, 10);
        if (mod === 14) {
            this.currentVehicle.setMod(mod, index);
            this.currentVehicle.startHorn(2500, mp.game.joaat('HELDDOWN'), false);
            return;
        }
        if (mod === 55) {
            this.currentVehicle.setWindowTint(index + 1);
            return;
        }
        if (mod === 22) {
            this.currentVehicle.setLights(2);
            if (index < 0) {
                this.currentVehicle.toggleMod(22, false);
                mp.game.invoke('0xE41033B25D003A07', this.currentVehicle.handle, 255);
            } else {
                this.currentVehicle.toggleMod(22, true);
                mp.game.invoke('0xE41033B25D003A07', this.currentVehicle.handle, index);
            }
            return;
        }
        this.currentVehicle.setMod(mod, index);
    }

    applyColorType(target, paintType) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        if (parseInt(target, 10) === 0) this.currentVehicle.setModColor1(paintType, 0, 0);
        else this.currentVehicle.setModColor2(paintType, 0);
    }

    applyColorWheel(index) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        this.vehColorWheel = index;
        this.currentVehicle.setExtraColours(this.vehColorP, this.vehColorWheel);
    }

    applyColorP(index) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        this.vehColorP = index;
        this.currentVehicle.setExtraColours(this.vehColorP, this.vehColorWheel);
    }

    applyColors(colors) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        if (!Array.isArray(colors) || colors.length < 2) return;
        const first = colors[0];
        const second = colors[1];
        this.currentVehicle.setCustomPrimaryColour(first[0], first[1], first[2]);
        this.currentVehicle.setCustomSecondaryColour(second[0], second[1], second[2]);
    }

    applyNeonColor(color) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        if (!Array.isArray(color)) return;
        this.currentVehicle.setNeonLightEnabled(0, true);
        this.currentVehicle.setNeonLightEnabled(1, true);
        this.currentVehicle.setNeonLightEnabled(2, true);
        this.currentVehicle.setNeonLightEnabled(3, true);
        this.currentVehicle.setNeonLightsColour(color[0], color[1], color[2]);
    }

    saveVehData() {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        this.vehData = [];
        for (let i = 0; i < 50; i++) this.vehData[i] = this.currentVehicle.getMod(i);
        const primary = this.currentVehicle.getCustomPrimaryColour(0, 0, 0);
        const secondary = this.currentVehicle.getCustomSecondaryColour(0, 0, 0);
        this.vehColor = [[primary.r, primary.g, primary.b], [secondary.r, secondary.g, secondary.b]];
        const extra = this.currentVehicle.getExtraColours(1, 1);
        this.vehColorWheel = extra.wheelColor;
        this.vehColorP = extra.pearlescentColor;
    }

    resetVehData() {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        for (let i = 0; i < this.vehData.length; i++) this.currentVehicle.setMod(i, this.vehData[i]);
        if (this.vehColor.length === 2) {
            this.currentVehicle.setCustomPrimaryColour(this.vehColor[0][0], this.vehColor[0][1], this.vehColor[0][2]);
            this.currentVehicle.setCustomSecondaryColour(this.vehColor[1][0], this.vehColor[1][1], this.vehColor[1][2]);
        }
        this.currentVehicle.setExtraColours(this.vehColorP, this.vehColorWheel);
        this.currentVehicle.setDoorShut(4, true);
    }

    afterOpen() {
        gm.discord('Тюнингует транспорт');
        global.disableAllAction = true;
        if (mp.cameras.exists(this.camera)) this.camera.destroy();
        this.cameraMode = -1;
        this.cameraEnableMouse = true;
        this.cameraData = this.cameraGetDefaultData();
        this.camera = mp.cameras.new('GAMEPLAY', this.cameraData.position, this.cameraData.rot, 60);
        this.camera.pointAtCoord(this.cameraData.toPoint.x, this.cameraData.toPoint.y, this.cameraData.toPoint.z);
        this.camera.setActive(true);
        mp.game.cam.renderScriptCams(true, true, 1000, false, false);
        mp.events.add('render', this.renderEvent);
    }

    onClose() {
        global.discordDefault();
        this.resetVehData();
        mp.events.callRemote('server.custom.exit', lscEventId);
        mp.events.remove('render', this.renderEvent);
        if (mp.cameras.exists(this.camera)) this.camera.destroy();
        mp.game.cam.renderScriptCams(false, false, 0, false, false);
        global.disableAllAction = false;
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
        global.menuClose();
        setLscMenuHudState(false);
    }

    onSelectTab(tab) {
        if (!mp.vehicles.exists(this.currentVehicle) || !this.currentVehicle.handle) return;
        let cameraTab = tab;
        if ([-1, 14, 22, 48, 55, -20].includes(cameraTab)) cameraTab = -1;
        if ([5, 6, 10].includes(cameraTab)) cameraTab = 5;
        if ([11, 18].includes(cameraTab)) cameraTab = 11;
        if ([12, 23].includes(cameraTab)) cameraTab = 23;
        if (cameraTab === 11) this.currentVehicle.setDoorOpen(4, false, false);
        else this.currentVehicle.setDoorShut(4, false);
        if (cameraTab === this.cameraMode) return;
        this.cameraMode = cameraTab;
        this.cameraData = this.cameraGetDefaultData();
        const oldCamera = this.camera;
        this.camera = mp.cameras.new('GAMEPLAY', this.cameraData.position, this.cameraData.rot, 60);
        this.camera.pointAtCoord(this.cameraData.toPoint.x, this.cameraData.toPoint.y, this.cameraData.toPoint.z);
        if (oldCamera && mp.cameras.exists(oldCamera)) {
            this.camera.setActiveWithInterp(oldCamera.handle, 500, 0, 0);
            setTimeout(() => {
                if (mp.cameras.exists(oldCamera)) oldCamera.destroy();
            }, 2000);
        } else {
            this.camera.setActive(true);
        }
    }

    onCameraRender() {
        if (!this.cameraEnableMouse || !this.cameraData || !this.camera) return;
        const cos = Math.cos;
        const sin = Math.sin;
        if (mp.game.controls.isDisabledControlPressed(0, 241)) {
            this.cameraData.dist = Math.max(this.cameraData.dist - 0.1, this.cameraData.minDist);
            this.camera.setCoord(
                this.cameraData.toPoint.x + this.cameraData.dist * cos(0.0174533 * this.cameraData.angleX),
                this.cameraData.toPoint.y + this.cameraData.dist * sin(0.0174533 * this.cameraData.angleX),
                this.cameraData.toPoint.z + (this.cameraData.dist / 2) * sin(0.0174533 * this.cameraData.angleY),
            );
        } else if (mp.game.controls.isDisabledControlPressed(0, 242)) {
            this.cameraData.dist = Math.min(this.cameraData.dist + 0.1, this.cameraData.maxDist);
            this.camera.setCoord(
                this.cameraData.toPoint.x + this.cameraData.dist * cos(0.0174533 * this.cameraData.angleX),
                this.cameraData.toPoint.y + this.cameraData.dist * sin(0.0174533 * this.cameraData.angleX),
                this.cameraData.toPoint.z + (this.cameraData.dist / 2) * sin(0.0174533 * this.cameraData.angleY),
            );
        }
        if (!mp.game.controls.isDisabledControlPressed(0, 106)) return;
        const moveX = mp.game.controls.getDisabledControlNormal(0, 220);
        const moveY = mp.game.controls.getDisabledControlNormal(0, 221);
        if (moveX === 0 && moveY === 0) return;
        this.cameraData.angleX += 2.5 * moveX;
        this.cameraData.angleY += 2.5 * moveY;
        this.camera.setCoord(
            this.cameraData.toPoint.x + this.cameraData.dist * cos(0.0174533 * this.cameraData.angleX),
            this.cameraData.toPoint.y + this.cameraData.dist * sin(0.0174533 * this.cameraData.angleX),
            this.cameraData.toPoint.z + (this.cameraData.dist / 2) * sin(0.0174533 * this.cameraData.angleY),
        );
    }

    cameraGetDefaultData() {
        const PI = Math.PI;
        const atan2 = Math.atan2;
        const pow = Math.pow;
        let bone = 'chassis_dummy';
        let offset = [-4, 4, 2];
        let maxDistMul = 1.5;
        if (this.cameraMode === 0) offset = [1.5, -4, 1];
        else if (this.cameraMode === 1) offset = [0, 3, 0.5];
        else if (this.cameraMode === 2) offset = [0, -3, 0.5];
        else if (this.cameraMode === 4) { bone = 'exhaust'; offset = [0, -1, 0]; }
        else if (this.cameraMode === 5) offset = [-1, 1, 2.5];
        else if (this.cameraMode === 7 || this.cameraMode === 11) { bone = 'bonnet'; offset = [-1, 2, 1]; }
        else if (this.cameraMode === 15) { offset = [-2.2, 0, 0]; maxDistMul = 2.5; }
        else if (this.cameraMode === 23) { bone = 'wheel_lf'; offset = [-1, 0, 0]; }
        else if (this.cameraMode === 24) { bone = 'wheel_lr'; offset = [-1, 0, 0]; }
        else if (this.cameraMode === -30) { bone = 'neon_l'; offset = [-1, 0, 0]; }

        let point = this.currentVehicle.getWorldPositionOfBone(this.currentVehicle.getBoneIndexByName(bone));
        if (point.x === 0 && point.y === 0 && point.z === 0) point = this.currentVehicle.position;
        const position = mp.game.object.getObjectOffsetFromCoords(point.x, point.y, point.z, this.currentVehicle.getHeading(), offset[0], offset[1], offset[2]);
        const dist = Math.sqrt(pow(point.x - position.x, 2) + pow(point.y - position.y, 2));
        return {
            position,
            rot: new mp.Vector3(0, 0, 90),
            toPoint: point,
            dist,
            minDist: dist * 0.5,
            maxDist: dist * maxDistMul,
            angleX: 180 * atan2(position.y - point.y, position.x - point.x) / PI,
            angleY: 180 * atan2(position.z - point.z, position.x - point.x) / PI,
        };
    }
}

const lscCustomMenu = new LSCustomMenu();
registerLscRpcBridges();

global.openLscDumpMenu = async (pPercent, pVehicle, components, _eventId = 0) => {
    try {
        const vehicle = localPlayer.vehicle;
        if (!vehicle || !mp.vehicles.exists(vehicle)) return false;

        lscPricePercent = pPercent / 100;
        lscPriceVehicle = pVehicle / 100;
        lscEventId = _eventId;
        lscDefaultComponents = components || {};

        lscCustomMenu.currentVehicle = vehicle;
        lscCustomMenu.saveVehData();

        const menuData = buildLscMenuData(vehicle);
        openLSCMenu(lscCustomMenu, menuData);
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'shop/custom/lscMenuBrowser', 'openLscDumpMenu', e.toString());
        return false;
    }
};

global.closeLscDumpMenu = () => {
    if (lscCustomMenu.isOpen) closeLSCMenu(lscCustomMenu);
};

global.isLscDumpMenuOpen = () => lscMenuOpen;

gm.events.add('client.lscMenu.closed', () => {
    if (typeof global.onLscMenuClosed === 'function') global.onLscMenuClosed();
});

gm.events.add('client.custom.updatecomponents', (components) => {
    try {
        lscDefaultComponents = JSON.parse(components);
    } catch (e) {}
});
