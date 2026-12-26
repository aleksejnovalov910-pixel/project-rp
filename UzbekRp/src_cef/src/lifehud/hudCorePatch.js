function resetDemoHudState() {

    if (typeof mainHud === 'undefined') return;



    mainHud.gangCaptureNotify = '';

    mainHud.familyWarNotify = '';

    mainHud.bizWarNotify = '';

    mainHud.gangCaptureTitle = '';

    mainHud.familyWarTitle = '';

    mainHud.bizWarTitle = '';

    mainHud.rouletteNotifyData = null;

    mainHud.timerData = [];

    mainHud.voiceData = [];

    mainHud.captureTimerData = [];

    mainHud.progress = null;



    if (mainHud.rouletteNotifyTimeout) {

        clearTimeout(mainHud.rouletteNotifyTimeout);

        mainHud.rouletteNotifyTimeout = null;

    }



    if (typeof hideConfirmMenu === 'function') {

        hideConfirmMenu();

    } else {

        const block = document.getElementById('confirmMenuBlockWrapper');

        if (block) block.style.display = 'none';

    }



    mainHud.playerAmmo = 0;

    mainHud.playerCash = 0;

    mainHud.playerPositionZoneName = window.__lifeHudCachedArea || '';

    mainHud.playerPositionStreenName = window.__lifeHudCachedStreet || '';

    mainHud.isPlayerInGreenZone = !!window.__lifeHudCachedGreenZone;

    if (typeof mainHud.$set === 'function') {

        mainHud.$set(mainHud, 'playerWeaponItemId', 0);

        mainHud.$set(mainHud, 'playerClipSize', 0);

    } else {

        mainHud.playerWeaponItemId = 0;

        mainHud.playerClipSize = 0;

    }

}



function shouldKeepInventoryOpen() {
    if (window.__lifeHudKeepInventoryOpen === true) return true;
    if (document.body.classList.contains('lifehud-embedded-menu-front')) return true;

    const wrap = document.getElementById('inventoryWrapper');
    if (wrap && wrap.classList.contains('inventory-open')) return true;

    return typeof playerInventoryMenu !== 'undefined'
        && playerInventoryMenu.isOpen
        && playerInventoryMenu.isOpen();
}

function hideLifeHudPanelsOnly() {
    if (typeof $ === 'undefined') return;

    $('#infoPanelBlock').hide();
    $('#hudRightColumn').hide();
    $('#infoPanelTop').hide();
    $('#minimapInfoPanel').hide();
    $('#bottomInfoPanel').hide();
    $('#playerIcoStatusPanel').hide();
    $('#serverOnlineInfo').hide();
    $('#vehicleSpeedBlock').hide();
    // don't touch #bonus-block display — Vue v-if owns it; sticky hide breaks lucky wheel

    if (typeof hideConfirmMenu === 'function') {
        hideConfirmMenu();
    }

    if (typeof shop247Menu !== 'undefined' && shop247Menu.isOpen && shop247Menu.isOpen()) {
        shop247Menu.close();
    }
}

window.__lifeHudHidePanelsOnly = hideLifeHudPanelsOnly;

export function applyLifeHudCorePatch() {

    if (window.__lifeHudCorePatchApplied) return;

    window.__lifeHudCorePatchApplied = true;



    resetDemoHudState();

    // reconnect: restore war cards wiped by resetDemoHudState
    if (typeof window.resyncLifeHudWarNotifications === 'function') {
        try { window.resyncLifeHudWarNotifications(); } catch (e) {}
    }

    const hudElement = document.getElementById('hudElement');
    if (hudElement) hudElement.removeAttribute('v-cloak');

    if (typeof mainHud !== 'undefined' && mainHud.$nextTick) {
        mainHud.$nextTick(() => {
            const el = document.getElementById('hudElement');
            if (el) el.removeAttribute('v-cloak');
            if (typeof window.resyncLifeHudWarNotifications === 'function') {
                try { window.resyncLifeHudWarNotifications(); } catch (e) {}
            }
        });
    }

    if (typeof window.UI_showUILogoOnly !== 'function') {
        window.UI_showUILogoOnly = (show) => {
            if (typeof $ === 'undefined') return;

            if (show) {
                $('#hudRightColumn').show();
                $('#logoBlock').show();
                // don't jQuery-hide #bonus-block — leaves sticky display:none after logo-only
                $('#infoPanelTop').hide();
                $('#captureTimerBlock').hide();
                $('#infoPanelBlock').hide();
                $('#minimapInfoPanel').hide();
                $('#bottomInfoPanel').hide();
                $('#playerIcoStatusPanel').hide();
                $('#serverOnlineInfo').hide();
                $('#vehicleSpeedBlock').hide();
                $('#chat').hide();
                $('#confirmMenuBlockWrapper').hide();
                return;
            }

            if (typeof UI_showUI === 'function') {
                UI_showUI(window.__lifeHudUiAllowed !== false);
            }
        };
    }



    if (typeof window.UI_showUI === 'function' && !window.__lifeHudShowUIPatched) {

        window.__lifeHudShowUIPatched = true;

        const originalShowUI = window.UI_showUI;

        window.UI_showUI = (show) => {

            if (!show && shouldKeepInventoryOpen()) {
                hideLifeHudPanelsOnly();
                return;
            }

            originalShowUI(show);

            if (show) {

                if (typeof window.__lifeHudShowPlacetimePanel === 'function') {

                    window.__lifeHudShowPlacetimePanel();

                }

                if (typeof window.__lifeHudApplyCachedZoneToHud === 'function') {

                    window.__lifeHudApplyCachedZoneToHud();

                }

                if (typeof window.lifeHudReapplyMinimapLayout === 'function') {

                    window.lifeHudReapplyMinimapLayout();

                } else if (window.__lifeHudMinimapAnchor && typeof window.UI_infoPanel_setMinimapData === 'function') {

                    const a = window.__lifeHudMinimapAnchor;

                    window.UI_infoPanel_setMinimapData(a.leftX, a.rightX || a.leftX, a.topY, a.bottomY);

                }

            }

        };

    }

}


