(function () {
    window.__lifeHudProductionChat = true;

    const chatRemoteEvents = new Set([
        'server_faction_radio',
        'server_faction_radio_nrp',
        'server_faction_dep',
        'server_chat_scream',
        'server_chat_whisper',
        'server_chat_nonrp',
        'server_chat_rp_me',
        'server_chat_rp_do',
        'server_chat_rp_try',
        'server_chat_rp_todo',
        'server_playerFamily_chat',
        'server_playerFamily_chatb',
        'server_faction_megafon',
        'server_chat_roll',
    ]);

    const remoteMap = {
        server_faction_news_sendNews: (args) => mp.trigger('lifehud.serverRemote', 'server_faction_news_sendNews', args[0]),
        server_player_mainMenuOpen: (args) => mp.trigger('lifehud.serverRemote', 'server_player_mainMenuOpen', args[0], args[1]),
        server_mp_exit: () => mp.trigger('lifehud.serverRemote', 'server_mp_exit'),
    };

    function getLifeHudChatRoot() {
        return document.querySelector('#lifehudCoreHost #chat') || document.getElementById('chat');
    }

    function configureLifeHudChatUi() {
        if (typeof chat === 'undefined') return;
        chat.active = true;
        if (typeof chatAPI !== 'undefined' && typeof chatAPI.show === 'function') {
            chatAPI.show(true);
        }
        const root = getLifeHudChatRoot();
        if (root && window.jQuery) {
            window.jQuery(root).stop(true, true).css('opacity', 1);
        }
    }

    function triggerLifeHudServerRemote(event, args) {
        if (typeof mp === 'undefined' || typeof mp.trigger !== 'function') return;
        if (event === 'server_chat_roll') {
            mp.trigger('lifehud.serverRemote', event, Number(args[0]) || 0, Number(args[1]) || 100);
            return;
        }
        mp.trigger('lifehud.serverRemote', event, args[0]);
    }

    function patchServerApi() {
        if (!window.serverAPI) window.serverAPI = {};
        const originalTrigger = window.serverAPI.triggerRemote;
        const originalGetAsync = window.serverAPI.getAsync;

        window.serverAPI.triggerRemote = function (event, ...args) {
            if (chatRemoteEvents.has(event)) {
                triggerLifeHudServerRemote(event, args);
                return;
            }
            const remoteHandler = remoteMap[event];
            if (remoteHandler && typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                remoteHandler(args);
                return;
            }
            if (typeof originalTrigger === 'function') return originalTrigger.call(this, event, ...args);
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('lifehud.serverRemote', event, ...args);
            }
        };

        window.serverAPI.send = function (event, args) {
            const payload = Array.isArray(args) ? args : [args];
            const remoteHandler = remoteMap[event];
            if (remoteHandler && typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                remoteHandler(payload);
                return;
            }
            if (typeof window.serverAPI.triggerRemote === 'function') {
                window.serverAPI.triggerRemote(event, ...payload);
            }
        };

        window.serverAPI.getAsync = async function (event, args) {
            if (event === 'server_faction_news_sendNews') {
                if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                    mp.trigger('lifehud.serverRemote', event, args);
                    return 'ok';
                }
            }
            if (typeof originalGetAsync === 'function') return originalGetAsync.call(this, event, args);
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('lifehud.serverRemote', event, args);
            }
            return 'ok';
        };
    }

    window.lifeHudChatClear = function () {};

    const nativeLifeHudChatPush = window.lifeHudChatPush;

    window.lifeHudChatPush = function (message) {
        if (typeof nativeLifeHudChatPush === 'function') {
            nativeLifeHudChatPush(message);
            return;
        }
        if (typeof chatAPI !== 'undefined' && typeof chatAPI.push === 'function') {
            chatAPI.push(String(message || ''));
        }
    };

    window.lifeHudStripDemoChatBoot = function () {
        configureLifeHudChatUi();
        const root = getLifeHudChatRoot();
        const list = root ? root.querySelector('ul#chat_messages') : null;
        if (!list || !window.jQuery) return;
        const demoNeedles = ['GTA 5 ROLEPLAY', 'Добро пожаловать на GTA'];
        window.jQuery(list).find('li').each(function () {
            const text = window.jQuery(this).text() || '';
            if (demoNeedles.some((needle) => text.indexOf(needle) >= 0)) {
                window.jQuery(this).remove();
            }
        });
        if (typeof chat !== 'undefined') {
            chat.size = list.querySelectorAll('li').length;
        }
    };

    function boot() {
        window.__lifeHudProductionChat = true;
        patchServerApi();
        if (typeof window.installLifeHudChatServerApi === 'function') {
            window.installLifeHudChatServerApi();
        }
        configureLifeHudChatUi();
        setTimeout(function () {
            if (typeof window.installLifeHudChatServerApi === 'function') {
                window.installLifeHudChatServerApi();
            }
            configureLifeHudChatUi();
        }, 0);
        setTimeout(function () {
            if (typeof window.installLifeHudChatServerApi === 'function') {
                window.installLifeHudChatServerApi();
            }
            configureLifeHudChatUi();
        }, 250);
    }

    if (typeof $ !== 'undefined') {
        $(function () {
            boot();
        });
    } else {
        boot();
    }
})();
