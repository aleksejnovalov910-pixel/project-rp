import { get } from 'svelte/store';

import { charMoney, charName, charUUID, charBankMoney } from 'store/chars';

import { isQuestBox, isHelp, isTimerBox, isLocalName } from 'store/hud';

import { resyncLifeHudQuests } from './hudBridgeExt';



function getMainHud() {

    return typeof mainHud !== 'undefined' ? mainHud : null;

}



function isNativeHudDomReady() {

    return window.__lifeHudCoreInit === true

        && !!document.querySelector('#lifehudCoreHost #bottomInfoPanel');

}



function clearBonusBlockInlineHide() {
    const bonusBlock =
        document.querySelector('#lifehudCoreHost #bonus-block') ||
        document.getElementById('bonus-block');
    if (!bonusBlock) return;
    bonusBlock.style.removeProperty('display');
    bonusBlock.style.removeProperty('visibility');
    bonusBlock.style.removeProperty('opacity');
}

function revealNativeHudPanels() {

    const bottomPanel = document.querySelector('#lifehudCoreHost #bottomInfoPanel');

    if (bottomPanel) {

        bottomPanel.style.visibility = 'visible';

        bottomPanel.style.display = 'flex';

    }

    clearBonusBlockInlineHide();

    if (typeof window.__lifeHudInitMinimapPanelLayout === 'function') {

        window.__lifeHudInitMinimapPanelLayout();

    }



    if (typeof window.lifeHudReapplyMinimapLayout === 'function') {

        window.lifeHudReapplyMinimapLayout();

    }



    if (typeof window.lifeHudChatRebind === 'function') {

        window.lifeHudChatRebind();

    }



    if (typeof window.__lifeHudFlushChatQueue === 'function') {

        window.__lifeHudFlushChatQueue();

    }



    if (typeof window.lifeHudChatBoot === 'function') {

        try {

            window.lifeHudChatBoot();

        } catch (e) {}

    }



    if (typeof UI_showUI === 'function') {

        UI_showUI(true);

    }

}



export function syncLifeHudVisibility(visible) {

    let show = visible !== undefined ? !!visible : !!window.__lifeHudUiAllowed;

    // G / interaction menu and chat input must never hide LifeHUD — only o_hud binder may.
    const keepOpen =
        window.__lifeHudGMenuOpen === true
        || document.body.classList.contains('lifehud-gmenu-open')
        || document.body.classList.contains('lifehud-chat-open')
        || !!document.querySelector('#lifehudCoreHost #hudElement.chat-input-open');
    if (!show && keepOpen) {
        show = window.__lifeHudUiAllowed !== false;
    }



    if (window.__lifeHudLogoOnly) {

        document.body.classList.add('lifehud-visible', 'lifehud-logo-only');

        if (typeof UI_showUILogoOnly === 'function') {

            UI_showUILogoOnly(true);

        }

        return true;

    }



    document.body.classList.remove('lifehud-logo-only');

    const wasVisible = document.body.classList.contains('lifehud-visible');
    document.body.classList.toggle('lifehud-visible', show);
    // Already in desired state — skip UI_showUI / reveal (those reflows flicker).
    if (wasVisible === show && (!show || document.body.classList.contains('lifehud-native-hud-active'))) {
        return show;
    }



    if (!show) {

        document.body.classList.remove('lifehud-native-hud-active');

        const keepInventoryOpen = window.__lifeHudKeepInventoryOpen === true
            || document.body.classList.contains('lifehud-embedded-menu-front')
            || (document.getElementById('inventoryWrapper')
                && document.getElementById('inventoryWrapper').classList.contains('inventory-open'));

        if (typeof UI_showUI === 'function') {

            if (keepInventoryOpen && typeof window.__lifeHudHidePanelsOnly === 'function') {
                window.__lifeHudHidePanelsOnly();
            } else {
                UI_showUI(false);
            }

        }

        return show;

    }



    if (!isNativeHudDomReady()) {

        document.body.classList.remove('lifehud-native-hud-active');

        return show;

    }



    document.body.classList.add('lifehud-native-hud-active');

    revealNativeHudPanels();

    return show;

}



