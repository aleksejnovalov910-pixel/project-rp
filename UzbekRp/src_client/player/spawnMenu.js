const SPAWN_MENU_URL = 'package://SpawnMenu/index.html';

function sanitizeSpawnCoord(value) {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
}

function sanitizeSpawnCoords(x, y, z) {
    const sx = sanitizeSpawnCoord(x);
    const sy = sanitizeSpawnCoord(y);
    const sz = sanitizeSpawnCoord(z);
    if (sx == null || sy == null || sz == null) return null;
    if (Math.abs(sx) < 1 && Math.abs(sy) < 1) return null;
    // Mainland + Cayo Perico (must match SpawnMenu/spawnMenu.js + server IsValidWorldPosition)
    if (sx < -4500 || sx > 5500 || sy < -5500 || sy > 8500) return null;
    if (sz < -200 || sz > 2000) return null;
    return { x: sx, y: sy, z: sz };
}

function sanitizeSpawnCoordArray(coords) {
    if (!Array.isArray(coords) || coords.length < 3) return null;
    const safe = sanitizeSpawnCoords(coords[0], coords[1], coords[2]);
    if (!safe) return null;
    const heading = coords.length > 3 ? sanitizeSpawnCoord(coords[3]) : 0;
    return [
        safe.x,
        safe.y,
        safe.z,
        heading == null ? 0 : heading,
    ];
}

function isUsableSafeSpawn(pos, origin, maxDist2 = 40000) {
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z))
        return false;
    if (Math.abs(pos.x) < 1 && Math.abs(pos.y) < 1)
        return false;
    const dx = pos.x - origin.x;
    const dy = pos.y - origin.y;
    return dx * dx + dy * dy <= maxDist2;
}

function keepExactLastSpawn(coords) {
    // Rooftops / interiors have no sidewalk node. Pathfind here waits on collision
    // and can freeze the client while custom maps stream in (archetype limit).
    return !coords || coords.z > 40 || coords.z < 0;
}

async function resolveSafeLastSpawn(coords) {
    if (keepExactLastSpawn(coords))
        return { x: coords.x, y: coords.y, z: coords.z + 0.5 };

    for (let attempt = 0; attempt < 6; attempt++) {
        try {
            mp.game.streaming.requestCollisionAtCoord(coords.x, coords.y, coords.z);
            const safe = mp.game.pathfind.getSafeCoordForPed(
                coords.x,
                coords.y,
                coords.z,
                true,
                16
            );
            if (isUsableSafeSpawn(safe, coords, MAX_SAFE_SNAP_DIST2))
                return { x: safe.x, y: safe.y, z: safe.z + 0.5 };
        } catch (e) {}
        await mp.game.waitAsync(50);
    }

    try {
        const road = mp.game.pathfind.getClosestVehicleNode(
            coords.x,
            coords.y,
            coords.z,
            0,
            3.0,
            0
        );
        // Only a genuinely close road node is acceptable — otherwise the player
        // ends up on a random road far from where they logged out.
        if (isUsableSafeSpawn(road, coords, MAX_ROAD_SNAP_DIST2))
            return { x: road.x, y: road.y, z: road.z + 0.5 };
    } catch (e) {}

    // Keep the exact saved position: interiors and slow streaming fail both
    // snaps for perfectly valid logout spots, and dumping the player at the
    // rental spawn is worse than a rare stuck-in-geometry case.
    return { x: coords.x, y: coords.y, z: coords.z + 0.5 };
}

function showSpawnPreviewPed() {
    try {
        mp.players.local.setAlpha(255);
        mp.players.local.setVisible(true, false);
        mp.players.local.freezePosition(false);
    } catch (e) {}
}

function destroySpawnPreviewCamera() {
    try {
        mp.game.cam.renderScriptCams(false, false, 0, true, false);
    } catch (e) {}
}

function stopPlayerSwitchHard() {
    destroySpawnPreviewCamera();
    try {
        mp.game.invoke('0x95C0A5BBDC189AA1'); // STOP_PLAYER_SWITCH
    } catch (e) {}
    try {
        mp.game.cam.renderScriptCams(false, false, 0, false, false);
    } catch (e) {}
    try {
        mp.game.streaming.clearFocus();
    } catch (e) {}
}

