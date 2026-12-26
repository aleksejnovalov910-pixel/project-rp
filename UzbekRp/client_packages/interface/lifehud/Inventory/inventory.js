var CLOTHES_KEY_TO_INDEX = {
    hat: 0,
    mask: 1,
    ears: 2,
    glasses: 3,
    accessories: 4,
    top: 5,
    under: 6,
    armor: 7,
    legs: 9,
    bracelets: 10,
    watch: 11,
    gloves: 12,
    foot: 13
};

window.__lifeHudInventoryBuild = "lifehud118";

var CLOTHES_SLOT_LABELS = {
    hat: "Головной убор",
    mask: "Маска",
    ears: "Серьги",
    glasses: "Очки",
    accessories: "Аксессуар",
    top: "Верх",
    under: "Нижнее",
    armor: "Броня",
    legs: "Штаны",
    bracelets: "Браслет",
    watch: "Часы",
    gloves: "Перчатки",
    foot: "Обувь"
};

var ITEM_ID_TO_ACC_INDEX = {
    "-1": 1,
    "-2": 2,
    "-3": 12,
    "-4": 9,
    "-5": 8,
    "-6": 13,
    "-7": 4,
    "-8": 6,
    "-9": 7,
    "-10": 14,
    "-11": 5,
    "-12": 0,
    "-13": 3,
    "-14": 11,
    "-15": 10,
    "12": 8,
    "15": 8
};

function invIsClothesCell(cell) {
    if (!cell || invIsEmpty(cell)) {
        return false;
    }
    if (cell.id === "I_CLOTHES") {
        return true;
    }
    var itemId = Number(cell._itemId);
    return itemId < 0 || itemId === 12 || itemId === 15;
}

function invIsAmmoCell(cell) {
    if (!cell || invIsEmpty(cell)) {
        return false;
    }
    if (cell._stackable === true && Number(cell._itemId) >= 200 && Number(cell._itemId) <= 204) {
        return true;
    }
    var itemId = Number(cell._itemId);
    return itemId >= 200 && itemId <= 204;
}

function invMetaForCell(cell) {
    if (!cell || cell._itemId == null) return null;
    var meta = window.__inventoryItemsMeta;
    if (!meta) return null;
    return meta[String(cell._itemId)] || null;
}

function invIsWeaponCell(cell) {
    if (!cell || invIsEmpty(cell)) {
        return false;
    }
    if (invIsAmmoCell(cell)) {
        return false;
    }
    if (cell.id === "I_WEAPON") {
        return true;
    }
    var meta = invMetaForCell(cell);
    if (meta) {
        if (meta.functionType === 2 || meta.functionType === 3) return true;
        if (meta.functionType !== undefined && meta.functionType !== null) return false;
    }
    var itemId = Number(cell._itemId);
    return itemId >= 100 && itemId <= 263;
}

function invIsFontIcon(ico) {
    return !!(ico && String(ico).indexOf("inv-item-") === 0);
}

function invIsStackable(cell) {
    if (!cell || invIsEmpty(cell)) {
        return false;
    }
    // weapons never stack; ammo still can
    if (invIsClothesCell(cell) || invIsWeaponCell(cell) || cell.id === "I_WEAPON") {
        return false;
    }
    if (cell._stackable === true) {
        return true;
    }
    var meta = invMetaForCell(cell);
    if (meta && Number(meta.stack) > 1) {
        return true;
    }
    if (invIsAmmoCell(cell)) {
        return (Number(cell.count) || 1) > 1;
    }
    return (Number(cell.count) || 1) > 1;
}

function getAccessoryIndexForClothesItem(cell) {
    if (!cell || cell._itemId == null) {
        return null;
    }
    var key = String(cell._itemId);
    if (ITEM_ID_TO_ACC_INDEX.hasOwnProperty(key)) {
        return ITEM_ID_TO_ACC_INDEX[key];
    }
    return null;
}

function canItemGoToClothesSlot(cell, clothesKey) {
    if (!clothesKey || invIsEmpty(cell) || !invIsClothesCell(cell)) {
        return false;
    }
    var slotAccIndex = CLOTHES_KEY_TO_INDEX[clothesKey];
    if (slotAccIndex == null) {
        return false;
    }
    return getAccessoryIndexForClothesItem(cell) === slotAccIndex;
}

function mpTrigger() {
    var args = Array.prototype.slice.call(arguments);
    if (!args.length) {
        return;
    }
    try {
        if (typeof window !== "undefined" && window.mp && typeof window.mp.trigger === "function") {
            window.mp.trigger.apply(window.mp, args);
            return;
        }
        if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
            mp.trigger.apply(mp, args);
        }
    } catch (e) {}
}

window.lifeHudInvTrigger = mpTrigger;

function invGetPopups() {
    return window.lifeHudInvPopups || null;
}

function invNeedsDropQuantityPopup(cell) {
    if (!cell || invIsEmpty(cell)) {
        return false;
    }
    if (invIsClothesCell(cell) || invIsWeaponCell(cell) || cell.id === "I_WEAPON" || cell.id === "I_CLOTHES") {
        return false;
    }
    return invIsStackable(cell) && (Number(cell.count) || 1) > 1;
}

function invNormalizeBinderSlotKey(key) {
    if (key == null || key === "") {
        return "";
    }
    return String(key);
}

function invApplyBinderSlotData(data) {
    var next = data && typeof data === "object" ? data : {};
    window.lifeHud_pendingInventoryBinds = next;
    try {
        localStorage.setItem("lifehudInvSlotBinds", JSON.stringify(next));
    } catch (e) {}
    if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.vue) {
        if (typeof Vue !== "undefined" && Vue.set) {
            Vue.set(playerInventoryMenu.vue, "binderSlotData", next);
        } else {
            playerInventoryMenu.vue.binderSlotData = next;
        }
        if (typeof playerInventoryMenu.vue.$forceUpdate === "function") {
            playerInventoryMenu.vue.$forceUpdate();
        }
    }
}

function invLoadBinderSlotData() {
    try {
        var raw = localStorage.getItem("lifehudInvSlotBinds");
        if (!raw) return {};
        var parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
        return {};
    }
}

function invSaveBinderSlotData(data) {
    try {
        localStorage.setItem("lifehudInvSlotBinds", JSON.stringify(data || {}));
    } catch (e) {}
    mpTrigger("client.lifehud.inventory.saveBinds", JSON.stringify(data || {}));
}

function invBinderSlotKeyMatches(bindName, vk, shiftMode, ctrlMode, altMode) {
    if (!bindName || bindName === "-") return false;
    var plain = String(bindName).replace("Sh+", "").replace("Ct+", "").replace("Al+", "");
    var info = typeof binder_getKeyByJS === "function" ? binder_getKeyByJS(vk) : null;
    if (!info || info.key !== plain) return false;
    if ((String(bindName).indexOf("Sh+") >= 0) !== !!shiftMode) return false;
    if ((String(bindName).indexOf("Ct+") >= 0) !== !!ctrlMode) return false;
    if ((String(bindName).indexOf("Al+") >= 0) !== !!altMode) return false;
    return true;
}

function invWithPopups(run) {
    var exec = function () {
        var popups = invGetPopups();
        if (!popups) {
            invNotifyPopupMissing();
            return;
        }
        run(popups);
    };
    if (window.lifeHudEnsureInvPopups) {
        window.lifeHudEnsureInvPopups().then(exec);
        return;
    }
    exec();
}

function invNotifyPopupMissing() {
    if (typeof UI_notify_send === "function") {
        UI_notify_send("error", "Меню инвентаря не загружено");
    }
}

function invIsSplitModifierActive(vm, evt) {
    if (!vm) {
        return false;
    }
    if (evt) {
        return !!evt.ctrlKey || !!vm.ctrlMode;
    }
    return !!vm.ctrlMode;
}

function invRemoteMove(from, to, splitOne) {
    if (!from || !to || from.index == null || to.index == null) {
        return false;
    }
    mpTrigger(
        "client.lifehud.inventory.move",
        from.array,
        globalInt(from.index),
        to.array,
        globalInt(to.index),
        splitOne ? 1 : 0
    );
    return true;
}

function invRemoteMoveStack(from, to, count) {
    if (!from || !to || from.index == null || to.index == null) {
        return false;
    }
    mpTrigger(
        "client.lifehud.inventory.move.stack",
        from.array,
        globalInt(from.index),
        to.array,
        globalInt(to.index),
        globalInt(count)
    );
    return true;
}

function globalInt(value) {
    var n = parseInt(value, 10);
    return isNaN(n) ? 0 : n;
}

function invNotifyNoInventorySpace() {
    if (typeof UI_notify_send === "function") {
        UI_notify_send("error", "Недостаточно места в инвентаре");
    }
}

function invNotifyNoInventoryWeight() {
    if (typeof UI_notify_send === "function") {
        UI_notify_send("error", "Нет места в инвентаре");
    }
}

function invGetSlotList(vm, arrayName) {
    if (!vm || !vm.data || !arrayName) {
        return null;
    }
    if (arrayName === "other") {
        return vm.data.inventoryItems;
    }
    if (arrayName === "fastSlots") {
        return vm.data.weapons;
    }
    if (arrayName === "inventory") {
        return vm.data.items;
    }
    return null;
}

function invSlotMoveWeight(slot, splitOne) {
    if (invIsEmpty(slot)) {
        return 0;
    }
    var moveCount = splitOne ? 1 : slot.count;
    if (moveCount > slot.count) {
        moveCount = slot.count;
    }
    return (slot.weight || 0) * moveCount;
}

function invCalcInventoryWeightDelta(vm, from, to, splitOne) {
    if (!vm || !vm.data || !from || !to) {
        return 0;
    }
    if (from.array === "inventory" && to.array === "inventory") {
        return 0;
    }
    if (from.array !== "inventory" && to.array !== "inventory") {
        return 0;
    }

    var fromList = invGetSlotList(vm, from.array);
    var toList = invGetSlotList(vm, to.array);
    var fromGrid = from.gridIndex != null ? from.gridIndex : from.index;
    var toGrid = to.gridIndex != null ? to.gridIndex : to.index;
    if (!fromList || !toList || fromGrid == null || toGrid == null) {
        return 0;
    }

    var src = fromList[fromGrid];
    var dst = toList[toGrid];
    if (invIsEmpty(src)) {
        return 0;
    }

    var srcWeight = invSlotMoveWeight(src, splitOne);

    if (to.array === "inventory") {
        if (invIsEmpty(dst)) {
            return srcWeight;
        }
        if (String(dst.id) === String(src.id)) {
            return srcWeight;
        }
        if (!splitOne) {
            return srcWeight - invSlotMoveWeight(dst, false);
        }
        return srcWeight;
    }

    if (from.array === "inventory") {
        if (invIsEmpty(dst)) {
            return -srcWeight;
        }
        if (String(dst.id) === String(src.id)) {
            return -srcWeight;
        }
        if (!splitOne) {
            return -srcWeight + invSlotMoveWeight(dst, false);
        }
        return -srcWeight;
    }
    return 0;
}

