mp.events.add("keysMinigame.start", () => {
    const browser = mp.browsers.new(`package://cef/KeysMinigameCef/index.html`);
    browser.execute(`app.init()`);

    global.menuOpen();
});

mp.events.add("keysMinigame.end", () => {

    global.menuClose();
    mp.events.callRemote("KachalkaProcessEnd");
});