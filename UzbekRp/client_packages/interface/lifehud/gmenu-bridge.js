(function () {
    function mpTrigger(eventName) {
        var args = Array.prototype.slice.call(arguments, 1);
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger.apply(mp, [eventName].concat(args));
                return true;
            }
            if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
                window.mp.trigger.apply(window.mp, [eventName].concat(args));
                return true;
            }
        } catch (e) {
            console.error('[GMenu bridge] mp.trigger failed', eventName, e);
        }
        return false;
    }

    function installOnAction() {
        if (!window.GMenuConfig) return false;

        window.GMenuConfig.onAction = function (actionId, payload) {
            var ctx = payload && (payload.type || payload.targetRemoteId != null)
                ? payload
                : (window.GMenuContext || {});
            var data = '';
            try {
                data = JSON.stringify(ctx);
            } catch (e) {
                data = '{}';
            }
            mpTrigger('client.lifehud.gmenu.action', String(actionId), data);
        };
        window.GMenuConfig.__gmenuBridgeInstalled = true;
        return true;
    }

    function installClosePatch() {
        if (typeof window.closeGMenu !== 'function' || window.closeGMenu.__lifeHudPatched) return;

        var origClose = window.closeGMenu;
        window.closeGMenu = function () {
            var result = origClose.apply(this, arguments);
            if (!window.__lifeHudSkipUiClosed) {
                mpTrigger('client.lifehud.gmenu.uiClosed');
            }
            return result;
        };
        window.closeGMenu.__lifeHudPatched = true;
    }

    installOnAction();
    installClosePatch();

    window.lifeHud_openGMenu = function (payload) {
        installOnAction();
        installClosePatch();
        // Do not touch isHudVisible / showHUD — player's o_hud owns that.
        window.__lifeHudGMenuOpen = true;
        try { document.body.classList.add('lifehud-gmenu-open'); } catch (e) {}
        if (payload && typeof window.applyGMenuContext === 'function') {
            window.applyGMenuContext(payload);
        }
        if (typeof window.openGMenu !== 'function') {
            console.error('[GMenu] openGMenu unavailable');
            return false;
        }
        window.openGMenu();
        return true;
    };

    window.lifeHud_closeGMenu = function () {
        window.__lifeHudGMenuOpen = false;
        try { document.body.classList.remove('lifehud-gmenu-open'); } catch (e) {}
        if (typeof window.closeGMenu === 'function') {
            window.__lifeHudSkipUiClosed = true;
            window.closeGMenu();
            window.__lifeHudSkipUiClosed = false;
            return;
        }
        var bg = document.getElementById('playerTargetMenuBackground');
        if (bg) bg.style.display = 'none';
    };

    window.lifeHudInstallGMenuBridge = function () {
        installOnAction();
        installClosePatch();
    };

    window.lifeHudOpenGMenuUi = window.lifeHud_openGMenu;
    window.lifeHudCloseGMenuUi = window.lifeHud_closeGMenu;
    window.__lifeHudGMenuBridge = true;
})();