function invWouldExceedWeight(vm, extraWeight) {
    var maxW = vm.data.maxWeight != null ? vm.data.maxWeight : 10;
    var current = vm.data.weight || 0;
    return current + extraWeight > maxW + 0.001;
}

function invCheckWeightForMove(vm, from, to, splitOne) {
    var delta = invCalcInventoryWeightDelta(vm, from, to, splitOne);
    if (delta > 0 && invWouldExceedWeight(vm, delta)) {
        invNotifyNoInventoryWeight();
        return false;
    }
    return true;
}

function invEmptySlot(gridIndex, arrayName) {
    return {
        id: "E",
        name: "",
        ico: "E",
        count: 0,
        weight: 0.1,
        _array: arrayName || "inventory",
        _index: gridIndex != null ? gridIndex : 0
    };
}

function invEmptyClothesSlot(clothesKey) {
    var accIndex = CLOTHES_KEY_TO_INDEX[clothesKey];
    return {
        id: "E",
        name: "",
        ico: "E",
        count: 0,
        weight: 0.1,
        _array: "accessories",
        _index: accIndex != null ? accIndex : -1
    };
}

function invIsEmpty(slot) {
    return !slot || slot.id === "E" || slot.id === "" || (slot.count != null && slot.count <= 0);
}

function invFirstEmptyGridIndex(items) {
    if (!items || !items.length) {
        return -1;
    }
    for (var i = 0; i < items.length; i++) {
        if (invIsEmpty(items[i])) {
            return i;
        }
    }
    return -1;
}

var INV_MAX_SERVER_SLOTS = 20;
var INV_OPEN_GRID_SLOTS = 20;
var INV_OPEN_GRID_COLUMNS = 6;

function invPadSlotList(list, size) {
    var out = [];
    var i;
    var limit = size != null && size > 0 ? size : INV_OPEN_GRID_SLOTS;
    if (list && list.length) {
        for (i = 0; i < list.length && i < limit; i++) {
            out.push(invCloneSlot(list[i]));
        }
    }
    while (out.length < limit) {
        out.push(invEmptySlot(out.length, "inventory"));
    }
    return out;
}

function invFindFreeServerIndex(items, maxSlots) {
    var used = {};
    var i;
    if (!items || !items.length) {
        return 0;
    }
    var limit = maxSlots != null && maxSlots > 0 ? maxSlots : items.length;
    for (i = 0; i < items.length; i++) {
        var c = items[i];
        if (c && !invIsEmpty(c) && c._index != null) {
            used[c._index] = true;
        }
    }
    for (i = 0; i < limit; i++) {
        if (!used[i]) {
            return i;
        }
    }
    return -1;
}

function invResolveEmptyServerIndex(items, gridIdx, maxSlots) {
    var requested = Number(gridIdx);
    var limit = maxSlots != null && maxSlots > 0 ? maxSlots : (items ? items.length : 0);
    if (!Number.isNaN(requested) && requested >= 0 && requested < limit
        && (!items || !items[requested] || invIsEmpty(items[requested]))) {
        return requested;
    }
    var freeIdx = invFindFreeServerIndex(items, maxSlots);
    return freeIdx >= 0 ? freeIdx : gridIdx;
}

function invResolveOtherServerIndex(items, gridIdx, maxSlots) {
    var idx = Number(gridIdx);
    if (Number.isNaN(idx) || idx < 0) {
        return invResolveEmptyServerIndex(items, gridIdx, maxSlots);
    }
    var limit = maxSlots != null && maxSlots > 0 ? maxSlots : (items ? items.length : 0);
    if (idx >= limit) {
        return invResolveEmptyServerIndex(items, gridIdx, maxSlots);
    }
    if (!items || !items[idx] || invIsEmpty(items[idx])) {
        return idx;
    }
    return invResolveEmptyServerIndex(items, gridIdx, maxSlots);
}

function invCheckFastSlotCaliber(vm, from, to, movingCell, displacedCell) {
    var utils = typeof window !== "undefined" ? window.InventoryWeaponUtils : null;
    if (!utils || typeof utils.wouldDuplicateCaliberInFastSlots !== "function") {
        return true;
    }
    if (from.array !== "fastSlots" && to.array !== "fastSlots") {
        return true;
    }
    if (!movingCell || invIsEmpty(movingCell)) {
        return true;
    }
    var selectSlot = from.array === "fastSlots" ? Number(from.index) : -1;
    var hoverSlot = to.array === "fastSlots" ? Number(to.index) : -1;
    if (utils.wouldDuplicateCaliberInFastSlots(
        vm.data.weapons,
        from.array,
        selectSlot,
        hoverSlot,
        movingCell,
        displacedCell || invEmptySlot(hoverSlot, "fastSlots")
    )) {
        if (typeof UI_notify_send === "function") {
            UI_notify_send("error", "Нельзя иметь два оружия одного калибра в быстрых слотах.");
        }
        return false;
    }
    return true;
}

function invEnrichWeaponSlot(slot) {
    if (!slot || slot.id !== "I_WEAPON") {
        return slot;
    }
    if (slot.wearPercent != null && slot.serial) {
        return slot;
    }
    if (typeof window.InventoryWeaponUtils !== "object" || !window.InventoryWeaponUtils.parseWeaponSlotFields) {
        return slot;
    }
    var parsed = window.InventoryWeaponUtils.parseWeaponSlotFields(slot._data, slot._itemId);
    slot.serial = parsed.serial;
    slot.wearPercent = parsed.wearPercent;
    return slot;
}

function invEnrichPayloadWeapons(payload) {
    if (!payload) {
        return payload;
    }
    var i;
    if (payload.items && payload.items.length) {
        for (i = 0; i < payload.items.length; i++) {
            payload.items[i] = invEnrichWeaponSlot(payload.items[i]);
        }
    }
    if (payload.weapons && payload.weapons.length) {
        for (i = 0; i < payload.weapons.length; i++) {
            payload.weapons[i] = invEnrichWeaponSlot(payload.weapons[i]);
        }
    }
    return payload;
}

function invCloneSlot(slot) {
    if (invIsEmpty(slot)) {
        return invEmptySlot(slot && slot._index != null ? slot._index : 0);
    }
    var cloned = {
        id: slot.id,
        name: slot.name,
        ico: slot.ico,
        count: slot.count,
        weight: slot.weight,
        _array: slot._array || "inventory",
        _index: slot._index != null ? slot._index : 0,
        _sqlId: slot._sqlId || 0,
        _itemId: slot._itemId,
        _data: slot._data || "",
        _stackable: slot._stackable === true
    };
    if (slot.weapon != null) {
        cloned.weapon = slot.weapon;
    }
    if (slot.ammo != null) {
        cloned.ammo = slot.ammo;
    }
    if (slot.serial) {
        cloned.serial = slot.serial;
    }
    if (slot.wearPercent != null) {
        cloned.wearPercent = slot.wearPercent;
    }
    return cloned;
}

function cloneInventoryPayload(payload) {
    if (!payload) {
        return null;
    }
    var clothes = {};
    var ck;
    if (payload.clothes) {
        for (ck in payload.clothes) {
            if (payload.clothes.hasOwnProperty(ck)) {
                clothes[ck] = invCloneSlot(payload.clothes[ck]);
            }
        }
    }
    var items = [];
    var i;
    if (payload.items && payload.items.length) {
        for (i = 0; i < payload.items.length; i++) {
            items.push(invCloneSlot(payload.items[i]));
        }
    }
    if (payload.type === "playerOpenInventory") {
        items = invPadSlotList(items, INV_OPEN_GRID_SLOTS);
    }
    var weapons = [];
    var w;
    if (payload.weapons && payload.weapons.length) {
        for (w = 0; w < payload.weapons.length; w++) {
            weapons.push(invCloneSlot(payload.weapons[w]));
        }
    }
    var inventoryItems = [];
    var o;
    if (payload.inventoryItems && payload.inventoryItems.length) {
        for (o = 0; o < payload.inventoryItems.length; o++) {
            inventoryItems.push(invCloneSlot(payload.inventoryItems[o]));
        }
    }
    var result = {
        type: payload.type || "playerInventory",
        enableCenterInventory: !!payload.enableCenterInventory,
        weight: payload.weight != null ? payload.weight : 0,
        maxWeight: payload.maxWeight != null ? payload.maxWeight : 10,
        player: payload.player
            ? {
                  mood: payload.player.mood != null ? payload.player.mood : 0,
                  satiety: payload.player.satiety != null ? payload.player.satiety : 0
              }
            : { mood: 0, satiety: 0 },
        clothes: clothes,
        items: items,
        weapons: weapons,
        fastSlotAmmo: payload.fastSlotAmmo || [null, null, null]
    };
    if (inventoryItems.length) {
        if (payload.type === "playerOpenInventory") {
            inventoryItems = invPadSlotList(
                inventoryItems,
                Math.max(inventoryItems.length, INV_OPEN_GRID_SLOTS)
            );
        }
        result.inventoryItems = inventoryItems;
        result.inventoryWeight = payload.inventoryWeight != null ? payload.inventoryWeight : 0;
        result.inventoryMaxWeight = payload.inventoryMaxWeight != null ? payload.inventoryMaxWeight : 30;
        result.inventoryName = payload.inventoryName || "ХРАНИЛИЩЕ";
        result.otherId = payload.otherId != null ? payload.otherId : 0;
    }
    return result;
}

const INV_ICO_FALLBACK = 'package://interface/lifehud/Inventory/UI/Items/cooldown.svg';

function invIcoPath(data) {
    if (!data || data.id === "E" || !data.ico || data.ico === "E") {
        return "";
    }
    if (invIsFontIcon(data.ico)) {
        return "";
    }
    if (/^https?:\/\//i.test(data.ico)) {
        return data.ico;
    }
    if (data.ico.indexOf("inventoryItems/") === 0) {
        var legacyParts = data.ico.split("/");
        var legacyFile = legacyParts[legacyParts.length - 1] || "";
        if (legacyFile) {
            return "package://interface/lifehud/Inventory/UI/Items/" + legacyFile;
        }
    }
    if (data.ico.indexOf("Inventory/UI/Items/") === 0) {
        return "package://interface/lifehud/" + data.ico;
    }
    if (data.ico.indexOf("package://") === 0) {
        return data.ico;
    }
    return "package://interface/lifehud/Inventory/UI/Items/" + data.ico;
}

