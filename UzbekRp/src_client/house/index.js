gm.events.add('client.parking.open', async () => {
	try
	{
        if (global.menuOpened && typeof global.menuClose === 'function') {
            global.menuClose();
            mp.gui.emmit(`try { if (window.router && window.router.setHud) window.router.setHud(); } catch(e) {}`);
        }
        await global.awaitMenuCheck ();
        if (typeof global.refreshPhoneHouseData === 'function') {
            await global.refreshPhoneHouseData(1500);
        }

        global.menuOpen(true);
        mp.gui.emmit(
            `window.router.setView("HouseMenu")`
        );

	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "house/index", "client.house.open", e.toString());
	}
});

gm.events.add('client.parking.close', () => {//+
    mp.gui.emmit(`window.router.setHud();`);
    global.menuClose();
})

gm.events.add('client.garage.parking', (number, place) => {//+
    mp.events.callRemote('server.garage.parking', number, place);
});

//gm.events.add('client.parking.confirm', (sqlId, place) => {//+
//    mp.gui.emmit(`window.events.callEvent("cef.parking.confirm", ${sqlId}, ${place})`);
//});

gm.events.add('client.parking.updateCar', (json) => {//+
    mp.gui.emmit(`window.events.callEvent("cef.parking.carsData", '${json}')`);
    mp.gui.emmit(`window.events.callEvent("cef.parking.confirm")`);
});

gm.events.add('client.vehicle.action', (number, action) => {//+
    if (action === "sell")
        mp.events.call('client.house.close');

    mp.events.callRemote('server.vehicle.action', number, action);
});

gm.events.add('client.garage.update', () => {//+
    mp.events.call('client.house.close');
    mp.events.callRemote('server.garage.update');
});

//

function parseHouseInfoData(data) {
    if (typeof data === 'string') {
        try {
            return JSON.parse(data);
        } catch (e) {
            return {};
        }
    }
    return data && typeof data === 'object' ? data : {};
}

function openHouseInfoMenu(data) {
    const parsed = parseHouseInfoData(data);

    if (parsed && parsed.propertyType === 'apartment') {
        if (typeof global.openApartmentDoorMenu === 'function') {
            global.openApartmentDoorMenu(parsed);
            return;
        }
    }

    if (typeof global.openHouseDoorMenu === 'function') {
        global.openHouseDoorMenu(parsed);
        return;
    }

    if (global.menuCheck()) return;

    if (typeof global.cefPrepareForMenu === 'function') {
        global.cefPrepareForMenu();
    }
    global.menuOpen(true);
    gm.discord(translateText("Присматривает дом"));

    const viewData = typeof data === 'string' ? data : JSON.stringify(parsed || {});
    mp.gui.emmit(`window.router && window.router.setView && window.router.setView("HouseBuy", ${JSON.stringify(viewData)})`);
}

gm.events.add('client.houseinfo.open', openHouseInfoMenu);
mp.events.add('client.houseinfo.open', openHouseInfoMenu);

gm.events.add('client.houseinfo.close', () => {//+
    if (typeof global.closeHouseDoorMenu === 'function') global.closeHouseDoorMenu();
    if (typeof global.closeApartmentsBuyMenu === 'function') global.closeApartmentsBuyMenu();
    global.menuClose();
    mp.gui.emmit(`window.router.setHud()`);
});

gm.events.add('client.houseinfo.action', (action) => {//+
    mp.events.call('client.houseinfo.close');
    mp.events.callRemote('server.houseinfo.action', action);
});

//////////////////////

gm.events.add('client.furniture.open', (json) => {//+
    if (global.menuCheck()) return;
    global.menuOpen();
    gm.discord(translateText("Присматривает мебель"));
    mp.gui.emmit(
        `window.router.setView("HouseFurniture", '${json}')`
    );
});

gm.events.add('client.furniture.buy', (name, type) => {//+
    mp.events.callRemote('server.furniture.buy', name, type);
});

gm.events.add('client.furniture.close', () => {//+
    global.menuClose();
    mp.gui.emmit(`window.router.setHud()`);
});

//


gm.events.add('client.vehicleair.open', (json) => {//+
    if (global.menuCheck()) return;
    global.menuOpen();
    gm.discord(translateText("В магазине вертолётов"));
    mp.gui.emmit(
        `window.router.setView("VehicleAir", '${json}')`
    );
});

gm.events.add('client.vehicleair.exit', () => {//+
    mp.gui.emmit(`window.router.setHud();`);
    global.menuClose();
})