async function finishSpawnTransition(menuInstance) {
    stopPlayerSwitchHard();
    spawnMenuSkyCameraActive = false;

    try {
        mp.game.cam.renderScriptCams(false, false, 0, true, false);
    } catch (e) {}

    // Always clear native + CEF fade — stuck black screen after spawn select.
    try {
        mp.game.cam.doScreenFadeIn(0);
        if (mp.game.cam.isScreenFadedOut()) {
            mp.game.cam.doScreenFadeIn(400);
            await mp.game.waitAsync(450);
        }
    } catch (e) {}

    try {
        global.FadeScreen(false, 0);
        global.FadeScreen(false, 400);
    } catch (e) {}

    if (menuInstance && menuInstance.isOpen) {
        closeSpawnMenu(menuInstance);
    }

    try {
        const browser = ensureSpawnMenuBrowser();
        browser.active = false;
    } catch (e) {}

    spawnMenuActive = false;
    spawnMenuOpening = false;
    spawnMenuDisableChatAndKeys(false);
    spawnMenuHideUI(false);
    mp.gui.emmit(`document.body.style.display = '';`);
    mp.events.call('showHUD', true);

    showSpawnPreviewPed();
}

const RENTAL_SPAWN = [-210.345, -788.660, 31.454, -115.462];
// Max distance the safe-coord snap may move the player: beyond this the spot
// looks random, so we prefer the exact saved position.
const MAX_SAFE_SNAP_DIST2 = 60 * 60;
const MAX_ROAD_SNAP_DIST2 = 25 * 25;

const FRACTION_SPAWN_COORDS = {
    1: [-15.921, -1411.652, 30.312, 0],
    2: [166.982, -1724.751, 30.292, 0],
    3: [844.736, -2344.474, 31.334, 0],
    4: [1371.606, -2070.633, 52.999, 0],
    5: [871.183, -1569.772, 31.568, 0],
    6: [-581.825, -200.027, 39.169, 0],
    7: [458.256, -999.134, 31.689, 0],
    8: [322.68, -592.2, 44.2, 0],
    9: [152.119, -751.947, 243.152, 0],
    10: [-1887.714, 2052.967, 154.688, 0],
    11: [-1524.767, 118.27, 73.49, 0],
    12: [-1029.349, 306.764, 77.329, 0],
    13: [-109.855, 989.228, 247.844, 0],
    14: [-2346.386, 3242.417, 33.829, 0],
    16: [-563.762, -934.249, 24.867, 0],
    18: [-433.186, 6003.666, 32.7, 0],
    19: [1793.984, 2551.821, 46.565, 0],
};

// ponytail: never create CEF during package handshake — hangs on "Finished Handshake".
let spawnMenuBrowser = null;

function ensureSpawnMenuBrowser() {
    if (spawnMenuBrowser && mp.browsers.exists(spawnMenuBrowser)) return spawnMenuBrowser;
    spawnMenuBrowser = mp.browsers.new(SPAWN_MENU_URL);
    try {
        spawnMenuBrowser.markAsChat = false;
        spawnMenuBrowser.active = false;
        if (typeof spawnMenuBrowser.mouseInputEnabled !== 'undefined')
            spawnMenuBrowser.mouseInputEnabled = true;
    } catch (e) {}
    global.spawnMenuBrowser = spawnMenuBrowser;
    return spawnMenuBrowser;
}

const spawnMenuMap = new Map();
let spawnMenuCursorCounter = 0;
let pendingSpawnCharUuid = null;
let pendingSpawnFreeCamera = null;
let spawnMenuActive = false;
let spawnMenuOpening = false;
let spawnMenuFallbackTimer = null;

mp.events.add('playerReady', () => {
    /* Defer — spawning CEF during login burst causes "Timeout in IO operation" */
    setTimeout(() => {
        try { ensureSpawnMenuBrowser(); } catch (e) {}
    }, 15000);
});

function spawnMenuShowCursor(show) {
    if (typeof global.menuOpen === 'function' && show) {
        global.menuOpen();
        return;
    }
    if (typeof global.menuClose === 'function' && !show) {
        global.menuClose();
        return;
    }
    mp.gui.cursor.show(show, show);
}

