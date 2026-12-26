let constructionZoneRadius = 3;
let constructionZoneHeight = 20;

let constructionZoneCenter = null;
let constructionZonePointIndex = -1;
let constructionZoneBusy = false;
let constructionZoneTimer = null;
let builderGameActive = false;
let builderGameCancelled = false;

function clearConstructionZone() {
    if (constructionZoneTimer) {
        clearInterval(constructionZoneTimer);
        constructionZoneTimer = null;
    }
    constructionZoneCenter = null;
    constructionZonePointIndex = -1;
    constructionZoneBusy = false;
}

function isInsideConstructionZone(position) {
    if (!constructionZoneCenter || !position) return false;

    const dx = position.x - constructionZoneCenter.x;
    const dy = position.y - constructionZoneCenter.y;
    const dz = position.z - constructionZoneCenter.z;
    const horizontal = Math.sqrt((dx * dx) + (dy * dy));

    return horizontal <= constructionZoneRadius && Math.abs(dz) <= constructionZoneHeight;
}

function tryStartConstructionWork() {
    if (constructionZonePointIndex < 0 || constructionZoneBusy || builderGameActive) return;

    const player = mp.players.local;
    if (!player || !isInsideConstructionZone(player.position)) return;

    constructionZoneBusy = true;
    mp.events.callRemote('server_jobs_construction_start', constructionZonePointIndex);
    setTimeout(() => { constructionZoneBusy = false; }, 1500);
}

function closeBuilderGameUi() {
    if (!builderGameActive) return;

    builderGameActive = false;
    mp.gui.emmit('window.router.setPopUp()');

    try {
        if (typeof global.menuClose === 'function') {
            global.menuClose();
        }
    } catch (e) {}
}

function cancelBuilderGame() {
    if (!builderGameActive) return false;

    builderGameCancelled = true;
    closeBuilderGameUi();
    mp.events.callRemote('server_jobs_builder_cancel');
    return true;
}

global.cancelBuilderGame = cancelBuilderGame;

mp.events.add('client_jobs_construction_zone', (index, x, y, z, radius, height) => {
    clearConstructionZone();

    const pointIndex = Number(index);
    if (pointIndex < 0) return;

    constructionZonePointIndex = pointIndex;
    constructionZoneCenter = new mp.Vector3(Number(x), Number(y), Number(z));
    constructionZoneRadius = Number(radius) > 0 ? Number(radius) : 3;
    constructionZoneHeight = Number(height) > 0 ? Number(height) : 20;

    constructionZoneTimer = setInterval(tryStartConstructionWork, 300);
    tryStartConstructionWork();
});

mp.events.add('client_jobs_builder_start', () => {
    if (builderGameActive) return;

    builderGameCancelled = false;
    builderGameActive = true;

    try {
        if (typeof global.menuOpen === 'function') {
            global.menuOpen(true);
        }
    } catch (e) {}

    mp.gui.emmit('window.router.setPopUp("PopupBuilderGame")');
});

mp.events.add('client.buildergame.finish', (success) => {
    if (builderGameCancelled) {
        builderGameCancelled = false;
        return;
    }

    closeBuilderGameUi();
    mp.events.callRemote('server_jobs_builder_end', !!success);
});

gm.events.add('global:escape', () => {
    cancelBuilderGame();
});

gm.events.add('client:OnChatInputChanged', (toggled) => {
    if (toggled) {
        cancelBuilderGame();
    }
});
