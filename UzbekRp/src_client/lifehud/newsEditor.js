const WEAZEL_NEWS_FRACTION_ID = 15;
let newsEventBlip = null;

function parsePayload(raw) {
    if (raw && typeof raw === 'object') return raw;
    try {
        return JSON.parse(String(raw || '{}'));
    } catch (e) {
        return {};
    }
}

function openNewsMenu(name, raw) {
    const payload = parsePayload(raw);
    if (typeof global.lifeHudOpenMenu !== 'function') return;
    global.lifeHudOpenMenu(name, payload);
    global.menuOpen();
}

function emitNewsEdit(code) {
    try {
        mp.gui.emmit(`(function(){var m=window.menuManagerMap&&window.menuManagerMap.get('faction_news_edit');if(m&&m.vue){${code}}})()`);
    } catch (e) {}
}

gm.events.add('client.factionNews.openEditor', (payload) => openNewsMenu('faction_news_edit', payload));
gm.events.add('client.factionNews.openBoss', (payload) => openNewsMenu('faction_news_boss', payload));

gm.events.add('client.factionNews.ad.add', (payload) => {
    const ad = parsePayload(payload);
    emitNewsEdit(`m.vue.addNewAd(${JSON.stringify(ad)});`);
});

gm.events.add('client.factionNews.ad.remove', (id) => {
    emitNewsEdit(`m.vue.removeAdById(${Number(id) || 0});`);
});

gm.events.add('client.factionNews.ad.status', (id, status) => {
    emitNewsEdit(`m.vue.updateAdStatus({uid:${Number(id) || 0},status:${status ? 'true' : 'false'}});`);
});

gm.events.add('client.factionNews.sms', (payload) => {
    const sms = parsePayload(payload);
    emitNewsEdit(`m.vue.smsList.push(${JSON.stringify(sms)});`);
});

gm.events.add('client.factionNews.fund', (amount) => {
    emitNewsEdit(`m.vue.activityFund=${Math.max(0, Number(amount) || 0)};`);
});

gm.events.add('client.factionNews.eventBlip', (sprite, x, y, z) => {
    if (newsEventBlip) {
        newsEventBlip.destroy();
        newsEventBlip = null;
    }
    sprite = Number(sprite);
    if (sprite < 0) return;
    newsEventBlip = mp.blips.new(sprite, new mp.Vector3(Number(x), Number(y), Number(z)), {
        name: 'Мероприятие Weazel News',
        color: 1,
        scale: 0.9,
        shortRange: false,
        dimension: 0,
    });
});

