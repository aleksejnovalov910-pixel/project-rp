const state = {
    carryingCrate: false,
};

gm.events.add('client.gunShopRobbery.setCarrying', (value) => {
    state.carryingCrate = value === true;
});

// HUD lives in LifeHUD quest box — no separate gunShopRobbery/hud.js
gm.events.add('client.gunShopRobbery.hud', () => {});
gm.events.add('client.gunShopRobbery.hudHide', () => {});

global.gunShopRobberyTryLoad = () => {
    try {
        if (!global.loggedin || global.chatActive || global.menuCheck()) return false;
        if (!state.carryingCrate) return false;

        mp.events.callRemote('server.gunShopRobbery.loadCrate');
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunShopRobbery', 'gunShopRobberyTryLoad', e.toString());
    }
    return false;
};