function spawnMenuHideUI(hide) {
    mp.gui.emmit(`window.hudStore.isHudVisible (${!hide})`);
    mp.events.call('showHUD', !hide);
}

function spawnMenuDisableChatAndKeys(disable) {
    global.disableKeys = disable;
}

const spawnBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function triggerSpawnMenuOpen(page, data) {
    const browser = ensureSpawnMenuBrowser();
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(browser, 'menuManager_menu_open', { menu: page, data: payload });
        return;
    }
    browser.execute(`rpc.trigger("menuManager_menu_open", ${JSON.stringify({ menu: page, data: payload })});`);
}

function triggerSpawnMenuClose(page) {
    const browser = ensureSpawnMenuBrowser();
    if (typeof rpc !== 'undefined' && typeof rpc.triggerBrowser === 'function') {
        rpc.triggerBrowser(browser, 'menuManager_menu_close', page);
        return;
    }
    browser.execute(`rpc.trigger("menuManager_menu_close", ${JSON.stringify(page)});`);
}

function findAuthCharData(uuid) {
    const cache = global.authCharsCache;
    if (!cache) return null;

    const id = parseInt(uuid, 10);
    const direct = cache[id] || cache[String(id)];
    if (direct && direct.Data) return direct.Data;

    const values = Array.isArray(cache) ? cache : Object.values(cache);
    for (const entry of values) {
        if (entry && entry.Data && parseInt(entry.Data.UUID, 10) === id)
            return entry.Data;
    }
    return null;
}

function buildClientSpawnList(uuid) {
    // No "last" entry: only the server knows that position. A placeholder here would be
    // previewed AND teleported to (freeCamera uses coordsForSpawn), dumping the player
    // at a hardcoded spot instead of where they logged out.
    const list = [
        [4, 'def', RENTAL_SPAWN, RENTAL_SPAWN, false],
    ];

    const data = findAuthCharData(uuid);

    if (data && data.FractionID > 0 && FRACTION_SPAWN_COORDS[data.FractionID]) {
        const coords = FRACTION_SPAWN_COORDS[data.FractionID];
        list.push([1, 'f%Фракция', coords, coords, true]);
    }

    return JSON.stringify(list);
}

let spawnMenuSkyCameraActive = false;

async function startSkyCamera() {
    if (spawnMenuSkyCameraActive) return;
    try {
        const browser = ensureSpawnMenuBrowser();
        browser.active = true;
        browser.execute('if(typeof playerSpawnSelectMenu!=="undefined"&&playerSpawnSelectMenu.vue)playerSpawnSelectMenu.vue.waitCamera=true;');
        mp.game.invoke('0xAAB3200ED59016BC', mp.players.local.handle, 0, 2);

        let wait = 0;
        while (mp.game.invoke('0x470555300D10B2A5') !== 5 && wait < 40) {
            await mp.game.waitAsync(100);
            wait++;
        }
        spawnMenuSkyCameraActive = true;
    } catch (e) {}
}

function openSpawnMenu(menu, data) {
    if (spawnMenuFallbackTimer) {
        clearTimeout(spawnMenuFallbackTimer);
        spawnMenuFallbackTimer = null;
    }

    menu.params = data;
    menu.beforeOpen(data);
    triggerSpawnMenuOpen(menu.page, data);

    if (menu.enableCursor && !menu.isOpen) {
        if (spawnMenuCursorCounter === 0) {
            spawnMenuShowCursor(true);
            mp.events.add('render', spawnBlockMapKey);
        }
        spawnMenuCursorCounter++;
    }
    menu.isOpen = true;
    menu.afterOpen(data);
    spawnMenuOpening = false;
}

function closeSpawnMenu(menu) {
    if (!menu.isOpen) return;
    triggerSpawnMenuClose(menu.page);
    menu.onClose();
    menu.isOpen = false;
    if (menu.enableCursor) {
        spawnMenuCursorCounter--;
        if (spawnMenuCursorCounter === 0) {
            spawnMenuShowCursor(false);
            mp.events.remove('render', spawnBlockMapKey);
        }
    }
}

mp.events.add('client_spawnMenu_taskClose', (page) => {
    const menu = spawnMenuMap.get(page);
    if (menu && menu.isOpen) closeSpawnMenu(menu);
});

