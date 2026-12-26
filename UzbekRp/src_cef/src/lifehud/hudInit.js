import { BASE, loadStyle, loadScript, fetchText } from './loader';
import { applyLifeHudCorePatch } from './hudCorePatch';
import { installLifeHudChatServerApi } from './neptuneBridge';
import { flushPendingEnterHint } from './enterHints';

const HUD_INLINE_STYLES = `
<style id="lifehud-inline-styles">
    #lifehudCoreHost #hudElement[v-cloak] {
        /* do not hide the whole HUD — leftover v-cloak used to blank LifeHUD */
    }
    #lifehudCoreHost #chat {
        opacity: 1 !important;
        display: block !important;
    }
    #lifehudHudChrome #customNotifyBlock,
    #lifehudHudChrome .custom_notify-block {
        z-index: 240;
    }
    #lifehudCoreHost #hudElement {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
    }
    #hudevo .hudevo-usebutton__text,
    #hudevo .hudevo__enters,
    #hudevo .hudevo__enter {
        display: none !important;
    }
    #lifehudCoreHost #hudElement #notifyHelpBlock,
    #lifehudCoreHost #hudElement #notifyHelpBlock.notify-help-visible {
        z-index: 2147483000;
        pointer-events: none;
    }
    #lifehudCoreHost #hudElement #notifyHelpBlock:not(.notify-help-visible) {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
    }
    #lifehudCoreHost #hudElement #notifyHelpBlock.notify-help-visible {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        position: fixed !important;
        left: 50% !important;
        bottom: 16% !important;
        transform: translateX(-50%) !important;
    }
    #lifehudCoreHost #hudElement #confirmMenuBlockWrapper,
    #lifehudCoreHost #hudElement #newbiePodskazkaBlock,
    #lifehudCoreHost #hudElement #chat,
    #lifehudCoreHost #hudElement #hudRightColumn,
    #lifehudCoreHost #hudElement #bottomInfoPanel,
    #lifehudCoreHost #hudElement #minimapInfoPanel,
    #lifehudCoreHost #hudElement #playerIcoStatusPanel,
    #lifehudCoreHost #hudElement #infoPanelBlock,
    #lifehudCoreHost #hudElement #infoPanelTop,
    #lifehudCoreHost #hudElement #customNotifyBlock,
    #lifehudCoreHost #hudElement #playerTargetMenuBlock,
    #lifehudCoreHost #hudElement #listMenuBlock,
    #lifehudCoreHost #hudElement #vehicleSpeedBlock,
    #lifehudCoreHost #hudElement #hudProgressBlock,
    #lifehudCoreHost #hudElement #serverOnlineInfo {
        pointer-events: auto;
    }
    #lifehudCoreHost #confirmMenuBlockWrapper {
        display: none;
        z-index: 200001;
        pointer-events: auto;
    }
    #lifehudCoreHost #hudElement #playerTargetMenuBlock {
        z-index: 99999;
        pointer-events: auto;
    }
    body.lifehud-list-menu-open #listMenuWrapper {
        z-index: 999999 !important;
        pointer-events: auto !important;
    }
    body.lifehud-list-menu-open #viewcontainer,
    body.lifehud-list-menu-open #popuscontainer {
        pointer-events: none !important;
    }
    body.lifehud-list-menu-open #lifehudCoreHost #hudElement #hudRightColumn,
    body.lifehud-list-menu-open #lifehudCoreHost #hudElement #listMenuBlock {
        pointer-events: none !important;
    }
    #hudevo.lifehud-legacy-shell .hudevo__placetime {
        display: none !important;
        visibility: hidden !important;
    }
    #lifehudCoreHost .hudevo__placetime {
        display: block !important;
        visibility: visible !important;
        pointer-events: none;
        z-index: 12;
    }
    #lifehudCoreHost #bottomInfoPanel {
        display: flex !important;
        align-items: flex-end;
        position: fixed;
        left: calc(19% + 8px);
        bottom: 2.2%;
        z-index: 13;
        pointer-events: none;
        visibility: visible !important;
        opacity: 1 !important;
    }
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-body {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
    }
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-area,
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-street {
        line-height: 1.2;
        display: block;
    }
    #lifehudCoreHost #hudElement #chat.chat-open {
        z-index: 200000;
    }
    #lifehudCoreHost #hudElement.chat-input-open #bottomInfoPanel,
    #lifehudCoreHost #hudElement.chat-input-open #minimapInfoPanel,
    #lifehudCoreHost #hudElement.chat-input-open #playerIcoStatusPanel {
        pointer-events: none !important;
    }
    #lifehudCoreHost #bottomInfoPanel .yk-text {
        font-size: 14px;
        color: #fff;
        text-transform: none;
    }
    #lifehudCoreHost #bottomInfoPanel .yk-text.w-4 { font-weight: 400; }
    #lifehudCoreHost #bottomInfoPanel .yk-text.w-5 { font-weight: 500; }
    #lifehudCoreHost #bottomInfoPanel .yk-text.w-6 { font-weight: 600; }
    #lifehudCoreHost #bottomInfoPanel .yk-text.s-14 { font-size: 14px; }
    #lifehudCoreHost #bottomInfoPanel .yk-text.s-18 { font-size: 18px; }
    #lifehudCoreHost #playerCurrentZonePanel {
        padding: 10px;
        background: rgba(7, 16, 48, 0.5);
        border-radius: 9px;
        width: fit-content;
        min-width: 0;
    }
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-area,
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-street {
        font-family: Montserrat, sans-serif;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
        line-height: 1.15;
    }
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-area {
        font-weight: 600;
        font-size: 14px;
    }
    #lifehudCoreHost #playerCurrentZonePanel .lifehud-zone-street {
        color: #ffffff;
        font-weight: 400;
        font-size: 14px;
        margin-top: 1px;
    }
    #lifehudCoreHost #bottomInfoPanel .lifehud-ammo-panel {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px;
        background: rgba(7, 16, 48, 0.5);
        border-radius: 9px;
        flex-shrink: 0;
    }
    #lifehudCoreHost #bottomInfoPanel .lifehud-ammo-icon {
        width: 32px;
        height: 32px;
        flex-shrink: 0;
        display: block;
    }
    #lifehudCoreHost #bottomInfoPanel .lifehud-ammo-value {
        font-weight: 500;
        font-size: 18px;
        line-height: 1;
        color: #fff;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
        white-space: nowrap;
    }
    #lifehudCoreHost .lifehud-zone-row {
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
    #lifehudCoreHost .lifehud-zone-shield {
        flex-shrink: 0;
        width: 14px;
        height: 14px;
        display: block;
    }
</style>`;