function invBinderDisplayName(key, comb) {
    return (comb.shift ? "Sh+" : "") + (comb.ctrl ? "Ct+" : "") + (comb.alt ? "Al+" : "") + key;
}

function applyInventoryLayoutMode(centered) {
    var isCenter = !!centered;
    var wrap = document.getElementById("inventoryWrapper");
    if (wrap) {
        wrap.classList.toggle("inventory-center-mode", isCenter);
    }
    if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.vue) {
        if (typeof Vue !== "undefined" && Vue.set) {
            Vue.set(playerInventoryMenu.vue, "enableCenterInventory", isCenter);
        } else {
            playerInventoryMenu.vue.enableCenterInventory = isCenter;
        }
    }
}

window.applyInventoryLayoutMode = applyInventoryLayoutMode;

Vue.component("inv-slot", {
    data: function () {
        return { selected: false };
    },
    props: {
        data: { type: Object, required: true },
        type: { type: String, default: "item" },
        area: { type: String, default: "item" },
        slotIndex: { type: Number, default: -1 },
        clothesKey: { type: String, default: "" },
        weaponIndex: { type: Number, default: 0 }
    },
    computed: {
        nameSize: function () {
            if (!this.data.name) {
                return 12;
            }
            if (this.isInventoryWeaponItem) {
                var wLen = this.inventoryItemLabel ? this.inventoryItemLabel.length : this.data.name.length;
                if (wLen > 22) return 7;
                if (wLen > 16) return 8;
                return 9;
            }
            if (this.type === "weapon") {
                return 12;
            }
            var len = this.data.name.length;
            if (len > 25) return 7;
            if (len > 20) return 8;
            if (len > 15) return 9;
            if (len > 10) return 10;
            return 12;
        },
        inventoryItemLabel: function () {
            if (!this.data || !this.data.name) {
                return "";
            }
            if (this.isInventoryWeaponItem && this.weaponWearText) {
                return this.data.name + " (" + this.weaponWearText + ")";
            }
            return this.data.name;
        },
        icoPath: function () {
            return invIcoPath(this.data);
        },
        icoFontClass: function () {
            if (!this.data || !this.data.ico || invIsEmpty(this.data)) {
                return "";
            }
            return invIsFontIcon(this.data.ico) ? this.data.ico : "";
        },
        dragHoverPreviewFontClass: function () {
            var p = this.$parent;
            if (!p || !p._dragPreviewData || !invIsFontIcon(p._dragPreviewData.ico)) {
                return "";
            }
            return p._dragPreviewData.ico;
        },
        binderLabel: function () {
            return this.$parent.binderKeyName(this.binderSlotKey);
        },
        binderSlotKey: function () {
            if (this.type === "weapon") {
                return "w" + this.slotIndex;
            }
            return String(this.slotIndex);
        },
        canSplitItem: function () {
            return invIsStackable(this.data);
        },
        isPickedUp: function () {
            var p = this.$parent;
            return p && typeof p.isDragSourceSlot === "function" && p.isDragSourceSlot(this);
        },
        isDropHover: function () {
            var p = this.$parent;
            return p && (p.dragActive || p.hasDragMoved) && p.hoverSlot === this;
        },
        isDragHoverPreview: function () {
            var p = this.$parent;
            if (!p || !p.hasDragMoved) {
                return false;
            }
            if (!p.hoverSlot || p.hoverSlot !== this) {
                return false;
            }
            if (this.type === "item" && this.data.id === "E") {
                return !!(p._dragPreviewData && p._dragPreviewData.id !== "E");
            }
            if (this.type === "inventoryItem" && this.data.id === "E") {
                return !!(p._dragPreviewData && p._dragPreviewData.id !== "E");
            }
            if (this.type === "clothes" && p._dragSourceType === "item") {
                return canItemGoToClothesSlot(p._dragPreviewData, this.clothesKey);
            }
            return false;
        },
        isInventoryWeaponItem: function () {
            return this.type === "item" && this.data && this.data.id === "I_WEAPON";
        },
        weaponWearText: function () {
            if (this.data.wearPercent == null || this.data.wearPercent === "") {
                return "";
            }
            return String(this.data.wearPercent) + "%";
        },
        weaponSerialText: function () {
            return this.data.serial || "";
        },
        weaponClipAmmoText: function () {
            if (this.type !== "weapon") {
                return "";
            }
            var root = this.$parent && this.$parent.data;
            if (root && root.fastSlotAmmo && root.fastSlotAmmo[this.slotIndex] != null && root.fastSlotAmmo[this.slotIndex] !== "") {
                return String(root.fastSlotAmmo[this.slotIndex]);
            }
            if (Number(this.data._itemId) === 109) {
                return "∞";
            }
            return "";
        },
        showWeaponClipAmmo: function () {
            return this.type === "weapon" && this.weaponClipAmmoText !== "";
        },
        weaponAmmoIconClass: function () {
            var caliber = window.InventoryWeaponUtils
                ? window.InventoryWeaponUtils.getWeaponCaliber(this.data._itemId)
                : null;
            return {
                200: "inv-item-ammo-pistol",
                201: "inv-item-ammo-small",
                202: "inv-item-ammo-average",
                203: "inv-item-ammo-sniper",
                204: "inv-item-ammo-shotgun"
            }[caliber] || "";
        },
        dragHoverPreviewPath: function () {
            var p = this.$parent;
            if (!p || !p._dragPreviewData) {
                return "";
            }
            return invIcoPath(p._dragPreviewData);
        },
        isClothesDropValid: function () {
            var p = this.$parent;
            if (this.type !== "clothes" || !p || !p.hasDragMoved || p._dragSourceType !== "item") {
                return false;
            }
            if (p.hoverSlot !== this) {
                return false;
            }
            return canItemGoToClothesSlot(p._dragPreviewData, this.clothesKey);
        },
        isClothesDropInvalid: function () {
            var p = this.$parent;
            if (this.type !== "clothes" || !p || !p.hasDragMoved || p._dragSourceType !== "item") {
                return false;
            }
            if (p.hoverSlot !== this) {
                return false;
            }
            return !canItemGoToClothesSlot(p._dragPreviewData, this.clothesKey);
        }
    },
    methods: {
        onSlotEnter: function () {
            var p = this.$parent;
            if (this.type === "item" || this.type === "inventoryItem" || this.type === "weapon") {
                p.setHoverSlot(this, this.slotIndex);
                return;
            }
            if (this.type === "clothes" && p._dragSourceType === "clothes") {
                return;
            }
            if (this.type === "clothes" && p._dragSourceType === "item") {
                if (canItemGoToClothesSlot(p._dragPreviewData, this.clothesKey)) {
                    p.setHoverSlot(this, this.slotIndex);
                }
            }
        },
        onSlotLeave: function () {
            this.$parent.clearHoverSlot(this);
        },
        onInvIcoError: function (e) {
            if (!e || !e.target || e.target.dataset.invFallbackApplied) return;
            e.target.dataset.invFallbackApplied = '1';
            e.target.src = INV_ICO_FALLBACK;
        },
        isDragInProgress: function () {
            var p = this.$parent;
            return !!(p && p.startSelectedSlot);
        },
        startSelectItem: function (e) {
            if (e.target && e.target.closest && e.target.closest(".playerInventory-item-selected-wrapper")) {
                return;
            }
            if (e.button === 2 && this.isDragInProgress()) {
                e.preventDefault();
                this.$parent.forceResetDrag();
                return;
            }
            if (this.type === "clothes") {
                if (e.button === 2) {
                    this.$parent.onClothesRmb(this.clothesKey);
                    return;
                }
                if (e.button === 0 && this.data.id !== "E") {
                    e.preventDefault();
                    this.$parent.handleSlotPickStart(this, e);
                }
                return;
            }
            if (this.type === "weapon") {
                if (e.button === 2 && !invIsEmpty(this.data)) {
                    e.preventDefault();
                    this.$parent.moveWeaponFromFastSlotToInventory(this.slotIndex);
                    return;
                }
                if (e.button === 0 && !invIsEmpty(this.data)) {
                    e.preventDefault();
                    this.$parent.handleSlotPickStart(this, e);
                }
                return;
            }
            if (e.button === 2 && this.$parent.data && this.$parent.data.type === "playerOpenInventory") {
                if (this.type === "item" && !invIsEmpty(this.data)) {
                    var freeOther = invFirstEmptyGridIndex(this.$parent.data.inventoryItems);
                    if (freeOther < 0) {
                        return;
                    }
                    var toOtherCell = this.$parent.data.inventoryItems[freeOther];
                    var fromInvRef = {
                        array: "inventory",
                        index: this.data._index != null ? this.data._index : this.slotIndex,
                        gridIndex: this.slotIndex
                    };
                    var toOtherRef = {
                        array: "other",
                        index: toOtherCell && !invIsEmpty(toOtherCell) && toOtherCell._index != null
                            ? toOtherCell._index
                            : invResolveOtherServerIndex(
                                this.$parent.data.inventoryItems,
                                freeOther,
                                this.$parent.data.inventoryItems.length
                            ),
                        gridIndex: freeOther
                    };
                    invRemoteMove(fromInvRef, toOtherRef, false);
                    return;
                }
                if (this.type === "inventoryItem" && !invIsEmpty(this.data)) {
                    var freeInv = invFirstEmptyGridIndex(this.$parent.data.items);
                    if (freeInv < 0) {
                        return;
                    }
                    var toInvCell = this.$parent.data.items[freeInv];
                    var fromOtherRef = {
                        array: "other",
                        index: this.data._index != null ? this.data._index : this.slotIndex,
                        gridIndex: this.slotIndex
                    };
                    var toInvRef = {
                        array: "inventory",
                        index: toInvCell && !invIsEmpty(toInvCell) && toInvCell._index != null
                            ? toInvCell._index
                            : invResolveEmptyServerIndex(
                                this.$parent.data.items,
                                freeInv,
                                INV_MAX_SERVER_SLOTS
                            ),
                        gridIndex: freeInv
                    };
                    invRemoteMove(fromOtherRef, toInvRef, false);
                    return;
                }
            }
            if (e.button === 2) {
                e.preventDefault();
                if (!invIsEmpty(this.data) && invIsWeaponCell(this.data)) {
                    this.$parent.equipWeaponToFastSlot(this.slotIndex);
                    return;
                }
                if (!invIsEmpty(this.data)) {
                    this.$parent.quickUse(this.slotIndex);
                }
                return;
            }
            if (this.data.id === "E") {
                if (e.button === 0 && (this.type === "item" || this.type === "inventoryItem")) {
                    e.preventDefault();
                    this.$parent.handleSlotPickStart(this, e);
                }
                return;
            }
            if (this.type === "inventoryItem") {
                e.preventDefault();
                this.$parent.handleSlotPickStart(this, e);
                return;
            }
            e.preventDefault();
            this.$parent.handleSlotPickStart(this, e);
        },
        selectItem: function (e) {
            if (e.button !== 0) {
                return;
            }
            if (this.type === "item" || this.type === "inventoryItem" || this.type === "clothes" || this.type === "weapon") {
                e.stopPropagation();
                this.$parent.handleSlotPickEnd(this, e);
            }
        },
        menuUse: function () {
            this.$parent.forceResetDrag();
            this.$parent.clearSelectedMenu();
            this.$parent.useItem(this.slotIndex);
        },
        menuUseWeapon: function () {
            this.$parent.forceResetDrag();
            this.$parent.clearSelectedMenu();
            this.$parent.quickUseWeapon(this.slotIndex);
        },
        menuDrop: function () {
            this.$parent.forceResetDrag();
            this.$parent.clearSelectedMenu();
            this.$parent.dropItem(this.slotIndex);
        },
        menuSplit: function () {
            this.$parent.forceResetDrag();
            this.$parent.clearSelectedMenu();
            this.$parent.openSplitPopup(this.slotIndex);
        },
        menuBind: function () {
            this.$parent.startBinderKeyToSlot(this.binderSlotKey);
            this.selected = false;
        },
        menuUnbind: function () {
            this.selected = false;
            this.$parent.removeBinderKeyFromSlot(this.binderSlotKey);
        },
        closeMenu: function () {
            this.selected = false;
        }
    },
    template:
        '<div class="playerInventory-item-container" :class="{ weapon: type === \'weapon\', \'inv-clothes-slot\': type === \'clothes\', \'inv-slot-selected\': selected }" @mousedown="startSelectItem" @mouseup="selectItem" @mouseenter="onSlotEnter" @mouseleave="onSlotLeave">' +
        '<template v-if="data.id != \'E\'">' +
        '<i v-if="icoFontClass" :class="icoFontClass" class="playerInventory-item-data-icon"></i>' +
        '<img v-else-if="icoPath" draggable="false" class="playerInventory-item-data-image" :class="{ weapon: type === \'weapon\' }" :src="icoPath" @error="onInvIcoError">' +
        '<div class="pe-none">' +
        '<div v-if="type === \'item\' || type === \'inventoryItem\' || type === \'clothes\'" class="playerInventory-item-data-image-bg"></div>' +
        '<div v-if="(type === \'item\' || type === \'inventoryItem\' || type === \'clothes\') && data.id !== \'E\'">' +
        '<div style="position: absolute; left: 50%; bottom: 2px; transform: translateX(-50%); width: 95%;" class="yk-text w-7 text-center inv-item-name" :style="{ \'font-size\': nameSize + \'px\' }">{{ inventoryItemLabel }}</div></div>' +
        '<div v-if="(type === \'item\' || type === \'inventoryItem\') && data.id !== \'E\'">' +
        '<div style="position: absolute; right: 2px; top: 2px; text-align: right;">' +
        '<div class="yk-text w-6 s-10">{{ (data.weight * data.count).toFixed(1) }} кг</div>' +
        '<div v-if="data.count > 1 && !isInventoryWeaponItem" class="yk-text w-6 s-10">x{{ data.count }}</div></div></div>' +
        '<div v-if="type === \'weapon\'">' +
        '<div style="position: absolute; top: 5px; left: 5px; color: #778DA6;" class="yk-text w-5 s-17 pe-none inv-weapon-slot-index">{{ weaponIndex }}</div>' +
        '<div v-if="showWeaponClipAmmo" class="inv-weapon-fast-ammo pe-none">' +
        '<i :class="weaponAmmoIconClass" class="inv-weapon-ammo-ico" aria-hidden="true"></i>' +
        '<span class="yk-text w-6 s-12">{{ weaponClipAmmoText }}</span></div>' +
        '<div v-if="weaponWearText" class="inv-weapon-fast-wear pe-none">' +
        '<svg class="inv-weapon-wear-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="#27AE60" d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>' +
        '<span class="yk-text w-6 s-12">{{ weaponWearText }}</span></div>' +
        '<div v-if="weaponSerialText" class="inv-weapon-fast-serial yk-text w-6 s-12 pe-none">{{ weaponSerialText }}</div></div>' +
        "</div></template>" +
        '<div v-if="type === \'item\' && binderLabel !== \'-\'">' +
        '<div style="position: absolute; left: 2px; top: 2px; text-align: left;">' +
        '<div class="yk-text w-5 s-15" style="color: #5A688E; line-height: 1;">{{ binderLabel }}</div></div></div>' +
        '<div class="playerInventory-item-selected-wrapper" v-if="selected && (type === \'item\' || type === \'weapon\')" @mousedown.stop @mouseup.stop @click.stop>' +
        '<div v-if="data.id !== \'E\'" class="playerInventory-item-selected-wrapper-content">' +
        '<div v-if="type === \'item\'" class="playerInventory-item-use" @mousedown.stop @click.stop="menuUse">Использовать</div>' +
        '<div v-if="type === \'item\' && canSplitItem" class="playerInventory-item-use" @mousedown.stop @click.stop="menuSplit">Разделить</div>' +
        '<div v-if="type === \'weapon\'" class="playerInventory-item-use" @mousedown.stop @click.stop="menuUseWeapon">Использовать</div>' +
        '<div class="playerInventory-item-use" @mousedown.stop @click.stop="menuBind">Назначить клавишу ( {{ binderLabel }} )</div>' +
        '<div v-if="binderLabel !== \'-\'" class="playerInventory-item-use" @mousedown.stop @click.stop="menuUnbind">Убрать клавишу</div>' +
        '<div v-if="type === \'item\'" class="playerInventory-item-use" @mousedown.stop @click.stop="menuDrop">Выкинуть</div></div>' +
        '<div v-else class="playerInventory-item-selected-wrapper-content">' +
        '<div class="playerInventory-item-use" @mousedown.stop @click.stop="menuBind">Назначить клавишу ( {{ binderLabel }} )</div>' +
        '<div v-if="binderLabel !== \'-\'" class="playerInventory-item-use" @mousedown.stop @click.stop="menuUnbind">Убрать клавишу</div></div></div></div>'
});

