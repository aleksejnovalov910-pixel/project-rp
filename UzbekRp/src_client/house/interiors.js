global.canOpenHouseMenu = false;
global.currentHouseInteriorId = -1;

function setHouseInteriorState(isInside, houseId = -1) {
    global.canOpenHouseMenu = !!isInside;
    global.currentHouseInteriorId = isInside ? (parseInt(houseId, 10) || -1) : -1;
}

gm.events.add('client.house.enterInterior', (houseId) => {
    setHouseInteriorState(true, houseId);
});

gm.events.add('client.house.exitInterior', () => {
    setHouseInteriorState(false);
});

gm.events.add('client.house.enterGarage', () => {
    try {
        mp.game.cam.doScreenFadeOut(400);
        setTimeout(() => {
            mp.game.cam.doScreenFadeIn(800);
        }, 450);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/interiors', 'client.house.enterGarage', e.toString());
    }
});

gm.events.add('client.house.exitGarage', () => {
    try {
        mp.game.cam.doScreenFadeOut(400);
        setTimeout(() => {
            mp.game.cam.doScreenFadeIn(800);
        }, 450);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/interiors', 'client.house.exitGarage', e.toString());
    }
});