const HUD_CORE_STYLE_HREFS = [
    BASE + 'css/fonts.css',
    BASE + 'InfoPanel/infoPanel.css',
    BASE + 'newbieQuest/podskazka.css',
    BASE + 'Chat/chat.css',
    BASE + 'css/lifehud-typography.css',
];

const HUD_DEFERRED_STYLE_HREFS = [
    BASE + 'Menu/UI/style.css',
    BASE + 'css/help.css',
    BASE + 'css/rangeslider.css',
    BASE + 'NotifyHelp/notifyHelp.css',
    BASE + 'Notify/notify.css',
    BASE + 'KillLog/killLog.css',
    BASE + 'ConfirmMenu/confirmMenu.css',
    BASE + 'GMenu/css/gmenu.css',
    BASE + 'GMenu/css/yk-text.css',
    BASE + 'listMenu/listMenu.css',
];

const HUD_CORE_SCRIPT_SRCS = [
    BASE + 'lib/jquery.js',
    BASE + 'lib/vue.js',
    BASE + 'lib/preventSelection.js',
    BASE + 'lib/binderKeyInfo.js',
    BASE + 'lib/rage-rpc.min.js',
    BASE + 'neptune-bridge.js',
    BASE + 'neptune-chat-patch.js',
    BASE + 'chatFormat.js',
    BASE + 'Chat/chat.js',
    BASE + 'lifeHudChatInit.js?v=2',
    BASE + 'InfoPanel/infoPanel.js',
    BASE + 'ConfirmMenu/confirmMenu.js',
    BASE + 'newbieQuest/newbieQuestHud.js',
    BASE + 'js/hudCore.js',
];

const HUD_DEFERRED_SCRIPT_SRCS = [
    BASE + 'lib/rangeslider.min.js',
    BASE + 'lib/arc-progress.min.js',
    BASE + 'NotifyHelp/notifyHelp.js',
    BASE + 'KillLog/killLog.js',
    BASE + 'Effect/effect.js',
];

function loadDeferredHudAssets() {
    HUD_DEFERRED_STYLE_HREFS.forEach((href) => {
        loadStyle(href).catch(() => {});
    });
    (async () => {
        for (const src of HUD_DEFERRED_SCRIPT_SRCS) {
            try {
                await loadScript(src);
            } catch (e) {
                console.error('[LifeHud] deferred script failed', src, e);
            }
        }
    })();
}

