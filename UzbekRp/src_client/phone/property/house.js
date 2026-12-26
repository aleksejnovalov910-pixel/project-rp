const
    clientName = "client.phone.house.",
    rpcName = "rpc.phone.house.",
    serverName = "server.phone.house.";

gm.events.add(clientName + "load", () => {
    mp.events.callRemote(serverName + "load");
});

let menuAccess = {};
let residentsData = {};
let houseData = {};
let garagesData = {};
let houseFurnitures = [];

let isCloseRemote = false;
let pendingHouseDataResolve = null;
let pendingHouseDataTimer = null;

gm.events.add(clientName + "init", (_menuAccess, carsData, _residentsData, _houseData, housePos, _garagesData, _houseFurnitures) => {
    menuAccess = JSON.parse(_menuAccess)
    residentsData = JSON.parse(_residentsData);
    houseData = JSON.parse(_houseData);
    garagesData = JSON.parse(_garagesData);
    houseFurnitures = JSON.parse(_houseFurnitures);


    houseData = JSON.parse (_houseData);
    if (houseData && Object.values (houseData) && Object.values (houseData).length) {
        housePos = JSON.parse (housePos);

        houseData.area = global.getAreaName (housePos.x, housePos.y, housePos.z);
    }

    global.phoneEmit('phoneHouseInit');


    //
    mp.events.call("client.phone.cars.init", carsData, menuAccess.includes("inGarage"), menuAccess.includes("sell"));

    isCloseRemote = menuAccess.includes("inPark")

    if (pendingHouseDataResolve) {
        clearTimeout(pendingHouseDataTimer);
        pendingHouseDataTimer = null;
        pendingHouseDataResolve(true);
        pendingHouseDataResolve = null;
    }
});


gm.events.add(clientName + "close", () => {//+
    if (isCloseRemote)
        mp.events.callRemote('server.house.close');

    isCloseRemote = false;
});

rpc.register(rpcName + "getStats", () => {
    return JSON.stringify(menuAccess);
});

rpc.register(rpcName + "houseData", () => {
    return JSON.stringify(houseData);
});

rpc.register(rpcName + "houseFurnitures", () => {
    return JSON.stringify(houseFurnitures);
});

rpc.register(rpcName + "residentsData", () => {
    return JSON.stringify(residentsData);
});

rpc.register(rpcName + "garagesData", () => {
    return JSON.stringify(garagesData);
});

global.refreshPhoneHouseData = function refreshPhoneHouseData(timeout = 1200) {
    if (pendingHouseDataResolve) {
        clearTimeout(pendingHouseDataTimer);
        pendingHouseDataResolve(false);
        pendingHouseDataResolve = null;
    }

    mp.events.callRemote(serverName + "load");

    return new Promise((resolve) => {
        pendingHouseDataResolve = resolve;
        pendingHouseDataTimer = setTimeout(() => {
            if (!pendingHouseDataResolve) return;
            pendingHouseDataResolve(false);
            pendingHouseDataResolve = null;
            pendingHouseDataTimer = null;
        }, timeout);
    });
};

//


gm.events.add(clientName + "fUse", (id, type) => {//+

    if (type)
        mp.events.call('client.phone.close');

    mp.events.callRemote('server.house.furniture.use', id, type);
    gm.discord(translateText("Пользуется мебелью"));
});

gm.events.add(clientName + "action", (action) => {//+
    mp.events.call('client.phone.close');

    mp.events.callRemote('server.house.action', action);
});

gm.events.add(clientName + "openPark", () => {//+
    mp.events.call('client.phone.close');

    mp.events.call('client.parking.open');
});


gm.events.add(clientName + "fBuy", (name) => {//+
    mp.events.call('client.phone.close');
    mp.events.callRemote('server.house.furniture.buy', name);
    gm.discord(translateText("Покупает мебель в дом"));
});

gm.events.add(clientName + "rAccess", (name, action) => {//+
    mp.events.callRemote('server.house.resident.access', name, action);
});

gm.events.add(clientName + "rDell", (name) => {//+
    mp.events.call('client.phone.close');
    mp.events.callRemote('server.house.resident.dell', name);
});