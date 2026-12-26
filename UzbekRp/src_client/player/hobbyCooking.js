let cookBrowser = null;

function ensureCookBrowser() {
    if (cookBrowser) return cookBrowser;
    cookBrowser = mp.browsers.new('package://interface/hobby/cooking.html');
    return cookBrowser;
}

gm.events.add('client.hobbyCooking.open', (lvl, recipesJson) => {
    try {
        const b = ensureCookBrowser();
        mp.gui.cursor.visible = true;
        const payload = typeof recipesJson === 'string' ? recipesJson : JSON.stringify(recipesJson || []);
        b.execute(`openCooking(${Number(lvl) || 0}, ${payload})`);
    } catch (e) {
        // Fallback: cook first available via chat
        mp.events.callRemote('server.hobbyCooking.cook', 'vegsalad');
    }
});

gm.events.add('client.hobbyCooking.cook', (id) => {
    mp.events.callRemote('server.hobbyCooking.cook', String(id || ''));
});

gm.events.add('client.hobbyCooking.close', () => {
    mp.gui.cursor.visible = false;
    try { if (cookBrowser) cookBrowser.execute('closeCooking()'); } catch (e) {}
});
