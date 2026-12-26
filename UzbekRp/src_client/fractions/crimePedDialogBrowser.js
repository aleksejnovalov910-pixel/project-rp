const CRIME_PED_DIALOG_URL = 'package://cef/crimePedDialog/index.html';

let crimePedDialogOpen = false;
let crimePedDialogAnswerPending = false;
let crimePedDialogBrowser = null;
let crimePedDialogBrowserReady = false;
let crimePedDialogSession = { pedId: -1, questName: '', cameraPosJson: '' };
let crimePedDialogWatchPos = null;
let crimePedDialogPed = null;

function parseCrimePedWatchPos(cameraPosJson) {
    if (!cameraPosJson) return null;
    try {
        const pos = typeof cameraPosJson === 'string' ? JSON.parse(cameraPosJson) : cameraPosJson;
        if (!pos || pos.x == null || pos.y == null || pos.z == null) return null;
        return { x: Number(pos.x), y: Number(pos.y), z: Number(pos.z) };
    } catch (e) {
        return null;
    }
}

function getDistanceToPos(pos) {
    if (!pos || !global.localplayer) return 0;
    const p = global.localplayer.position;
    const dx = p.x - pos.x;
    const dy = p.y - pos.y;
    const dz = p.z - pos.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function findNearestPedByPosition(json) {
    try {
        if (!json) return null;
        const pos = typeof json === 'string' ? JSON.parse(json) : json;
        if (!pos) return null;

        const target = new mp.Vector3(Number(pos.x), Number(pos.y), Number(pos.z));
        let nearest = null;
        let minDist = 6;

        mp.peds.forEach((ped) => {
            if (!ped || !mp.peds.exists(ped)) return;
            const dist = global.vdist2(ped.position, target, true);
            if (dist < minDist) {
                minDist = dist;
                nearest = ped;
            }
        });

        return nearest;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'findNearestPedByPosition', e.toString());
        return null;
    }
}

function ensureCrimePedDialogBrowser() {
    if (crimePedDialogBrowser && mp.browsers.exists(crimePedDialogBrowser)) {
        try {
            crimePedDialogBrowser.active = true;
            if (typeof crimePedDialogBrowser.mouseInputEnabled !== 'undefined')
                crimePedDialogBrowser.mouseInputEnabled = true;
            if (typeof crimePedDialogBrowser.inputEnabled !== 'undefined')
                crimePedDialogBrowser.inputEnabled = true;
        } catch (e) {}
        return crimePedDialogBrowser;
    }

    crimePedDialogBrowserReady = false;
    crimePedDialogBrowser = mp.browsers.new(`${CRIME_PED_DIALOG_URL}?v=${Date.now()}`);

    try {
        crimePedDialogBrowser.markAsChat = false;
        crimePedDialogBrowser.active = true;
        if (typeof crimePedDialogBrowser.mouseInputEnabled !== 'undefined')
            crimePedDialogBrowser.mouseInputEnabled = true;
        if (typeof crimePedDialogBrowser.inputEnabled !== 'undefined')
            crimePedDialogBrowser.inputEnabled = true;
    } catch (e) {}

    setTimeout(() => {
        crimePedDialogBrowserReady = true;
        bootCrimePedDialogBridge();
    }, 350);

    return crimePedDialogBrowser;
}

function execCrimePedDialogBrowser(code) {
    const browser = ensureCrimePedDialogBrowser();
    if (!browser) return;
    try {
        browser.execute(code);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'exec', e.toString());
    }
}

function bootCrimePedDialogBridge() {
    execCrimePedDialogBrowser(`(function(){
        window.__crimePedDialogSelectAnswer = function(index) {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('client.crimePedDialog.selectAnswer', index);
            }
        };
        window.__crimePedDialogClose = function() {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('client.pedTalk.close');
            }
        };
    })()`);
}

function setCrimePedDialogHudState(open) {
    if (open) {
        mp.gui.emmit('window.__lifeHudForceHide=true;window.__lifeHudForceShowNative=true;if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(false);');
        if (typeof global.setMainCefOverlayActive === 'function')
            global.setMainCefOverlayActive(false);
        return;
    }

    mp.gui.emmit('window.__lifeHudForceHide=false;window.__lifeHudForceShowNative=false;if(typeof window.hudStore!=="undefined")window.hudStore.isHudVisible(true);if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);');
    if (typeof global.setMainCefOverlayActive === 'function')
        global.setMainCefOverlayActive(true);
}

function renderCrimePedDialog(talkData, attempt = 0) {
    const payloadJson = JSON.stringify(talkData || {});
    execCrimePedDialogBrowser(`(function(){
        if (typeof window.__crimePedDialogRender === 'function') {
            window.__crimePedDialogRender(${payloadJson});
            return true;
        }
        return false;
    })()`);

    if (attempt >= 12 || crimePedDialogBrowserReady) return;

    setTimeout(() => {
        if (!crimePedDialogOpen) return;
        renderCrimePedDialog(talkData, attempt + 1);
    }, 120);
}

async function startCrimePedCamera(ped) {
    try {
        if (!ped || !mp.peds.exists(ped)) return;

        crimePedDialogPed = ped;
        global.localplayer.setAlpha(0);
        global.createCamera('peds', ped);
        if (ped.handle !== 0)
            ped.playFacialAnim('mic_chatter', 'mp_facial');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'startCrimePedCamera', e.toString());
    }
}

