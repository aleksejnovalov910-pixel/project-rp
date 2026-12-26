let portGameActive = false;
let portGameCancelled = false;
let portMinigameMode = 'pickup';
let portZoneShape = null;
let portZoneMode = null;
let portZoneBusy = false;

global.hasPortBox = () => {
    try {
        const player = mp.players.local;
        return !!(player && player.__attachments && player.__attachments.indexOf('jobsPortBox') !== -1);
    } catch (e) {
        return false;
    }
};

function clearPortZone() {
    if (portZoneShape) {
        try {
            portZoneShape.destroy();
        } catch (e) {}
        portZoneShape = null;
    }
    portZoneMode = null;
    portZoneBusy = false;
}

function closePortGameUi() {
    if (!portGameActive) return;

    portGameActive = false;
    mp.gui.emmit('window.router.setPopUp()');

    try {
        if (typeof global.menuClose === 'function') {
            global.menuClose();
        }
    } catch (e) {}
}

function cancelPortGame() {
    if (!portGameActive) return false;

    portGameCancelled = true;
    closePortGameUi();
    mp.events.callRemote('server_jobs_port_cancel');
    return true;
}

global.cancelPortGame = cancelPortGame;

function tryPortZoneAction(mode) {
    if (!mode || portZoneBusy || portGameActive) return;
    portZoneBusy = true;

    if (mode === 'load') {
        mp.events.callRemote('server_jobs_port_pickup');
    } else if (mode === 'sell') {
        mp.events.callRemote('server_jobs_port_deliver');
    }

    setTimeout(() => { portZoneBusy = false; }, 1000);
}

mp.events.add('client_jobs_port_zone', (mode, x, y, z) => {
    clearPortZone();

    if (mode === 'hide' || mode == null) return;

    portZoneMode = mode;
    portZoneShape = mp.colshapes.newSphere(Number(x), Number(y), Number(z), 3, 0);
    portZoneShape.__portZoneMode = mode;

    // ponytail: enter не всегда стреляет, если уже стоишь в сфере при создании
    const p = mp.players.local && mp.players.local.position;
    if (p) {
        const dx = p.x - Number(x);
        const dy = p.y - Number(y);
        const dz = p.z - Number(z);
        if ((dx * dx + dy * dy + dz * dz) <= 9) tryPortZoneAction(mode);
    }
});

mp.events.add('playerEnterColshape', (shape) => {
    if (!shape || !shape.__portZoneMode) return;
    tryPortZoneAction(shape.__portZoneMode);
});

mp.events.add('client_jobs_port_start', (mode) => {
    if (portGameActive) return;

    portGameCancelled = false;
    portMinigameMode = mode === 'deliver' ? 'deliver' : 'pickup';
    portGameActive = true;

    try {
        if (typeof global.menuOpen === 'function') {
            global.menuOpen(true);
        }
    } catch (e) {}

    mp.gui.emmit('window.router.setPopUp("PopupPortGame")');
});

mp.events.add('client.portgame.finish', (success) => {
    if (portGameCancelled) {
        portGameCancelled = false;
        return;
    }

    closePortGameUi();
    mp.events.callRemote('server_jobs_port_end', !!success, portMinigameMode);
});

gm.events.add('global:escape', () => {
    cancelPortGame();
});

gm.events.add('client:OnChatInputChanged', (toggled) => {
    if (toggled) {
        cancelPortGame();
    }
});

// С коробкой нельзя сесть в ТС (control 23 = enter vehicle)
gm.events.add('render', () => {
    try {
        if (global.hasPortBox && global.hasPortBox()) {
            mp.game.controls.disableControlAction(0, 23, true);
        }
    } catch (e) {}
});
