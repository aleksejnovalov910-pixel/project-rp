let minigameBrowser = null;
function ensureFishingBrowser() {
    if (minigameBrowser && mp.browsers.exists(minigameBrowser)) return minigameBrowser;
    minigameBrowser = mp.browsers.new(`http://package/interface/modules/FishingMinigame/index.html`);
    return minigameBrowser;
}

global.fishingShopOpen = false;

mp.events.add("client.fishing.minigame.open", (a = 1, b = 1) => {
    const browser = ensureFishingBrowser();
    browser.active = true;
    const skill = Math.max(1, Math.min(4, Number(a) || 1));
    const diff = Math.max(1, Math.min(3, Number(b) || 1));
    browser.execute(`startFishingGame(${skill}, ${diff})`);
    global.menuOpen();
});

mp.events.add("client.fishing.minigame.end", (state) => mp.events.callRemote("server.fishing.minigame.end", state));

mp.events.add("client.fishing.minigame.close", () => {
    global.menuClose();
    ensureFishingBrowser().active = false;
});

mp.events.add("client.fishing.store.open", (items) => {
    try {
        if (global.menuCheck()) return;
        if (typeof global.lifeHudOpenMenu !== "function") return;
        global.fishingShopOpen = true;
        global.lifeHudOpenMenu("shop_247", items);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "jobs/fishing", "client.fishing.store.open", e.toString());
    }
});

mp.events.add("client.fishing.store.action", (category, index, value, payType) => {
    mp.events.callRemote("server.fishing.store.action", category, index, value, payType || 0);
});

mp.events.add("client.fishing.spot.state", (state) => {
    if (typeof global.spawnMenuActive === 'function' && global.spawnMenuActive()) return;
    if (state && typeof global.lifeHudForceBoot === 'function') global.lifeHudForceBoot(0);
    const visible = !!state;
    mp.gui.emmit(`window.rpc && window.rpc.trigger && window.rpc.trigger('__infoPanel_toggleStatusIco', ['fishing', ${visible}]);`);
    mp.gui.emmit(`window.UI_infoPanel_toggleStatusIco && window.UI_infoPanel_toggleStatusIco('fishing', ${visible});`);
});