const playerInventoryMenu = new MenuManager("playerInventory", {
    data: {
        data: null,
        enableCenterInventory: false,
        startSelectedSlot: null,
        selectedItem: null,
        mouseX: 0,
        mouseY: 0,
        dragActive: false,
        dragOffsetX: 0,
        dragOffsetY: 0,
        pickStartX: 0,
        pickStartY: 0,
        hasDragMoved: false,
        hoverSlotIndex: -1,
        hoverSlot: null,
        binderSlotData: {},
        bindIgnoreKeyUpVk: -1,
        startSelectKey: -1,
        ctrlMode: false,
        shiftMode: false,
        _dragSourceType: "",
        _dragSourceClothesKey: "",
        _dragSourceGridIndex: -1,
        _dragPreviewData: null
    },
    methods: {
        isDragSourceSlot: function (slotVm) {
            if (!slotVm || (!this.hasDragMoved && !this.dragActive)) {
                return false;
            }
            if (slotVm.data.id === "E") {
                return false;
            }
            if (this._dragSourceType === "clothes" && slotVm.type === "clothes") {
                return slotVm.clothesKey === this._dragSourceClothesKey;
            }
            if (this._dragSourceType === "item" && slotVm.type === "item") {
                return slotVm.slotIndex === this._dragSourceGridIndex;
            }
            if (this._dragSourceType === "inventoryItem" && slotVm.type === "inventoryItem") {
                return slotVm.slotIndex === this._dragSourceGridIndex;
            }
            if (this._dragSourceType === "weapon" && slotVm.type === "weapon") {
                return slotVm.slotIndex === this._dragSourceGridIndex;
            }
            return this.startSelectedSlot === slotVm;
        },
        binderKeyName: function (index) {
            var key = invNormalizeBinderSlotKey(index);
            var row = this.binderSlotData[key];
            return row && row.keyName ? row.keyName : "-";
        },
        syncBinderSlotData: function (source) {
            var next = source && typeof source === "object" ? source : invLoadBinderSlotData();
            if (typeof Vue !== "undefined" && Vue.set) {
                Vue.set(this, "binderSlotData", next);
            } else {
                this.binderSlotData = next;
            }
        },
        openGridFillerCount: function (items) {
            var count = items && items.length ? items.length : 0;
            if (count <= 0) {
                return 0;
            }
            return (INV_OPEN_GRID_COLUMNS - (count % INV_OPEN_GRID_COLUMNS)) % INV_OPEN_GRID_COLUMNS;
        },
        openSlotContextMenu: function (slotVm) {
            if (!slotVm || (slotVm.type !== "item" && slotVm.type !== "weapon")) {
                return;
            }
            if (this.selectedItem && this.selectedItem !== slotVm) {
                this.selectedItem.closeMenu();
            }
            slotVm.selected = !slotVm.selected;
            this.selectedItem = slotVm.selected ? slotVm : null;
        },
        clearSelectedMenu: function () {
            if (this.selectedItem) {
                this.selectedItem.closeMenu();
                this.selectedItem = null;
            }
        },
        clearAllSlotSelections: function () {
            var walk = function (vm) {
                if (!vm) {
                    return;
                }
                if (vm.selected === true && vm.slotIndex !== undefined) {
                    vm.selected = false;
                }
                if (vm.$children && vm.$children.length) {
                    for (var i = 0; i < vm.$children.length; i++) {
                        walk(vm.$children[i]);
                    }
                }
            };
            walk(this);
            this.clearSelectedMenu();
        },
        ensureDragListeners: function () {
            if (this._bound) {
                return;
            }
            this._onKeyDown = this.onDocKeyDown.bind(this);
            this._onKeyUp = this.onDocKeyUp.bind(this);
            this._onMouseUp = this.onDocMouseUp.bind(this);
            this._onMouseMove = this.onDocMouseMove.bind(this);
            document.addEventListener("keydown", this._onKeyDown);
            document.addEventListener("keyup", this._onKeyUp);
            document.addEventListener("mouseup", this._onMouseUp);
            document.addEventListener("mousemove", this._onMouseMove);
            this._onWindowBlur = this.forceResetDrag.bind(this);
            window.addEventListener("blur", this._onWindowBlur);
            this._bound = true;
        },
        recalcWeight: function () {
            var w = 0;
            var items = this.data.items;
            for (var i = 0; i < items.length; i++) {
                if (!invIsEmpty(items[i])) {
                    w += items[i].weight * items[i].count;
                }
            }
            this.data.weight = Math.round(w * 100) / 100;
            if (this.data.inventoryItems && this.data.inventoryItems.length) {
                var ow = 0;
                for (var j = 0; j < this.data.inventoryItems.length; j++) {
                    if (!invIsEmpty(this.data.inventoryItems[j])) {
                        ow += this.data.inventoryItems[j].weight * this.data.inventoryItems[j].count;
                    }
                }
                this.data.inventoryWeight = Math.round(ow * 100) / 100;
            }
        },
        showDragIcon: function () {
            return (
                (this.dragActive || this.hasDragMoved) &&
                this._dragPreviewData &&
                this._dragPreviewData.id !== "E"
            );
        },
        getDragIconSrc: function () {
            if (!this._dragPreviewData) {
                return "";
            }
            return invIcoPath(this._dragPreviewData);
        },
        getDragIconStyle: function () {
            return {
                left: this.mouseX + "px",
                top: this.mouseY + "px",
                transform: "translate(-50%, -50%)"
            };
        },
        setHoverSlot: function (slotVm, index) {
            if (this.startSelectedSlot && (this.dragActive || this.hasDragMoved)) {
                this.hoverSlot = slotVm;
                this.hoverSlotIndex = index;
            }
        },
        clearHoverSlot: function (slotVm) {
            if (this.hoverSlot === slotVm) {
                this.hoverSlotIndex = -1;
                this.hoverSlot = null;
            }
        },
        forceResetDrag: function () {
            this._dragCommitLock = false;
            this._dragFinished = false;
            this.resetDragState();
        },
        resetDragState: function () {
            if (this.startSelectedSlot || this.dragActive || this.hasDragMoved) {
                mpTrigger("client.lifehud.inventory.drag", false);
            }
            this.dragActive = false;
            this.hasDragMoved = false;
            this.hoverSlotIndex = -1;
            this.hoverSlot = null;
            this.startSelectedSlot = null;
            this._dragCommitLock = false;
            this._dragFinished = false;
            this._dragSourceType = "";
            this._dragSourceClothesKey = "";
            this._dragSourceGridIndex = -1;
            this._dragPreviewData = null;
        },
        notifyClothesDragDone: function () {
            mpTrigger("client.lifehud.inventory.drag", false);
            mpTrigger("client.lifehud.inventory.afterClothesDrag");
        },
        commitClothesUnequip: function (fromClothes, targetSlot) {
            if (!fromClothes || fromClothes.array !== "accessories") {
                return false;
            }
            var hit = targetSlot;
            if (!hit && typeof document !== "undefined") {
                hit = this.findSlotVmAtPoint(this.mouseX, this.mouseY);
            }
            if (hit && hit.type === "item") {
                var gridIdx = hit.slotIndex;
                var cell = this.data.items[gridIdx];
                if (cell && !invIsEmpty(cell)) {
                    var toInv = this.resolveMoveEndpoint(hit);
                    if (toInv && toInv.array === "inventory") {
                        invRemoteMove(
                            { array: "accessories", index: fromClothes.index },
                            { array: "inventory", index: toInv.index },
                            false
                        );
                        this.notifyClothesDragDone();
                        return true;
                    }
                }
            }
            mpTrigger("client.lifehud.inventory.use", "accessories", fromClothes.index);
            this.notifyClothesDragDone();
            return true;
        },
        resolveMoveEndpoint: function (slotVm) {
            if (!slotVm) {
                return null;
            }
            if (slotVm.type === "clothes") {
                var key = slotVm.clothesKey;
                var clothesData = this.data.clothes[key];
                var accIndex = clothesData && clothesData._index != null
                    ? clothesData._index
                    : CLOTHES_KEY_TO_INDEX[key];
                return {
                    array: "accessories",
                    index: accIndex,
                    clothesKey: key
                };
            }
            if (slotVm.type === "weapon") {
                var wSlotIdx = slotVm.slotIndex;
                return {
                    array: "fastSlots",
                    index: wSlotIdx,
                    gridIndex: wSlotIdx
                };
            }
            if (slotVm.type === "item") {
                var gridIdx = slotVm.slotIndex;
                var cell = this.data.items[gridIdx];
                var serverIdx = gridIdx;
                if (cell && !invIsEmpty(cell) && cell._index != null) {
                    serverIdx = cell._index;
                }
                return {
                    array: "inventory",
                    index: serverIdx,
                    gridIndex: gridIdx
                };
            }
            if (slotVm.type === "inventoryItem") {
                var otherGridIdx = slotVm.slotIndex;
                var otherCell = this.data.inventoryItems[otherGridIdx];
                var otherMax = this.data.inventoryItems ? this.data.inventoryItems.length : INV_MAX_SERVER_SLOTS;
                var otherServerIdx;
                if (otherCell && !invIsEmpty(otherCell)) {
                    otherServerIdx = otherCell._index != null ? otherCell._index : otherGridIdx;
                } else {
                    otherServerIdx = invResolveOtherServerIndex(this.data.inventoryItems, otherGridIdx, otherMax);
                }
                return {
                    array: "other",
                    index: otherServerIdx,
                    gridIndex: otherGridIdx
                };
            }
            return null;
        },
        applyLocalCrossPanelMove: function (from, to, splitOne) {
            var fromList = from.array === "other" ? this.data.inventoryItems : this.data.items;
            var toList = to.array === "other" ? this.data.inventoryItems : this.data.items;
            if (!fromList || !toList) {
                return false;
            }
            var fromGrid = from.gridIndex != null ? from.gridIndex : from.index;
            var toGrid = to.gridIndex != null ? to.gridIndex : to.index;
            if (fromGrid == null || toGrid == null || fromGrid < 0 || toGrid < 0) {
                return false;
            }
            if (fromGrid >= fromList.length || toGrid >= toList.length) {
                return false;
            }
            var src = invCloneSlot(fromList[fromGrid]);
            var dst = invCloneSlot(toList[toGrid]);
            if (invIsEmpty(src)) {
                return false;
            }
            var moveCount = splitOne ? 1 : src.count;
            if (moveCount > src.count) {
                moveCount = src.count;
            }
            if (invIsEmpty(dst)) {
                var placed = invCloneSlot(src);
                placed.count = moveCount;
                placed._index = to.index != null
                    ? to.index
                    : (to.array === "other"
                        ? invResolveOtherServerIndex(toList, toGrid, toList.length)
                        : invResolveEmptyServerIndex(toList, toGrid, toList.length));
                placed._array = to.array;
                src.count -= moveCount;
                if (src.count <= 0) {
                    src = invEmptySlot(fromGrid, from.array);
                } else {
                    src._index = src._index != null ? src._index : fromGrid;
                    src._array = from.array;
                }
                Vue.set(toList, toGrid, placed);
                Vue.set(fromList, fromGrid, src);
            } else if (dst.id === src.id && !this.shiftMode) {
                dst.count += moveCount;
                src.count -= moveCount;
                if (src.count <= 0) {
                    src = invEmptySlot(fromGrid, from.array);
                }
                Vue.set(toList, toGrid, dst);
                Vue.set(fromList, fromGrid, src);
            } else if (!splitOne) {
                var tmpCrossIdx = dst._index;
                dst._index = src._index != null ? src._index : fromGrid;
                dst._array = to.array;
                src._index = tmpCrossIdx != null ? tmpCrossIdx : toGrid;
                src._array = from.array;
                Vue.set(fromList, fromGrid, dst);
                Vue.set(toList, toGrid, src);
            } else {
                return false;
            }
            this.recalcWeight();
            if (typeof this.$forceUpdate === "function") {
                this.$forceUpdate();
            }
            return true;
        },
        applyLocalGridMove: function (fromGrid, toGrid, splitOne, toServerIdx) {
            if (fromGrid == null || toGrid == null || fromGrid === toGrid) {
                return false;
            }
            var src = invCloneSlot(this.data.items[fromGrid]);
            var dst = invCloneSlot(this.data.items[toGrid]);
            if (invIsEmpty(src)) {
                return false;
            }
            var moveCount = splitOne ? 1 : src.count;
            if (moveCount > src.count) {
                moveCount = src.count;
            }
            if (invIsEmpty(dst)) {
                var placed = invCloneSlot(src);
                placed.count = moveCount;
                placed._index = toServerIdx != null
                    ? toServerIdx
                    : invResolveEmptyServerIndex(this.data.items, toGrid, INV_MAX_SERVER_SLOTS);
                placed._array = "inventory";
                src.count -= moveCount;
                if (src.count <= 0) {
                    src = invEmptySlot(fromGrid, "inventory");
                } else {
                    src._index = src._index != null ? src._index : fromGrid;
                    src._array = "inventory";
                }
                Vue.set(this.data.items, toGrid, placed);
                Vue.set(this.data.items, fromGrid, src);
            } else if (dst.id === src.id && !this.shiftMode) {
                dst.count += moveCount;
                src.count -= moveCount;
                if (src.count <= 0) {
                    src = invEmptySlot(fromGrid, "inventory");
                }
                Vue.set(this.data.items, toGrid, dst);
                Vue.set(this.data.items, fromGrid, src);
            } else if (!splitOne) {
                var tmpServerIdx = dst._index;
                dst._index = src._index != null ? src._index : fromGrid;
                src._index = tmpServerIdx != null ? tmpServerIdx : toGrid;
                Vue.set(this.data.items, fromGrid, dst);
                Vue.set(this.data.items, toGrid, src);
            } else {
                return false;
            }
            this.recalcWeight();
            return true;
        },
        applyLocalWeaponMove: function (fromGrid, weaponSlotIndex) {
            var src = invCloneSlot(this.data.items[fromGrid]);
            if (invIsEmpty(src) || !invIsWeaponCell(src)) {
                return false;
            }
            var slotIdx = weaponSlotIndex != null ? Number(weaponSlotIndex) : 0;
            if (slotIdx < 0 || !this.data.weapons || slotIdx >= this.data.weapons.length) {
                return false;
            }
            var dst = invCloneSlot(this.data.weapons[slotIdx]);
            var placed = invCloneSlot(src);
            placed._array = "fastSlots";
            placed._index = slotIdx;
            if (invIsEmpty(dst)) {
                Vue.set(this.data.items, fromGrid, invEmptySlot(fromGrid, "inventory"));
            } else {
                var back = invCloneSlot(dst);
                back._array = "inventory";
                back._index = src._index != null ? src._index : fromGrid;
                Vue.set(this.data.items, fromGrid, back);
            }
            Vue.set(this.data.weapons, slotIdx, placed);
            this.refreshInventoryViewNow();
            return true;
        },
        applyLocalWeaponToInventory: function (weaponSlotIndex, toGrid, toServerIdx) {
            var slotIdx = weaponSlotIndex != null ? Number(weaponSlotIndex) : 0;
            if (!this.data.weapons || slotIdx < 0 || slotIdx >= this.data.weapons.length) {
                return false;
            }
            var src = invCloneSlot(this.data.weapons[slotIdx]);
            if (invIsEmpty(src)) {
                return false;
            }
            var dst = invCloneSlot(this.data.items[toGrid]);
            var placed = invCloneSlot(src);
            placed._array = "inventory";
            placed._index = toServerIdx != null
                ? toServerIdx
                : (invIsEmpty(dst)
                    ? invResolveEmptyServerIndex(this.data.items, toGrid, INV_MAX_SERVER_SLOTS)
                    : (dst._index != null ? dst._index : toGrid));
            if (invIsEmpty(dst)) {
                Vue.set(this.data.items, toGrid, placed);
                Vue.set(this.data.weapons, slotIdx, invEmptySlot(slotIdx, "fastSlots"));
            } else {
                var back = invCloneSlot(dst);
                back._array = "fastSlots";
                back._index = slotIdx;
                Vue.set(this.data.items, toGrid, placed);
                Vue.set(this.data.weapons, slotIdx, back);
            }
            this.refreshInventoryViewNow();
            return true;
        },
        applyLocalFastSlotSwap: function (fromSlot, toSlot) {
            var fromIdx = fromSlot != null ? Number(fromSlot) : -1;
            var toIdx = toSlot != null ? Number(toSlot) : -1;
            if (!this.data.weapons || fromIdx < 0 || toIdx < 0 || fromIdx >= this.data.weapons.length || toIdx >= this.data.weapons.length) {
                return false;
            }
            if (fromIdx === toIdx) {
                return false;
            }
            var src = invCloneSlot(this.data.weapons[fromIdx]);
            if (invIsEmpty(src)) {
                return false;
            }
            var dst = invCloneSlot(this.data.weapons[toIdx]);
            if (invIsEmpty(dst)) {
                Vue.set(this.data.weapons, toIdx, src);
                Vue.set(this.data.weapons, fromIdx, invEmptySlot(fromIdx, "fastSlots"));
            } else {
                Vue.set(this.data.weapons, fromIdx, dst);
                Vue.set(this.data.weapons, toIdx, src);
            }
            this.refreshInventoryViewNow();
            return true;
        },
        applyLocalUnequipToInventory: function (from, toGrid) {
            var key = from.clothesKey;
            if (!key) {
                return;
            }
            var src = invCloneSlot(this.data.clothes[key]);
            if (invIsEmpty(src)) {
                return;
            }
            var dst = invCloneSlot(this.data.items[toGrid]);
            var placed = invCloneSlot(src);
            placed._array = "inventory";
            placed._index = toGrid;
            if (invIsEmpty(dst)) {
                Vue.set(this.data.items, toGrid, placed);
                Vue.set(this.data.clothes, key, invEmptyClothesSlot(key));
            } else {
                placed._index = toGrid;
                dst._array = "accessories";
                dst._index = from.index;
                Vue.set(this.data.items, toGrid, placed);
                Vue.set(this.data.clothes, key, dst);
            }
            this.refreshInventoryViewNow();
        },
        handleSlotPickStart: function (slotVm, e) {
            if (this.startSelectedSlot || this._dragCommitLock) {
                this.forceResetDrag();
            }
            this.clearAllSlotSelections();
            if (slotVm.selected) {
                slotVm.selected = false;
            }
            var rect = slotVm.$el.getBoundingClientRect();
            this.startSelectedSlot = slotVm;
            this.dragActive = false;
            this.hasDragMoved = false;
            this.hoverSlot = null;
            this.hoverSlotIndex = -1;
            this.pickStartX = e.clientX;
            this.pickStartY = e.clientY;
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
            this.dragOffsetX = e.clientX - rect.left;
            this.dragOffsetY = e.clientY - rect.top;
            this._dragSourceType = slotVm.type || "";
            this._dragSourceClothesKey = slotVm.clothesKey || "";
            this._dragSourceGridIndex = slotVm.slotIndex != null ? slotVm.slotIndex : -1;
            this._dragPreviewData = invCloneSlot(slotVm.data);
            mpTrigger("client.lifehud.inventory.drag", true);
        },
        finishDrag: function (targetSlot, mouseEvent) {
            var splitMode = invIsSplitModifierActive(this, mouseEvent);
            if (this._dragCommitLock) {
                return;
            }
            if (this._dragFinished) {
                this.forceResetDrag();
                return;
            }
            var start = this.startSelectedSlot;
            if (!start) {
                this.forceResetDrag();
                return;
            }
            if (!this.hasDragMoved) {
                this.forceResetDrag();
                return;
            }
            if (start.type === "clothes") {
                this._dragCommitLock = true;
                this._dragFinished = true;
                try {
                    if (!targetSlot) {
                        targetSlot = this.hoverSlot;
                    }
                    var fromClothes = this.resolveMoveEndpoint(start);
                    if (fromClothes && fromClothes.array === "accessories") {
                        this.commitClothesUnequip(fromClothes, targetSlot);
                    }
                } finally {
                    this._dragFinished = false;
                    this._dragCommitLock = false;
                    this.resetDragState();
                }
                return;
            }
            if (start.type === "weapon") {
                this._dragCommitLock = true;
                this._dragFinished = true;
                try {
                    if (!targetSlot) targetSlot = this.hoverSlot;
                    if (!targetSlot && typeof document !== "undefined") {
                        targetSlot = this.findSlotVmAtPoint(this.mouseX, this.mouseY);
                    }
                    var fromWeapon = this.resolveMoveEndpoint(start);
                    var toEndpoint = targetSlot ? this.resolveMoveEndpoint(targetSlot) : null;
                    if (fromWeapon && toEndpoint) {
                        this.moveBetween(fromWeapon, toEndpoint, splitMode);
                    }
                } finally {
                    this._dragFinished = false;
                    this._dragCommitLock = false;
                    this.resetDragState();
                    mpTrigger("client.lifehud.inventory.drag", false);
                }
                return;
            }
            this._dragCommitLock = true;
            this._dragFinished = true;
            try {
                if (!targetSlot) {
                    targetSlot = this.hoverSlot;
                }
                if (!targetSlot && typeof document !== "undefined") {
                    targetSlot = this.findSlotVmAtPoint(this.mouseX, this.mouseY);
                }
                this.clearSelectedMenu();
                if (targetSlot && targetSlot !== start) {
                    var from = this.resolveMoveEndpoint(start);
                    var to = this.resolveMoveEndpoint(targetSlot);
                    if (from && to) {
                        this.moveBetween(from, to, splitMode);
                    }
                } else {
                    var fromInv = this.resolveMoveEndpoint(start);
                    if (fromInv && fromInv.array === "inventory" && this.data.type !== "playerOpenInventory") {
                        var gridIdx = fromInv.gridIndex != null ? fromInv.gridIndex : fromInv.index;
                        var cell = this.data.items[gridIdx];
                        if (cell && !invIsEmpty(cell)) {
                            if (invIsStackable(cell) && (Number(cell.count) || 1) > 1) {
                                this.dropItem(gridIdx);
                            } else {
                                mpTrigger(
                                    "client.lifehud.inventory.drop",
                                    "inventory",
                                    fromInv.index,
                                    cell.count || 1
                                );
                            }
                        }
                    }
                }
            } finally {
                this._dragFinished = false;
                this._dragCommitLock = false;
                this.resetDragState();
                mpTrigger("client.lifehud.inventory.drag", false);
            }
        },
        findSlotVmAtPoint: function (x, y) {
            if (typeof document === "undefined" || !document.elementFromPoint) {
                return null;
            }
            var el = document.elementFromPoint(x, y);
            while (el) {
                if (el.__vue__ && el.__vue__.$parent === this && (el.__vue__.type === "item" || el.__vue__.type === "inventoryItem" || el.__vue__.type === "clothes" || el.__vue__.type === "weapon")) {
                    return el.__vue__;
                }
                el = el.parentElement;
            }
            return null;
        },
        handleSlotPickEnd: function (slotVm, evt) {
            var start = this.startSelectedSlot;
            if (!start) {
                return;
            }
            if (!this.hasDragMoved) {
                if (start === slotVm) {
                    if (this.ctrlMode && slotVm.type === "item" && !invIsEmpty(slotVm.data) && invIsStackable(slotVm.data)) {
                        this.openSplitPopup(slotVm.slotIndex);
                    } else if (slotVm.type === "item" || slotVm.type === "weapon") {
                        this.openSlotContextMenu(slotVm);
                    }
                }
                this.resetDragState();
                return;
            }
            this.finishDrag(slotVm, evt || null);
        },
        onDocMouseUp: function (e) {
            if (e.button === 2) {
                return;
            }
            if (!this.startSelectedSlot || this._dragCommitLock) {
                this.resetDragState();
                return;
            }
            if (!this.hasDragMoved) {
                var start = this.startSelectedSlot;
                var target = this.findSlotVmAtPoint(e.clientX, e.clientY);
                if (start && target === start && (start.type === "item" || start.type === "weapon")) {
                    if (this.ctrlMode && start.type === "item" && !invIsEmpty(start.data) && invIsStackable(start.data)) {
                        this.openSplitPopup(start.slotIndex);
                    } else {
                        this.openSlotContextMenu(start);
                    }
                }
                this.resetDragState();
                return;
            }
            var self = this;
            setTimeout(function () {
                if (self._dragCommitLock || !self.startSelectedSlot || !self.hasDragMoved) {
                    return;
                }
                var target = self.hoverSlot;
                if (!target && typeof document !== "undefined") {
                    target = self.findSlotVmAtPoint(self.mouseX, self.mouseY);
                }
                self.finishDrag(target, e);
            }, 0);
        },
        onDocMouseMove: function (e) {
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
            if (!this.startSelectedSlot) {
                return;
            }
            if (!this.dragActive) {
                var dx = e.clientX - this.pickStartX;
                var dy = e.clientY - this.pickStartY;
                if (dx * dx + dy * dy > 4) {
                    if (invIsEmpty(this.startSelectedSlot.data)) {
                        return;
                    }
                    this.dragActive = true;
                    this.hasDragMoved = true;
                    this.clearSelectedMenu();
                    if (this.startSelectedSlot) {
                        this.startSelectedSlot.selected = false;
                    }
                }
            }
            if (this.dragActive || this.hasDragMoved) {
                this.$forceUpdate();
            }
        },
        refreshInventoryViewNow: function () {
            this.recalcWeight();
            if (typeof this.$forceUpdate === "function") {
                this.$forceUpdate();
            }
        },
        applyLocalEquipToClothes: function (gridIndex, clothesKey, accIndex) {
            var slot = this.data.items[gridIndex];
            if (invIsEmpty(slot)) {
                return false;
            }
            if (!canItemGoToClothesSlot(slot, clothesKey)) {
                return false;
            }
            var placed = invCloneSlot(slot);
            placed._array = "accessories";
            placed._index = accIndex;
            var current = this.data.clothes[clothesKey];
            var gridIdx = slot._index != null ? slot._index : gridIndex;
            if (!invIsEmpty(current)) {
                var back = invCloneSlot(current);
                back._array = "inventory";
                back._index = gridIdx;
                Vue.set(this.data.items, gridIndex, back);
            } else {
                Vue.set(this.data.items, gridIndex, invEmptySlot(gridIdx));
            }
            Vue.set(this.data.clothes, clothesKey, placed);
            this.refreshInventoryViewNow();
            return true;
        },
        onClothesRmb: function (key) {
            this.forceResetDrag();
            var accIndex = CLOTHES_KEY_TO_INDEX[key];
            if (accIndex == null) {
                return;
            }
            var slot = this.data.clothes[key];
            if (slot && !invIsEmpty(slot)) {
                mpTrigger("client.lifehud.inventory.use", "accessories", accIndex);
                return;
            }
            var items = this.data.items;
            var i;
            for (i = 0; i < items.length; i++) {
                var cell = items[i];
                if (invIsEmpty(cell) || !invIsClothesCell(cell)) {
                    continue;
                }
                if (getAccessoryIndexForClothesItem(cell) !== accIndex) {
                    continue;
                }
                mpTrigger(
                    "client.lifehud.inventory.use",
                    "inventory",
                    cell._index != null ? cell._index : i
                );
                return;
            }
        },
        moveBetween: function (from, to, splitOne) {
            if (!from || !to) {
                return;
            }

            if (from.array == null || to.array == null || from.index == null || to.index == null) {
                return;
            }

            if (from.array === to.array && Number(from.index) === Number(to.index)) {
                return;
            }

            if (splitOne && (from.array === "inventory" || from.array === "other") && (to.array === "inventory" || to.array === "other")) {
                var splitSourceList = from.array === "other" ? this.data.inventoryItems : this.data.items;
                var splitTargetList = to.array === "other" ? this.data.inventoryItems : this.data.items;
                var splitSource = splitSourceList && splitSourceList[from.gridIndex != null ? from.gridIndex : from.index];
                var splitTarget = splitTargetList && splitTargetList[to.gridIndex != null ? to.gridIndex : to.index];
                if (splitSource && invIsStackable(splitSource) && Number(splitSource.count) > 1
                    && (invIsEmpty(splitTarget) || String(splitTarget.id) === String(splitSource.id))) {
                    invWithPopups(function (popups) {
                        var moveSelectedCount = function (itemSlot, value) {
                            invRemoteMoveStack(from, to, value);
                        };
                        if (!invIsEmpty(splitTarget) && typeof popups.openMoveStack === "function") {
                            popups.openMoveStack(splitSource, Number(splitSource.count), moveSelectedCount);
                        } else if (typeof popups.openSplit === "function") {
                            popups.openSplit(splitSource, moveSelectedCount);
                        } else {
                            invNotifyPopupMissing();
                        }
                    });
                    return;
                }
            }

            if (this.data.type === "playerOpenInventory") {
                if (
                    (from.array === "inventory" && to.array === "other") ||
                    (from.array === "other" && to.array === "inventory") ||
                    (from.array === "other" && to.array === "other")
                ) {
                    if (to.array === "inventory" && !invCheckWeightForMove(this, from, to, !!splitOne)) {
                        return;
                    }
                    invRemoteMove(from, to, !!splitOne);
                    return;
                }
                if (from.array === "inventory" && to.array === "inventory") {
                    invRemoteMove(from, to, !!splitOne);
                    return;
                }
                return;
            }

            if (from.array === "accessories" && to.array === "inventory") {
                var toGridIdx = to.gridIndex != null ? to.gridIndex : to.index;
                var dstCell = this.data.items[toGridIdx];
                if (dstCell && !invIsEmpty(dstCell)) {
                    invRemoteMove(
                        { array: "accessories", index: from.index },
                        { array: "inventory", index: to.index },
                        false
                    );
                } else {
                    mpTrigger("client.lifehud.inventory.use", "accessories", from.index);
                }
                this.notifyClothesDragDone();
                return;
            }
            if (from.array === "accessories") {
                return;
            }
            if (to.array === "accessories" && from.array !== "inventory") {
                return;
            }

            if (from.array === "inventory" && to.array === "inventory") {
                invRemoteMove(from, to, false);
                return;
            }

            if (from.array === "inventory" && to.array === "accessories") {
                var fromGridAcc = from.gridIndex != null ? from.gridIndex : from.index;
                var invCell = this.data.items[fromGridAcc];
                if (!invIsClothesCell(invCell)) {
                    return;
                }
                if (to.clothesKey && !canItemGoToClothesSlot(invCell, to.clothesKey)) {
                    return;
                }
                var targetClothes = to.clothesKey ? this.data.clothes[to.clothesKey] : null;
                var targetEmpty = !targetClothes || invIsEmpty(targetClothes);
                if (targetEmpty) {
                    mpTrigger("client.lifehud.inventory.use", "inventory", from.index);
                } else {
                    invRemoteMove(
                        { array: "inventory", index: from.index },
                        { array: "accessories", index: to.index },
                        false
                    );
                }
                return;
            }

            if (from.array === "inventory" && to.array === "fastSlots") {
                var fromGridWeapon = from.gridIndex != null ? from.gridIndex : from.index;
                var weaponCell = this.data.items[fromGridWeapon];
                if (!invIsWeaponCell(weaponCell)) {
                    return;
                }
                var weaponSlotIdx = to.index != null ? Number(to.index) : 0;
                var dstWeapon = this.data.weapons[weaponSlotIdx];
                if (!invCheckFastSlotCaliber(this, from, to, weaponCell, dstWeapon)) {
                    return;
                }
                invRemoteMove(from, to, false);
                return;
            }

            if (from.array === "fastSlots" && to.array === "inventory") {
                var toGridInv = to.gridIndex != null ? to.gridIndex : to.index;
                var fromWeaponSlot = from.gridIndex != null ? from.gridIndex : from.index;
                if (!invCheckWeightForMove(this, from, to, false)) {
                    return;
                }
                invRemoteMove(from, to, false);
                return;
            }

            if (from.array === "fastSlots" && to.array === "fastSlots") {
                var fromFastSlot = from.gridIndex != null ? from.gridIndex : from.index;
                var toFastSlot = to.gridIndex != null ? to.gridIndex : to.index;
                var movingWeapon = this.data.weapons[fromFastSlot];
                var displacedWeapon = this.data.weapons[toFastSlot];
                if (!invCheckFastSlotCaliber(this, from, to, movingWeapon, displacedWeapon)) {
                    return;
                }
                invRemoteMove(from, to, false);
                return;
            }

            invRemoteMove(from, to, !!splitOne);
        },
        openSplitPopup: function (index) {
            var slot = this.data.items[index];
            if (invIsEmpty(slot) || !invIsStackable(slot) || slot.count < 2) {
                if (typeof UI_notify_send === "function") {
                    UI_notify_send("error", "Нельзя разделить этот предмет");
                }
                return;
            }
            this.clearSelectedMenu();
            invWithPopups(function (popups) {
                popups.openSplit(slot, function (itemSlot, value) {
                    mpTrigger(
                        "client.lifehud.inventory.stack",
                        itemSlot._array || "inventory",
                        itemSlot._index != null ? itemSlot._index : index,
                        0,
                        value
                    );
                });
            });
        },
        quickUse: function (index) {
            this.forceResetDrag();
            this.clearSelectedMenu();
            var slot = this.data.items[index];
            if (invIsEmpty(slot)) {
                return;
            }
            mpTrigger(
                "client.lifehud.inventory.use",
                slot._array || "inventory",
                slot._index != null ? slot._index : index
            );
        },
        quickUseWeapon: function (index) {
            this.forceResetDrag();
            this.clearSelectedMenu();
            if (!this.data.weapons || invIsEmpty(this.data.weapons[index])) {
                return;
            }
            mpTrigger("client.lifehud.inventory.use", "fastSlots", index);
        },
        findFirstEmptyWeaponSlot: function () {
            if (!this.data.weapons || !this.data.weapons.length) {
                return -1;
            }
            var i;
            for (i = 0; i < this.data.weapons.length; i++) {
                if (invIsEmpty(this.data.weapons[i])) {
                    return i;
                }
            }
            return -1;
        },
        equipWeaponToFastSlot: function (index) {
            this.forceResetDrag();
            this.clearSelectedMenu();
            var slot = this.data.items[index];
            if (invIsEmpty(slot) || !invIsWeaponCell(slot)) {
                return;
            }
            var weaponSlotIdx = this.findFirstEmptyWeaponSlot();
            if (weaponSlotIdx < 0) {
                if (typeof UI_notify_send === "function") {
                    UI_notify_send("error", "Нет свободного быстрого слота");
                }
                return;
            }
            var dstWeapon = this.data.weapons[weaponSlotIdx];
            var fromRef = { array: "inventory", index: slot._index != null ? slot._index : index };
            var toRef = { array: "fastSlots", index: weaponSlotIdx };
            if (!invCheckFastSlotCaliber(this, fromRef, toRef, slot, dstWeapon)) {
                return;
            }
            var fromIdx = slot._index != null ? slot._index : index;
            invRemoteMove(
                { array: "inventory", index: fromIdx },
                { array: "fastSlots", index: weaponSlotIdx },
                false
            );
        },
        holsterWeaponFromFastSlot: function (weaponSlotIndex) {
            this.forceResetDrag();
            this.clearSelectedMenu();
            if (!this.data.weapons || invIsEmpty(this.data.weapons[weaponSlotIndex])) {
                return;
            }
            mpTrigger("client.lifehud.inventory.holsterWeapon");
        },
        moveWeaponFromFastSlotToInventory: function (weaponSlotIndex) {
            this.forceResetDrag();
            this.clearSelectedMenu();
            if (!this.data.weapons || invIsEmpty(this.data.weapons[weaponSlotIndex])) {
                return;
            }
            var freeGrid = invFirstEmptyGridIndex(this.data.items);
            if (freeGrid < 0) {
                if (typeof UI_notify_send === "function") {
                    UI_notify_send("error", "Нет места в инвентаре");
                }
                return;
            }
            var fromRef = {
                array: "fastSlots",
                index: weaponSlotIndex,
                gridIndex: weaponSlotIndex
            };
            var toRef = {
                array: "inventory",
                index: freeGrid,
                gridIndex: freeGrid
            };
            if (!invCheckWeightForMove(this, fromRef, toRef, false)) {
                return;
            }
            invRemoteMove(fromRef, toRef, false);
        },
        useItem: function (index) {
            this.quickUse(index);
        },
        dropItem: function (index) {
            var slot = this.data.items[index];
            if (invIsEmpty(slot)) {
                return;
            }
            this.clearSelectedMenu();
            if (invNeedsDropQuantityPopup(slot)) {
                invWithPopups(function (popupsApi) {
                    popupsApi.openDrop(slot, function (itemSlot, value) {
                        var arr = itemSlot._array || "inventory";
                        var idx = itemSlot._index != null ? itemSlot._index : index;
                        mpTrigger("client.lifehud.inventory.drop", arr, idx, value);
                    });
                });
                return;
            }
            mpTrigger(
                "client.lifehud.inventory.drop",
                slot._array || "inventory",
                slot._index != null ? slot._index : index,
                slot.count || 1
            );
        },
        startBinderKeyToSlot: function (index) {
            this.clearSelectedMenu();
            this.startSelectKey = index;
            if (typeof UI_notify_send === "function") {
                var slotLabel = index;
                if (typeof index === "number") {
                    slotLabel = index + 1;
                } else if (String(index).charAt(0) === "w") {
                    slotLabel = "оружие " + (parseInt(String(index).slice(1), 10) + 1);
                }
                UI_notify_send("info", "Нажмите клавишу для ячейки " + slotLabel);
            }
        },
        removeBinderKeyFromSlot: function (index) {
            Vue.delete(this.binderSlotData, invNormalizeBinderSlotKey(index));
            invSaveBinderSlotData(this.binderSlotData);
            invApplyBinderSlotData(this.binderSlotData);
        },
        onDocKeyDown: function (e) {
            if (e.which === 16) {
                this.shiftMode = true;
            }
            if (e.which === 17) {
                this.ctrlMode = true;
            }
            if (this.startSelectKey == null || this.startSelectKey === -1 || this.startSelectKey === "") {
                return;
            }
            e.preventDefault();
            var key = typeof binder_getKeyByJS === "function" ? binder_getKeyByJS(e.which) : null;
            if (!key || !key.key) {
                return;
            }
            Vue.set(this.binderSlotData, invNormalizeBinderSlotKey(this.startSelectKey), {
                keyName: invBinderDisplayName(key.key, {
                    shift: this.shiftMode,
                    ctrl: this.ctrlMode,
                    alt: e.altKey
                })
            });
            this.bindIgnoreKeyUpVk = e.which;
            this.startSelectKey = -1;
            invSaveBinderSlotData(this.binderSlotData);
            var self = this;
            setTimeout(function () {
                invApplyBinderSlotData(self.binderSlotData);
            }, 50);
        },
        onDocKeyUp: function (e) {
            if (e.which === 27) {
                if (this.startSelectKey != null && this.startSelectKey !== -1 && this.startSelectKey !== "") {
                    this.startSelectKey = -1;
                    return;
                }
                this.clearSelectedMenu();
                var menu = this.currentMenu;
                if (menu && menu.vue) {
                    if (typeof menu.vue.__close === "function") {
                        menu.vue.__close();
                    }
                    menu.vue.loaded = false;
                }
                if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                    mp.trigger("client.lifehud.inventory.close");
                } else if (menu) {
                    menu.close();
                }
                return;
            }
            if (e.which === 16) {
                this.shiftMode = false;
            }
            if (e.which === 17) {
                this.ctrlMode = false;
            }
            if (this.startSelectKey != null && this.startSelectKey !== -1 && this.startSelectKey !== "") {
                return;
            }
            var vk = e.which;
            if (this.bindIgnoreKeyUpVk === vk) {
                this.bindIgnoreKeyUpVk = -1;
                return;
            }
            var idx;
            for (idx in this.binderSlotData) {
                if (!this.binderSlotData.hasOwnProperty(idx)) {
                    continue;
                }
                var bind = this.binderSlotData[idx].keyName;
                if (!invBinderSlotKeyMatches(bind, vk, this.shiftMode, this.ctrlMode, e.altKey)) {
                    continue;
                }
                if (String(idx).charAt(0) === "w") {
                    this.quickUseWeapon(parseInt(String(idx).slice(1), 10));
                } else {
                    this.quickUse(parseInt(idx, 10));
                }
                e.preventDefault();
                break;
            }
        }
    },
    applyPayload: function (payload) {
        var next = cloneInventoryPayload(payload);
        if (!next) {
            return;
        }
        if (payload.enableCenterInventory === true)
            applyInventoryLayoutMode(true);
        else
            applyInventoryLayoutMode(false);
        if (typeof Vue !== "undefined" && Vue.set) {
            Vue.set(this, "data", next);
        } else {
            this.data = next;
        }
        this.recalcWeight();
        this.refreshInventoryViewNow();
    },
    load: function (payload) {
        this.forceResetDrag();
        this.clearAllSlotSelections();
        applyInventoryLayoutMode(payload.enableCenterInventory === true);
        var next = cloneInventoryPayload(payload) || payload;
        if (typeof Vue !== "undefined" && Vue.set) {
            Vue.set(this, "data", next);
        } else {
            this.data = next;
        }
        this.selectedItem = null;
        this.mouseX = 0;
        this.mouseY = 0;
        this.hoverSlotIndex = -1;
        if (typeof window.lifeHud_pendingInventoryBinds === "object") {
            this.syncBinderSlotData(window.lifeHud_pendingInventoryBinds);
        } else if (!this.binderSlotData || !Object.keys(this.binderSlotData).length) {
            this.syncBinderSlotData(invLoadBinderSlotData());
        }
        this.startSelectKey = -1;
        this.ctrlMode = false;
        this.shiftMode = false;
        this.recalcWeight();
        var wrap = document.getElementById("inventoryWrapper");
        if (wrap) {
            wrap.classList.add("inventory-open");
        }
        this.ensureDragListeners();
        if (window.lifeHudEnsureInvPopups) {
            window.lifeHudEnsureInvPopups();
        }
        if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
            mp.trigger("client.lifehud.inventory.requestBinds");
        }
    },
    close: function () {
        this.clearAllSlotSelections();
        this.clearSelectedMenu();
        this.forceResetDrag();
        if (this._bound) {
            document.removeEventListener("keydown", this._onKeyDown);
            document.removeEventListener("keyup", this._onKeyUp);
            document.removeEventListener("mouseup", this._onMouseUp);
            document.removeEventListener("mousemove", this._onMouseMove);
            if (this._onWindowBlur) {
                window.removeEventListener("blur", this._onWindowBlur);
            }
            this._bound = false;
        }
        var wrap = document.getElementById("inventoryWrapper");
        if (wrap) {
            wrap.classList.remove("inventory-open");
        }
        if (window.lifeHudInvPopups && typeof window.lifeHudInvPopups.close === "function") {
            window.lifeHudInvPopups.close();
        }
    }
});