function waitAnimationFrames(count) {
    return new Promise((resolve) => {
        let left = Math.max(1, Number(count) || 1);
        const step = () => {
            left -= 1;
            if (left <= 0) resolve();
            else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    });
}

function hudLooksPainted() {
    const host = document.getElementById('lifehudCoreHost');
    const hud = document.getElementById('hudElement');
    if (!host || !hud || hud.hasAttribute('v-cloak')) return false;
    if (typeof mainHud === 'undefined' || !mainHud) return false;
    const logo = host.querySelector('#logoBlock');
    const bottom = host.querySelector('#bottomInfoPanel');
    const logoReady = !!(logo && logo.offsetHeight > 8);
    const bottomReady = !!(bottom && bottom.offsetHeight > 8);
    return logoReady || bottomReady;
}

function markHudBooting(container) {
    window.__lifeHudPainted = false;
    if (!container) return;
    container.classList.add('lifehud-booting');
    container.classList.remove('lifehud-painted');
    document.body.classList.remove('lifehud-hud-ready');
    container.style.removeProperty('opacity');
    container.style.removeProperty('visibility');
}

function revealPaintedHud(container) {
    window.__lifeHudPainted = true;
    if (container) {
        container.classList.remove('lifehud-booting');
        container.classList.add('lifehud-painted');
        container.style.opacity = '1';
        container.style.visibility = 'visible';
    }
    document.body.classList.add('lifehud-hud-ready');
}

async function waitForHudPainted(timeoutMs = 2800) {
    const started = Date.now();
    if (typeof mainHud !== 'undefined' && mainHud && typeof mainHud.$nextTick === 'function') {
        await new Promise((resolve) => mainHud.$nextTick(resolve));
        await new Promise((resolve) => mainHud.$nextTick(resolve));
    }
    if (typeof window.resyncLifeHudState === 'function') {
        try { window.resyncLifeHudState(); } catch (e) {}
    }
    if (document.fonts && document.fonts.ready) {
        await Promise.race([
            document.fonts.ready.catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
    }
    while (Date.now() - started < timeoutMs) {
        await waitAnimationFrames(2);
        if (hudLooksPainted()) {
            await waitAnimationFrames(1);
            return true;
        }
        await new Promise((resolve) => setTimeout(resolve, 40));
    }
    return hudLooksPainted();
}

const HUD_GRADIENT_SVG = `
<svg height="0" width="0" aria-hidden="true" style="position:absolute;width:0;height:0;">
    <defs>
        <linearGradient id="gradient_microOff" x1="16.9996" y1="0" x2="16.9996" y2="22.8394" gradientUnits="userSpaceOnUse">
            <stop stop-color="#FFB800"/>
            <stop offset="1" stop-color="#FF6B00"/>
        </linearGradient>
        <linearGradient id="gradient_microOn" x1="16.9996" y1="0" x2="16.9996" y2="22.8394" gradientUnits="userSpaceOnUse">
            <stop stop-color="#DBFF00"/>
            <stop offset="1" stop-color="#8FFF00"/>
        </linearGradient>
        <linearGradient id="gradient_vehicleSpeed" x1="19" y1="0" x2="19" y2="32.7109" gradientUnits="userSpaceOnUse">
            <stop stop-color="#FFB800"/>
            <stop offset="1" stop-color="#FF5C00"/>
        </linearGradient>
        <linearGradient id="gradient_vehicleSpeed_on" x1="19.7018" y1="8.2168" x2="19.7018" y2="22.4779" gradientUnits="userSpaceOnUse">
            <stop stop-color="#DBFF00"/>
            <stop offset="1" stop-color="#52FF00"/>
        </linearGradient>
        <linearGradient id="gradient_playerAmmo" x1="15.9921" y1="0" x2="15.9921" y2="32" gradientUnits="userSpaceOnUse">
            <stop stop-color="#FFB800"/>
            <stop offset="1" stop-color="#FF5C00"/>
        </linearGradient>
        <linearGradient id="playerAmmo_gradient" x1="15.9921" y1="0" x2="15.9921" y2="32" gradientUnits="userSpaceOnUse">
            <stop stop-color="#FFB800"/>
            <stop offset="1" stop-color="#FF5C00"/>
        </linearGradient>
    </defs>
</svg>`;

let coreInitPromise = null;
let gMenuInitPromise = null;

function hasGMenuDom() {
    return !!(
        document.querySelector('#lifehudGMenuHost #playerTargetMenu')
        || document.querySelector('#lifehudCoreHost #playerTargetMenu')
        || document.getElementById('playerTargetMenu')
    );
}

async function waitForGMenuDom(timeoutMs = 12000) {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
        if (hasGMenuDom()) {
            return true;
        }
        if (typeof window.__lifeHudForceBoot === 'function' && window.__lifeHudCoreInit !== true) {
            try {
                await window.__lifeHudForceBoot();
            } catch (e) {}
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return hasGMenuDom();
}

function injectInlineStyles() {
    if (document.getElementById('lifehud-inline-styles')) return;
    document.head.insertAdjacentHTML('beforeend', HUD_INLINE_STYLES);
}

function loadFontAwesome() {
    if (document.getElementById('lifehud-fontawesome')) return Promise.resolve();
    return new Promise((resolve) => {
        const link = document.createElement('link');
        link.id = 'lifehud-fontawesome';
        link.rel = 'stylesheet';
        link.href = 'https://use.fontawesome.com/releases/v5.8.1/css/all.css';
        link.onload = () => resolve();
        link.onerror = () => resolve();
        document.head.appendChild(link);
    });
}

async function ensureGMenuReady() {
    if (window.__lifeHudGMenuReady === true) {
        return true;
    }
    if (gMenuInitPromise) return gMenuInitPromise;

    gMenuInitPromise = (async () => {
        await waitForGMenuDom();

        await Promise.all([
            loadStyle(BASE + 'GMenu/css/fonts.css'),
            loadStyle(BASE + 'GMenu/css/yk-text.css'),
            loadStyle(BASE + 'GMenu/css/gmenu.css'),
        ]);
        await loadScript(BASE + 'GMenu/lib/raphael.min.js');
        await loadScript(BASE + 'GMenu/lib/wheelnav.min.js');
        await loadScript(BASE + 'GMenu/js/gMenuConfig.js');
        await loadScript(BASE + 'GMenu/js/gMenuBuilder.js');
        await loadScript(BASE + 'GMenu/js/gMenuWheel.js');
        await loadScript(BASE + 'gmenu-bridge.js');
        // Move wheel into #lifehudGMenuHost — core host is hidden by legacy-redage CSS.
        await loadScript(BASE + 'gmenu-boot.js');

        if (typeof window.lifeHudInstallGMenuBridge === 'function') {
            window.lifeHudInstallGMenuBridge();
        }

        if (typeof wheelnav !== 'function') {
            throw new Error('wheelnav is unavailable after script load');
        }

        if (!hasGMenuDom()) {
            throw new Error('GMenu DOM is unavailable after boot');
        }

        window.__lifeHudGMenuReady = true;
        return true;
    })().catch((e) => {
        gMenuInitPromise = null;
        console.error('[LifeHud] GMenu init failed', e);
        throw e;
    });

    return gMenuInitPromise;
}

function installGMenuBridgeApi() {
    if (window.__lifeHudGMenuBridgeApi) return;
    window.__lifeHudGMenuBridgeApi = true;

    window.lifeHudOpenGMenuUi = async function (payload) {
        // Do not touch isHudVisible / showHUD — player's o_hud owns that.
        window.__lifeHudGMenuOpen = true;
        try { document.body.classList.add('lifehud-gmenu-open'); } catch (e) {}
        if (typeof window.syncLifeHudVisibility === 'function') {
            window.syncLifeHudVisibility(true);
        }
        await ensureGMenuReady();
        // gmenu-boot overwrites lifeHud_openGMenu — call the live binding after ready.
        if (typeof window.lifeHud_openGMenu === 'function' && window.lifeHud_openGMenu !== window.lifeHudOpenGMenuUi) {
            return window.lifeHud_openGMenu(payload);
        }
        if (payload && typeof window.applyGMenuContext === 'function') {
            window.applyGMenuContext(payload);
        }
        if (typeof window.openGMenu !== 'function') {
            throw new Error('openGMenu is unavailable');
        }
        window.openGMenu();
        return true;
    };

    window.lifeHudCloseGMenuUi = function () {
        if (typeof window.lifeHud_closeGMenu === 'function') {
            window.lifeHud_closeGMenu();
            return;
        }
        if (typeof window.closeGMenu === 'function') {
            window.closeGMenu();
        }
    };

    if (typeof window.lifeHud_openGMenu !== 'function') {
        window.lifeHud_openGMenu = window.lifeHudOpenGMenuUi;
    }
    if (typeof window.lifeHud_closeGMenu !== 'function') {
        window.lifeHud_closeGMenu = window.lifeHudCloseGMenuUi;
    }
}

installGMenuBridgeApi();

export async function initLifeHudCore(container) {
    if (!container) return false;
    if (window.__lifeHudCoreInit === true) return true;
    if (coreInitPromise) return coreInitPromise;

    coreInitPromise = (async () => {
        window.__lifeHudCoreInit = 'loading';

        installGMenuBridgeApi();
        injectInlineStyles();
        markHudBooting(container);

        const fragmentPromise = window.__lifeHudFragmentPrefetch || fetchText(BASE + 'hud.fragment.html');

        await Promise.all([
            ...HUD_CORE_STYLE_HREFS.map((href) => loadStyle(href)),
            fragmentPromise,
        ]);
        loadFontAwesome().catch(() => {});
        loadDeferredHudAssets();

        const fragmentHtml = await fragmentPromise;

        container.id = 'lifehudCoreHost';
        container.classList.add('lifehud-booting');
        container.style.cssText = 'position:fixed;inset:0;z-index:8;pointer-events:none;';

        const hudRoot = document.createElement('div');
        hudRoot.id = 'hudElement';
        hudRoot.className = 'lifehud-native-hud-root';
        hudRoot.innerHTML = HUD_GRADIENT_SVG;

        const chatBlock = document.createElement('div');
        chatBlock.id = 'chat';
        chatBlock.className = 'ui_element lifehud-native-chat';
        chatBlock.innerHTML = '<ul id="chat_messages"></ul>';
        hudRoot.appendChild(chatBlock);

        if (!fragmentHtml || fragmentHtml.length < 500) {
            console.error('[LifeHud] hud.fragment.html is empty — HUD will not render');
            window.__lifeHudCoreInit = false;
            coreInitPromise = null;
            return false;
        }
        if (fragmentHtml) {
            const wrap = document.createElement('div');
            wrap.innerHTML = fragmentHtml;
            while (wrap.firstChild) {
                hudRoot.appendChild(wrap.firstChild);
            }
        }

        container.appendChild(hudRoot);

        await loadScript(BASE + 'lib/jquery.js');
        await Promise.all([
            loadScript(BASE + 'lib/vue.js'),
            loadScript(BASE + 'lib/preventSelection.js'),
            loadScript(BASE + 'lib/binderKeyInfo.js'),
            loadScript(BASE + 'lib/rage-rpc.min.js'),
        ]);

        await Promise.all([
            BASE + 'neptune-bridge.js',
            BASE + 'neptune-chat-patch.js',
            BASE + 'chatFormat.js',
            BASE + 'Chat/chat.js',
            BASE + 'lifeHudChatInit.js',
            BASE + 'InfoPanel/infoPanel.js',
            BASE + 'ConfirmMenu/confirmMenu.js',
            BASE + 'newbieQuest/newbieQuestHud.js',
            BASE + 'listMenu/listMenu.js',
            BASE + 'js/hudCore.js',
        ].map((src) => loadScript(src)));

        applyLifeHudCorePatch();

        installLifeHudChatServerApi();

        if (typeof window.lifeHudChatBoot === 'function') {
            window.lifeHudChatBoot();
        }
        if (typeof window.__lifeHudFlushChatQueue === 'function') {
            window.__lifeHudFlushChatQueue();
        }

        if (typeof window.__lifeHudInitMinimapPanelLayout === 'function') {
            window.__lifeHudInitMinimapPanelLayout();
        }
        if (typeof window.__lifeHudShowPlacetimePanel === 'function') {
            window.__lifeHudShowPlacetimePanel();
        }
        if (typeof window.__lifeHudApplyCachedZoneToHud === 'function') {
            window.__lifeHudApplyCachedZoneToHud();
        }

        ensureGMenuReady().catch((e) => {
            console.error('[LifeHud] GMenu preload failed', e);
        });

        window.__lifeHudCoreInit = true;

        flushPendingEnterHint();

        if (typeof window.__lifeHudFlushPendingOffer === 'function') {
            window.__lifeHudFlushPendingOffer();
        }

        if (typeof window.syncLifeHudVisibility === 'function') {
            window.syncLifeHudVisibility(window.__lifeHudUiAllowed !== false);
        }

        await waitForHudPainted();
        revealPaintedHud(container);

        if (typeof window.__lifeHudNotifyReady === 'function') {
            window.__lifeHudNotifyReady();
        }

        setTimeout(function () {
            if (typeof window.__lifeHudShowPlacetimePanel === 'function') {
                window.__lifeHudShowPlacetimePanel();
            }
            if (typeof window.lifeHudReapplyMinimapLayout === 'function') {
                window.lifeHudReapplyMinimapLayout();
            }
        }, 500);

        return true;
    })().catch((e) => {
        console.error('[LifeHud] core init failed', e);
        window.__lifeHudCoreInit = false;
        coreInitPromise = null;
        return false;
    });

    return coreInitPromise;
}

export { ensureGMenuReady, installGMenuBridgeApi };
