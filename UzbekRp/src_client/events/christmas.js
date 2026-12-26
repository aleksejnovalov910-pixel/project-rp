let browser = null;
function ensureChristmasBrowser() {
    if (browser && mp.browsers.exists(browser)) return browser;
    browser = mp.browsers.new('http://package/interface/modules/ChristmasEvent/index.html');
    return browser;
}

mp.events.add("client.christmas.gift.open", (type, name, data) => {
    ensureChristmasBrowser().execute(`GiftUI.open('${type}', '${name}', '${data}')`);
    global.menuOpen();
});

mp.events.add("client.christmas.gift.close", () => {
    ensureChristmasBrowser().execute(`GiftUI.reset()`);
    global.menuClose();
});

mp.events.add("client.christmas.exChanger.action", (index) => mp.events.callRemote("server.christmas.exChanger.action", index));

mp.events.add("client.christmas.exChanger.open", (name, items) => {
    ensureChristmasBrowser().execute(`ExChangerUI.open('${name}', ${items})`);
    global.menuOpen();
});

mp.events.add("client.christmas.exChanger.close", () => {
    ensureChristmasBrowser().execute(`ExChangerUI.reset()`);
    global.menuClose();
});
