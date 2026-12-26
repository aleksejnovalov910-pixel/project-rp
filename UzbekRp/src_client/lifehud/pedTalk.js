require('./dialogPed.js');

let pedTalkOpen = false;
let pedTalkPed = null;
let pedTalkAnswerPending = false;
let pedTalkAnswerResolve = null;
let pedTalkSession = { pedId: -1, questName: '' };
let pedTalkWatchPos = null;

const PED_TALK_HINT_POSITIONS = {
    EvanShop: { x: 2452.92, y: 4979.03, z: 46.81, maxDist: 4.5 },
    BruceShop: { x: 2438.73, y: 4970.57, z: 51.56, maxDist: 4.5 },
    EdAppearanceShop: { x: 2453.91, y: 4981.05, z: 51.56, maxDist: 4.5 },
    SolNewLifeShop: { x: 2456.99, y: 4977.83, z: 51.56, maxDist: 4.5 },
};

function parsePedTalkWatchPos(cameraPosJson) {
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

function restorePedTalkHud() {
    mp.events.call('showHUD', true);
    mp.gui.emmit('window.syncLifeHudVisibility && window.syncLifeHudVisibility(true)');
    mp.gui.emmit('window.resyncLifeHudState && window.resyncLifeHudState()');
}

async function startPedTalkCamera(ped) {
    try {
        if (!ped || !mp.peds.exists(ped)) return false;

        pedTalkPed = ped;
        global.localplayer.setAlpha(0);
        global.createCamera('peds', ped);
        if (ped.handle !== 0)
            ped.playFacialAnim('mic_chatter', 'mp_facial');
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'startPedTalkCamera', e.toString());
        return false;
    }
}

function stopPedTalkCamera() {
    try {
        global.localplayer.setAlpha(255);
        if (global.cameraManager && typeof global.cameraManager.deleteCamera === 'function') {
            global.cameraManager.deleteCamera('peds', true, 500);
        }
        if (pedTalkPed && mp.peds.exists(pedTalkPed)) {
            pedTalkPed.playFacialAnim('mood_normal_1', 'facials@gen_male@variations@normal');
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'stopPedTalkCamera', e.toString());
    } finally {
        pedTalkPed = null;
    }
}

function openPedTalkDialog(talkData) {
    if (typeof global.cefPrepareForMenu === 'function')
        global.cefPrepareForMenu();

    if (pedTalkSession.questName === 'faction_weapon_sets') {
        mp.gui.emmit(`window.router.setView("FactionWeaponSetDialog", ${JSON.stringify({ talkData })})`);
        global.menuOpen();
        return;
    }

    // QuestsDialog already renders pedTalk UI; lifehud Vue wrapper stays blank in CEF
    const payload = {
        pedTalk: true,
        talkData: talkData,
    };
    mp.gui.emmit(`window.router.setView("QuestsDialog", ${JSON.stringify(payload)})`);
    global.menuOpen();
}

function closePedTalkMenu() {
    pedTalkOpen = false;
    pedTalkAnswerPending = false;
    pedTalkWatchPos = null;
    pedTalkAnswerResolve = null;
    // Appearance editor starts before pedTalk isEnd — don't steal camera/HUD/controls back
    if (global.inCharCreator) {
        try {
            if (global.cameraManager && typeof global.cameraManager.deleteCamera === 'function')
                global.cameraManager.deleteCamera('peds', false, 0);
        } catch (e) {}
        pedTalkPed = null;
        return;
    }
    stopPedTalkCamera();
    mp.gui.emmit('window.router.setHud();');
    global.menuClose();
    restorePedTalkHud();
}

function onPedTalkResponse(json) {
    try {
        if (typeof global.isCrimePedDialogOpen === 'function' && global.isCrimePedDialogOpen())
            return;

        pedTalkAnswerPending = false;

        const data = typeof json === 'string' ? JSON.parse(json) : json;
        if (!data) return;

        if (pedTalkAnswerResolve) {
            pedTalkAnswerResolve(data);
            pedTalkAnswerResolve = null;
            return;
        }

        if (data.error && data.errorText) {
            mp.events.call('notify', 4, 9, String(data.errorText), 3000);
        }

        if (data.isEnd) {
            mp.events.call('client.pedTalk.close');
            return;
        }

        if (data.talkData) {
            openPedTalkDialog(data.talkData);
        }
    } catch (e) {
        if (pedTalkAnswerResolve) {
            pedTalkAnswerResolve({ error: true, errorText: 'Ошибка ответа', isEnd: false });
            pedTalkAnswerResolve = null;
        }
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'client.pedTalk.response', e.toString());
    }
}

