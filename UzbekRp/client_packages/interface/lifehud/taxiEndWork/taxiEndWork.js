(function () {
    if (window.taxiEndWorkMenu) return;

    function triggerEndWork(confirm) {
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('lifehud.serverRemote', 'server_taxiJob_endWork', !!confirm);
                return;
            }
            if (window.serverAPI && typeof window.serverAPI.getAsync === 'function') {
                window.serverAPI.getAsync('server_taxiJob_endWork', !!confirm);
            }
        } catch (e) {
            if (window.serverAPI && typeof window.serverAPI.notifyError === 'function') {
                window.serverAPI.notifyError(e);
            }
        }
    }

    function getWrapper() {
        return document.getElementById('taxiEndWorkWrapper');
    }

    function showTaxiEndWorkWrapper(show) {
        const wrap = getWrapper();
        if (!wrap) return false;

        wrap.classList.toggle('taxi-end-work-open', !!show);
        wrap.style.display = show ? 'flex' : 'none';
        wrap.style.pointerEvents = show ? 'auto' : 'none';
        wrap.style.visibility = show ? 'visible' : 'hidden';
        wrap.style.opacity = show ? '1' : '0';

        if (show) {
            document.body.classList.add('lifehud-embedded-menu-front');
        }

        return true;
    }

    function ensureClickDelegation() {
        const wrap = getWrapper();
        if (!wrap || wrap.__taxiEndWorkBound) return;

        wrap.__taxiEndWorkBound = true;
        wrap.addEventListener('click', (e) => {
            const confirmBtn = e.target.closest('#taxiEndWorkConfirm');
            const declineBtn = e.target.closest('#taxiEndWorkDecline');

            if (confirmBtn) {
                e.preventDefault();
                e.stopPropagation();
                triggerEndWork(true);
                window.taxiEndWorkMenu.requestClose();
                return;
            }

            if (declineBtn) {
                e.preventDefault();
                e.stopPropagation();
                triggerEndWork(false);
                window.taxiEndWorkMenu.requestClose();
            }
        });
    }

    function openTaxiEndWorkMenu() {
        ensureClickDelegation();
        showTaxiEndWorkWrapper(true);
    }

    function hideTaxiEndWorkMenu() {
        showTaxiEndWorkWrapper(false);
    }

    function requestClose() {
        hideTaxiEndWorkMenu();
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'taxiEndWork');
        }
    }

    function isTaxiEndWorkOpen() {
        const wrap = getWrapper();
        return !!(wrap && wrap.classList.contains('taxi-end-work-open'));
    }

    const menuApi = {
        load: openTaxiEndWorkMenu,
        close: hideTaxiEndWorkMenu,
        requestClose,
        isOpen: isTaxiEndWorkOpen,
        vue: {
            loaded: false,
            close: hideTaxiEndWorkMenu,
        },
    };

    window.taxiEndWorkMenu = menuApi;
    window.menuTaxiEndWork = menuApi;

    if (typeof window.menuManagerMap !== 'undefined') {
        window.menuManagerMap.set('taxiEndWork', menuApi);
    }
})();
