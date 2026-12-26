const callRemote = mp.events.callRemote;
const browsers = mp.browsers;

const PM_BLOCK_URL = "package://cef/PmBlock/index.html";

let pmBlockBrowser = null;
let isPmBlockActive = false;
let pmBlockMenuOpened = false;
let pendingPmBlockPayload = null;

const ensurePmBlockBrowserInput = (browser) => {
    if (!browser || !mp.browsers.exists(browser)) return;
    try {
        browser.markAsChat = false;
        browser.active = true;
        if (typeof browser.mouseInputEnabled !== "undefined") {
            browser.mouseInputEnabled = true;
        }
        if (typeof browser.inputEnabled !== "undefined") {
            browser.inputEnabled = true;
        }
    } catch (e) {}
};

const bootPmBlockInBrowser = (browser, data) => {
    if (!browser || !mp.browsers.exists(browser)) return;

    const payload = typeof data === "string"
        ? data
        : JSON.stringify(data || {});

    browser.execute(`UI_pmBlock_show(JSON.parse(${JSON.stringify(payload)}))`);
};

const schedulePmBlockBoot = (browser, data) => {
    pendingPmBlockPayload = data;
    [0, 120, 350, 700].forEach((ms) => {
        setTimeout(() => {
            if (!isPmBlockActive || !pendingPmBlockPayload) return;
            if (!browser || !mp.browsers.exists(browser)) return;
            ensurePmBlockBrowserInput(browser);
            bootPmBlockInBrowser(browser, pendingPmBlockPayload);
        }, ms);
    });
};

const openPmBlockMenu = () => {
    if (pmBlockMenuOpened) return;
    if (typeof global.menuOpen === "function") {
        global.menuOpen(true);
        pmBlockMenuOpened = true;
    }
};

const closePmBlockCursor = () => {
    if (!pmBlockMenuOpened) return;
    global.menuOpened = false;
    mp.gui.cursor.visible = false;
    pmBlockMenuOpened = false;
};

const normalizePmBlockPayload = (payload) => {
    if (payload == null || payload === "") return { message: "" };

    if (typeof payload === "string") {
        try {
            return JSON.parse(payload);
        } catch (e) {
            return { message: payload };
        }
    }

    return payload;
};

const showPmBlock = (payload) => {
    try {
        const data = normalizePmBlockPayload(payload);

        if (!pmBlockBrowser || !mp.browsers.exists(pmBlockBrowser)) {
            pmBlockBrowser = browsers.new(`${PM_BLOCK_URL}?v=${Date.now()}`);
        }

        if (!pmBlockBrowser) return;

        ensurePmBlockBrowserInput(pmBlockBrowser);
        isPmBlockActive = true;
        pendingPmBlockPayload = data;

        bootPmBlockInBrowser(pmBlockBrowser, data);
        schedulePmBlockBoot(pmBlockBrowser, data);

        mp.events.call("freeze", true);
        openPmBlockMenu();
    } catch (e) {
        callRemote("client_trycatch", "admin/proverka", "showPmBlock", e.toString());
    }
};

const hidePmBlock = () => {
    try {
        pendingPmBlockPayload = null;
        isPmBlockActive = false;

        if (pmBlockBrowser && mp.browsers.exists(pmBlockBrowser)) {
            pmBlockBrowser.execute("UI_pmBlock_hide()");
            pmBlockBrowser.active = false;
        }

        closePmBlockCursor();
        mp.events.call("freeze", false);
    } catch (e) {
        callRemote("client_trycatch", "admin/proverka", "hidePmBlock", e.toString());
    }
};

const registerPmBlockEvent = (eventName, handler) => {
    mp.events.add(eventName, handler);
    if (typeof gm !== "undefined" && gm.events && typeof gm.events.add === "function") {
        gm.events.add(eventName, handler);
    }
};

registerPmBlockEvent("client.pm_block.show", (payload) => {
    showPmBlock(payload);
});

registerPmBlockEvent("client.pm_block.hide", () => {
    hidePmBlock();
});

registerPmBlockEvent("client.proverka.show", (payload) => {
    showPmBlock(payload);
});

registerPmBlockEvent("client.proverka.hide", () => {
    hidePmBlock();
});

registerPmBlockEvent("client.pm_block.acknowledge", () => {
    try {
        if (!isPmBlockActive) return;

        if (pmBlockBrowser && mp.browsers.exists(pmBlockBrowser)) {
            pmBlockBrowser.execute("UI_pmBlock_acknowledged()");
        }

        closePmBlockCursor();
        callRemote("server.pm_block.acknowledge");
    } catch (e) {
        callRemote("client_trycatch", "admin/proverka", "client.pm_block.acknowledge", e.toString());
    }
});

mp.events.add("browserDomReady", (browser) => {
    try {
        if (!pmBlockBrowser || browser !== pmBlockBrowser || !pendingPmBlockPayload) return;
        ensurePmBlockBrowserInput(browser);
        bootPmBlockInBrowser(browser, pendingPmBlockPayload);
    } catch (e) {
        callRemote("client_trycatch", "admin/proverka", "browserDomReady", e.toString());
    }
});

global.isPmBlockActive = () => isPmBlockActive;