class SpawnMenuBase {
    constructor(page) {
        this.page = page;
        this.params = null;
        this.isOpen = false;
        this.enableCursor = true;
        spawnMenuMap.set(page, this);
    }
    beforeOpen() {}
    afterOpen() {}
    onClose() {}
}

class PlayerSelectSpawnMenu extends SpawnMenuBase {
    constructor() {
        super('playerSpawnSelect');
        this.cancelSpawn = false;
        this.firstMove = true;
        this.needIn = false;

        mp.events.add('client_menu_selectSpawn', async (data) => {
            if (spawnMenuFallbackTimer) {
                clearTimeout(spawnMenuFallbackTimer);
                spawnMenuFallbackTimer = null;
            }
            spawnMenuOpening = false;

            if (spawnMenuActive && this.isOpen) {
                triggerSpawnMenuOpen(this.page, data);
                return;
            }

            this.cancelSpawn = false;
            this.firstMove = true;
            this.needIn = false;
            spawnMenuActive = true;
            spawnMenuDisableChatAndKeys(true);
            spawnMenuHideUI(true);

            await startSkyCamera();

            try {
                ensureSpawnMenuBrowser().execute('if(typeof playerSpawnSelectMenu!=="undefined"&&playerSpawnSelectMenu.vue)playerSpawnSelectMenu.vue.waitCamera=false;');
            } catch (e) {}

            openSpawnMenu(this, data);
        });

        mp.events.add('__client_spawnMenu_moveCameraTo', async (x, y, z, isLastSpawn) => {
            try {
                ensureSpawnMenuBrowser().execute('if(typeof playerSpawnSelectMenu!=="undefined"&&playerSpawnSelectMenu.vue)playerSpawnSelectMenu.vue.waitCamera=true;');
            } catch (e) {}

            try {
                const coords = sanitizeSpawnCoords(x, y, z);
                if (!coords) return;

                const dist = Math.sqrt(
                    Math.pow(mp.players.local.position.x - coords.x, 2) +
                    Math.pow(mp.players.local.position.y - coords.y, 2)
                );

                // Original GTA PLAYER_SWITCH sky transition used by the old spawn menu.
                if (dist > 500) {
                    if (!this.firstMove) {
                        mp.game.cam.doScreenFadeOut(300);
                        await mp.game.waitAsync(300);
                        mp.game.invoke('0x95C0A5BBDC189AA1'); // STOP_PLAYER_SWITCH
                        mp.game.invoke('0xAAB3200ED59016BC', mp.players.local.handle, 513, 2); // SWITCH_OUT_PLAYER
                        await mp.game.waitAsync(200);
                        mp.game.cam.doScreenFadeIn(300);
                        await mp.game.waitAsync(350);
                    }

                    mp.players.local.setCoordsNoOffset(coords.x, coords.y, coords.z + 1.1, false, false, false);
                    mp.players.local.freezePosition(true);
                    this.firstMove = false;
                    this.needIn = false;

                    let sceneWait = 0;
                    mp.game.invoke('0xD4793DFF3AF2ABCD');
                    mp.game.invoke('0xD8295AF639FD9CB8', mp.players.local.handle); // SWITCH_IN_PLAYER
                    while (!mp.game.invoke('0xDFA80CB25D0A19B3') && sceneWait < 60) {
                        await mp.game.waitAsync(100);
                        sceneWait++;
                    }
                } else {
                    mp.players.local.setCoordsNoOffset(coords.x, coords.y, coords.z + 1.1, false, false, false);
                    mp.players.local.freezePosition(true);
                    this.needIn = true;
                }
            } finally {
                try {
                    ensureSpawnMenuBrowser().execute('if(typeof playerSpawnSelectMenu!=="undefined"&&playerSpawnSelectMenu.vue)playerSpawnSelectMenu.vue.waitCamera=false;');
                } catch (e) {}
            }
        });

        mp.events.add('__client_spawnMenu_freeCamera', async (needCameraIn, x, y, z, isLastSpawn) => {
            const coords = sanitizeSpawnCoords(x, y, z);
            // SWITCH_OUT was started in startSkyCamera — must SWITCH_IN or the world stays black.
            // After a preview the switch is already over and we own the camera, so a SWITCH_IN
            // there would only fight the script camera we are about to drop.
            const mustSwitchIn = spawnMenuSkyCameraActive === true;

            // Hand the view back to the switch camera before SWITCH_IN.
            destroySpawnPreviewCamera();

            try {
                if (coords) {
                    try {
                        mp.game.streaming.requestCollisionAtCoord(coords.x, coords.y, coords.z);
                    } catch (e) {}
                    mp.players.local.setCoordsNoOffset(coords.x, coords.y, coords.z + 0.5, false, false, false);
                    mp.players.local.freezePosition(true);
                }

                if (mustSwitchIn) {
                    let wait = 0;
                    try {
                        mp.game.invoke('0xD8295AF639FD9CB8', mp.players.local.handle); // SWITCH_IN_PLAYER
                        mp.game.invoke('0xAD5FDF34B81BFE79'); // STOP_PLAYER_SWITCH (safe settle)
                    } catch (e) {}
                    while (mp.game.invoke('0xD9D2CFFF49FAB35F') && wait < (isLastSpawn ? 25 : 80)) {
                        await mp.game.waitAsync(100);
                        wait++;
                    }
                }

                if (coords) {
                    try {
                        const finalCoords = isLastSpawn
                            ? await resolveSafeLastSpawn(coords)
                            : { x: coords.x, y: coords.y, z: coords.z + 0.5 };
                        mp.game.streaming.requestCollisionAtCoord(finalCoords.x, finalCoords.y, finalCoords.z);
                        mp.players.local.setCoordsNoOffset(
                            finalCoords.x,
                            finalCoords.y,
                            finalCoords.z,
                            false,
                            false,
                            false
                        );
                    } catch (e) {}
                }

                stopPlayerSwitchHard();
                showSpawnPreviewPed();
            } catch (e) {
                stopPlayerSwitchHard();
                showSpawnPreviewPed();
            }

            await finishSpawnTransition(this);
        });

        mp.events.add('client_menu_cancelSpawn', () => {
            this.cancelSpawn = true;
            closeSpawnMenu(this);
            spawnMenuActive = false;
            spawnMenuSkyCameraActive = false;
            stopPlayerSwitchHard();
        });
    }