gm.events.add('client.pedTalk.response', onPedTalkResponse);

function onPedTalkSelectAnswer(index, paramsJson) {
    try {
        if (typeof global.isCrimePedDialogOpen === 'function' && global.isCrimePedDialogOpen())
            return;

        if (pedTalkAnswerPending) return;
        pedTalkAnswerPending = true;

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
        pedTalkAnswerPending = false;
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'client.pedTalk.selectAnswer', e.toString());
    }
}

mp.events.add('client.pedTalk.selectAnswer', onPedTalkSelectAnswer);

if (global.rpc && typeof global.rpc.register === 'function') {
    global.rpc.register('client.pedTalk.request', (payload) => {
        return new Promise((resolve) => {
            pedTalkAnswerResolve = resolve;
            pedTalkAnswerPending = true;
            const data = payload || {};
            mp.events.callRemote('server.pedTalk.answer', JSON.stringify({
                index: Number(data.index) || 0,
                params: Array.isArray(data.params) ? data.params : [],
            }));
        });
    });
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
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'findNearestPedByPosition', e.toString());
        return null;
    }
}

async function loadPedTalkCamera(pedId, questName, cameraPosJson) {
    try {
        let pedData = global.resolveDialogPed(pedId, questName);
        if (!pedData && cameraPosJson)
            pedData = findNearestPedByPosition(cameraPosJson);

        // Fallback: find nearest ped to the player if still not resolved
        if (!pedData && global.localplayer) {
            const playerPos = global.localplayer.position;
            let nearest = null;
            let minDist = 100;
            mp.peds.forEach((ped) => {
                if (!ped || !mp.peds.exists(ped)) return;
                const dist = global.vdist2(ped.position, playerPos, true);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = ped;
                }
            });
            if (nearest) pedData = nearest;
        }

        if (!pedData || !mp.peds.exists(pedData)) return;

        if (pedData.handle === 0 && typeof global.waitPedHandle === 'function')
            await global.waitPedHandle(pedData, 1500);

        if (!pedTalkOpen || !mp.peds.exists(pedData)) return;

        if (typeof global.IsLoadEntity === 'function')
            await global.IsLoadEntity(pedData);

        if (!pedTalkOpen || !mp.peds.exists(pedData) || pedData.handle === 0) return;

        await startPedTalkCamera(pedData);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'loadPedTalkCamera', e.toString());
    }
}

function onPedTalkOpen(json, pedId, questName, cameraPosJson) {
    try {
        if (global.menuCheck() && !pedTalkOpen) return;

        const talkData = typeof json === 'string' ? JSON.parse(json) : json;
        if (!talkData) return;

        pedTalkSession = {
            pedId: Number(pedId),
            questName: String(questName || ''),
            cameraPosJson: cameraPosJson || '',
        };

        pedTalkOpen = true;
        pedTalkAnswerPending = false;
        pedTalkAnswerResolve = null;
        pedTalkWatchPos = parsePedTalkWatchPos(cameraPosJson);

        openPedTalkDialog(talkData);
        mp.events.call('showHUD', false);
        loadPedTalkCamera(pedTalkSession.pedId, pedTalkSession.questName, pedTalkSession.cameraPosJson);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/pedTalk', 'client.lifehud.pedTalk.open', e.toString());
    }
}

gm.events.add('client.lifehud.pedTalk.open', onPedTalkOpen);

mp.events.add('client.pedTalk.close', closePedTalkMenu);
gm.events.add('client.lifehud.pedTalk.close', closePedTalkMenu);

global.closePedTalkMenu = closePedTalkMenu;

gm.events.add('render', () => {
    try {
        if (!global.loggedin) return;

        if (pedTalkOpen && pedTalkWatchPos) {
            if (getDistanceToPos(pedTalkWatchPos) > 4.5) {
                closePedTalkMenu();
                mp.events.call('hud.cEnter');
                return;
            }
        }

        if (!global.isEnter || pedTalkOpen) return;
        const hintCfg = PED_TALK_HINT_POSITIONS[global.isEnter];
        if (!hintCfg) return;
        if (getDistanceToPos(hintCfg) > hintCfg.maxDist) {
            mp.events.call('hud.cEnter');
        }
    } catch (e) {}
});
