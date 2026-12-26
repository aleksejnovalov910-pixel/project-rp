(function () {
    'use strict';

    /* Apps without UI in phone-source-app.js → bridge to existing game handlers.
       vito/browser/stats open RP Browser; casino opens casino menu. */
    var BRIDGE_APPS = {
        arena: 1, compass: 1, camera: 1, postop: 1, contracts: 1, org: 1, cargo: 1,
        browser: 1, stats: 1, casino: 1
    };

    var SERVICE_NUMBERS = {
        'Полиция': '02',
        'Медики': '911',
        'Такси': '222',
        'Механики': '333',
        'Bandidos': 'bandidos',
        'Car Meet': 'carmeet',
        'Merryweather': 'merryweather'
    };

    var currentAppId = null;
    var phoneProfile = { name: 'Игрок', id: 0, level: 1, phone: '—' };
    var lotteryData = { jackpot: 0, secondsLeft: 0, price: 1500 };
    var pushToastTimer = null;

    /* ---- PhoneApps registry (apps/phone.js + apps/messages.js) ---- */
    window.PhoneApps = {
        _registry: {},
        _listeners: {},
        register: function (id, def) {
            this._registry[id] = def;
            this._listeners[id] = [];
        },
        open: function (id, arg) {
            if (currentAppId && currentAppId !== id) this.close(currentAppId);
            currentAppId = id;
            var def = this._registry[id];
            var screen = window.appScreenEl();
            if (screen) screen.innerHTML = '';
            openAppView();
            if (def && typeof def.open === 'function') {
                try { def.open(arg); } catch (e) { console.error('[phone] open', id, e); }
            }
        },
        close: function (id) {
            var def = this._registry[id];
            if (def && typeof def.close === 'function') {
                try { def.close(); } catch (e) {}
            }
            var listeners = this._listeners[id] || [];
            for (var i = 0; i < listeners.length; i++) {
                window.phoneListeners[listeners[i]] = null;
            }
            this._listeners[id] = [];
            currentAppId = null;
        },
        listen: function (id, eventName, fn) {
            window.addPhoneListener(eventName, fn);
            if (!this._listeners[id]) this._listeners[id] = [];
            this._listeners[id].push(eventName);
        }
    };

    window.phoneListeners = {};
    window.addPhoneListener = function (name, fn) {
        window.phoneListeners[name] = fn;
    };
    window.phoneListernEvent = function (payload) {
        if (!payload || typeof payload.event !== 'string') return;
        if (payload.event === 'phone.notify') {
            /* ponytail: user wants phone notifications in the in-game notify system,
               using static ID (UUID) or character name for translations. */
            var data = payload.args && payload.args[0];
            var text = '';
            var name = '';
            if (data && typeof data === 'object') {
                name = String(data.Name || data.name || '');
                text = String(data.Text || data.text || '');
            } else {
                text = String(data || '');
            }
            var notifyText = name ? (name + ': ' + text) : text;
            mpTrigger('notify', 1, 9, notifyText, 5000);
        }
        var fn = window.phoneListeners[payload.event];
        if (typeof fn === 'function') {
            try { fn.apply(null, payload.args); } catch (e) {}
        }
    };

    /* ---- DOM helpers ---- */
    window.appViewEl = function () {
        return document.getElementById('appView') || document.getElementById('phoneAppView');
    };
    window.appScreenEl = function () {
        return document.getElementById('appScreen') || document.getElementById('phoneAppScreen');
    };
    window.clearScreenEl = function () {
        var s = window.appScreenEl();
        if (s) s.innerHTML = '';
    };

    function openAppView() {
        var v = window.appViewEl();
        if (!v) return;
        v.style.cssText = 'opacity:1;transform:scale(1);pointer-events:auto';
        v.classList.add('open');
    }
    window.openAppViewEl = openAppView;

    function closeAppView() {
        if (typeof window.closeApp === 'function') {
            window.closeApp();
        } else {
            var v = window.appViewEl();
            if (v) {
                v.classList.remove('open');
                v.style.cssText = 'opacity:0;transform:scale(.92);pointer-events:none';
            }
            setTimeout(function () { window.clearScreenEl(); }, 250);
        }
        if (currentAppId) {
            window.PhoneApps.close(currentAppId);
            currentAppId = null;
        }
    }

    /* ---- mp / rpc ---- */
    function mpTrigger() {
        var args = Array.prototype.slice.call(arguments);
        try {
            if (window.mp && typeof window.mp.trigger === 'function') {
                window.mp.trigger.apply(window.mp, args);
                return true;
            }
        } catch (e) {}
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger.apply(mp, args);
                return true;
            }
        } catch (e2) {}
        return false;
    }
    window.mpTrigger = mpTrigger;

    function bridgeToClient(action, arg1, arg2) {
        var payload = [action, arg1, arg2].filter(function (v) { return v !== undefined; });
        try {
            if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
                rpc.callClient('lifehud.phone.cef', payload);
            }
        } catch (e) {}
        mpTrigger('client.lifehud.phone.cef', action, arg1, arg2);
        mpTrigger('phoneCefBridge', action, arg1, arg2);
        mpTrigger('lifehudPhoneBridge', action, arg1, arg2);
    }

    function triggerClient(event) {
        var args = Array.prototype.slice.call(arguments);
        if (event === 'client.lifehud.phone.action') {
            bridgeToClient('action', args[1], args[2]);
            return;
        }
        if (event === 'client.lifehud.phone.casino') {
            bridgeToClient('casino', args[1]);
            return;
        }
        if (event === 'client.phone.close') {
            bridgeToClient('close');
            return;
        }
        mpTrigger.apply(null, args);
    }
    window.triggerClient = triggerClient;

    window.rpcCall = function (name) {
        var args = Array.prototype.slice.call(arguments, 1);
        try {
            if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
                var result = rpc.callClient(name, args);
                if (typeof result === 'string') {
                    try { return JSON.parse(result); } catch (_) { return result; }
                }
                return result;
            }
        } catch (e) {}
        return null;
    };
    window.rpcCallAsync = function (name, cb) {
        try {
            if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
                var r = rpc.callClient(name);
                if (r && typeof r.then === 'function') {
                    r.then(function (v) { if (cb) cb(v); });
                    return;
                }
                if (cb) cb(r);
            }
        } catch (e) { if (cb) cb(null); }
    };

    /* ---- openApp hook: only bridge apps WITHOUT UI in phone-source-app.js ---- */
    window.lifeHudPhoneTryOpenApp = function (app) {
        if (!app || !app.id) return false;

        /* phone/messages: phone-source-app.js renders its own UI */
        if (app.id === 'phone' || app.id === 'messages') {
            return false;
        }

        /* vito: pass VPN flag so RP browser opens after phone suspend */
        if (app.id === 'vito') {
            var dark = false;
            try {
                dark = typeof window.__isCyberVPNActive === 'function' && window.__isCyberVPNActive();
            } catch (e) {}
            triggerClient('client.lifehud.phone.action', app.id, dark ? 1 : 0);
            return true;
        }

        /* Apps without UI → bridge to game */
        if (BRIDGE_APPS[app.id]) {
            triggerClient('client.lifehud.phone.action', app.id);
            return true;
        }

        /* Everything else: let phone-source-app.js render its own UI */
        return false;
    };

    /* ---- Push toast ---- */
    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function showPushToast(data) {
        /* Left phone toast removed — route to in-game notify only */
        if (!data) return;
        var text = String(data.Text || data.Name || '').trim();
        if (!text) return;
        try {
            if (typeof window.mpTrigger === 'function') window.mpTrigger('notify', 4, 9, text, 3000);
            else if (typeof mp !== 'undefined' && mp.trigger) mp.trigger('notify', 4, 9, text, 3000);
        } catch (e) {}
    }

    /* ---- Shell API ---- */
    window.lifeHudPhoneShow = function () {
        var shell = document.getElementById('phoneStandaloneShell');
        if (shell) {
            shell.classList.add('open');
            shell.style.opacity = '1';
            shell.style.visibility = 'visible';
            shell.style.pointerEvents = 'auto';
        }
        try { window.smartphoneAppVue.isOpen = true; } catch (e) {}
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('client.lifehud.phone.browser.ready');
            }
        } catch (e) {}
        /* Don't closeAppView on open — that fights with re-open while an app is up */
    };
    window.lifeHudPhoneHide = function () {
        var shell = document.getElementById('phoneStandaloneShell');
        if (shell) {
            shell.classList.remove('open');
            shell.style.opacity = '0';
            shell.style.visibility = 'hidden';
        }
        try { window.smartphoneAppVue.isOpen = false; } catch (e) {}
        closeAppView();
        ['modalVito', 'modalSafari', 'modalCasino', 'modalMafia'].forEach(function (id) {
            var m = document.getElementById(id);
            if (m) m.classList.add('hidden');
        });
        var phone = document.getElementById('phoneContainer');
        if (phone) phone.style.display = '';
    };
    window.lifeHudPhoneInit = function () {
        try {
            document.documentElement.style.background = 'transparent';
            document.body.style.background = 'transparent';
        } catch (e) {}
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('client.lifehud.phone.browser.ready');
            }
        } catch (e) {}
        wireGameHooks();
    };
    window.lifeHudPhoneSetProfile = function (data) {
        if (!data || typeof data !== 'object') return;
        for (var k in data) phoneProfile[k] = data[k];
        /* Update phone-source-app.js profile UI if present */
        try {
            var name = String(data.name || '');
            var level = Number(data.level) || 0;
            var phone = String(data.phone || '');
            if (name) {
                var el = document.getElementById('phoneProfileName');
                if (el) el.textContent = name;
                var av = document.getElementById('phoneProfileAvatar');
                if (av) av.textContent = name.charAt(0).toUpperCase();
            }
            if (level) {
                var el2 = document.getElementById('phoneProfileLevel');
                if (el2) el2.textContent = 'Lvl ' + level;
            }
            if (phone) {
                var el3 = document.getElementById('phoneProfilePhone');
                if (el3) el3.textContent = phone;
            }
        } catch (e) {}
    };
    window.lifeHudPhoneSetBankBalance = function (balance) {
        var bal = Number(balance) || 0;
        /* phone-source-app.js declares `let bankBalance` — expose via global so we can update it */
        try { window.bankBalance = bal; } catch (e) {}
        try {
            var el = document.getElementById('bankBalanceText');
            if (el) el.textContent = bal.toLocaleString('ru-RU') + ' $';
        } catch (e) {}
    };
    window.lifeHudPhoneSetLottery = function (data) {
        if (!data || typeof data !== 'object') return;
        for (var k in data) lotteryData[k] = data[k];
    };
    window.lifeHudPhoneCloseApp = closeAppView;

    window.lifeHudSmartphoneOpen = function (hour, min) {
        try {
            var clockEl = document.getElementById('clock') || document.getElementById('phoneClock');
            if (clockEl && hour != null && min != null) {
                clockEl.textContent =
                    String(Number(hour) || 0).padStart(2, '0') + ':' +
                    String(Number(min) || 0).padStart(2, '0');
            }
        } catch (e) {}
        window.lifeHudPhoneShow();
    };
    window.lifeHudSmartphoneClose = function () { window.lifeHudPhoneHide(); };
    /* Aliases used by rpBrowser suspend/restore */
    window.lifeHudSmartphoneHide = window.lifeHudPhoneHide;
    window.lifeHudSmartphoneShow = window.lifeHudPhoneShow;

    window.smartphoneAppVue = window.smartphoneAppVue || {
        isOpen: false,
        open: function () { window.lifeHudPhoneShow(); },
        close: function () { window.lifeHudPhoneHide(); },
        openApp: function (appVar, arg) {
            if (appVar === 'phoneApp' || appVar === 'phone') {
                window.lifeHudPhoneTryOpenApp({ id: 'phone' });
            } else if (appVar === 'phoneAppMessanger' || appVar === 'messages') {
                window.lifeHudPhoneTryOpenApp({ id: 'messages' });
            }
        }
    };

    /* ---- Bind functionality inside user UI to game handlers ---- */
    function wireGameHooks() {
        /* Calls: callContact / makeCall → client.phone.call */
        var origCall = window.callContact;
        window.callContact = function (name) {
            var num = SERVICE_NUMBERS[name] || name;
            mpTrigger('client.phone.call', String(num));
            if (typeof origCall === 'function') {
                try { origCall(name); } catch (e) {}
            }
        };

        var origMake = window.makeCall;
        window.makeCall = function () {
            var dial = document.getElementById('dialDisplay');
            var num = dial ? String(dial.textContent || '').trim() : '';
            if (!num) {
                if (typeof window.showToast === 'function') window.showToast('Введите номер');
                return;
            }
            mpTrigger('client.phone.call', num);
            if (typeof origMake === 'function') {
                try { origMake(); } catch (e) {}
            }
        };

        /* Casino modal options → client.lifehud.phone.casino */
        document.querySelectorAll('[data-casino]').forEach(function (el) {
            el.addEventListener('click', function () {
                triggerClient('client.lifehud.phone.casino', el.getAttribute('data-casino'));
            });
        });

        /* Safari cards → client.lifehud.phone.action */
        document.querySelectorAll('[data-safari]').forEach(function (el) {
            el.addEventListener('click', function () {
                triggerClient('client.lifehud.phone.action', el.getAttribute('data-safari'));
            });
        });

        /* Lottery buy → existing handler */
        var origLottery = window.buyLotteryTicket;
        window.buyLotteryTicket = function () {
            triggerClient('client.lifehud.phone.action', 'lottery-buy');
            if (typeof origLottery === 'function') {
                try { origLottery(); } catch (e) {}
            }
        };
    }

    /* Bank transfer is handled on client (phoneBridge) via mp.trigger */

    /* ---- Text-field focus → block binds; CEF keyboard only while typing ---- */
    function isTextField(el) {
        if (!el || el === document || el === document.body) return false;
        var tag = (el.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (el.isContentEditable) return true;
        return false;
    }
    function setPhoneInputFocus(on) {
        var flag = on ? 1 : 0;
        /* Same bridge as bank/close — mp.trigger alone often never reaches client */
        try { bridgeToClient('inputFocus', flag); } catch (e) {}
        try {
            mpTrigger('client.phone.inputFocus', !!on);
            mpTrigger('client.cef.setFocus', !!on);
        } catch (e2) {}
    }
    document.addEventListener('mousedown', function (e) {
        if (isTextField(e.target)) setPhoneInputFocus(true);
    }, true);
    document.addEventListener('focusin', function (e) {
        if (isTextField(e.target)) setPhoneInputFocus(true);
    }, true);
    document.addEventListener('focusout', function (e) {
        setTimeout(function () {
            if (!isTextField(document.activeElement)) setPhoneInputFocus(false);
        }, 0);
    }, true);

    /* ---- Close: ESC / Backspace / ArrowUp (toggle key) ---- */
    document.addEventListener('keydown', function (e) {
        var key = e.keyCode;
        if (key !== 27 && key !== 8 && key !== 38) return;

        /* Don't close phone / steal Backspace while typing */
        if (key === 8) {
            if (isTextField(e.target) || isTextField(document.activeElement)) {
                e.stopPropagation();
                return;
            }
        }

        var v = window.appViewEl();
        var appOpen = v && v.classList.contains('open');

        var anyModal = ['modalVito', 'modalSafari', 'modalCasino', 'modalMafia'].some(function (id) {
            var m = document.getElementById(id);
            return m && !m.classList.contains('hidden');
        });

        if (anyModal) {
            ['modalVito', 'modalSafari', 'modalCasino', 'modalMafia'].forEach(function (id) {
                var m = document.getElementById(id);
                if (m) m.classList.add('hidden');
            });
            var phone = document.getElementById('phoneContainer');
            if (phone) phone.style.display = '';
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }

        if (appOpen && key !== 38) {
            closeAppView();
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }

        triggerClient('client.phone.close');
        e.preventDefault();
        e.stopImmediatePropagation();
    }, true);
})();
