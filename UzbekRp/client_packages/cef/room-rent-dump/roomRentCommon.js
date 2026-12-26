(function (global) {
    var LOCATION_TITLE = 'СКЛАДЫ НА ЭЛИЗИАН-ФИЛДЗ';
    var MAX_PAY_DAYS = 30;

    var ROOMS = {
        warehouse: {
            id: 'warehouse',
            title: 'СКЛАД',
            typeLabel: 'Склад',
            page: 'warehouse.html',
            managePage: 'manage.html',
            description:
                'Оборудуйте помещение для хранения предметов. Базовое хранилище в 100 ячеек можно расширить в 5 этапов до 600 ячеек.',
            price: 100000,
            rent: 1000,
            factions: ['none', 'gov', 'gang', 'mafia'],
            upgradeType: 'slots',
            maxSlotUpgrades: 5
        },
        greenhouse: {
            id: 'greenhouse',
            title: 'ТЕПЛИЦА',
            typeLabel: 'Теплица',
            page: 'greenhouse.html',
            managePage: 'manage.html',
            description:
                'Эта комната раньше использовалась под производство клубники, но сейчас здание в аренде и владельцу помещения всё равно чем здесь занимаются. Криминальная активность здесь разрешена арендатором, но безопасность не гарантируется.',
            price: 50000,
            rent: 1000,
            factions: ['gang'],
            upgradeType: 'modules'
        },
        laboratory: {
            id: 'laboratory',
            title: 'ЛАБОРАТОРИЯ',
            typeLabel: 'Лаборатория',
            page: 'laboratory.html',
            managePage: 'manage.html',
            description:
                'Используемое раньше для химических исследований, сейчас это помещение доступно для аренды. Прошлые арендаторы оставили часть оборудования, владелец помещения не смог их реализовать и решил оставить, вдруг пригодится будущим арендаторам. Интересно, для чего их можно будет использовать?',
            price: 50000,
            rent: 1000,
            factions: ['mafia'],
            upgradeType: 'modules'
        }
    };

    var UPGRADES = {
        warehouse_slots: {
            id: 'warehouse_slots',
            title: '+100 ячеек',
            listLabel: '+100 ячеек',
            description: 'Улучшение увеличивает вместимость склада на 100 ячеек.',
            price: 100000,
            rentAdd: 1000,
            payment: 'cash'
        },
        equipment: {
            id: 'equipment',
            title: 'Оборудование',
            listLabel: 'Оборудование',
            description: 'Скорость переработки продукции ускоряется в 2 раза.',
            price: 500000,
            rentAdd: 1000,
            payment: 'cash'
        },
        security: {
            id: 'security',
            title: 'Безопасность',
            listLabel: 'Безопасность',
            description: 'Значительно уменьшает шанс быть обворованным и потерять продукцию.',
            price: 500000,
            rentAdd: 1000,
            payment: 'cash'
        },
        assistant: {
            id: 'assistant',
            title: 'Ассистент',
            listLabel: 'Ассистент',
            description:
                'Помощник мгновенно перерабатывает продукцию в итоговый товар. Если установлена система безопасности, то следит и за ней, полностью убирая вероятность потерять товар при ограблении.',
            price: 5000,
            rentAdd: 3000,
            payment: 'cash'
        }
    };

    var MODULE_UPGRADE_IDS = ['equipment', 'security', 'assistant'];

    function formatMoney(value) {
        var num = parseInt(value, 10) || 0;
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }

    function getQueryParams() {
        return new URLSearchParams(window.location.search || '');
    }

    function normalizeFactionType(raw) {
        var key = String(raw == null ? 'none' : raw).trim().toLowerCase();

        if (key === 'none' || key === '' || key === '-1') return 'none';
        if (key === 'gov' || key === '2' || key === 'government') return 'gov';
        if (key === 'gang' || key === 'gangs' || key === '1') return 'gang';
        if (key === 'mafia' || key === '0') return 'mafia';

        return 'none';
    }

    function getLocationTitle() {
        if (global.__ROOM_RENT_DATA__ && global.__ROOM_RENT_DATA__.locationTitle) {
            return String(global.__ROOM_RENT_DATA__.locationTitle);
        }
        return LOCATION_TITLE;
    }

    function getActiveLocationId() {
        if (global.__ROOM_RENT_DATA__ && global.__ROOM_RENT_DATA__.locationId != null) {
            return parseInt(global.__ROOM_RENT_DATA__.locationId, 10) || 0;
        }
        return 0;
    }

    function withLocationPayload(payload) {
        payload = payload || {};
        if (payload.locationId == null) payload.locationId = getActiveLocationId();
        return payload;
    }

    function resolveFactionType(params) {
        params = params || getQueryParams();

        if (typeof global.__ROOM_RENT_FACTION__ === 'string') {
            return normalizeFactionType(global.__ROOM_RENT_FACTION__);
        }

        if (global.__ROOM_RENT_DATA__ && global.__ROOM_RENT_DATA__.factionType != null) {
            return normalizeFactionType(global.__ROOM_RENT_DATA__.factionType);
        }

        var raw = params.get('factionType');
        if (raw == null) raw = params.get('fractionType');
        if (raw == null) raw = params.get('faction');
        if (raw == null) raw = 'none';

        return normalizeFactionType(raw);
    }

    function getRoom(roomId) {
        return ROOMS[roomId] || ROOMS.warehouse;
    }

    function getRoomState(params) {
        params = params || getQueryParams();
        var roomId = params.get('roomId') || 'warehouse';
        var room = getRoom(roomId);

        if (global.__ROOM_RENT_DATA__) {
            var data = global.__ROOM_RENT_DATA__;
            roomId = data.roomId || roomId;
            room = getRoom(roomId);
        }

        var slotUpgrades = parseInt(params.get('slotUpgrades') || '0', 10);
        if (isNaN(slotUpgrades) || slotUpgrades < 0) slotUpgrades = 0;

        var ownedModules = {
            equipment: params.get('equipment') === '1',
            security: params.get('security') === '1',
            assistant: params.get('assistant') === '1'
        };

        if (global.__ROOM_RENT_DATA__ && global.__ROOM_RENT_DATA__.ownedModules) {
            ownedModules = global.__ROOM_RENT_DATA__.ownedModules;
        }

        var balance = parseInt(params.get('balance') || '0', 10);
        if (isNaN(balance) || balance < 0) balance = 0;

        var rent = parseInt(params.get('rent') || String(room.rent), 10);
        if (isNaN(rent) || rent < room.rent) rent = room.rent;

        return {
            roomId: roomId,
            room: room,
            factionType: resolveFactionType(params),
            balance: balance,
            rent: rent,
            slotUpgrades: slotUpgrades,
            ownedModules: ownedModules
        };
    }

    function buildStateQuery(state) {
        var params = new URLSearchParams();
        params.set('roomId', state.roomId);
        params.set('factionType', normalizeFactionType(state.factionType));
        params.set('balance', String(state.balance || 0));
        params.set('rent', String(state.rent || state.room.rent));
        params.set('slotUpgrades', String(state.slotUpgrades || 0));
        params.set('equipment', state.ownedModules && state.ownedModules.equipment ? '1' : '0');
        params.set('security', state.ownedModules && state.ownedModules.security ? '1' : '0');
        params.set('assistant', state.ownedModules && state.ownedModules.assistant ? '1' : '0');
        return params.toString();
    }

    function buildUrl(page, state) {
        return page + '?' + buildStateQuery(state);
    }

    function getAvailableRooms(factionType) {
        factionType = normalizeFactionType(factionType);
        return ['warehouse', 'greenhouse', 'laboratory'].filter(function (key) {
            return ROOMS[key].factions.indexOf(factionType) !== -1;
        });
    }

    function buildSelectionUrl(factionType) {
        return 'index.html?factionType=' + encodeURIComponent(normalizeFactionType(factionType));
    }

    function buildRoomUrl(roomId, factionType) {
        var room = getRoom(roomId);
        return room.page + '?factionType=' + encodeURIComponent(normalizeFactionType(factionType));
    }

    function buildManageUrl(state) {
        return buildUrl('manage.html', state);
    }

    function buildPayUrl(state) {
        return buildUrl('pay.html', state);
    }

    function buildUpgradesUrl(state) {
        return buildUrl('upgrades-list.html', state);
    }

    function buildUpgradeDetailUrl(state, upgradeId, slotLevel) {
        var url = buildUrl('upgrade-detail.html', state);
        url += '&upgrade=' + encodeURIComponent(upgradeId);
        if (slotLevel != null) url += '&slotLevel=' + encodeURIComponent(String(slotLevel));
        return url;
    }

    function getMaxPayAmount(state) {
        return (state.rent || state.room.rent) * MAX_PAY_DAYS;
    }

    function getUpgradeList(state) {
        if (state.room.upgradeType === 'slots') {
            var list = [];
            var max = state.room.maxSlotUpgrades || 5;
            for (var i = state.slotUpgrades; i < max; i++) {
                list.push({
                    upgradeId: 'warehouse_slots',
                    slotLevel: i + 1,
                    label: UPGRADES.warehouse_slots.listLabel
                });
            }
            return list;
        }

        return MODULE_UPGRADE_IDS.filter(function (id) {
            return !(state.ownedModules && state.ownedModules[id]);
        }).map(function (id) {
            return {
                upgradeId: id,
                label: UPGRADES[id].listLabel
            };
        });
    }

    function getUpgradeConfig(upgradeId) {
        return UPGRADES[upgradeId] || null;
    }

    function triggerRemote(eventName, payload) {
        if (typeof global.__roomRentTrigger === 'function') {
            global.__roomRentTrigger(eventName, withLocationPayload(payload));
            return;
        }
        if (typeof mp !== 'undefined' && mp && typeof mp.trigger === 'function') {
            mp.trigger(eventName, withLocationPayload(payload));
            return;
        }
        console.log('[room-rent]', eventName, payload || '');
    }

    function closeMenu() {
        if (typeof mp !== 'undefined' && mp && typeof mp.trigger === 'function') {
            mp.trigger('client.roomRent.closeMenu');
            return;
        }
        triggerRemote('client.roomRent.close');
    }

    function selectRoom(roomId, factionType) {
        triggerRemote('client.roomRent.select', {
            roomId: roomId,
            factionType: normalizeFactionType(factionType)
        });
        window.location.href = buildRoomUrl(roomId, factionType);
    }

    function buyRoom(roomId, factionType) {
        triggerRemote('client.roomRent.buy', {
            roomId: roomId,
            factionType: normalizeFactionType(factionType)
        });

        if (RoomRent.isPreviewMode()) {
            var state = getRoomState();
            state.roomId = roomId;
            state.factionType = normalizeFactionType(factionType);
            state.balance = 0;
            state.rent = getRoom(roomId).rent;
            state.slotUpgrades = 0;
            state.ownedModules = { equipment: false, security: false, assistant: false };
            window.location.href = buildManageUrl(state);
        }
    }

    function goBack(factionType) {
        window.location.href = buildSelectionUrl(factionType);
    }

    function enterRoom(state) {
        triggerRemote('client.roomRent.enter', {
            roomId: state.roomId,
            factionType: state.factionType
        });
    }

    function cancelRent(state) {
        triggerRemote('client.roomRent.cancel', {
            roomId: state.roomId,
            factionType: state.factionType
        });
    }

    function submitPay(state, amount) {
        triggerRemote('client.roomRent.pay', {
            roomId: state.roomId,
            factionType: state.factionType,
            amount: amount,
            payment: 'cash'
        });

        if (RoomRent.isPreviewMode()) {
            state.balance += amount;
            window.location.href = buildManageUrl(state);
        }
    }

    function buyUpgrade(state, upgradeId, slotLevel) {
        var upgrade = getUpgradeConfig(upgradeId);
        if (!upgrade) return;

        triggerRemote('client.roomRent.upgradeBuy', {
            roomId: state.roomId,
            factionType: state.factionType,
            upgradeId: upgradeId,
            slotLevel: slotLevel || null,
            price: upgrade.price,
            rentAdd: upgrade.rentAdd,
            payment: 'cash'
        });

        if (RoomRent.isPreviewMode()) {
            state.rent += upgrade.rentAdd;
            if (upgradeId === 'warehouse_slots') {
                state.slotUpgrades = slotLevel || state.slotUpgrades + 1;
            } else if (state.ownedModules) {
                state.ownedModules[upgradeId] = true;
            }
            window.location.href = buildManageUrl(state);
        }
    }

    function refreshFromServer(data) {
        global.__ROOM_RENT_DATA__ = data || {};
        var state = getRoomState();
        if (data && data.page) {
            window.location.href = buildUrl(String(data.page), state);
            return;
        }
        if (String(window.location.pathname || '').indexOf('manage.html') !== -1) {
            var header = document.getElementById('dialog-header');
            if (header) header.textContent = getLocationTitle();
            renderManageInfo(document.getElementById('dialog-content-area'), state);
        }
    }

    function isPreviewMode() {
        return typeof mp === 'undefined';
    }

    function initPreviewBar(options) {
        options = options || {};

        if (!isPreviewMode()) {
            var bar = document.getElementById('preview-bar');
            if (bar) bar.classList.add('hidden');
            return;
        }

        document.body.classList.add('preview-mode');

        var bar = document.getElementById('preview-bar');
        if (!bar) return;

        var select = document.getElementById('preview-faction');
        if (select) {
            select.value = resolveFactionType();
            select.addEventListener('change', function () {
                var params = getQueryParams();
                params.set('factionType', normalizeFactionType(select.value));
                window.location.search = params.toString();
            });
        }

        var roomSelect = document.getElementById('preview-room');
        if (roomSelect) {
            roomSelect.value = (getRoomState().roomId);
            roomSelect.addEventListener('change', function () {
                var params = getQueryParams();
                params.set('roomId', roomSelect.value);
                window.location.search = params.toString();
            });
        }

        if (typeof options.onReady === 'function') {
            options.onReady();
        }
    }

    function renderLocationHeader(container, state) {
        if (!container) return;
        container.innerHTML =
            '<div class="room-location-title">' + getLocationTitle() + '</div>' +
            '<div id="dialog-header">' + (state.room.title || '') + '</div>';
    }

    function renderManageInfo(container, state) {
        if (!container) return;
        container.innerHTML =
            '<div class="room-info-line"><span class="label">Тип: </span><span class="value">' + state.room.typeLabel + '</span></div>' +
            '<div class="room-info-line"><span class="label">Баланс: </span><span class="value">' + formatMoney(state.balance) + '$</span></div>' +
            '<div class="room-info-line"><span class="label">Аренда: </span><span class="value">' + formatMoney(state.rent) + '$ / день</span></div>';
    }

    global.RoomRent = {
        LOCATION_TITLE: LOCATION_TITLE,
        MAX_PAY_DAYS: MAX_PAY_DAYS,
        ROOMS: ROOMS,
        UPGRADES: UPGRADES,
        formatMoney: formatMoney,
        getLocationTitle: getLocationTitle,
        getQueryParams: getQueryParams,
        resolveFactionType: resolveFactionType,
        getRoom: getRoom,
        getRoomState: getRoomState,
        buildStateQuery: buildStateQuery,
        getAvailableRooms: getAvailableRooms,
        buildSelectionUrl: buildSelectionUrl,
        buildRoomUrl: buildRoomUrl,
        buildManageUrl: buildManageUrl,
        buildPayUrl: buildPayUrl,
        buildUpgradesUrl: buildUpgradesUrl,
        buildUpgradeDetailUrl: buildUpgradeDetailUrl,
        getMaxPayAmount: getMaxPayAmount,
        getUpgradeList: getUpgradeList,
        getUpgradeConfig: getUpgradeConfig,
        selectRoom: selectRoom,
        buyRoom: buyRoom,
        goBack: goBack,
        closeMenu: closeMenu,
        enterRoom: enterRoom,
        cancelRent: cancelRent,
        submitPay: submitPay,
        buyUpgrade: buyUpgrade,
        refreshFromServer: refreshFromServer,
        initPreviewBar: initPreviewBar,
        isPreviewMode: isPreviewMode,
        renderLocationHeader: renderLocationHeader,
        renderManageInfo: renderManageInfo
    };
})(window);
