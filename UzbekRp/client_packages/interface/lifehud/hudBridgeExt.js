import { get } from 'svelte/store';
import { storeQuests } from 'store/quest';
import { getQuest } from 'json/quests/quests.js';
import { BINDER_ACTION_MAP, BINDER_DEFAULT_KEYS } from './binderActionMap';
import { addListernEvent } from 'api/functions';
import { resolveEnterHint, setNotifyHelpBlock, hideNotifyHelpBlock, applyLifeHudEnterHint, flushPendingEnterHint } from './enterHints';
import { initLifeHudPhoneLegacyBridge } from './phoneLegacyBridge';

function getMainHud() {
    return typeof mainHud !== 'undefined' ? mainHud : null;
}

function stripHtml(value) {
    return String(value || '').replace(/<[^>]*>/g, '').trim();
}

const NEWBIE_QUEST_HUD_ID = 'newbie_path';
const TRAIN_ROBBERY_QUEST_HUD_ID = 'train_robbery';
const PRESERVED_QUEST_HUD_IDS = new Set([NEWBIE_QUEST_HUD_ID, TRAIN_ROBBERY_QUEST_HUD_ID]);

function shouldSkipQuestForLifeHud(questData) {
    if (!questData || questData.ActorName !== 'npc_zdobich') return false;
    if (window.__lifeHudNewbieQuestActive) return true;
    if (Number(questData.Line) === 0) return true;
    if (Number(questData.Line) === 11 && !questData.Complete) return true;
    return false;
}

function syncQuestsToMainHud(value) {
    const hud = getMainHud();
    if (!hud) return;

    const preserved = (hud.questData || []).filter((q) => PRESERVED_QUEST_HUD_IDS.has(q.id));

    if (!value || !value.length) {
        hud.questData = preserved;
        return;
    }

    const quests = [];
    for (const questData of value) {
        if (shouldSkipQuestForLifeHud(questData)) continue;

        const questInfo = getQuest(questData.ActorName, questData.Line);
        if (!questInfo || !questInfo.Tasks || !questInfo.Tasks[questData.Stage]) continue;
        quests.push({
            id: questData.ActorName,
            name: stripHtml(questInfo.Title) || questData.ActorName,
            desc: stripHtml(questInfo.Tasks[questData.Stage]) || '',
            need: questInfo.Tasks.length,
            progress: Number(questData.Stage) + 1,
        });
    }
    hud.questData = preserved.concat(quests);
}

function bindHudEnterToNotifyHelp() {
    window.showNotifyHelp = (key, text) => {
        if (!text) {
            hideNotifyHelpBlock();
            return;
        }
        setNotifyHelpBlock(key || 'E', text);
    };

    window.hideNotifyHelp = () => {
        hideNotifyHelpBlock();
    };

    window.__lifeHudEnterHint = applyLifeHudEnterHint;

    const installHudEnterBridge = () => {
        const prev = window.hudEnter;
        if (prev && prev.__lifeHudEnterBridge) return;

        window.hudEnter = (text) => {
            if (typeof prev === 'function' && prev !== window.hudEnter) prev(text);
            applyLifeHudEnterHint(text);
        };
        window.hudEnter.__lifeHudEnterBridge = true;
    };

    installHudEnterBridge();
    setInterval(installHudEnterBridge, 500);
}

function bindSafeZoneToLifeHud() {
    const original = window.hud && window.hud.updateSafeZone;
    if (!window.hud) window.hud = {};

    window.hud.updateSafeZone = (screenWidht, screenHeight, safeZoneSize, ratio) => {
        if (typeof original === 'function') {
            original(screenWidht, screenHeight, safeZoneSize, ratio);
        }

        const pad = (((1.0 - safeZoneSize) * 0.5) * 100.0);

        const hudevoNodes = document.querySelectorAll('#hudevo');
        hudevoNodes.forEach((node) => {
            node.style.paddingRight = `${pad}%`;
            node.style.paddingLeft = `${pad}%`;
            node.style.paddingTop = `${pad}%`;
            node.style.paddingBottom = `${pad}%`;
        });
    };
}

