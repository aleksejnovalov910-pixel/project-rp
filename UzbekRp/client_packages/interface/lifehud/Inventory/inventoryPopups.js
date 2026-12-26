(function () {
    function invPopupTrigger() {
        if (typeof window.lifeHudInvTrigger === "function") {
            window.lifeHudInvTrigger.apply(window, arguments);
            return;
        }
        var args = Array.prototype.slice.call(arguments);
        try {
            if (typeof window !== "undefined" && window.mp && typeof window.mp.trigger === "function") {
                window.mp.trigger.apply(window.mp, args);
            } else if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                mp.trigger.apply(mp, args);
            }
        } catch (e) {}
    }

    var POPUP_VERSION = 14;    var POPUP_CARD_STYLE = 'padding: 40px 40px 60px 40px;';
    var POPUP_ACTIONS_STYLE = 'position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); width: 390px; text-align: center;';

    if (window.__lifeHudInvPopupsVersion === POPUP_VERSION && window.lifeHudInvPopups) {
        return;
    }
    window.__lifeHudInvPopupsVersion = POPUP_VERSION;

    function getPopupHost() {
        return document.body;
    }
    function setPopupActive(active) {
        if (typeof document === 'undefined' || !document.body) {
            return;
        }
        document.body.classList.toggle('lifehud-inv-popup-active', !!active);
    }

    function ensureRoot() {
        var host = getPopupHost();
        var root = document.getElementById('inventoryPopupRoot');
        if (root) {
            if (root.parentNode !== host) {
                host.appendChild(root);
            }
            return root;
        }
        root = document.createElement('div');
        root.id = 'inventoryPopupRoot';
        host.appendChild(root);
        return root;
    }

    function closePopup(notifyTakeClosed) {
        var root = document.getElementById('inventoryPopupRoot');
        if (root) {
            root.classList.remove('is-open');
            root.innerHTML = '';
        }
        window.__lifeHudInvPopupState = null;
        setPopupActive(false);
        if (notifyTakeClosed) {
            invPopupTrigger('client.lifehud.inventory.takePopupClosed');
        }
    }

    function resolveItemName(itemId, data) {
        var name = 'предмет';
        if (typeof window.getItem === 'function') {
            var info = window.getItem(itemId);
            if (info && info.Name) name = info.Name;
            if (info && info.functionType == 1 && itemId != -5 && itemId != -9 && itemId != -1 && data && String(data).split('_').length >= 2) {
                name += String(data).split('_')[2].toLowerCase() === 'true' ? ' (М)' : ' (Ж)';
            } else if (info && info.functionType == 2 && data) {
                name += ' (' + data + ')';
            } else if (itemId == -9 && data) {
                name += ' (x' + data + ')';
            } else if (itemId == 19 && data && String(data).split('_').length > 0) {
                name += ' (' + String(data).split('_')[0] + ')';
            }
        }
        return name;
    }

    function clampCount(value, min, max) {
        var n = Math.floor(Number(value) || min);
        if (n < min) n = min;
        if (n > max) n = max;
        return n;
    }

    function getSlotCount(slot) {
        return Math.max(1, Number(slot && slot.count) || 1);
    }

    function getSlotName(slot) {
        return (slot && slot.name) || 'предмет';
    }

    function showRoot(html) {
        var root = ensureRoot();
        root.innerHTML = html;
        root.classList.add('is-open');
        setPopupActive(true);
    }

    function bindTakeStyleQtyPopup(options) {
        var max = Math.max(1, Number(options.max) || 1);
        var initial = options.value != null ? clampCount(options.value, 1, max) : 1;
        var title = options.title || 'Количество';
        var confirmText = options.confirmText || 'Подтвердить';
        var hint = options.hint || 'Введите количество';
        var quickButtons = options.quickButtons === true;

        showRoot(
            '<div class="content-block center">' +
                '<div class="yk-block yk-content" style="' + POPUP_CARD_STYLE + '">' +
                    '<div class="yk-text w-6 s-18' + (quickButtons ? ' text-center' : '') + '">' + title + '</div>' +
                    '<div class="yk-text w-6 s-18" style="margin-top: 40px; color: #495779;">' + hint + '</div>' +
                    '<div class="d-flex center-align mt-5">' +
                        '<div class="yk-input-block" style="width: ' + (quickButtons ? '100%' : '255px') + '">' +
                            '<input id="invPopupQtyCount" class="yk-input" type="number" min="1" max="' + max + '" value="' + initial + '" placeholder="Количество">' +
                        '</div>' +
                        (quickButtons ? '' : '<button type="button" id="invPopupQtyMax" class="yk-btn s-18">MAX</button>') +
                    '</div>' +
                    (quickButtons ?
                        '<div class="text-center mt-10">' +
                            '<button type="button" id="invPopupQtyOne" class="yk-btn s-18" style="width: 120px;">1</button>' +
                            '<button type="button" id="invPopupQtyHalf" class="yk-btn s-18 ml-10" style="width: 120px;">50%</button>' +
                            '<button type="button" id="invPopupQtyMaxQuick" class="yk-btn s-18 ml-10" style="width: 120px;">' + max + '</button>' +
                        '</div>' : '') +
                '</div>' +
                '<div style="' + POPUP_ACTIONS_STYLE + '">' +
                    '<button type="button" id="invPopupQtyConfirm" class="yk-btn s-18 green" style="width: 180px;">' + confirmText + '</button>' +
                    '<button type="button" id="invPopupQtyCancel" class="yk-btn s-18 purple ml-10" style="width: 180px;">Отмена</button>' +
                '</div>' +
            '</div>'
        );

        var inputEl = document.getElementById('invPopupQtyCount');
        var maxBtn = document.getElementById('invPopupQtyMax');
        function setPopupQty(value) {
            if (!inputEl) return;
            inputEl.value = clampCount(value, 1, max);
            try { inputEl.focus(); inputEl.select(); } catch (e) {}
        }
        if (maxBtn) {
            maxBtn.onclick = function () {
                setPopupQty(max);
            };
        }
        var oneBtn = document.getElementById('invPopupQtyOne');
        var halfBtn = document.getElementById('invPopupQtyHalf');
        var maxQuickBtn = document.getElementById('invPopupQtyMaxQuick');
        if (oneBtn) oneBtn.onclick = function () { setPopupQty(1); };
        if (halfBtn) halfBtn.onclick = function () { setPopupQty(Math.floor((max + 1) / 2)); };
        if (maxQuickBtn) maxQuickBtn.onclick = function () { setPopupQty(max); };
        var cancelBtn = document.getElementById('invPopupQtyCancel');
        if (cancelBtn) {
            cancelBtn.onclick = function () {
                if (typeof options.onCancel === 'function') options.onCancel();
                closePopup();
            };
        }

        var confirmBtn = document.getElementById('invPopupQtyConfirm');
        if (confirmBtn) {
            confirmBtn.onclick = function () {
                var value = clampCount(inputEl && inputEl.value, 1, max);
                if (typeof options.onConfirm === 'function') {
                    options.onConfirm(value);
                }
                closePopup(false);
            };
        }
    }

    function bindQtyPopup(options) {
        bindTakeStyleQtyPopup(options);
    }

    window.lifeHudInvPopups = {
        close: closePopup,
        openSplit: function (slot, onConfirm) {
            if (!slot || slot.id === 'E') return;
            var count = getSlotCount(slot);
            if (count < 2) {
                if (typeof UI_notify_send === 'function') {
                    UI_notify_send('error', 'Нельзя разделить один предмет');
                }
                return;
            }
            bindQtyPopup({
                title: 'Вы хотите разделить предмет',
                hint: 'Введите количество ( 1 - ' + (count - 1) + ' )',
                max: count - 1,
                confirmText: 'Разделить',
                quickButtons: true,
                onConfirm: function (value) {
                    if (typeof onConfirm === 'function') onConfirm(slot, value);
                }
            });
        },
        openTransfer: function (slot, onConfirm) {
            if (!slot || slot.id === 'E') return;
            var count = getSlotCount(slot);
            if (count < 2) {
                if (typeof onConfirm === 'function') onConfirm(slot, 1);
                return;
            }
            bindQtyPopup({
                title: 'Количество',
                max: count,
                confirmText: 'Передать',
                onConfirm: function (value) {
                    if (typeof onConfirm === 'function') onConfirm(slot, value);
                }
            });
        },
        openMoveStack: function (slot, maxCount, onConfirm) {
            if (!slot || slot.id === 'E') return;
            var count = getSlotCount(slot);
            var max = Math.max(1, Math.min(count, Number(maxCount) || count));
            if (max < 2) {
                if (typeof onConfirm === 'function') onConfirm(slot, 1);
                return;
            }
            bindQtyPopup({
                title: 'Количество',
                max: max,
                confirmText: 'Подтвердить',
                onConfirm: function (value) {
                    if (typeof onConfirm === 'function') onConfirm(slot, value);
                }
            });
        },
        openQuantity: function (options) {
            if (!options || typeof options.onConfirm !== 'function') return;
            var max = Math.max(1, Number(options.max) || 1);
            bindTakeStyleQtyPopup({
                title: options.title || 'Количество',
                hint: options.hint || 'Введите количество',
                max: max,
                value: options.value,
                confirmText: options.confirmText || 'Подтвердить',
                onConfirm: options.onConfirm,
                onCancel: options.onCancel,
            });
        },
        openDrop: function (slot, onConfirm) {
            if (!slot || slot.id === 'E') return;
            var count = getSlotCount(slot);
            var name = getSlotName(slot);
            var canTrade = slot.trade !== false;

            bindTakeStyleQtyPopup({
                title: 'Выкинуть ' + name + ' (x' + count + ')',
                hint: canTrade ? 'Введите количество' : 'Этот предмет нельзя передавать, он не упадёт на землю!',
                max: count,
                value: count,
                confirmText: 'Выкинуть',
                onConfirm: function (value) {
                    if (typeof onConfirm === 'function') onConfirm(slot, value);
                },
            });
        },
        openTake: function (payload, onConfirm) {
            if (!payload) return;
            var count = Math.max(1, Number(payload.count) || 1);
            var name = resolveItemName(payload.itemId, payload.data);

            bindTakeStyleQtyPopup({
                title: 'Поднять ' + name,
                hint: 'Введите количество ( 1 - ' + count + ' )',
                max: count,
                value: 1,
                confirmText: 'Взять',
                notifyTakeClosedOnCancel: true,
                onConfirm: function (value) {
                    if (typeof onConfirm === 'function') onConfirm(value);
                },
                onCancel: function () {
                    invPopupTrigger('client.lifehud.inventory.takePopupClosed');
                },
            });
        }
    };
})();
