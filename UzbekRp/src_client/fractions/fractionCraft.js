// Fraction crafting — lifehud "faction_gang_workshop" (1:1 Damp UI).
// Server sends pre-formatted payload via client.lifehud.gangWorkshop.open.

let fractionCraftOpen = false;

function parseCraftPayload(raw) {
    if (raw == null) return null;
    if (typeof raw === 'string') {
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }
    return raw;
}

function openFractionCraftMenu(payload) {
    const data = parseCraftPayload(payload);
    if (!data) return;

    fractionCraftOpen = true;
    if (typeof global.setBusinessShopNotify === 'function') {
        global.setBusinessShopNotify(true);
    }

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('faction_gang_workshop', data);
    }
}

function closeFractionCraftMenu() {
    if (!fractionCraftOpen) return;
    fractionCraftOpen = false;
    if (typeof global.setBusinessShopNotify === 'function') {
        global.setBusinessShopNotify(false);
    }
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('faction_gang_workshop');
    }
    global.menuClose();
}

global.closeFractionCraftMenu = closeFractionCraftMenu;

gm.events.add('client.fractions.crafting.open', (name, items) => {
    try {
        const list = parseCraftPayload(items);
        if (!Array.isArray(list)) return;

        // Legacy fallback: raw CraftItem[] from older server builds.
        openFractionCraftMenu({
            mode: 'legacyItems',
            fractionName: name,
            items: list,
        });
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fractionCraft', 'open', e.toString());
    }
});

gm.events.add('client.lifehud.gangWorkshop.open', (fId, dataJson) => {
    try {
        const payload = parseCraftPayload(dataJson);
        if (!payload) return;
        if (typeof payload === 'object') {
            payload.mode = payload.mode || 'table';
            payload.fractionId = Number(fId) || 0;
        }
        global.gangWorkshopFracId = Number(fId) || 0;
        openFractionCraftMenu(payload);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fractionCraft', 'lifehud.open', e.toString());
    }
});

gm.events.add('client.fractions.crafting.close', () => {
    closeFractionCraftMenu();
});

gm.events.add('client.lifehud.gangWorkshop.close', () => {
    closeFractionCraftMenu();
});

gm.events.add('client.fractions.crafting.do', (index) => {
    try {
        if (new Date().getTime() - global.lastCheck < 50) return;
        global.lastCheck = new Date().getTime();
        mp.events.callRemote('server.fractions.crafting.do', global.pInt(index));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fractionCraft', 'do', e.toString());
    }
});
