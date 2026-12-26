global.businessShopNotify = false;

global.setBusinessShopNotify = (state) => {
    global.businessShopNotify = !!state;
};

const mapLifeHudNotifyType = (type) => {
    if (type === 'error') return 'error';
    if (type === 'success') return 'success';
    if (type === 'warning') return 'warning';
    return 'info';
};

const sendLifeHudNotify = (type, msg) => {
    if (!msg) return;
    const text = String(msg);
    const uiType = mapLifeHudNotifyType(type);
    const now = Date.now();
    if (!global.__lifeHudNotifyDedupe) global.__lifeHudNotifyDedupe = { key: '', at: 0 };
    const dedupeKey = `${uiType}|${text}`;
    if (global.__lifeHudNotifyDedupe.key === dedupeKey && now - global.__lifeHudNotifyDedupe.at < 500) {
        return;
    }
    global.__lifeHudNotifyDedupe = { key: dedupeKey, at: now };
    mp.gui.emmit(
        `window.UI_notify_send && window.UI_notify_send(${JSON.stringify(uiType)}, ${JSON.stringify(text)})`
    );
};

global.pushBusinessShopNotify = (type, msg) => {
    sendLifeHudNotify(type, msg);
};

global.pushLifeHudDefaultNotify = (type, msg) => {
    if (!msg) return;
    if (global.businessShopNotify) {
        global.pushBusinessShopNotify(type, msg);
        return;
    }
    const text = String(msg);
    const uiType = type === 'error' ? 'error' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'info';
    const now = Date.now();
    if (!global.__lifeHudNotifyDedupe) global.__lifeHudNotifyDedupe = { key: '', at: 0 };
    const dedupeKey = `${uiType}|${text}`;
    if (global.__lifeHudNotifyDedupe.key === dedupeKey && now - global.__lifeHudNotifyDedupe.at < 500) {
        return;
    }
    global.__lifeHudNotifyDedupe = { key: dedupeKey, at: now };
    mp.gui.emmit(
        `window.UI_notify_send && window.UI_notify_send(${JSON.stringify(uiType)}, ${JSON.stringify(text)})`
    );
};
