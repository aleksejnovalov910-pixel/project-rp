const
    clientName = "client.phone.taxijob.",
    rpcName = "rpc.phone.taxijob.",
    serverName = "server.phone.taxijob.";


let selectedOrders = {};
let selectedOrderId = -1;
let orders = []
global.isInitTaxiList = false;

gm.events.add(clientName + "init", (json) => {
    orders = [];

    const playerPos = global.localplayer.position;

    json = JSON.parse(json);
    json.forEach((item) => {

        let newItem = {};

        newItem.id = item[0];
        newItem.name = item[1];
        newItem.pos = new mp.Vector3(item[2], item[3], item[4]);
        newItem.dist = Math.round(global.vdist2(newItem.pos, playerPos, true));
        newItem.aStreet = global.getStreetName(newItem.pos.x, newItem.pos.y, newItem.pos.z);
        newItem.aArea = global.getAreaName(newItem.pos.x, newItem.pos.y, newItem.pos.z);
        newItem.area = global.getStreetName(newItem.pos.x, newItem.pos.y, newItem.pos.z) + " - " + global.getAreaName(newItem.pos.x, newItem.pos.y, newItem.pos.z);

        orders.push(newItem);
    });

    global.isInitTaxiList = true;
    global.phoneEmit('phone.taxi.getMenu');
    mp.events.call('client.taxi.kpk.update', buildKpkPayload());
});

function buildKpkPayload() {
    const list = orders.map((item) => ({
        id: item.id,
        street: item.aStreet || item.area || '',
        dist: item.dist,
        free: !global.isTaxiOrder || selectedOrderId !== item.id,
        position: { x: item.pos.x, y: item.pos.y, z: item.pos.z },
    }));

    return JSON.stringify({
        list,
        my: global.isTaxiOrder ? selectedOrderId : -1,
    });
}

global.taxiKpkBuildPayload = buildKpkPayload;




gm.events.add(clientName + "jobEnd", () => {
    orders = [];

    global.isInitTaxiList = false;
    global.phoneEmit('phone.taxi.getMenu');
});

gm.events.add(clientName + "add", (id, name, posX, posY, posZ) => {
    if (!global.isInitTaxiList)
        return;

    const playerPos = mp.players.local.position;

    let newItem = {};

    newItem.id = id;
    newItem.name = name;
    newItem.pos = new mp.Vector3(posX, posY, posZ);
    newItem.dist = Math.round(global.vdist2(newItem.pos, playerPos, true));
    newItem.aStreet = global.getStreetName(newItem.pos.x, newItem.pos.y, newItem.pos.z);
    newItem.aArea = global.getAreaName(newItem.pos.x, newItem.pos.y, newItem.pos.z);
    newItem.area = global.getStreetName(newItem.pos.x, newItem.pos.y, newItem.pos.z) + " - " + global.getAreaName(newItem.pos.x, newItem.pos.y, newItem.pos.z);

    orders.push(newItem);

    global.phoneEmit('phone.taxijob.update');
    mp.events.call('client.taxi.kpk.update', buildKpkPayload());

    mp.gui.chat.push(translateText("!{#00a86b}[ДИСПЕТЧЕР]: !{#ffffff}Игрок {0} вызвал такси !{#ffcc00}({1}м)!{#ffffff}. Откройте телефон чтобы принять вызов", name, newItem.dist));
    mp.events.call('phone.notify', 228, translateText("Появился новый заказ! :)"), 4);
});

gm.events.add(clientName + "dell", (id) => {
    if (!global.isInitTaxiList)
        return;

    const index = orders.findIndex(o => o.id === id);

    if (orders [index])
        orders.splice(index, 1);

    global.phoneEmit('phone.taxijob.update');
    mp.events.call('client.taxi.kpk.update', buildKpkPayload());
});

gm.events.add(clientName + "take", (id) => {
    if (!global.isInitTaxiList)
        return;

    const index = orders.findIndex(o => o.id === id);

    if (orders [index])
        mp.events.callRemote(serverName + "take", id);
});

gm.events.add(clientName + "cancel", () => {
    mp.events.callRemote("server.phone.taxi.cancel");
});

gm.events.add(clientName + "successCancel", () => {
    selectedOrders = {};
    selectedOrderId = -1;
    global.isTaxiOrder = false;
    global.phoneEmit('phone.taxijob.load');
    mp.events.call('client.taxi.kpk.update', buildKpkPayload());
});

gm.events.add(clientName + "load", () => {
    mp.events.callRemote(serverName + "load");
});

global.isTaxiOrder = false;

gm.events.add(clientName + "initSelect", (_selectedOrders, isTake) => {
    _selectedOrders = JSON.parse(_selectedOrders);

    selectedOrders = {};

    const playerPos = mp.players.local.position;

    if (_selectedOrders && _selectedOrders.length) {
        selectedOrders.name = _selectedOrders[0];
        global.isTaxiOrder = true;
        const matched = orders.find((o) => o.name === selectedOrders.name);
        selectedOrderId = matched ? matched.id : -1;

        selectedOrders.pos = new mp.Vector3(_selectedOrders[1], _selectedOrders[2], _selectedOrders[3]);
        if (isTake)
            mp.events.call('createWaypoint', selectedOrders.pos.x, selectedOrders.pos.y);
        selectedOrders.dist = Math.round(global.vdist2(selectedOrders.pos, playerPos, true));

        selectedOrders.aStreet = global.getStreetName(selectedOrders.pos.x, selectedOrders.pos.y, selectedOrders.pos.z);
        selectedOrders.aArea = global.getAreaName(selectedOrders.pos.x, selectedOrders.pos.y, selectedOrders.pos.z);
        selectedOrders.area = global.getStreetName(selectedOrders.pos.x, selectedOrders.pos.y, selectedOrders.pos.z) + " - " + global.getAreaName(selectedOrders.pos.x, selectedOrders.pos.y, selectedOrders.pos.z);
    }

    global.phoneEmit('phone.taxijob.load');
    mp.events.call('client.taxi.kpk.update', buildKpkPayload());
});


rpc.register(rpcName + "getList", () => {
    return JSON.stringify(orders);
});

rpc.register(rpcName + "getSelect", () => {
    return JSON.stringify(selectedOrders);
});