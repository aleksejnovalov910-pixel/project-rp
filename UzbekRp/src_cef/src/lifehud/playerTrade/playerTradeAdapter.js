(function () {
    'use strict';

    var TRADE_SLOTS = 8;
    var INV_SLOTS = 20;

    function mpTrigger() {
        if (typeof mp !== 'undefined' && mp.trigger) {
            mp.trigger.apply(mp, arguments);
        }
    }

    function parsePayload(json) {
        if (!json) return null;
        if (typeof json === 'object') return json;
        try {
            return JSON.parse(json);
        } catch (e) {
            return null;
        }
    }

    function emptySlot(vue) {
        return vue.getFreeSlotData();
    }

    function normalizeItems(vue, items) {
        var list = Array.isArray(items) ? items.slice() : [];
        while (list.length < INV_SLOTS) {
            list.push(emptySlot(vue));
        }
        return list.slice(0, INV_SLOTS).map(function (item) {
            if (!item || typeof item !== 'object') {
                return emptySlot(vue);
            }
            if (item.id === 'E' || !item.count) {
                return emptySlot(vue);
            }
            return {
                id: item.id,
                name: item.name || '',
                ico: item.ico || 'E',
                count: Number(item.count) || 0,
                weight: Number(item.weight) || 0,
                trade: item.trade !== false,
                needGetSpecialActionList: false,
                startLoadSpecialAction: false,
                specialActionList: [],
                slot: item.slot != null ? item.slot : -1
            };
        });
    }

    function walkVue(vm, fn) {
        if (!vm) return;
        fn(vm);
        var children = vm.$children || [];
        for (var i = 0; i < children.length; i++) {
            walkVue(children[i], fn);
        }
    }

    function isTradeItemVm(vm) {
        return vm && vm.type === 'tradeItem' && vm.tradeslot >= 0 && vm.tradeslot < TRADE_SLOTS;
    }

    function applyTradeSlotVm(vm, slotData, vue) {
        var blank = emptySlot(vue);
        if (!slotData || slotData.id === 'E' || !slotData.count) {
            vm.sourceslot = -1;
            Vue.set(vm.data, 'id', blank.id);
            Vue.set(vm.data, 'name', blank.name);
            Vue.set(vm.data, 'ico', blank.ico);
            Vue.set(vm.data, 'count', blank.count);
            Vue.set(vm.data, 'weight', blank.weight);
            return;
        }
        vm.sourceslot = slotData._invSlot != null ? slotData._invSlot : -1;
        Vue.set(vm.data, 'id', slotData.id);
        Vue.set(vm.data, 'name', slotData.name || '');
        Vue.set(vm.data, 'ico', slotData.ico || 'E');
        Vue.set(vm.data, 'count', Number(slotData.count) || 0);
        Vue.set(vm.data, 'weight', Number(slotData.weight) || 0);
    }

    function syncTradeSlotsFromPayload(vue, tradeItems) {
        walkVue(vue, function (vm) {
            if (!isTradeItemVm(vm)) return;
            applyTradeSlotVm(vm, tradeItems && tradeItems[vm.tradeslot], vue);
        });
    }

    function findTradeSlotVm(vue, tradeslot) {
        var found = null;
        walkVue(vue, function (vm) {
            if (!found && isTradeItemVm(vm) && vm.tradeslot === tradeslot) {
                found = vm;
            }
        });
        return found;
    }

    function neptuneMove(fromArray, fromIndex, toArray, toIndex, count) {
        if (count != null && !isNaN(count)) {
            mpTrigger('client.gamemenu.inventory.move.stack', String(fromArray), Number(fromIndex), String(toArray), Number(toIndex), Number(count));
            return;
        }
        mpTrigger('client.gamemenu.inventory.move', String(fromArray), Number(fromIndex), String(toArray), Number(toIndex));
    }

    function handleTradeSetItem(params) {
        var vue = playerTradeMenu && playerTradeMenu.vue;
        if (!vue || !params) return true;

        var s = Number(params.s);
        var d = Number(params.d);
        var count = Number(params.count);
        var src = vue.startSelectedItem;

        if (src && src.type === 'item' && d >= 0 && d < TRADE_SLOTS) {
            var tradeVm = findTradeSlotVm(vue, d);
            var prevCount = tradeVm && tradeVm.data ? Number(tradeVm.data.count) || 0 : 0;
            var moveCount = count - prevCount;
            if (moveCount <= 0) moveCount = Number(src.data.count) || 1;
            if (moveCount <= 0 || (Number(src.data.count) || 0) < moveCount) return false;
            neptuneMove('inventory', s, 'trade', d, moveCount);
            return true;
        }

        if (src && src.type === 'tradeItem' && d >= 0 && d < TRADE_SLOTS && s >= 0 && s < INV_SLOTS) {
            var moveBack = (Number(src.data.count) || 0) - count;
            if (moveBack <= 0) moveBack = Number(src.data.count) || 1;
            if (moveBack <= 0 || (Number(src.data.count) || 0) < moveBack) return false;
            neptuneMove('trade', d, 'inventory', s, moveBack);
            return true;
        }

        if (src && src.type === 'tradeItem' && src.tradeslot !== d && d >= 0 && d < TRADE_SLOTS) {
            neptuneMove('trade', src.tradeslot, 'trade', d);
            return true;
        }

        return true;
    }

    function patchRpc() {
        if (typeof rpc === 'undefined') return;

        var origCallServer = rpc.callServer ? rpc.callServer.bind(rpc) : null;
        var origTriggerServer = rpc.triggerServer ? rpc.triggerServer.bind(rpc) : null;

        rpc.callServer = async function (event, params) {
            var name = Array.isArray(event) ? event[0] : event;

            if (name === 'server_tradeSystem_setItem') return handleTradeSetItem(params);
            if (name === 'server_tradeSystem_setMoney') {
                mpTrigger('client.gamemenu.inventory.tradeMoney', Math.abs(Number(params) || 0));
                return true;
            }
            if (name === 'server_tradeSystem_changeStatus') {
                mpTrigger('client.gamemenu.inventory.trade', params ? 1 : 0);
                return true;
            }
            if (name === 'server_tradeSystem_setProperty') return true;
            if (name === 'server_inventory_splitItems' && params) {
                neptuneMove('inventory', params.s, 'inventory', params.d, params.count);
                return true;
            }
            if (name === 'server_inventory_moveItems' && params) {
                neptuneMove('inventory', params.s, 'inventory', params.d);
                return true;
            }

            if (origCallServer) {
                try {
                    return await origCallServer(event, params);
                } catch (e) {
                    return false;
                }
            }
            return true;
        };

        rpc.triggerServer = function (event, params) {
            if (event === 'server_tradeSystem_tradeConfirm') {
                mpTrigger('client.gamemenu.inventory.trade', 2);
                return;
            }
            if (origTriggerServer) {
                return origTriggerServer(event, params);
            }
        };
    }

    async function lifeHudTradeLoad(vue, payload) {
        vue.enableCenterInventory = false;
        vue.startSelectedItem = null;
        vue.selectedItem = null;
        vue.dropItem = null;
        vue.replaceItem.start = false;

        vue.data = {
            type: 'playerInventoryTrade',
            traderName: payload.traderName || '',
            playerMoney: Number(payload.playerMoney) || 0,
            maxWeight: Number(payload.maxWeight) || 10,
            weight: Number(payload.weight) || 0,
            items: normalizeItems(vue, payload.items)
        };

        vue.form.tradeMoney = Number(payload.yourMoney) || 0;
        vue.tradeData.status = !!payload.yourStatus;
        vue.tradeData.traderStatus = !!payload.withStatus;
        vue.tradeData.traderMoney = Number(payload.withMoney) || 0;
        vue.tradeData.traderItemsInfo = Array.isArray(payload.receiveLines) ? payload.receiveLines.slice() : [];
        vue.tradeData.tradePropertyList = [];
        vue.myPropertyList = [];
        vue.tradeTab = 0;
        vue.binderSlotData = [];
        vue.startSelectKey = -1;
        vue.waitRequest = false;

        if (!vue._lifeHudTradeBound) {
            vue._lifeHudTradeBound = true;
            document.addEventListener('keyup', vue.onKeyUp);
            document.addEventListener('keydown', vue.onKeyDown);
            document.addEventListener('mouseup', vue.onMouseUp);
            document.addEventListener('mousemove', vue.onMouseMove);
        }

        vue.$nextTick(function () {
            syncTradeSlotsFromPayload(vue, payload.tradeItems);
        });
    }

    function applyPayload(json) {
        var payload = parsePayload(json);
        if (!payload || typeof playerTradeMenu === 'undefined' || !playerTradeMenu.vue) {
            return false;
        }

        var vue = playerTradeMenu.vue;

        if (!vue.loaded) {
            playerTradeMenu.load(payload);
            return true;
        }

        if (!vue.data || vue.data.type !== 'playerInventoryTrade') {
            playerTradeMenu.load(payload);
            return true;
        }

        vue.data.traderName = payload.traderName || vue.data.traderName;
        vue.data.playerMoney = Number(payload.playerMoney) || 0;
        vue.data.maxWeight = Number(payload.maxWeight) || vue.data.maxWeight;
        vue.data.weight = Number(payload.weight) || 0;
        vue.data.items = normalizeItems(vue, payload.items);

        vue.form.tradeMoney = Number(payload.yourMoney) || 0;
        vue.tradeData.status = !!payload.yourStatus;
        vue.tradeData.traderStatus = !!payload.withStatus;
        vue.tradeData.traderMoney = Number(payload.withMoney) || 0;
        vue.tradeData.traderItemsInfo = Array.isArray(payload.receiveLines) ? payload.receiveLines.slice() : [];

        syncTradeSlotsFromPayload(vue, payload.tradeItems);
        return true;
    }

    function patchPlayerTradeMenu() {
        if (typeof playerTradeMenu === 'undefined' || !playerTradeMenu.vue) {
            console.error('[playerTradeAdapter] playerTradeMenu not found');
            return;
        }

        var vue = playerTradeMenu.vue;
        var origLoad = vue.__load;
        var origClose = vue.__close;

        vue.__load = async function (data) {
            if (data && data.type === 'playerInventoryTrade') {
                await lifeHudTradeLoad(this, data);
                return;
            }
            if (origLoad) {
                return origLoad.call(this, data);
            }
        };

        vue.__close = function () {
            if (this._lifeHudTradeBound) {
                document.removeEventListener('keyup', this.onKeyUp);
                document.removeEventListener('keydown', this.onKeyDown);
                document.removeEventListener('mouseup', this.onMouseUp);
                document.removeEventListener('mousemove', this.onMouseMove);
                this._lifeHudTradeBound = false;
            }
            this.startSelectedItem = null;
            this.selectedItem = null;
            this.data = null;
            if (origClose) origClose.call(this);
        };

        var origConvert = vue.convertClientData;
        vue.convertClientData = function (t) {
            if (t && typeof t === 'object' && !Array.isArray(t) && t.id) {
                return Object.assign({}, this.getFreeSlotData(), t);
            }
            return origConvert.call(this, t);
        };
    }

    function bootAdapter(attempt) {
        if (typeof playerTradeMenu === 'undefined' || !playerTradeMenu.vue) {
            if (attempt < 100) {
                setTimeout(function () { bootAdapter(attempt + 1); }, 30);
                return;
            }
            console.error('[playerTradeAdapter] playerTradeMenu not found');
            return;
        }

        patchRpc();
        patchPlayerTradeMenu();
        window.playerTradeMenu = playerTradeMenu;
        window.lifeHud_applyPlayerTradePayload = applyPayload;
    }

    bootAdapter(0);
})();
