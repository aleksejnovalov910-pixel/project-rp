(function () {
    'use strict';

    /* ================================================================
       CALLS MODULE — inline HTML phone app
       Handles: dialpad, contacts list, recent calls, active call screen
       Uses existing client handlers via rpc.phone.* / client.phone.* bridge.
       ================================================================ */

    var callsState = {
        view: 'dial',     // dial | contacts | recent | callView
        dialNumber: '',
        incomingData: null,
        isInCall: false,
        isMute: false,
    };

    /* ================================================================
       REGISTRY
       ================================================================ */
    window.PhoneApps.register('phone', {
        open: function () {
            var screen = window.appScreenEl(); if (!screen) return;
            renderCallsShell(screen);
            refreshCallsView();
        },
        close: function () {
            clearTimers();
        }
    });
    window.PhoneApps.register('messages', {
        open: function () { window.appOpen('messages'); },
        close: function () {}
    });

    /* ================================================================
       RENDER SHELL (tabs + content area)
       ================================================================ */
    function renderCallsShell(screen) {
        screen.innerHTML =
            '<div class="phone-shell">' +
                '<div class="calls-tabs">' +
                    '<div class="calls-tab active" data-tab="recent">Недавние</div>' +
                    '<div class="calls-tab" data-tab="contacts">Контакты</div>' +
                    '<div class="calls-tab" data-tab="dial">Набор</div>' +
                '</div>' +
                '<div class="calls-content" id="callsContent"></div>' +
            '</div>';
        openCallsAppView();
        bindCallsTabs();
        bindInputFocus(screen);
    }

    function renderCallsContent(innerHtml) {
        var el = document.getElementById('callsContent');
        if (el) el.innerHTML = innerHtml;
    }

    function openCallsAppView() {
        var v = window.appViewEl(); if (!v) return;
        v.classList.add('open');
    }

    /* ================================================================
       TAB NAVIGATION
       ================================================================ */
    function bindCallsTabs() {
        var screen = window.appScreenEl();
        if (!screen) return;
        screen.querySelectorAll('.calls-tab').forEach(function (tab) {
            tab.addEventListener('click', function () {
                var tabName = tab.dataset.tab;
                screen.querySelectorAll('.calls-tab').forEach(function (t) { t.classList.remove('active'); });
                tab.classList.add('active');
                callsState.view = tabName;
                refreshCallsView();
            });
        });
    }

    function refreshCallsView() {
        switch (callsState.view) {
            case 'dial':    renderDial();    break;
            case 'contacts': renderContacts(); break;
            case 'recent':  renderRecent();  break;
            case 'callView': renderCallView(); break;
        }
    }

    /* ================================================================
       DIALPAD
       ================================================================ */
    function renderDial() {
        var n = callsState.dialNumber;
        renderCallsContent(
            '<div class="dial-number">' + (n || '—') + '</div>' +
            '<div class="dial-grid" id="dialGrid">' +
                '<button class="dial-btn dial-call" data-dial="call">📞</button>' +
                '<button class="dial-btn" data-dial="1">1</button>' +
                '<button class="dial-btn" data-dial="2">2<span class="dial-sub">АБВ</span></button>' +
                '<button class="dial-btn" data-dial="3">3<span class="dial-sub">ГДЁ</span></button>' +
                '<button class="dial-btn" data-dial="4">4<span class="dial-sub">ЕЖЗ</span></button>' +
                '<button class="dial-btn" data-dial="5">5<span class="dial-sub">ИЙКЛ</span></button>' +
                '<button class="dial-btn" data-dial="6">6<span class="dial-sub">МНО</span></button>' +
                '<button class="dial-btn" data-dial="7">7<span class="dial-sub">ПРС</span></button>' +
                '<button class="dial-btn" data-dial="8">8<span class="dial-sub">ТУФ</span></button>' +
                '<button class="dial-btn" data-dial="9">9<span class="dial-sub">ХЦЧ</span></button>' +
                '<button class="dial-btn" data-dial="*">✱</button>' +
                '<button class="dial-btn" data-dial="0">0</button>' +
                '<button class="dial-btn" data-dial="#">#</button>' +
            '</div>' +
            '<button class="dial-call-btn" id="dialCallBtn">📲 Позвонить</button>' +
            '<button class="dial-del" id="dialDel">⌫</button>'
        );
        bindDialPad();
    }

    function bindDialPad() {
        var screen = window.appScreenEl(); if (!screen) return;
        screen.querySelectorAll('[data-dial]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var v = btn.dataset.dial;
                if (v === 'call') { /* handled separately */ return; }
                callsState.dialNumber = (callsState.dialNumber + v).substring(0, 15);
                refreshCallsView();
            });
        });
        var callBtn = document.getElementById('dialCallBtn');
        if (callBtn) {
            callBtn.addEventListener('click', function () {
                var num = callsState.dialNumber.trim();
                if (num.length > 0) doCall(num);
            });
        }
        var delBtn = document.getElementById('dialDel');
        if (delBtn) {
            delBtn.addEventListener('click', function () {
                callsState.dialNumber = callsState.dialNumber.slice(0, -1);
                refreshCallsView();
            });
        }
    }

    function doCall(number) {
        if (!number) return;
        window.mpTrigger('client.phone.call', number);
        callsState.dialNumber = '';
        callsState.isInCall = true;
        callsState.view = 'callView';
        refreshCallsView();
    }

    /* ================================================================
       CONTACTS
       ================================================================ */
    var contactsCache = null;

    function renderContacts() {
        renderCallsContent('<div class="calls-loader">Загрузка...</div>');
        window.rpcCall('rpc.phone.getContacts').then ? null : null;
        // Async fallback
        var raw = window.rpcCall('rpc.phone.getContacts');
        if (raw) {
            try { contactsCache = JSON.parse(raw); } catch (e) { contactsCache = []; }
            renderContactsList(contactsCache);
        } else {
            // Not loaded yet — try RPC
            window.rpcCallAsync('rpc.phone.getContacts', renderContactsList.bind(null, null));
            setTimeout(function () {
                var r = window.rpcCall('rpc.phone.getContacts');
                try { renderContactsList(JSON.parse(r || '[]')); } catch (e) { renderContactsList([]); }
            }, 200);
        }
    }

    function renderContactsList(data) {
        try { data = JSON.parse(data); } catch (e) {}
        if (!Array.isArray(data)) data = [];
        contactsCache = data;
        var html = '<div class="contacts-list" id="contactsList">';
        data.forEach(function (group) {
            html += '<div class="contact-group"><div class="contact-group-letter">' + (group.Name || '') + '</div>';
            (group.List || []).forEach(function (c) {
                html += '<div class="contact-row" data-num="' + (c.Number || '') + '">' +
                    '<div class="contact-avatar">' + (c.Avatar ? '<img src="' + c.Avatar + '" class="contact-avatar-img">' : '<div class="contact-avatar-letter">' + ((c.Name || '?').charAt(0).toUpperCase() + '</div>') +
                    '<div class="contact-name">' + (c.Name || '') + '</div>' +
                    '<div class="contact-number">' + (c.Number || '') + '</div></div>';
            });
            html += '</div>';
        });
        html += '</div>';
        renderCallsContent(html);
        bindContactsList();
    }

    function bindContactsList() {
        var screen = window.appScreenEl(); if (!screen) return;
        screen.querySelectorAll('.contact-row').forEach(function (row) {
            row.addEventListener('click', function () {
                var num = parseInt(row.dataset.num, 10);
                doCall(String(num));
            });
        });
    }

    /* ================================================================
       RECENT CALLS
       ================================================================ */
    var recentsCache = null;

    function renderRecent() {
        renderCallsContent('<div class="calls-loader">Загрузка...</div>');
        var raw = window.rpcCall('rpc.phone.getRecents');
        try { recentsCache = JSON.parse(raw || '[]'); } catch (e) { recentsCache = []; }
        var html = '<div class="recent-list" id="recentList">';
        if (!recentsCache.length) {
            html += '<div class="recent-empty">Нет недавних звонков</div>';
        } else {
            recentsCache.forEach(function (r) {
                var cls = 'recent-row' + (r.Type === 1 ? ' recent-missed' : '');
                html += '<div class="' + cls + '" data-num="' + (r.Number || '') + '">' +
                    '<div class="recent-icon">' + (r.Type === 1 ? '📵' : r.Type === 2 ? '📲' : '📞') + '</div>' +
                    '<div class="recent-name">' + (r.Name || r.Number || '—') + '</div>' +
                    '<div class="recent-time">' + (r.Time || '') + '</div></div>';
            });
        }
        html += '</div>';
        html += '<div class="recent-clear"><button id="recentClear">Очистить</button></div>';
        renderCallsContent(html);
        bindRecentList();
    }

    function bindRecentList() {
        var screen = window.appScreenEl(); if (!screen) return;
        screen.querySelectorAll('.recent-row').forEach(function (row) {
            row.addEventListener('click', function () {
                var num = row.dataset.num;
                doCall(num);
            });
        });
        var clearBtn = document.getElementById('recentClear');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                window.mpTrigger('client.phone.recentsClear');
                renderRecent();
            });
        }
    }

    /* ================================================================
       CALL VIEW (active / incoming / dial outgoing)
       ================================================================ */
    function renderCallView() {
        var d = callsState;
        var incoming = d.incomingData;
        var isIncoming = incoming && !d.isInCall;
        var number = incoming ? incoming.Number : d.dialNumber || '—';
        var name = incoming && incoming.Name ? incoming.Name : number;
        var avatar = incoming && incoming.Avatar ? incoming.Avatar : null;
        var init = name ? name.charAt(0).toUpperCase() : '?';
        renderCallsContent(
            '<div class="callview">' +
                '<div class="call-avatar">' + (avatar ? '<img src="' + avatar + '">' : '<div class="call-avatar-letter">' + init + '</div>') + '</div>' +
                '<div class="call-name">' + name + '</div>' +
                '<div class="call-status">' + (isIncoming ? 'Входящий звонок...' : d.isInCall ? 'Идёт звонок...' : 'Вызов...') + '</div>' +
                (isIncoming ?
                    '<div class="call-actions">' +
                        '<button class="call-btn call-decline" id="callDecline">Отклонить</button>' +
                        '<button class="call-btn call-accept" id="callAccept">Принять</button></div>' :
                    '<div class="call-actions">' +
                        '<button class="call-btn call-mute' + (d.isMute ? ' active' : '') + '" id="callMute">🔇' + '</button>' +
                        '<button class="call-btn call-end" id="callEnd">📴 Завершить</button>' +
                    '</div>'
                ) +
            '</div>'
        );
        bindCallView();
    }

    function bindCallView() {
        var screen = window.appScreenEl(); if (!screen) return;
        var decline = document.getElementById('callDecline');
        if (decline) decline.addEventListener('click', doHangup);
        var accept = document.getElementById('callAccept');
        if (accept) accept.addEventListener('click', doAccept);
        var mute = document.getElementById('callMute');
        if (mute) mute.addEventListener('click', toggleMute);
        var end = document.getElementById('callEnd');
        if (end) end.addEventListener('click', doHangup);
    }

    function doCall(number) {
        callsState.dialNumber = number;
        callsState.isInCall = true;
        callsState.view = 'callView';
        window.mpTrigger('client.phone.call', number);
        refreshCallsView();
    }

    function doAccept() {
        window.mpTrigger('client.phone.take');
        callsState.isInCall = true;
        refreshCallsView();
    }

    function doHangup() {
        window.mpTrigger('client.phone.put');
        window.mpTrigger('client.phone.mute', false);
        callsState = { view: 'dial', dialNumber: '', incomingData: null, isInCall: false, isMute: false };
        refreshCallsView();
    }

    function toggleMute() {
        callsState.isMute = !callsState.isMute;
        window.mpTrigger('client.phone.mute', callsState.isMute);
        refreshCallsView();
    }

    /* ================================================================
       PUSH EVENT LISTENERS
       ================================================================ */
    function setupCallsListeners() {
        window.PhoneApps.listen('phone', 'bell', function (number) {
            var raw = window.rpcCall('rpc.phone.getComingPhone');
            var data = null;
            try { data = JSON.parse(raw); } catch (e) {}
            callsState.incomingData = data || { Number: number };
            callsState.view = 'callView';
            refreshCallsView();
        });

        window.PhoneApps.listen('phone', 'isPhoneCall', function () {
            // server-side poll — ignored here
        });

        window.PhoneApps.listen('phone', 'callAccept', function () {
            callsState.isInCall = true;
            if (callsState.view !== 'callView') refreshCallsView();
        });

        window.PhoneApps.listen('phone', 'downPhone', function () {
            callsState = { view: 'dial', dialNumber: '', incomingData: null, isInCall: false, isMute: false };
            if (callsState.view !== 'dial') refreshCallsView();
        });

        window.PhoneApps.listen('phone', 'phone.call.onMessage', function (number) {
            // system contact tapped — open messages app
            window.PhoneApps.open('messages');
        });

        window.PhoneApps.listen('phone', 'phone.notify', function (data) {
            // notification bubble, handled by notification app
        });
    }
    setupCallsListeners();

    /* ================================================================
       TIMERS
       ================================================================ */
    var callsTimers = [];

    function clearTimers() {
        callsTimers.forEach(clearInterval);
        callsTimers = [];
    }

    /* ================================================================
       INPUT FOCUS
       ================================================================ */
    function bindInputFocus(container) {
        if (!container) return;
        container.querySelectorAll('input').forEach(function (input) {
            input.addEventListener('focus', function () { window.setInputFocus(true); });
            input.addEventListener('blur', function () { window.setInputFocus(false); });
        });
    }

})();
