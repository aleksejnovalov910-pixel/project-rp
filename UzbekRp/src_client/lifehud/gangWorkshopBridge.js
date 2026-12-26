// Legacy gang-workshop remote events (own materials path from material item craft).
// Opening/closing is handled in fractions/fractionCraft.js.

gm.events.add('client.gangWorkshop.create', (index, type, source) => {
    try {
        if (new Date().getTime() - global.lastCheck < 50) return;
        global.lastCheck = new Date().getTime();
        mp.events.callRemote('server.gangWorkshop.create', global.gangWorkshopFracId || 0, global.pInt(index), global.pInt(type), global.pInt(source));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/gangWorkshopBridge', 'create', e.toString());
    }
});

gm.events.add('client.gangWorkshop.createArmor', (source) => {
    try {
        if (new Date().getTime() - global.lastCheck < 50) return;
        global.lastCheck = new Date().getTime();
        mp.events.callRemote('server.gangWorkshop.createArmor', global.pInt(source));
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/gangWorkshopBridge', 'createArmor', e.toString());
    }
});
