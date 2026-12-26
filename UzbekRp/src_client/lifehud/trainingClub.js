const TRAINING_CLUB_URL = 'package://cef/TrainingClub/index.html';

let trainingClubBrowser = null;
let trainingClubOpen = false;
let trainingClubOverlayKeepAlive = null;
let trainingClubPending = null;

function trainingClubBrowserExists() {
    try {
        return !!trainingClubBrowser && mp.browsers.exists(trainingClubBrowser);
    } catch (e) {
        return false;
    }
}

function ensureTrainingClubInput() {
    if (!trainingClubBrowserExists()) return;
    try {
        trainingClubBrowser.active = true;
        trainingClubBrowser.markAsChat = false;
        trainingClubBrowser.mouseInputEnabled = true;
        if (typeof trainingClubBrowser.inputEnabled !== 'undefined') {
            trainingClubBrowser.inputEnabled = true;
        }
    } catch (e) {}
}

function keepTrainingClubOnTop() {
    if (!trainingClubOpen) return;
    // Keep main CEF active (HUD) — only steal mouse to overlay
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
    ensureTrainingClubInput();
}

function startTrainingClubOverlayKeepAlive() {
    if (trainingClubOverlayKeepAlive) return;
    keepTrainingClubOnTop();
    trainingClubOverlayKeepAlive = setInterval(keepTrainingClubOnTop, 250);
}

function stopTrainingClubOverlayKeepAlive() {
    if (!trainingClubOverlayKeepAlive) return;
    clearInterval(trainingClubOverlayKeepAlive);
    trainingClubOverlayKeepAlive = null;
}

function restoreTrainingClubHud() {
    // Always clear force-hide — snapshot can go stale if menu re-opened while HUD already off
    if (typeof global.lifeHudRestoreGameHud === 'function') {
        global.lifeHudRestoreGameHud();
        return;
    }
    mp.events.call('showHUD', true);
    mp.gui.emmit(
        'window.__lifeHudForceHide=false;' +
        'window.__lifeHudForceShowNative=true;' +
        'window.hudStore&&window.hudStore.isHudVisible(true);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(true);}'
    );
}

function pushPendingToBrowser() {
    if (!trainingClubOpen || !trainingClubPending || !trainingClubBrowserExists()) return;
    const json = JSON.stringify(trainingClubPending);
    [0, 50, 150, 350].forEach((delay) => {
        setTimeout(() => {
            if (!trainingClubOpen || !trainingClubBrowserExists()) return;
            try {
                ensureTrainingClubInput();
                trainingClubBrowser.execute(`window.trainingClubShow && window.trainingClubShow(${json})`);
            } catch (e) {}
        }, delay);
    });
}

function openTrainingClub(raw) {
    try {
        try { mp.game.graphics.transitionFromBlurred(0); } catch (e) {}
        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        let data = raw;
        if (typeof data === 'string') {
            try { data = JSON.parse(data); } catch (e) { data = {}; }
        }
        trainingClubPending = data || {};
        trainingClubOpen = true;

        if (!trainingClubBrowserExists()) {
            trainingClubBrowser = mp.browsers.new(`${TRAINING_CLUB_URL}?v=${Date.now()}`);
        }
        // Overlay on top of HUD — do not hide lifehud / do not deactivate main CEF
        global.menuOpened = true;
        global.lifeHudKeepHudWhileMenu = true;
        startTrainingClubOverlayKeepAlive();
        mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);
        pushPendingToBrowser();
    } catch (e) {
        trainingClubOpen = false;
        stopTrainingClubOverlayKeepAlive();
        global.lifeHudKeepHudWhileMenu = false;
        global.menuOpened = false;
        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
        restoreTrainingClubHud();
        mp.events.callRemote('client_trycatch', 'lifehud/trainingClub', 'open', e.toString());
    }
}

function closeTrainingClub() {
    if (!trainingClubOpen) return;
    trainingClubOpen = false;
    trainingClubPending = null;
    stopTrainingClubOverlayKeepAlive();
    if (trainingClubBrowserExists()) {
        try {
            trainingClubBrowser.execute('window.trainingClubHide && window.trainingClubHide()');
            trainingClubBrowser.active = false;
            trainingClubBrowser.mouseInputEnabled = false;
        } catch (e) {}
    }
    global.menuOpened = false;
    global.lifeHudKeepHudWhileMenu = false;
    mp.gui.cursor.visible = false;
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
    restoreTrainingClubHud();
    try { mp.game.graphics.transitionFromBlurred(0); } catch (e) {}
}

function bindEvt(name, handler) {
    mp.events.add(name, handler);
    gm.events.add(name, handler);
}

bindEvt('client.training_club.open', openTrainingClub);
bindEvt('client_training_club_close', closeTrainingClub);
bindEvt('client_training_club_ready', pushPendingToBrowser);
bindEvt('client_training_club_notify', (type, msg) => {
    const text = String(msg || '');
    if (!text) return;
    if (type === 'error') mp.events.call('notify', 4, 9, text, 3000);
    else mp.events.call('notify', 2, 9, text, 3000);
});

global.openTrainingClub = openTrainingClub;
global.closeTrainingClub = closeTrainingClub;