function bindMinimapLayout() {
    window.lifeHudApplyMinimapLayout = (leftX, rightX, bottomY, topY, widthPx) => {
        const panelLeft = Number(rightX) > Number(leftX) ? rightX : leftX;

        window.__lifeHudMinimapAnchor = {
            leftX: Number(leftX) || 0,
            rightX: Number(rightX) || Number(leftX) || 0,
            bottomY: Number(bottomY) || 0,
            topY: Number(topY) || 0,
            width: Number(widthPx) || 0,
        };

        if (typeof UI_infoPanel_setMinimapData === 'function') {
            UI_infoPanel_setMinimapData(leftX, panelLeft, topY, bottomY);
        }

        if (typeof window.__lifeHudShowPlacetimePanel === 'function') {
            window.__lifeHudShowPlacetimePanel();
        }

        const mapPlaceholder = document.querySelector('.hudevo__map');
        if (mapPlaceholder && widthPx > 0) {
            mapPlaceholder.style.width = `${widthPx}px`;
        }
    };

    window.lifeHudReapplyMinimapLayout = () => {
        if (window.__lifeHudMinimapAnchor && typeof window.lifeHudApplyMinimapLayout === 'function') {
            const a = window.__lifeHudMinimapAnchor;
            window.lifeHudApplyMinimapLayout(a.leftX, a.rightX || a.leftX, a.bottomY, a.topY, a.width || 0);
        }
    };

    const originalWidth = window.hud && window.hud.updateMapWidth;
    window.hud.updateMapWidth = (width) => {
        if (typeof originalWidth === 'function') originalWidth(width);
        if (window.__lifeHudMinimapAnchor) {
            window.__lifeHudMinimapAnchor.width = width;
        }
        if (window.__lifeHudMinimapAnchor && typeof window.lifeHudApplyMinimapLayout === 'function') {
            const a = window.__lifeHudMinimapAnchor;
            window.lifeHudApplyMinimapLayout(a.leftX, a.rightX || a.leftX, a.bottomY, a.topY, width);
        }
    };
}

function bindRpcHelpers() {
    if (typeof window.rpc === 'undefined') window.rpc = {};
    if (typeof window.rpc.on !== 'function') {
        window.rpc.on = window.rpc.on || (() => {});
    }

    window.rpc.on('client_browser_notifyHelp_show', (data) => {
        const payload = typeof data === 'string' ? JSON.parse(data) : data;
        setNotifyHelpBlock(payload.key || 'E', payload.text || '');
    });

    window.rpc.on('client_browser_notifyHelp_hide', () => {
        hideNotifyHelpBlock();
    });
}

function bindPhoneState(hudBridge) {
    if (!window.hudStore) return;
    const original = window.hudStore.isHudNewPhone;
    window.hudStore.isHudNewPhone = (value) => {
        if (typeof original === 'function') original(value);
        const hud = getMainHud();
        if (hud) hud.smartphoneOpen = !!value;
        if (value) {
            const phoneWrap = document.getElementById('phoneWrapper');
            if (phoneWrap && typeof window.lifeHudPhoneShow === 'function') {
                window.lifeHudPhoneShow();
            }
        } else {
            if (typeof window.lifeHudPhoneHide === 'function') window.lifeHudPhoneHide();
            if (typeof window.__lifeHudPhoneExitLegacy === 'function') window.__lifeHudPhoneExitLegacy();
        }
    };
}

function bindBizWarAndCapt() {
    addListernEvent('hud.war.open', (...args) => {
        const warType = Number(args[0]);
        // Mafia biz war and family war use the top BizWar overlay (fraction/org names), not captureTimerBlock.
        if (warType === 1 || warType === 2) return;

        const hud = getMainHud();
        if (hud && typeof hud.captureTimerStart === 'function') {
            hud.captureTimerStart(...args);
        }
    });

    addListernEvent('hud.war.update', (...args) => {
        const hud = getMainHud();
        if (hud && typeof hud.captureTimerUpdate === 'function') {
            hud.captureTimerUpdate(...args);
        }
    });

    addListernEvent('hud.war.close', () => {
        const hud = getMainHud();
        if (hud && typeof hud.captureTimerStop === 'function') {
            hud.captureTimerStop();
        }
    });

    addListernEvent('hud.war.damage', (damage) => {
        const hud = getMainHud();
        if (hud && typeof hud.captureDamagePush === 'function') {
            hud.captureDamagePush(damage);
        }
    });
}

const binderKeyCache = {};

