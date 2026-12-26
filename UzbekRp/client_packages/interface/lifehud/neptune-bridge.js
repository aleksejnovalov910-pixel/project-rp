(function () {

    function mpTrigger() {
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger.apply(mp, arguments);
            return;
        }
        if (typeof window !== 'undefined' && window.mp && typeof window.mp.trigger === 'function') {
            window.mp.trigger.apply(window.mp, arguments);
        }
    }

    function triggerLifeHudServerRemote(event, list) {
        if (list.length <= 1) {
            mpTrigger('lifehud.serverRemote', event, list.length ? list[0] : undefined);
            return;
        }
        mpTrigger.apply(mp, ['lifehud.serverRemote', event].concat(list));
    }

    async function lifeHudBridgeCall(event, args) {
        var list = args == null ? [] : (Array.isArray(args) ? args : [args]);
        var payload = list.length <= 1 ? (list.length ? list[0] : null) : list;

        if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
            try {
                var result = await rpc.callClient('lifehud.serverBridge', [event, payload]);
                if (result !== undefined && result !== null) {
                    return result;
                }
            } catch (e) {
                triggerLifeHudServerRemote(event, list);
                return String(e && e.message ? e.message : e);
            }
        }

        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            triggerLifeHudServerRemote(event, list);
            return 'ok';
        }

        throw new Error('Клиент не готов');
    }

    function callArenaServer(event, args) {
        if (typeof window.__lifeHudArenaGetAsync === 'function') {
            return window.__lifeHudArenaGetAsync(event, args);
        }
        if (window.serverAPI && typeof window.serverAPI.__nativeGetAsync === 'function') {
            return window.serverAPI.__nativeGetAsync.call(window.serverAPI, event, args);
        }

        var payload = args == null ? [] : (Array.isArray(args) ? args : [args]);
        if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
            return Promise.race([
                rpc.callClient('lifehud.arena.server', [String(event || ''), payload]),
                new Promise(function (_, reject) {
                    setTimeout(function () { reject(new Error('Таймаут запроса')); }, 8000);
                }),
            ]);
        }

        return Promise.reject(new Error('Меню арены недоступно'));
    }

    function initLifeHudServerApiStubs() {
        if (!window.serverAPI) window.serverAPI = {};

        function showNotify(type, text) {
            if (typeof UI_notify_send === 'function') {
                UI_notify_send(type, String(text || ''));
            }
        }

        window.serverAPI.getAsync = function (event, args) {
            if (String(event || '').indexOf('server_mazeBankArena') === 0) {
                return callArenaServer(event, args);
            }
            return lifeHudBridgeCall(event, args);
        };
        window.serverAPI.notifyError = function (text) { showNotify('error', text); };
        window.serverAPI.notifySuccess = function (text) { showNotify('success', text); };
        window.serverAPI.errorNotify = function (text) { showNotify('error', text); };
        if (typeof window.serverAPI.currencyFormatSpace !== 'function') {
            window.serverAPI.currencyFormatSpace = function (value) {
                var num = Number(value) || 0;
                return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
            };
        }
    }

    window.lifeHudEnsureEmbeddedMenuVisible = function (menuName) {
        var el = document.getElementById('embeddedMenus');
        if (!el) return;
        el.style.display = 'block';
        el.style.pointerEvents = 'auto';
        el.style.visibility = 'visible';
        el.style.opacity = '1';
        if (menuName === 'organization') el.className = 'menu-organization';
        else if (menuName === 'playerDocumentMenu') el.className = 'menu-documents';
        else el.className = 'menu-faction';
        if (document.body) {
            document.body.classList.add('lifehud-embedded-menu-front');
        }
    };

    window.__lifeHudBridgeCall = lifeHudBridgeCall;
    window.lifeHudServerCall = lifeHudBridgeCall;

    window.lifeHudNormalizeBridgeResult = function (result) {
        if (result === 'ok') return 'ok';
        if (result && typeof result === 'object') {
            if (result.error) return String(result.error);
            if (result.data === 'ok') return 'ok';
        }
        return result;
    };

    initLifeHudServerApiStubs();

    function patchShop247() {
        // buy() lives in shop247.js (server trigger). Only ensure close resets loaded.
        if (typeof shop247Menu === 'undefined' || !shop247Menu.vue) return;

        var vm = shop247Menu.vue;
        if (vm.__neptunePatched) return;
        vm.__neptunePatched = true;

        vm.close = function () {
            if (typeof vm.__close === 'function') vm.__close.call(this);
            this.loaded = false;
        };
    }

    function patchInventory() {
        if (typeof playerInventoryMenu === 'undefined' || !playerInventoryMenu.vue) return;

        var vm = playerInventoryMenu.vue;
        if (vm.__neptunePatched) return;
        vm.__neptunePatched = true;

        if (!vm.__quickUseOrig) {
            vm.__quickUseOrig = vm.quickUse;
        }

        vm.quickUse = function (index) {
            if (typeof vm.__quickUseOrig === 'function') {
                vm.__quickUseOrig.call(this, index);
                return;
            }
            var slot = this.data.items[index];
            if (!slot || slot.id === 'E') return;
            mpTrigger('client.lifehud.inventory.use', slot._array || 'inventory', slot._index != null ? slot._index : index);
        };

        vm.useItem = vm.quickUse;

        vm.dropItem = function (index) {
            var slot = this.data.items[index];
            if (!slot || slot.id === 'E') return;
            this.clearSelectedMenu();
            if (typeof invNeedsDropQuantityPopup === 'function' && invNeedsDropQuantityPopup(slot)) {
                invWithPopups(function (popupsApi) {
                    popupsApi.openDrop(slot, function (itemSlot, value) {
                        mpTrigger(
                            'client.lifehud.inventory.drop',
                            itemSlot._array || 'inventory',
                            itemSlot._index != null ? itemSlot._index : index,
                            value
                        );
                    });
                });
                return;
            }
            mpTrigger('client.lifehud.inventory.drop', slot._array || 'inventory', slot._index != null ? slot._index : index, slot.count || 1);
        };

        vm.__close = vm.__close || vm.close;
        vm.close = function () {
            if (typeof vm.__close === 'function') vm.__close.call(this);
        };
    }

    function patchTableMenuLoad(vm, isOrg) {
        if (vm.__neptuneLoadPatched) return;
        vm.__neptuneLoadPatched = true;

        var origLoad = vm.__load;
        vm.__load = async function (data) {
            mpTrigger('lifehud.setTableOrgMode', !!isOrg);
            if (typeof window.lifeHudEnsureEmbeddedMenuVisible === 'function') {
                window.lifeHudEnsureEmbeddedMenuVisible(isOrg ? 'organization' : 'faction');
            }
            return origLoad.call(this, data);
        };
    }

    function patchFactionMenus() {
        if (typeof factionMenu === 'undefined' || !factionMenu.vue) return;

        var vm = factionMenu.vue;
        if (vm.__neptunePatched) return;
        vm.__neptunePatched = true;

        patchTableMenuLoad(vm, false);
    }

    function patchAtmMenu() {
        if (typeof menuAtm === 'undefined' || !menuAtm.vue) return;

        var vm = menuAtm.vue;
        if (vm.__neptuneAtmPatched) return;
        vm.__neptuneAtmPatched = true;

        var origWithdraw = vm.withdraw;
        vm.withdraw = function () {
            if (typeof origWithdraw === 'function') {
                return origWithdraw.apply(this, arguments);
            }
        };
    }

    function patchOrgMenus() {
        if (typeof organizationMenu === 'undefined' || !organizationMenu.vue) return;

        var vm = organizationMenu.vue;
        if (vm.__neptunePatched) return;
        vm.__neptunePatched = true;

        patchTableMenuLoad(vm, true);
    }

    window.lifeHudCloseEmbeddedMenus = function () {
        if (typeof factionMenu !== 'undefined' && factionMenu.vue) {
            factionMenu.vue.loaded = false;
        }
        if (typeof organizationMenu !== 'undefined' && organizationMenu.vue) {
            organizationMenu.vue.loaded = false;
        }
        if (typeof playerDocumentMenu !== 'undefined' && playerDocumentMenu.vue) {
            playerDocumentMenu.vue.loaded = false;
        }
        var el = document.getElementById('embeddedMenus');
        if (el) {
            el.style.display = 'none';
            el.style.pointerEvents = 'none';
            el.style.visibility = 'hidden';
            el.style.opacity = '0';
            el.className = '';
        }
        document.body.classList.remove('lifehud-embedded-menu-front');
    };

    var neptunePatchApplied = false;

    window.__lifeHudNeptunePatch = function () {
        window.__lifeHudBridgeCall = lifeHudBridgeCall;
        window.lifeHudServerCall = lifeHudBridgeCall;
        initLifeHudServerApiStubs();
        if (neptunePatchApplied) return;
        neptunePatchApplied = true;

        patchShop247();
        patchInventory();
        patchFactionMenus();
        patchOrgMenus();
        patchAtmMenu();

        if (typeof rpc !== 'undefined' && typeof rpc.callServer === 'function' && !rpc.__lifeHudCallServerPatched) {
            rpc.__lifeHudCallServerPatched = true;
            var nativeCallServer = rpc.__lifeHudNativeCallServer || rpc.callServer.bind(rpc);
            if (!rpc.__lifeHudNativeCallServer) {
                rpc.__lifeHudNativeCallServer = nativeCallServer;
            }
            rpc.callServer = async function (event) {
                var args = Array.prototype.slice.call(arguments, 1);
                if (String(event).indexOf('server_mazeBankArena') === 0) {
                    return callArenaServer(event, args);
                }
                if (String(event).indexOf('server_faction_') === 0 || String(event).indexOf('server_') === 0) {
                    var payload = args.length === 1 ? args[0] : args;
                    return lifeHudBridgeCall(event, payload);
                }
                return nativeCallServer.apply(rpc, arguments);
            };
        }

        if (typeof window.lifeHudInstallGMenuBridge === 'function' && !window.__lifeHudGMenuBridgeInstalled) {
            window.__lifeHudGMenuBridgeInstalled = true;
            window.lifeHudInstallGMenuBridge();
        }
    };

    var neptunePatchWatch = setInterval(function () {
        if (window.__lifeHudMenusInit !== true) return;
        clearInterval(neptunePatchWatch);
        window.__lifeHudNeptunePatch();
    }, 250);
})();
