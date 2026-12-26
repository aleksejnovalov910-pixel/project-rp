import { GetTime } from 'api/moment';
import { initLifeHudBridgeExtensions } from './hudBridgeExt';

function getMainHud() {
    return typeof mainHud !== 'undefined' ? mainHud : null;
}

function wrapStoreMethod(store, name, afterFn) {
    if (!store || typeof store !== 'object') return;
    const original = store[name];
    store[name] = (...args) => {
        if (typeof original === 'function') original(...args);
        try {
            afterFn(...args);
        } catch (e) {
            console.error('[LifeHud] hudBridge', name, e);
        }
    };
}

function syncDateTime(dateTime) {
    const hud = getMainHud();
    if (!hud || !dateTime) return;
    const moment = GetTime(dateTime);
    hud.serverHour = moment.hours();
    hud.serverMin = moment.minutes();
    hud.serverDate = moment.format('DD.MM');
}

let vehicleHudStarted = false;

function syncVehicleState() {
    const hud = getMainHud();
    if (!hud) return;

    if (vehicleHudStarted && typeof UI_vehicleSpeed_stop === 'function') {
        UI_vehicleSpeed_stop();
        vehicleHudStarted = false;
    }
}

export function initLifeHudHudBridge() {
    if (window.__lifeHudHudBridgeInit) return;
    window.__lifeHudHudBridgeInit = true;

    initLifeHudBridgeExtensions();

    wrapStoreMethod(window.charStore, 'charMoney', (value) => {
        const hud = getMainHud();
        if (hud) hud.playerCash = Number(value) || 0;
    });

    wrapStoreMethod(window.charStore, 'charBankMoney', (value) => {
        const hud = getMainHud();
        if (hud) hud.playerBank = Number(value) || 0;
    });

    wrapStoreMethod(window.charStore, 'charName', (value) => {
        const hud = getMainHud();
        if (hud) hud.serverLocalName = String(value || '');
    });

    wrapStoreMethod(window.charStore, 'charUUID', () => {});

    wrapStoreMethod(window.serverStore, 'serverDateTime', syncDateTime);

    wrapStoreMethod(window.serverStore, 'serverPlayerId', (value) => {
        const id = Number(value) || 0;
        window.__lifeHudPlayerRemoteId = id;
        const hud = getMainHud();
        if (hud) hud.serverLocalId = id;
    });

    wrapStoreMethod(window.serverStore, 'serverOnline', (value) => {
        const online = Number(value) || 0;
        window.__lifeHudServerOnline = online;
        const hud = getMainHud();
        if (hud) hud.serverOnline = online;
    });

    wrapStoreMethod(window.hudStore, 'isQuestBox', (value) => {
        const hud = getMainHud();
        if (hud) hud.uiEnableQuestBox = !!value;
    });

    wrapStoreMethod(window.hudStore, 'isTimerBox', (value) => {
        const hud = getMainHud();
        if (hud) hud.uiEnableTimerBox = !!value;
    });

    wrapStoreMethod(window.hudStore, 'isLocalName', (value) => {
        const hud = getMainHud();
        if (hud) hud.uiEnableLocalName = !!value;
    });

    wrapStoreMethod(window.hudStore, 'isHelp', (value) => {
        const hud = getMainHud();
        if (hud) hud.uiHelpPanelEnable = !!value;
    });

    window.__lifeHudApplyCachedZoneToHud = () => {
        const hud = getMainHud();
        if (!hud) return;
        if (window.__lifeHudCachedArea) hud.playerPositionZoneName = window.__lifeHudCachedArea;
        if (window.__lifeHudCachedStreet) hud.playerPositionStreenName = window.__lifeHudCachedStreet;
        if (typeof window.__lifeHudCachedGreenZone === 'boolean') {
            hud.isPlayerInGreenZone = window.__lifeHudCachedGreenZone;
        }
    };

    wrapStoreMethod(window.hudStore, 'street', (value) => {
        window.__lifeHudCachedStreet = String(value || '');
        const hud = getMainHud();
        if (hud) hud.playerPositionStreenName = window.__lifeHudCachedStreet;
        if (typeof window.lifeHudReapplyMinimapLayout === 'function') {
            window.lifeHudReapplyMinimapLayout();
        }
    });

    wrapStoreMethod(window.hudStore, 'area', (value) => {
        window.__lifeHudCachedArea = String(value || '');
        const hud = getMainHud();
        if (hud) hud.playerPositionZoneName = window.__lifeHudCachedArea;
        if (typeof window.lifeHudReapplyMinimapLayout === 'function') {
            window.lifeHudReapplyMinimapLayout();
        }
    });

    wrapStoreMethod(window.hudStore, 'microphone', (value) => {
        const hud = getMainHud();
        if (hud) hud.voiceChatMicroStatus = !!Number(value);
    });

    wrapStoreMethod(window.hudStore, 'greenZone', (value) => {
        window.__lifeHudCachedGreenZone = !!value;
        const hud = getMainHud();
        if (hud) hud.isPlayerInGreenZone = window.__lifeHudCachedGreenZone;
    });

    wrapStoreMethod(window.hudStore, 'ammo', (value) => {
        const hud = getMainHud();
        if (hud) hud.playerAmmo = Number(value) || 0;
    });

    wrapStoreMethod(window.hudStore, 'weaponItemId', (value) => {
        const hud = getMainHud();
        if (!hud) return;
        const id = Number(value) || 0;
        if (typeof hud.$set === 'function') hud.$set(hud, 'playerWeaponItemId', id);
        else hud.playerWeaponItemId = id;
    });

    wrapStoreMethod(window.hudStore, 'clipSize', (value) => {
        const hud = getMainHud();
        if (!hud) return;
        const size = Number(value) || 0;
        if (typeof hud.$set === 'function') hud.$set(hud, 'playerClipSize', size);
        else hud.playerClipSize = size;
    });

    const applyInVehicleState = (inVeh) => {
        const hud = getMainHud();
        if (!hud) return false;

        applyVehicleData({ enable: inVeh, enableInfo: inVeh });

        if (inVeh) {
            if (!vehicleHudStarted && typeof UI_vehicleSpeed_start === 'function') {
                UI_vehicleSpeed_start();
                vehicleHudStarted = true;
            }
            if (typeof UI_showUI === 'function' && window.__lifeHudUiAllowed) {
                UI_showUI(true);
            }
        } else {
            syncVehicleState();
        }

        return true;
    };

    wrapStoreMethod(window.hudStore, 'inVehicle', (value) => {
        const inVeh = !!value;
        if (!applyInVehicleState(inVeh)) {
            let attempts = 0;
            const retryTimer = setInterval(() => {
                attempts += 1;
                if (applyInVehicleState(inVeh) || attempts >= 50) {
                    clearInterval(retryTimer);
                }
            }, 200);
        }
    });

    function applyVehicleData(patch) {
        const hud = getMainHud();
        if (!hud || !patch) return;
        Object.keys(patch).forEach((key) => {
            if (typeof hud.$set === 'function') {
                hud.$set(hud.vehicleData, key, patch[key]);
            } else {
                hud.vehicleData[key] = patch[key];
            }
        });
    }

    function patchVehicleStateMethod(name, handler) {
        const vehicleState = window.vehicleState || {};
        window.vehicleState = vehicleState;
        const marker = '__lifeHudVehicle_' + name;
        if (vehicleState[marker]) return;

        const original = vehicleState[name];
        vehicleState[name] = (...args) => {
            if (typeof original === 'function') original(...args);
            try {
                handler(...args);
            } catch (e) {
                console.error('[LifeHud] vehicleState.' + name, e);
            }
        };
        vehicleState[marker] = true;
    }

    function installVehicleStateBridge() {
        patchVehicleStateMethod('speed', (value) => {
            applyVehicleData({
                speed: Math.floor(Number(value) || 0),
                enable: true,
                enableInfo: true,
            });
        });
        patchVehicleStateMethod('rpm', (value) => {
            window.__lifeHudVehicleRpm = Number(value) || 0;
        });
        patchVehicleStateMethod('fuel', (value) => {
            applyVehicleData({
                fuel: Math.floor(Number(value) || 0),
                maxFuel: 100,
            });
        });
        patchVehicleStateMethod('engine', (value) => {
            applyVehicleData({ engine: !!value });
        });
        patchVehicleStateMethod('doors', (value) => {
            applyVehicleData({ lock: !value });
        });
        patchVehicleStateMethod('leftIL', (value) => {
            applyVehicleData({ indicatorLeft: !!value });
        });
        patchVehicleStateMethod('rightIL', (value) => {
            applyVehicleData({ indicatorRight: !!value });
        });
        patchVehicleStateMethod('isToggledVehicleHud', (value) => {
            const hud = getMainHud();
            if (hud && !value) {
                applyVehicleData({ enable: false });
                syncVehicleState();
            }
        });
    }

    installVehicleStateBridge();
    setInterval(installVehicleStateBridge, 2000);

    const originalSetServerName = window.setServerName;
    window.setServerName = (name) => {
        if (typeof originalSetServerName === 'function') originalSetServerName(name);
        const hud = getMainHud();
        if (hud) hud.serverName = String(name || '');
    };

    if (window.serverStore && typeof window.serverStore.getDateTime === 'function') {
        try {
            syncDateTime(window.serverStore.getDateTime());
        } catch (e) {}
    }

}
