(function () {
    'use strict';

    var TRADE_SLOTS = 6;
    var INV_SLOTS = 20;
    var shiftMode = false;
    var ctrlMode = false;
    var INV_SLOT_INDICES = [];
    for (var _i = 0; _i < INV_SLOTS; _i++) INV_SLOT_INDICES.push(_i);

    function mpTrigger() {
        if (typeof mp !== 'undefined' && mp.trigger) {
            mp.trigger.apply(mp, arguments);
        }
    }

    function neptuneMove(fromArray, fromIndex, toArray, toIndex, count) {
        var stackCount = (count != null && !isNaN(count) && Number(count) > 0) ? Number(count) : 0;
        mpTrigger('client.lifehud.trade.move', String(fromArray), Number(fromIndex), String(toArray), Number(toIndex), stackCount);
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

    function getIcoPath(data) {
        if (!data || data.id === 'E' || !data.ico || data.ico === 'E') return '';
        if (typeof invIcoPath === 'function') return invIcoPath(data);
        return 'package://interface/lifehud/Inventory/UI/Items/' + data.ico;
    }

    function emptySlot() {
        return {
            id: 'E',
            name: '',
            ico: 'E',
            count: 0,
            weight: 0,
            trade: true,
            needGetSpecialActionList: false,
            startLoadSpecialAction: false,
            specialActionList: [],
            slot: -1,
            sourceSlot: -1
        };
    }

    function cloneItem(item) {
        if (!item || item.id === 'E' || !item.count) {
            var blank = emptySlot();
            if (item && item.sourceSlot != null) blank.sourceSlot = Number(item.sourceSlot);
            return blank;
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
            slot: item.slot != null ? item.slot : -1,
            sourceSlot: item.sourceSlot != null ? Number(item.sourceSlot) : -1
        };
    }

    function normalizeItems(items) {
        var list = Array.isArray(items) ? items.slice(0, INV_SLOTS) : [];
        while (list.length < INV_SLOTS) list.push(emptySlot());
        return list.slice(0, INV_SLOTS).map(cloneItem);
    }

    function normalizeTradeSlots(tradeItems) {
        var list = Array.isArray(tradeItems) ? tradeItems.slice(0, TRADE_SLOTS) : [];
        while (list.length < TRADE_SLOTS) list.push(emptySlot());
        return list.slice(0, TRADE_SLOTS).map(cloneItem);
    }

    Vue.component('inv-item', {
        props: {
            data: { type: Object, default: null },
            type: { type: String, default: 'item' },
            itemslot: { type: Number, default: -1 },
            tradeslot: { type: Number, default: -1 },
            sourceslot: { type: Number, default: -1 }
        },
        computed: {
            nameSize: function () {
                if (!this.data || !this.data.name) return 12;
                var len = this.data.name.length;
                if (len > 25) return 7;
                if (len > 20) return 8;
                if (len > 15) return 9;
                if (len > 10) return 10;
                return 12;
            },
            isDragging: function () {
                return invApp.startSelectedItem === this && this.data && this.data.id !== 'E' && this.data.count > 0;
            },
            icoPath: function () {
                return getIcoPath(this.data);
            }
        },
        created: function () {
            if (this.data) this.data.vueComponent = this;
        },
        methods: {
            getIcoPath: function () {
                return this.icoPath;
            },
            onMouseDown: function (e) {
                if (e.button === 2) return;
                invApp.startSelectItem(this, e);
            },
            onMouseUp: function (e) {
                if (e.button === 2) return;
                e.stopPropagation();
                invApp.handleSlotMouseUp(this, e);
            },
            getIcoPath: function () {
                return getIcoPath(this.data);
            }
        },
        template:
            '<div class="playerInventory-item-container" @mousedown="onMouseDown" @mouseup="onMouseUp" :class="{ \'weapon\': type == \'weapon\', \'is-dragging\': isDragging }">' +
                '<div class="pe-none" v-if="data && data.id != \'E\' && data.count > 0">' +
                    '<img draggable="false" class="playerInventory-item-data-image" :class="{ \'weapon\': type == \'weapon\' }" :src="icoPath">' +
                    '<div v-if="type == \'item\' || type == \'tradeItem\'" class="playerInventory-item-data-image-bg"></div>' +
                    '<div style="position:absolute;left:50%;bottom:2px;transform:translateX(-50%);width:95%;" class="yk-text w-6 text-center playerInventory-item-data-text" :style="{ fontSize: nameSize + \'px\' }">{{ data.name }}</div>' +
                    '<div style="position:absolute;right:2px;top:2px;text-align:right;">' +
                        '<div class="yk-text w-6 s-10">{{ (data.weight * data.count).toFixed(1) }} кг</div>' +
                        '<div v-if="data.count > 1" class="yk-text w-6 s-10">x{{ data.count }}</div>' +
                    '</div>' +
                '</div>' +
            '</div>'
    });

    var playerTradeMenu = new MenuManager('playerTrade', {
        data: {
            enableCenterInventory: false,
            startSelectedItem: null,
            mouseX: 0,
            mouseY: 0,
            startSelectTick: 0,
            selectedItem: null,
            data: null,
            invSlotIndices: INV_SLOT_INDICES,
            invItems: normalizeItems([]),
            tradeSlots: normalizeTradeSlots([]),
            replaceItem: { start: false, replaceItemCount: 1, replaceItemMax: 1, onReplace: null },
            form: { tradeMoney: 0 },
            tradeData: { status: false, traderStatus: false, traderMoney: 0, traderItemsInfo: [], tradePropertyList: [] },
            myPropertyList: [],
            tradeTab: 0,
            _dragCommitLock: false
        },
        methods: {
            getFreeSlotData: function () {
                return emptySlot();
            },
            startSelectItem: function (item, e) {
                if (this._dragCommitLock) return;
                if (!item || !item.data || item.data.id === 'E' || item.data.count <= 0) return;
                this.startSelectedItem = item;
                if (e && typeof e.clientX === 'number') {
                    this.mouseX = e.clientX;
                    this.mouseY = e.clientY;
                }
                this.startSelectTick = 1;
            },
            finishDrag: function () {
                this.startSelectedItem = null;
                this.startSelectTick = 0;
            },
            startReplaceItem: function (maxCount) {
                var self = this;
                this.replaceItem.replaceItemCount = 1;
                this.replaceItem.replaceItemMax = maxCount;
                this.replaceItem.start = true;
                return new Promise(function (resolve) {
                    self.replaceItem.onReplace = resolve;
                });
            },
            commitMove: function (fromArray, fromIndex, toArray, toIndex, count) {
                if (this._dragCommitLock) return false;
                this._dragCommitLock = true;
                var self = this;
                setTimeout(function () { self._dragCommitLock = false; }, 120);
                neptuneMove(fromArray, fromIndex, toArray, toIndex, count);
                return true;
            },
            markTradeSourceSlot: function (tradeIndex, invIndex) {
                if (tradeIndex < 0 || tradeIndex >= TRADE_SLOTS) return;
                Vue.set(this.tradeSlots[tradeIndex], 'sourceSlot', invIndex);
            },
            handleSlotMouseUp: function (target, e) {
                if (!this.startSelectedItem || this._dragCommitLock) return;
                this.selectItem(target, !!(e && e.button === 2));
            },
            selectItem: async function (target, rightClick) {
                var src = this.startSelectedItem;
                if (!src || this._dragCommitLock) return;
                if (src === target) {
                    this.finishDrag();
                    return;
                }

                if (src.type === 'item' && target.type === 'tradeItem') {
                    var trade = this.tradeSlots[target.tradeslot];
                    if (trade && trade.id !== 'E') {
                        if (trade.id !== src.data.id) { this.finishDrag(); return; }
                        if (trade.sourceSlot !== -1 && trade.sourceSlot !== src.itemslot) { this.finishDrag(); return; }
                    }
                    var amount = rightClick ? 1 : src.data.count;
                    if (ctrlMode && src.data.count > 1) {
                        amount = await this.startReplaceItem(src.data.count - 1);
                        if (!amount) { this.finishDrag(); return; }
                    }
                    if (amount <= 0 || src.data.count < amount) { this.finishDrag(); return; }
                    if (this.commitMove('inventory', src.itemslot, 'trade', target.tradeslot, amount)) {
                        this.markTradeSourceSlot(target.tradeslot, src.itemslot);
                        this.finishDrag();
                    }
                    return;
                }

                if (src.type === 'tradeItem' && target.type === 'item') {
                    if (src.sourceslot !== -1 && target.itemslot !== src.sourceslot && target.data.id !== 'E' && target.data.id !== src.data.id) {
                        this.finishDrag();
                        return;
                    }
                    var back = rightClick ? 1 : src.data.count;
                    if (ctrlMode && src.data.count > 1) {
                        back = await this.startReplaceItem(src.data.count - 1);
                        if (!back) { this.finishDrag(); return; }
                    }
                    if (target.data.id !== 'E' && target.data.id !== src.data.id) { this.finishDrag(); return; }
                    if (back <= 0 || src.data.count < back) { this.finishDrag(); return; }
                    if (this.commitMove('trade', src.tradeslot, 'inventory', target.itemslot, back)) {
                        this.finishDrag();
                    }
                    return;
                }

                if (src.type === 'tradeItem' && target.type === 'tradeItem' && src.tradeslot !== target.tradeslot) {
                    if (this.commitMove('trade', src.tradeslot, 'trade', target.tradeslot)) {
                        this.finishDrag();
                    }
                    return;
                }

                if (src.type === 'item' && target.type === 'item' && src.itemslot !== target.itemslot) {
                    if (ctrlMode && src.data.count > 1) {
                        var split = await this.startReplaceItem(src.data.count - 1);
                        if (!split) { this.finishDrag(); return; }
                        if (this.commitMove('inventory', src.itemslot, 'inventory', target.itemslot, split)) {
                            this.finishDrag();
                        }
                    } else if (rightClick && src.data.count > 1) {
                        if (this.commitMove('inventory', src.itemslot, 'inventory', target.itemslot, 1)) {
                            this.finishDrag();
                        }
                    } else {
                        if (this.commitMove('inventory', src.itemslot, 'inventory', target.itemslot)) {
                            this.finishDrag();
                        }
                    }
                    return;
                }

                this.finishDrag();
            },
            tradeSetMoney: function (value) {
                var maxCash = Math.max(0, Math.floor(Number(this.data && this.data.playerMoney) || 0));
                var amount = Math.max(0, Math.floor(Number(value) || 0));
                if (amount > maxCash) amount = maxCash;
                this.form.tradeMoney = amount;
                mpTrigger('client.gamemenu.inventory.tradeMoney', amount);
            },
            tradeChangeStatus: function (status) {
                var next = !!status;
                this.tradeData.status = next;
                mpTrigger('client.gamemenu.inventory.trade', next ? 1 : 0);
            },
            confirmTrade: function () {
                mpTrigger('client.gamemenu.inventory.trade', 2);
            },
            setPropertyTrade: function () {},
            applyPayload: function (payload) {
                if (!payload) return;
                this._dragCommitLock = false;
                this.data = {
                    type: 'playerInventoryTrade',
                    traderName: payload.traderName || '',
                    playerMoney: Number(payload.playerMoney) || 0,
                    maxWeight: Number(payload.maxWeight) || 10,
                    weight: Number(payload.weight) || 0
                };
                var prevTrade = this.tradeSlots || [];
                var nextInv = normalizeItems(payload.items);
                var nextTrade = normalizeTradeSlots(payload.tradeItems);
                for (var t = 0; t < TRADE_SLOTS; t++) {
                    if (prevTrade[t] && nextTrade[t] && nextTrade[t].id !== 'E' && prevTrade[t].id === nextTrade[t].id && prevTrade[t].sourceSlot >= 0) {
                        nextTrade[t].sourceSlot = prevTrade[t].sourceSlot;
                    }
                }
                this.invItems = nextInv;
                this.tradeSlots = nextTrade;
                var nextMoney = Number(payload.yourMoney);
                if (Number.isFinite(nextMoney)) {
                    // Don't clobber optimistic input with stale 0 before server echo
                    if (nextMoney > 0 || !(this.form.tradeMoney > 0)) {
                        this.form.tradeMoney = nextMoney;
                    }
                }
                this.tradeData.status = !!payload.yourStatus;
                this.tradeData.traderStatus = !!payload.withStatus;
                this.tradeData.traderMoney = Number(payload.withMoney) || 0;
                this.tradeData.traderItemsInfo = Array.isArray(payload.receiveLines) ? payload.receiveLines.slice() : [];
            },
            onKeyUp: function (e) {
                if (e.which === 27) {
                    this.currentMenu.close();
                    return;
                }
                if (e.which === 16) shiftMode = false;
                if (e.which === 17) ctrlMode = false;
            },
            onKeyDown: function (e) {
                if (e.which === 16) shiftMode = true;
                if (e.which === 17) ctrlMode = true;
            },
            onMouseUp: function (e) {
                if (e.button === 2) return;
                this.startSelectTick = 0;
            },
            onMouseMove: function (e) {
                this.mouseX = e.clientX;
                this.mouseY = e.clientY;
            },
            bindInputListeners: function () {
                if (this._tradeBound) return;
                this._tradeBound = true;
                document.addEventListener('keyup', this.onKeyUp);
                document.addEventListener('keydown', this.onKeyDown);
                document.addEventListener('mouseup', this.onMouseUp);
                document.addEventListener('mousemove', this.onMouseMove);
            },
            unbindInputListeners: function () {
                if (!this._tradeBound) return;
                this._tradeBound = false;
                document.removeEventListener('keyup', this.onKeyUp);
                document.removeEventListener('keydown', this.onKeyDown);
                document.removeEventListener('mouseup', this.onMouseUp);
                document.removeEventListener('mousemove', this.onMouseMove);
            }
        },
        load: async function (payload) {
            this.startSelectedItem = null;
            this.selectedItem = null;
            this.replaceItem.start = false;
            this._dragCommitLock = false;
            this.applyPayload(payload);
            this.bindInputListeners();
            var wrap = document.getElementById('playerTradeWrapper');
            if (wrap) {
                wrap.classList.add('player-trade-open');
                wrap.style.display = 'block';
                wrap.style.pointerEvents = 'auto';
            }
        },
        close: function () {
            this.unbindInputListeners();
            this.startSelectedItem = null;
            this.selectedItem = null;
            this.data = null;
            this._dragCommitLock = false;
            this.invItems = normalizeItems([]);
            this.tradeSlots = normalizeTradeSlots([]);
            this.replaceItem.start = false;
            var wrap = document.getElementById('playerTradeWrapper');
            if (wrap) {
                wrap.classList.remove('player-trade-open');
                wrap.style.display = 'none';
                wrap.style.pointerEvents = 'none';
            }
        }
    });

    var invApp = playerTradeMenu.vue;

    window.playerTradeMenu = playerTradeMenu;
    window.lifeHud_applyPlayerTradePayload = function (json) {
        var payload = parsePayload(json);
        if (!payload || !playerTradeMenu || !playerTradeMenu.vue) return false;
        if (!playerTradeMenu.vue.loaded) {
            playerTradeMenu.load(payload);
            return true;
        }
        playerTradeMenu.vue.applyPayload(payload);
        return true;
    };
})();
