const Demorganbrowser = mp.browsers.new(`http://package/hosty_jail/index.html?v=5`);
Demorganbrowser.active = false;

function unwrapDemorganValue(value) {
    if (value == null) return "";
    const raw = String(value);
    try {
        const parsed = JSON.parse(raw);
        return parsed == null ? "" : String(parsed);
    } catch (e) {
        return raw.replace(/^"+|"+$/g, "");
    }
}

function escapeForBrowser(value) {
    return String(value)
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "");
}

mp.events.add("client.go.demorgan", (type, time, reason, admin) => {
    try {
        Demorganbrowser.active = true;
        Demorganbrowser.execute(`Demorgan.Open()`);

        const safeType = escapeForBrowser(unwrapDemorganValue(type));
        const safeTime = escapeForBrowser(unwrapDemorganValue(time));
        const safeReason = escapeForBrowser(unwrapDemorganValue(reason));
        const safeAdmin = escapeForBrowser(unwrapDemorganValue(admin));

        Demorganbrowser.execute(`Demorgan.type='${safeType}'`);
        Demorganbrowser.execute(`Demorgan.demorgantime='${safeTime}'`);
        Demorganbrowser.execute(`Demorgan.demorganadmin='${safeAdmin}'`);
        Demorganbrowser.execute(`Demorgan.demorganreason='${safeReason}'`);
    } catch (e) {}
});

mp.events.add("client.demorgan.sound", () => {
    try {
        if (Demorganbrowser) {
            setTimeout(() => Demorganbrowser.execute(`Demorgan.playSlapSound()`), 300);
        }
    } catch (e) {}
});

mp.events.add("client.stop.demorgan", () => {
    Demorganbrowser.execute(`Demorgan.Close()`);
    Demorganbrowser.active = false;
});

mp.events.add("client.demorgan.updateTime", (time) => {
    Demorganbrowser.execute(`Demorgan.demorgantime='${escapeForBrowser(unwrapDemorganValue(time))}'`);
});

mp.events.add("client.demorgan.turner.start", () => {
    global.menuOpen();
    mp.gui.emmit(`window.router.setView('PlayerPrisonTurner')`);
});

mp.events.add("client.demorgan.turner.finish", (success) => {
    global.menuClose();
    mp.gui.emmit(`window.router.setHud()`);
    mp.events.callRemote("server.demorgan.turner.finish", success);
});

mp.events.add("client.demorgan.seamstress.start", () => {
    global.menuOpen();
    mp.gui.emmit(`window.router.setView('PlayerPrisonSeamstress')`);
});

mp.events.add("client.demorgan.seamstress.finish", (success) => {
    global.menuClose();
    mp.gui.emmit(`window.router.setHud()`);
    mp.events.callRemote("server.demorgan.seamstress.finish", success);
});

const DEMORGAN_CENTER = new mp.Vector3(1721.23, 2570.77, 44.68);
const DEMORGAN_RADIUS = 50;

mp.events.add("render", () => {
    // Shared with Jacob house robbery (and prison jobs): no sprint / jump while carrying box
    if (global.localplayer.getVariable("isCarryingDemorganBox")) {
        mp.game.controls.disableControlAction(0, 21, true);
        mp.game.controls.disableControlAction(0, 22, true);
    }

    if (!global.isDemorgan) return;

    mp.game.controls.disableControlAction(0, 24, true);
    mp.game.controls.disableControlAction(0, 140, true);
    mp.game.controls.disableControlAction(0, 141, true);
    mp.game.controls.disableControlAction(0, 142, true);
    mp.game.controls.disableControlAction(0, 257, true);
    mp.game.controls.disableControlAction(0, 263, true);
    mp.game.controls.disableControlAction(0, 264, true);

    const pos = global.localplayer.position;
    const dist = mp.game.system.vdist(pos.x, pos.y, pos.z, DEMORGAN_CENTER.x, DEMORGAN_CENTER.y, DEMORGAN_CENTER.z);
    if (dist > DEMORGAN_RADIUS) {
        global.localplayer.position = DEMORGAN_CENTER;
    }
});