export function resyncLifeHudWarNotifications() {
    const cache = window.__lifeHudWarNotifyCache;
    const hud = getMainHud();
    if (!cache || !hud)
        return false;

    const apply = (key, value) => {
        const safeValue = String(value ?? '');
        if (typeof hud.$set === 'function')
            hud.$set(hud, key, safeValue);
        else
            hud[key] = safeValue;
    };

    apply('gangCaptureNotify', cache.capt || '');
    apply('familyWarNotify', cache.family || '');
    apply('bizWarNotify', cache.biz || '');
    apply('gangCaptureTitle', cache.captTitle || '');
    apply('familyWarTitle', cache.familyTitle || '');
    apply('bizWarTitle', cache.bizTitle || '');
    return true;
}

export function resyncLifeHudState() {

    const hud = getMainHud();



    if (hud) {

        hud.playerCash = Number(get(charMoney)) || 0;

        hud.playerBank = Number(get(charBankMoney)) || 0;

        hud.serverLocalName = String(get(charName) || '');

        hud.serverLocalId = Number(window.__lifeHudPlayerRemoteId) || 0;

        hud.serverOnline = Number(window.__lifeHudServerOnline) || 0;

        hud.uiEnableQuestBox = !!get(isQuestBox);

        hud.uiEnableTimerBox = !!get(isTimerBox);

        hud.uiEnableLocalName = !!get(isLocalName);

        hud.uiHelpPanelEnable = !!get(isHelp);

        if (hud.luckyWheelKnown && typeof hud.setLuckyWheelState === 'function') {
            hud.setLuckyWheelState(hud.luckyWheelWaitSec);
        }
        clearBonusBlockInlineHide();

        if (window.serverStore && typeof window.serverStore.serverName !== 'undefined') {

            hud.serverName = String(window.serverStore.serverName || '');

        }



        resyncLifeHudQuests();

        if (typeof window.lifeHudNewbieQuestResync === 'function') {
            window.lifeHudNewbieQuestResync();
        }

        if (typeof window.resyncLifeHudWarNotifications === 'function') {
            window.resyncLifeHudWarNotifications();
        }



        if (typeof window.__lifeHudApplyCachedZoneToHud === 'function') {

            window.__lifeHudApplyCachedZoneToHud();

        }

    }



    // One sync — true-then-false was a visible one-frame HUD flash.
    const hide = window.__lifeHudForceHide === true && window.__lifeHudForceShowNative !== true;
    syncLifeHudVisibility(!hide);

    return true;

}



export function syncLifeHudLogoOnly(logoOnly) {

    window.__lifeHudLogoOnly = !!logoOnly;

    if (logoOnly) {

        return syncLifeHudVisibility(true);

    }

    window.__lifeHudLogoOnly = false;

    document.body.classList.remove('lifehud-logo-only');

    return syncLifeHudVisibility(window.__lifeHudUiAllowed !== false);

}



export function installLifeHudVisibilityApi() {

    window.resyncLifeHudWarNotifications = resyncLifeHudWarNotifications;

    window.syncLifeHudVisibility = syncLifeHudVisibility;

    window.syncLifeHudLogoOnly = syncLifeHudLogoOnly;

    window.resyncLifeHudState = resyncLifeHudState;

    if (!window.__lifeHudChatVisibilityGuard) {
        window.__lifeHudChatVisibilityGuard = true;
        const syncChatFocus = () => {
            const chatOpen = document.activeElement?.id === 'chat_input';
            document.body.classList.toggle('lifehud-chat-open', chatOpen);
            if (chatOpen) syncLifeHudVisibility(true);
        };
        document.addEventListener('focusin', syncChatFocus);
        document.addEventListener('input', (event) => {
            if (event.target?.id === 'chat_input') syncChatFocus();
        });
        document.addEventListener('focusout', () => setTimeout(syncChatFocus, 0));
    }

}