    afterOpen() {
        spawnMenuHideUI(true);
    }

    onClose() {
        spawnMenuDisableChatAndKeys(false);
    }
}

new PlayerSelectSpawnMenu();
global.spawnMenuBrowser = null;

mp.events.add('client_spawnMenu_request', async (uuid) => {
    try {
        if (spawnMenuOpening || spawnMenuActive) return;
        spawnMenuOpening = true;

        pendingSpawnCharUuid = parseInt(uuid, 10);
        if (!pendingSpawnCharUuid) {
            spawnMenuOpening = false;
            return;
        }

        const character = findAuthCharData(pendingSpawnCharUuid);
        if (Number(character && character.Demorgan) > 0) {
            spawnMenuOpening = false;
            stopPlayerSwitchHard();
            spawnMenuSkyCameraActive = false;
            global.spawnMenuSkipReadyFade = false;
            pendingSpawnFreeCamera = null;
            mp.events.call('client:OnSelectCharacterv2', pendingSpawnCharUuid, 4);
            return;
        }

        await startSkyCamera();

        if (typeof global.cleanupAuthCharSelectVisuals === 'function')
            global.cleanupAuthCharSelectVisuals();

        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
            global.authBrowser.destroy();
            global.authBrowser = null;
        }

        mp.gui.emmit('window.router.close()');
        mp.gui.emmit('window.hudStore.isHudVisible (false)');
        mp.events.call('showHUD', false);

        ensureSpawnMenuBrowser().active = true;
        mp.events.callRemote('server.spawnMenu.request', pendingSpawnCharUuid);

        if (spawnMenuFallbackTimer)
            clearTimeout(spawnMenuFallbackTimer);

        spawnMenuFallbackTimer = setTimeout(() => {
            spawnMenuFallbackTimer = null;
            if (!spawnMenuActive && spawnMenuOpening) {
                spawnMenuOpening = false;
                mp.events.call('client_menu_selectSpawn', buildClientSpawnList(pendingSpawnCharUuid));
            }
        }, 5000);
    } catch (e) {
        spawnMenuOpening = false;
        mp.events.callRemote('client_trycatch', 'player/spawnMenu', 'client_spawnMenu_request', e.toString());
        mp.events.call('client_menu_selectSpawn', buildClientSpawnList(parseInt(uuid, 10)));
    }
});

