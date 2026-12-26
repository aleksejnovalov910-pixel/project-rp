const
    clientName = "client.org.create.",
    rpcName = "rpc.org.create.",
    serverName = "server.org.create.";

let isOpenCreateOrg = false;

function parseCreateOrgPayload(payload) {
    if (payload == null) return { money: 0, dp: 2000 };
    if (typeof payload === 'object') return payload;
    if (typeof payload === 'number') return { money: payload, dp: 2000 };

    try {
        const parsed = JSON.parse(payload);
        if (typeof parsed === 'number') return { money: parsed, dp: 2000 };
        return parsed;
    } catch (e) {
        const money = parseInt(payload, 10);
        return { money: Number.isFinite(money) ? money : 0, dp: 2000 };
    }
}

gm.events.add(clientName + "init", (payload) => {
    if (global.menuCheck() || isOpenCreateOrg) return;

    global.menuOpen();
    isOpenCreateOrg = true;

    const viewData = parseCreateOrgPayload(payload);
    mp.gui.emmit(`window.router.setView("FractionsCreate", ${JSON.stringify(viewData)})`);
});

gm.events.add(clientName + "close", () => {
    if (!isOpenCreateOrg) return;

    global.menuClose();
    mp.gui.emmit('window.router.setHud()');
    isOpenCreateOrg = false;
});

gm.events.add(clientName + "buy", (orgName, payMethod) => {
    if (!global.antiFlood("table.missionUse", 500))
        return;

    mp.events.callRemote(serverName + "buy", false, orgName, parseInt(payMethod, 10) || 0);
});
