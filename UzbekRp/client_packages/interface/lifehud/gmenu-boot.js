(function () {
    if (window.__lifeHudGMenuBoot) return;
    window.__lifeHudGMenuBoot = true;

    var ICON_BASE = 'lifehud/GMenu/Icons/';
    var GMENU_DOM =
        '<div id="playerTargetMenuBlock">' +
        '<div id="playerTargetMenuBackground" style="display: none;">' +
        '<div id="playerTargetMenuHeader" class="yk-text w-7 s-25"></div>' +
        '<div id="playerTargetMenuDesc" class="yk-text w-6 s-20"></div>' +
        '</div>' +
        '<div id="playerTargetMenuSub"></div>' +
        '<div id="playerTargetMenu"></div>' +
        '</div>';

    function purgeForeignGMenuNodes() {
        var host = document.getElementById('lifehudGMenuHost');
        var ids = [
            'playerTargetMenuBlock',
            'playerTargetMenu',
            'playerTargetMenuSub',
            'playerTargetMenuBackground',
            'playerTargetMenuHeader',
            'playerTargetMenuDesc'
        ];

        for (var i = 0; i < ids.length; i++) {
            var nodes = document.querySelectorAll('#' + ids[i]);
            for (var j = 0; j < nodes.length; j++) {
                if (!host || !host.contains(nodes[j])) {
                    nodes[j].remove();
                }
            }
        }
    }

    function getHost() {
        var host = document.getElementById('lifehudGMenuHost');
        if (!host) {
            host = document.createElement('div');
            host.id = 'lifehudGMenuHost';
            host.className = 'lifehud-gmenu-host';
            document.body.appendChild(host);
        }
        return host;
    }

    function ensureDom() {
        purgeForeignGMenuNodes();

        var host = getHost();
        if (!host.querySelector('#playerTargetMenu')) {
            host.innerHTML = GMENU_DOM;
        }

        document.body.appendChild(host);
        return host;
    }

    function patchGMenuActions() {
        if (!window.GMenuConfig) return;
        if (window.GMenuConfig.__gmenuBridgeInstalled) {
            window.__lifeHudGMenuActionsPatch = true;
            return;
        }
        if (window.__lifeHudGMenuActionsPatch) return;
        window.__lifeHudGMenuActionsPatch = true;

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
            if (window.mp && typeof window.mp.trigger === 'function') {
                window.mp.trigger('client.lifehud.gmenu.action', String(actionId), data);
            }
        };
    }

    function showHost() {
        var host = ensureDom();
        var block = host.querySelector('#playerTargetMenuBlock');
        if (block) {
            block.classList.add('lifehud-gmenu-open');
            block.style.display = 'block';
            block.style.visibility = 'visible';
            block.style.opacity = '1';
            block.style.pointerEvents = 'auto';
        }
        host.classList.add('lifehud-gmenu-active');
        host.style.pointerEvents = 'auto';
        host.style.zIndex = '2147483647';
        document.body.appendChild(host);
    }

    function hideHost() {
        var host = document.getElementById('lifehudGMenuHost');
        if (!host) return;
        var block = host.querySelector('#playerTargetMenuBlock');
        if (block) {
            block.classList.remove('lifehud-gmenu-open');
            block.style.display = 'none';
            block.style.visibility = 'hidden';
            block.style.opacity = '0';
            block.style.pointerEvents = 'none';
        }
        host.classList.remove('lifehud-gmenu-active');
        host.style.pointerEvents = 'none';
    }

    function patchVisibility() {
        if (window.__lifeHudGMenuHostPatch) return;
        window.__lifeHudGMenuHostPatch = true;

        if (window.GMenuConfig) {
            window.GMenuConfig.iconPath = ICON_BASE;
        }
        patchGMenuActions();

        if (typeof window.openGMenu === 'function') {
            var origOpen = window.openGMenu;
            window.openGMenu = function (ctx) {
                showHost();
                return origOpen(ctx);
            };
        }

        if (typeof window.closeGMenu === 'function') {
            var origClose = window.closeGMenu;
            window.closeGMenu = function () {
                var result = origClose();
                hideHost();
                if (window.mp && typeof window.mp.trigger === 'function') {
                    window.mp.trigger('client.lifehud.gmenu.uiClosed');
                }
                return result;
            };
        }
    }

    function openGMenuPayload(payload) {
        try {
            // Do not touch isHudVisible / showHUD — player's o_hud owns that.
            window.__lifeHudGMenuOpen = true;
            try { document.body.classList.add('lifehud-gmenu-open'); } catch (e) {}

            ensureDom();
            patchVisibility();

            if (window.GMenuConfig) {
                window.GMenuConfig.iconPath = ICON_BASE;
            }
            patchGMenuActions();

            if (payload && typeof window.applyGMenuContext === 'function') {
                window.applyGMenuContext(payload);
            }

            showHost();

            if (typeof window.openGMenu !== 'function') {
                console.error('[GMenu] openGMenu is not available');
                return false;
            }

            window.openGMenu();
            return true;
        } catch (e) {
            console.error('[GMenu] open failed', e);
            return false;
        }
    }

    window.lifeHud_openGMenu = function (payload) {
        return openGMenuPayload(payload);
    };

    window.lifeHud_closeGMenu = function () {
        window.__lifeHudGMenuOpen = false;
        try { document.body.classList.remove('lifehud-gmenu-open'); } catch (e) {}
        if (typeof window.closeGMenu === 'function') {
            window.closeGMenu();
            return;
        }
        hideHost();
    };

    window.lifeHudOpenGMenuUi = window.lifeHud_openGMenu;
    window.lifeHudCloseGMenuUi = window.lifeHud_closeGMenu;

    if (window.events && typeof window.events.addEvent === 'function') {
        window.events.addEvent('cef.lifehud.gmenu.open', function (payload) {
            var data = payload;
            if (typeof data === 'string') {
                try {
                    data = JSON.parse(data);
                } catch (e) {
                    data = null;
                }
            }
            window.lifeHud_openGMenu(data);
        });
        window.events.addEvent('cef.lifehud.gmenu.close', function () {
            window.lifeHud_closeGMenu();
        });
    }

    patchVisibility();
})();