mp.events.add('__client_spawnMenu_confirm', (dataJson) => {
    try {
        const data = JSON.parse(dataJson);
        const uuid = pendingSpawnCharUuid;
        if (!uuid) {
            stopPlayerSwitchHard();
            spawnMenuSkyCameraActive = false;
            return;
        }

        const spawnCoords = Array.isArray(data.coordsForSpawn) ? data.coordsForSpawn : [];
        const safe = sanitizeSpawnCoords(spawnCoords[0], spawnCoords[1], spawnCoords[2]);
        // SWITCH_IN without SWITCH_OUT crashes — only switch-in if sky camera actually started
        pendingSpawnFreeCamera = {
            // If sky SWITCH_OUT is active, always SWITCH_IN — entry[4] alone is wrong for last/def.
            needCameraIn: !!(spawnMenuSkyCameraActive || data.needCameraIn),
            x: safe ? safe.x : parseFloat(spawnCoords[0]),
            y: safe ? safe.y : parseFloat(spawnCoords[1]),
            z: safe ? safe.z : parseFloat(spawnCoords[2]),
            spawnId: parseInt(data.spawnIndex, 10),
        };

        global.spawnMenuSkipReadyFade = true;
        mp.events.call('client:OnSelectCharacterv2', uuid, parseInt(data.spawnIndex, 10));

        // safety: if server never fires ready, still leave the sky camera / black fade
        setTimeout(() => {
            if (!pendingSpawnFreeCamera) return;
            mp.events.call('client.spawnMenu.afterReady');
        }, 8000);
        setTimeout(() => {
            try {
                if (mp.game.cam.isScreenFadedOut()) mp.game.cam.doScreenFadeIn(0);
                global.FadeScreen(false, 0);
            } catch (e) {}
        }, 10000);
    } catch (e) {
        stopPlayerSwitchHard();
        spawnMenuSkyCameraActive = false;
        mp.events.callRemote('client_trycatch', 'player/spawnMenu', '__client_spawnMenu_confirm', e.toString());
    }
});

mp.events.add('client_spawnMenu_forceSpawn', (spawnIdStr, x, y, z) => {
    try {
        const uuid = pendingSpawnCharUuid;
        if (!uuid) return;

        const spawnId = parseInt(spawnIdStr, 10);
        // SWITCH_IN without SWITCH_OUT crashes the client — only switch-in if sky camera actually started.
        pendingSpawnFreeCamera = {
            needCameraIn: !!spawnMenuSkyCameraActive,
            x: parseFloat(x),
            y: parseFloat(y),
            z: parseFloat(z),
            spawnId,
        };

        global.spawnMenuSkipReadyFade = true;
        if (typeof global.spawnMenuActive === 'function' && global.spawnMenuActive()) {
            mp.events.call('client_menu_cancelSpawn');
        } else {
            const menu = spawnMenuMap.get('playerSpawnSelect');
            if (menu && menu.isOpen) {
                menu.cancelSpawn = false;
                closeSpawnMenu(menu);
                spawnMenuActive = false;
            }
        }
        
        spawnMenuOpening = false;
        
        if (typeof global.hideAuthBrowserForSpawn === 'function')
            global.hideAuthBrowserForSpawn();

        try {
            ensureSpawnMenuBrowser().active = false;
        } catch (e) {}

        mp.events.call('client:OnSelectCharacterv2', uuid, spawnId);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/spawnMenu', 'client_spawnMenu_forceSpawn', e.toString());
    }
});

gm.events.add('client.spawnMenu.afterReady', async () => {
    if (!pendingSpawnFreeCamera) return;

    const cam = pendingSpawnFreeCamera;
    pendingSpawnFreeCamera = null;
    pendingSpawnCharUuid = null;

    mp.events.call(
        '__client_spawnMenu_freeCamera',
        cam.needCameraIn,
        cam.x,
        cam.y,
        cam.z,
        cam.spawnId === 0
    );
});

global.spawnMenuActive = () => spawnMenuActive;
global.isSpawnMenuSkyCameraActive = () => spawnMenuSkyCameraActive;
