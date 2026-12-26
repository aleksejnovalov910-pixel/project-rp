const spawnMenuBrowser = mp.browsers.new("package://SpawnMenu/index.html");
const spawnMenuMap = new Map();
let spawnMenuCursorCounter = 0;

function spawnMenuShowCursor(show) {
    if (typeof global.showCursor === "function") {
        global.showCursor(show);
        return;
    }
    mp.gui.cursor.show(show, show);
}

function spawnMenuHideUI(hide) {
    if (typeof global.hideUI === "function") {
        global.hideUI(hide);
        return;
    }
    if (global.mainBrowser) {
        global.mainBrowser.execute(`mainHud.isEnable = ${!hide};`);
    }
}

function spawnMenuDisableChatAndKeys(disable) {
    if (typeof global.disableChatAndKeys === "function") {
        global.disableChatAndKeys(disable);
        return;
    }
    global.disableKeys = disable;
}

const spawnBlockMapKey = () => {
    mp.game.controls.disableControlAction(0, 156, true);
    mp.game.controls.disableControlAction(0, 199, true);
    mp.game.controls.disableControlAction(0, 200, true);
};

function openSpawnMenu(menu, data) {
    menu.params = data;
    menu.beforeOpen(data);
    rpc.triggerBrowser(spawnMenuBrowser, "menuManager_menu_open", { menu: menu.page, data });
    if (menu.enableCursor && !menu.isOpen) {
        if (spawnMenuCursorCounter === 0) {
            spawnMenuShowCursor(true);
            mp.events.add("render", spawnBlockMapKey);
        }
        spawnMenuCursorCounter++;
    }
    menu.isOpen = true;
    menu.afterOpen(data);
}

function closeSpawnMenu(menu) {
    if (!menu.isOpen) return;
    rpc.triggerBrowser(spawnMenuBrowser, "menuManager_menu_close", menu.page);
    menu.onClose();
    menu.isOpen = false;
    if (menu.enableCursor) {
        spawnMenuCursorCounter--;
        if (spawnMenuCursorCounter === 0) {
            spawnMenuShowCursor(false);
            mp.events.remove("render", spawnBlockMapKey);
        }
    }
}

mp.events.add("client_spawnMenu_taskClose", function(page) {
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
        super("playerSpawnSelect");
        this.cancelSpawn = false;
        this.firstMove = true;
        this.needIn = false;

        mp.events.add("client_menu_selectSpawn", async (data) => {
            this.cancelSpawn = false;
            this.firstMove = true;
            this.needIn = false;
            spawnMenuDisableChatAndKeys(true);
            spawnMenuHideUI(true);

            let wait = 0;
            spawnMenuBrowser.execute("playerSpawnSelectMenu.vue.waitCamera = true;");
            mp.game.invoke("0xAAB3200ED59016BC", mp.players.local.handle, 0, 2);

            while (mp.game.invoke("0x470555300D10B2A5") !== 5 && wait < 60) {
                await mp.game.waitAsync(100);
                wait++;
            }

            spawnMenuBrowser.execute("playerSpawnSelectMenu.vue.waitCamera = false;");
            openSpawnMenu(this, data);
        });

        mp.events.add("__client_spawnMenu_moveCameraTo", async (x, y, z) => {
            spawnMenuBrowser.execute("playerSpawnSelectMenu.vue.waitCamera = true;");

            const dist = Math.sqrt(
                Math.pow(mp.players.local.position.x - x, 2) +
                Math.pow(mp.players.local.position.y - y, 2)
            );

            if (dist > 500) {
                if (!this.firstMove) {
                    mp.game.cam.doScreenFadeOut(300);
                    await mp.game.waitAsync(300);
                    mp.game.invoke("0x95C0A5BBDC189AA1");
                    mp.game.invoke("0xAAB3200ED59016BC", mp.players.local.handle, 513, 2);
                    await mp.game.waitAsync(200);
                    mp.game.cam.doScreenFadeIn(300);
                    await mp.game.waitAsync(350);
                }

                mp.players.local.setCoordsNoOffset(x, y, z + 1.1, false, false, false);
                mp.players.local.freezePosition(true);
                this.firstMove = false;
                this.needIn = false;

                let sceneWait = 0;
                mp.game.invoke("0xD4793DFF3AF2ABCD");
                mp.game.invoke("0xD8295AF639FD9CB8", mp.players.local.handle);
                while (!mp.game.invoke("0xDFA80CB25D0A19B3") && sceneWait < 60) {
                    await mp.game.waitAsync(100);
                    sceneWait++;
                }
            } else {
                mp.players.local.setCoordsNoOffset(x, y, z + 1.1, false, false, false);
                mp.players.local.freezePosition(true);
                this.needIn = true;
            }

            spawnMenuBrowser.execute("playerSpawnSelectMenu.vue.waitCamera = false;");
        });

        mp.events.add("__client_spawnMenu_freeCamera", async (needCameraIn, x, y, z) => {
            if (needCameraIn) {
                let wait = 0;
                if (this.needIn) {
                    mp.game.invoke("0xD8295AF639FD9CB8", mp.players.local.handle);
                    mp.game.invoke("0xAD5FDF34B81BFE79");
                    while (mp.game.invoke("0xD9D2CFFF49FAB35F") && wait < 60) {
                        await mp.game.waitAsync(100);
                        wait++;
                    }
                } else {
                    mp.game.invoke("0xAD5FDF34B81BFE79");
                    while (mp.game.invoke("0xD9D2CFFF49FAB35F") && wait < 60) {
                        await mp.game.waitAsync(100);
                        wait++;
                    }
                }
                mp.players.local.freezePosition(false);
                mp.game.invoke("0x95C0A5BBDC189AA1");
            } else {
                mp.game.cam.doScreenFadeOut(1500);
                await mp.game.waitAsync(1550);
                mp.game.invoke("0x95C0A5BBDC189AA1");
                await mp.game.waitAsync(500);
                mp.players.local.setCoordsNoOffset(x, y, z + 0.5, false, false, false);
                mp.players.local.freezePosition(true);
                mp.game.cam.doScreenFadeIn(1900);
                await mp.game.waitAsync(1200);
                mp.players.local.freezePosition(false);
            }

            spawnMenuHideUI(false);
        });

        mp.events.add("client_menu_cancelSpawn", () => {
            this.cancelSpawn = true;
            closeSpawnMenu(this);
            mp.game.invoke("0x95C0A5BBDC189AA1");
        });
    }

    afterOpen() {
        spawnMenuHideUI(true);
    }

    onClose() {
        spawnMenuDisableChatAndKeys(false);
    }
}

global.spawnMenuBrowser = spawnMenuBrowser;
new PlayerSelectSpawnMenu();