function syncBinderToMainHud() {
    const hud = getMainHud();
    if (!hud) return;

    const binderData = {};
    for (const [action, index] of Object.entries(BINDER_ACTION_MAP)) {
        let keyCode = index === null ? BINDER_DEFAULT_KEYS[action] : binderKeyCache[index];
        if (keyCode === undefined || keyCode === null || keyCode === 0) {
            if (BINDER_DEFAULT_KEYS[action]) keyCode = BINDER_DEFAULT_KEYS[action];
            else continue;
        }
        binderData[action] = { key: keyCode, shift: false, ctrl: false, alt: false };
    }
    hud.binderData = binderData;
}

function bindKeysStoreToHelpPanel() {
    if (!window.keysStore || window.__lifeHudKeysStorePatch) return;
    window.__lifeHudKeysStorePatch = true;

    const original = window.keysStore.updateName;
    window.keysStore.updateName = (index, keyCode) => {
        if (typeof original === 'function') original(index, keyCode);
        binderKeyCache[index] = keyCode;
        syncBinderToMainHud();
    };
}

function bindKeyClampProgress() {
    if (!window.events || window.__lifeHudKeyClampPatch) return;
    window.__lifeHudKeyClampPatch = true;

    window.events.addEvent('cef.KeyClamp.open', () => {
        const hud = getMainHud();
        if (hud && typeof hud.progressStart === 'function') {
            hud.progressStart('Зажмите кнопку', 0, 900);
        }
    });

    window.events.addEvent('cef.KeyClamp.updateProgress', (value) => {
        const hud = getMainHud();
        if (hud && typeof hud.progressValue === 'function') {
            const clamped = Math.max(0, Math.min(100, 100 - (Number(value) || 0)));
            hud.progressValue(clamped);
        }
    });

    window.events.addEvent('cef.KeyClamp.close', () => {
        const hud = getMainHud();
        if (hud && typeof hud.progressStop === 'function') hud.progressStop();
    });
}

function bindKillLogFallback() {
    if (window.kill && typeof window.kill.show === 'function' && typeof window.kill.setVisible === 'function') return;

    const prev = window.kill || {};
    window.kill = {
        ...prev,
        setVisible(show) {
            if (typeof window.__arenaKillLogVisible === 'function') {
                window.__arenaKillLogVisible(!!show);
                return;
            }
            if (typeof prev.setVisible === 'function')
                prev.setVisible(show);
        },
        show(...args) {
            if (typeof window.__arenaKillLog === 'function') {
                window.__arenaKillLog({
                    killerName: args[0] || '',
                    victimName: args[2] || '',
                    killerColor: args[3] || '#ffffff',
                    victimColor: args[4] || '#ffffff',
                    weapon: Number(args[5]) || 0,
                });
                return;
            }
            if (typeof window.__lifeHudKillShow === 'function') {
                window.__lifeHudKillShow(...args);
                return;
            }
            if (typeof prev.show === 'function')
                prev.show(...args);
        },
        clear() {
            if (typeof window.__lifeHudKillClear === 'function') {
                window.__lifeHudKillClear();
                return;
            }
            if (typeof prev.clear === 'function')
                prev.clear();
        },
    };
    window.__lifeHudKillShow = window.kill.show;
    window.__lifeHudKillClear = window.kill.clear;
}

export function resyncLifeHudQuests() {
    try {
        syncQuestsToMainHud(get(storeQuests));
    } catch (e) {}
}

window.resyncLifeHudQuests = resyncLifeHudQuests;

export function initLifeHudBridgeExtensions() {
    if (window.__lifeHudBridgeExtInit) return;
    window.__lifeHudBridgeExtInit = true;

    storeQuests.subscribe(syncQuestsToMainHud);
    try {
        syncQuestsToMainHud(get(storeQuests));
    } catch (e) {}

    bindHudEnterToNotifyHelp();
    bindSafeZoneToLifeHud();
    bindMinimapLayout();
    bindRpcHelpers();
    bindPhoneState();
    initLifeHudPhoneLegacyBridge();
    bindBizWarAndCapt();
    bindKeysStoreToHelpPanel();
    bindKeyClampProgress();
    bindKillLogFallback();

    const retryBinderSync = () => {
        syncBinderToMainHud();
        if (!getMainHud()) setTimeout(retryBinderSync, 250);
    };
    retryBinderSync();
}
