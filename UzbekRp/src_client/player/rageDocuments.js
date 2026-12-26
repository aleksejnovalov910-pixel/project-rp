let browser = null;
let ready = false;
let pending = null;
let visible = false;

const ensureBrowser = () => {
    if (browser && mp.browsers.exists(browser)) return browser;
    ready = false;
    browser = mp.browsers.new('package://rage-documents/index.html');
    return browser;
};

const applyPending = () => {
    if (!browser || !ready || !pending) return;
    const request = pending;
    pending = null;
    try {
        browser.execute('window.documentsUI.open(' + JSON.stringify(request.data) + ',' + JSON.stringify(request.type || 'passport') + ');');
        visible = true;
        if (typeof global.menuOpen === 'function') global.menuOpen();
        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/rageDocuments', 'applyPending', String(e));
    }
};

const openRageDocuments = (data, type) => {
    try {
        if (!data || typeof data !== 'object' || Array.isArray(data)) return;
        const nextType = type || (Array.isArray(data.availableTypes) && data.availableTypes[0]) || 'passport';
        pending = { data, type: nextType };
        ensureBrowser();
        applyPending();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/rageDocuments', 'openRageDocuments', String(e));
    }
};

const closeRageDocuments = () => {
    if (!visible) return;
    visible = false;
    try {
        if (browser && ready && mp.browsers.exists(browser))
            browser.execute('window.documentsUI.close();');
    } catch (e) {}
    if (typeof global.menuClose === 'function') global.menuClose();
    mp.gui.cursor.show(false, false);
};

gm.events.add('documents:ready', () => {
    ready = true;
    applyPending();
});

gm.events.add('client.rageDocuments.open', (payload, type) => {
    try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
        openRageDocuments(data, type);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/rageDocuments', 'client.rageDocuments.open', String(e));
    }
});

gm.events.add('documents:close', () => {
    closeRageDocuments();
});

gm.events.add('client.rageDocuments.close', () => {
    closeRageDocuments();
});

mp.keys.bind(0x1B, true, () => {
    if (visible) closeRageDocuments();
});

global.openRageDocuments = openRageDocuments;
global.closeRageDocuments = closeRageDocuments;
global.isRageDocumentsOpen = () => visible;