function toggleInventoryMenu() {
    if (typeof playerInventoryMenu === "undefined") {
        return;
    }
    if (playerInventoryMenu.isOpen && playerInventoryMenu.isOpen()) {
        playerInventoryMenu.close();
        return;
    }
    if (typeof lifeHudCloseEmbeddedMenus === "function") {
        lifeHudCloseEmbeddedMenus();
    }
    if (typeof shop247Menu !== "undefined" && shop247Menu.isOpen && shop247Menu.isOpen()) {
        shop247Menu.close();
    }
    $("#mMenuBlock").html("");
    playerInventoryMenu.load(getInventoryMockData());
}

window.toggleInventoryMenu = toggleInventoryMenu;
window.openInventoryMenu = toggleInventoryMenu;
window.playerInventoryMenu = playerInventoryMenu;

window.lifeHud_applyInventoryBinds = function (json) {
    try {
        var data = typeof json === "string" ? JSON.parse(json) : json;
        invApplyBinderSlotData(data && typeof data === "object" ? data : {});
    } catch (e) {}
};

window.lifeHud_resetInventoryDrag = function () {
    if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.vue) {
        playerInventoryMenu.vue.forceResetDrag();
    }
};

window.lifeHud_applyFastSlotAmmo = function (json) {
    var ammo = json;
    if (typeof json === "string") {
        try {
            ammo = JSON.parse(json);
        } catch (e) {
            return false;
        }
    }
    var vm = null;
    if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.vue) {
        vm = playerInventoryMenu.vue;
    } else if (typeof menuManagerMap !== "undefined") {
        var entry = menuManagerMap.get("playerInventory");
        if (entry && entry.vue) {
            vm = entry.vue;
        }
    }
    if (!vm || !vm.data) {
        return false;
    }
    if (typeof Vue !== "undefined" && Vue.set) {
        Vue.set(vm.data, "fastSlotAmmo", ammo || [null, null, null]);
    } else {
        vm.data.fastSlotAmmo = ammo || [null, null, null];
    }
    return true;
};

window.lifeHud_applyInventoryPayload = function (json) {
    var vm = null;
    if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.vue) {
        vm = playerInventoryMenu.vue;
    } else if (typeof menuManagerMap !== "undefined") {
        var entry = menuManagerMap.get("playerInventory");
        if (entry && entry.vue) {
            vm = entry.vue;
        }
    }
    if (!vm) {
        return false;
    }
    var payload = json;
    if (typeof json === "string") {
        try {
            payload = JSON.parse(json);
        } catch (e) {
            return false;
        }
    }
    if (!payload) {
        return false;
    }
    payload = invEnrichPayloadWeapons(payload);
    if (!vm.loaded) {
        vm.load(payload);
        return true;
    }
    if (typeof vm.applyPayload === "function") {
        vm.applyPayload(payload);
    } else if (typeof vm.load === "function") {
        vm.load(payload);
    }
    return true;
};

window.inventoryState = window.inventoryState || {};
(function () {
    var prevSetCenter = window.inventoryState.setCenter;
    window.inventoryState.setCenter = function (value) {
        applyInventoryLayoutMode(value);
        if (typeof prevSetCenter === "function") {
            prevSetCenter(!!value);
        }
    };
})();