function stopCrimePedCamera() {
    try {
        global.localplayer.setAlpha(255);
        if (global.cameraManager && typeof global.cameraManager.deleteCamera === 'function') {
            global.cameraManager.deleteCamera('peds', true, 500);
        }
        if (crimePedDialogPed && mp.peds.exists(crimePedDialogPed)) {
            crimePedDialogPed.playFacialAnim('mood_normal_1', 'facials@gen_male@variations@normal');
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'stopCrimePedCamera', e.toString());
    } finally {
        crimePedDialogPed = null;
    }
}

async function loadCrimePedCamera(pedId, questName, cameraPosJson) {
    try {
        let pedData = typeof global.resolveDialogPed === 'function'
            ? global.resolveDialogPed(pedId, questName)
            : null;

        if (!pedData && cameraPosJson)
            pedData = findNearestPedByPosition(cameraPosJson);

        if (!pedData || !mp.peds.exists(pedData)) return;

        if (pedData.handle === 0 && typeof global.waitPedHandle === 'function')
            await global.waitPedHandle(pedData, 1500);

        if (!crimePedDialogOpen || !mp.peds.exists(pedData)) return;

        if (typeof global.IsLoadEntity === 'function')
            await global.IsLoadEntity(pedData);

        if (!crimePedDialogOpen || !mp.peds.exists(pedData) || pedData.handle === 0) return;

        await startCrimePedCamera(pedData);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'loadCrimePedCamera', e.toString());
    }
}

function openCrimePedDialog(talkData, pedId, questName, cameraJson) {
    if (global.menuCheck && global.menuCheck() && !crimePedDialogOpen) return;

    crimePedDialogSession = {
        pedId: Number(pedId),
        questName: String(questName || ''),
        cameraPosJson: cameraJson || '',
    };

    crimePedDialogOpen = true;
    crimePedDialogAnswerPending = false;
    crimePedDialogWatchPos = parseCrimePedWatchPos(cameraJson);

    mp.events.call('showHUD', false);
    setCrimePedDialogHudState(true);
    ensureCrimePedDialogBrowser();
    bootCrimePedDialogBridge();
    renderCrimePedDialog(talkData);
    global.menuOpen();
    mp.gui.cursor.visible = true;

    loadCrimePedCamera(crimePedDialogSession.pedId, crimePedDialogSession.questName, crimePedDialogSession.cameraPosJson);
}

function closeCrimePedDialog() {
    if (!crimePedDialogOpen) return;

    crimePedDialogOpen = false;
    crimePedDialogAnswerPending = false;
    crimePedDialogWatchPos = null;

    execCrimePedDialogBrowser('typeof window.__crimePedDialogHide==="function"&&window.__crimePedDialogHide()');

    if (crimePedDialogBrowser && mp.browsers.exists(crimePedDialogBrowser)) {
        try {
            crimePedDialogBrowser.active = false;
        } catch (e) {}
    }

    stopCrimePedCamera();
    setCrimePedDialogHudState(false);
    mp.events.call('showHUD', true);
    mp.gui.cursor.visible = false;

    if (global.menuOpened)
        global.menuClose();
}

function onCrimePedDialogSelectAnswer(index, paramsJson) {
    if (!crimePedDialogOpen || crimePedDialogAnswerPending) return;

    try {
        crimePedDialogAnswerPending = true;

        let params = [];
        if (paramsJson != null && paramsJson !== '') {
            try {
                const parsed = typeof paramsJson === 'string' ? JSON.parse(paramsJson) : paramsJson;
                if (Array.isArray(parsed))
                    params = parsed.map((value) => String(value ?? ''));
            } catch (parseError) {
                params = [];
            }
        }

        mp.events.callRemote('server.pedTalk.answer', JSON.stringify({
            index: Number(index) || 0,
            params,
        }));
    } catch (e) {
        crimePedDialogAnswerPending = false;
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'selectAnswer', e.toString());
    }
}

function onCrimePedDialogResponse(json) {
    if (!crimePedDialogOpen) return;

    try {
        crimePedDialogAnswerPending = false;
        execCrimePedDialogBrowser('typeof window.__crimePedDialogResetPending==="function"&&window.__crimePedDialogResetPending()');

        const data = typeof json === 'string' ? JSON.parse(json) : json;
        if (!data) return;

        if (data.error && data.errorText)
            mp.events.call('notify', 4, 9, String(data.errorText), 3000);

        if (data.isEnd) {
            closeCrimePedDialog();
            return;
        }

        if (data.talkData)
            renderCrimePedDialog(data.talkData);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'response', e.toString());
    }
}

gm.events.add('client.crimePedDialog.open', (json, pedId, questName, cameraJson) => {
    try {
        const talkData = typeof json === 'string' ? JSON.parse(json) : json;
        if (!talkData) return;
        openCrimePedDialog(talkData, pedId, questName, cameraJson);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/crimePedDialogBrowser', 'open', e.toString());
    }
});

gm.events.add('client.crimePedDialog.selectAnswer', onCrimePedDialogSelectAnswer);
mp.events.add('client.crimePedDialog.selectAnswer', onCrimePedDialogSelectAnswer);

gm.events.add('client.pedTalk.response', onCrimePedDialogResponse);
mp.events.add('client.pedTalk.close', closeCrimePedDialog);
gm.events.add('client.pedTalk.close', closeCrimePedDialog);

gm.events.add('render', () => {
    try {
        if (!crimePedDialogOpen || !crimePedDialogWatchPos) return;
        if (getDistanceToPos(crimePedDialogWatchPos) > 4.5) {
            closeCrimePedDialog();
            mp.events.call('hud.cEnter');
        }
    } catch (e) {}
});

global.openCrimePedDialog = openCrimePedDialog;
global.closeCrimePedDialog = closeCrimePedDialog;
global.isCrimePedDialogOpen = () => crimePedDialogOpen;
