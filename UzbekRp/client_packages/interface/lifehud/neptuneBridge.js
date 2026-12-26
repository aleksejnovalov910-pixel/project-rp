import rpc from 'rage-rpc';

import { executeClient, invokeMethod } from 'api/rage';

import { getEmbeddedMenusEl } from './menuHost';

let neptuneBridgeReady = false;

const LIFEHUD_CHAT_REMOTE_EVENTS = new Set([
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

function lifeHudTriggerRemote(event, ...args) {
    if (LIFEHUD_CHAT_REMOTE_EVENTS.has(event)) {
        executeClient('lifehud.serverRemote', event, ...args);
        return;
    }
    if (event === 'server_faction_news_sendNews') {
        executeClient('lifehud.serverRemote', event, args[0]);
        return;
    }
    if (event === 'server_player_mainMenuOpen' || event === 'server_mp_exit') {
        executeClient('lifehud.serverRemote', event, ...args);
        return;
    }
    executeClient('lifehud.serverRemote', event, ...args);
}

export function installLifeHudChatServerApi() {
    if (!window.serverAPI) window.serverAPI = {};
    window.serverAPI.triggerRemote = lifeHudTriggerRemote;
    window.serverAPI.send = function (event, args) {
        const payload = Array.isArray(args) ? args : [args];
        lifeHudTriggerRemote(event, ...payload);
    };
}

window.installLifeHudChatServerApi = installLifeHudChatServerApi;

function callLifeHudServerBridge(event, args) {
    return rpc.callClient('lifehud.serverBridge', [event, args]);
}

function callArenaServer(event, args) {
    if (typeof window.__lifeHudArenaGetAsync === 'function') {
        return window.__lifeHudArenaGetAsync(event, args);
    }

    const payload = Array.isArray(args) ? args : (args == null ? [] : [args]);
    const rpcPromise = rpc.callClient('lifehud.arena.server', [String(event || ''), payload]);
    return Promise.race([
        rpcPromise,
        new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Таймаут запроса')), 8000);
        }),
    ]);
}

function isArenaServerEvent(event) {
    return String(event || '').indexOf('server_mazeBankArena') === 0;
}

export function initNeptuneLifeHudBridge() {
    if (neptuneBridgeReady) return;

    neptuneBridgeReady = true;

    window.serverAPI = window.serverAPI || {};
    window.serverAPI.getAsync = function getAsync(event, args) {
        if (isArenaServerEvent(event)) {
            return callArenaServer(event, args);
        }
        return callLifeHudServerBridge(event, args);
    };
    if (typeof window.serverAPI.triggerRemote !== 'function') {
        window.serverAPI.triggerRemote = lifeHudTriggerRemote;
    }
    if (typeof window.serverAPI.send !== 'function') {
        window.serverAPI.send = function (event, args) {
            const payload = Array.isArray(args) ? args : [args];
            lifeHudTriggerRemote(event, ...payload);
        };
    }
    if (typeof window.serverAPI.notifyError !== 'function') {
        window.serverAPI.notifyError = function notifyError(text) {
            if (typeof window.UI_notify_send === 'function') {
                window.UI_notify_send('error', String(text || ''));
            }
        };
    }
    if (typeof window.serverAPI.notifySuccess !== 'function') {
        window.serverAPI.notifySuccess = function notifySuccess(text) {
            if (typeof window.UI_notify_send === 'function') {
                window.UI_notify_send('success', String(text || ''));
            }
        };
    }
    if (typeof window.serverAPI.currencyFormatSpace !== 'function') {
        window.serverAPI.currencyFormatSpace = function currencyFormatSpace(value) {
            const num = Number(value) || 0;
            return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        };
    }
    if (typeof window.serverAPI.errorNotify !== 'function') {
        window.serverAPI.errorNotify = function errorNotify(text) {
            this.notifyError(text);
        };
    }

    installLifeHudChatServerApi();

    if (typeof window.__lifeHudArenaInstallServerApi === 'function') {
        window.__lifeHudArenaInstallServerApi();
    }

    if (typeof window.rpc === 'undefined') {
        window.rpc = rpc;
    }
    if (typeof window.rpc.triggerClient !== 'function') {
        window.rpc.triggerClient = (...args) => executeClient(...args);
    }

    const nativeCallServer = rpc.callServer && rpc.callServer.bind(rpc);

    rpc.callServer = async function (event, ...args) {
        if (isArenaServerEvent(event)) {
            const payload = args.length === 1 ? args[0] : args;
            return callArenaServer(event, payload);
        }
        if (String(event).indexOf('server_faction_') === 0 || String(event).indexOf('server_') === 0) {
            try {
                const payload = args.length === 1 ? args[0] : args;
                return await callLifeHudServerBridge(event, payload);
            } catch (e) {
                executeClient('lifehud.serverRemote', event, ...(args.length === 1 && Array.isArray(args[0]) ? args[0] : args));
                return 'ok';
            }
        }

        if (nativeCallServer) return nativeCallServer(event, ...args);

        executeClient('lifehud.serverRemote', event, ...args);
        return 'ok';
    };

    window.lifeHudCloseEmbeddedMenus = function () {
        const mapRef = typeof menuManagerMap !== 'undefined'
            ? menuManagerMap
            : (typeof window.menuManagerMap !== 'undefined' ? window.menuManagerMap : null);

        if (mapRef) {
            ['faction', 'organization', 'bank', 'pedTalk'].forEach((menuName) => {
                const entry = mapRef.get(menuName);
                if (entry && entry.vue) {
                    entry.vue.loaded = false;
                }
            });
        }

        const el = getEmbeddedMenusEl();

        if (el) {
            el.style.display = 'none';
            el.style.pointerEvents = 'none';
            el.style.visibility = 'hidden';
            el.style.opacity = '0';
            el.className = '';
        }
        document.body.classList.remove('lifehud-embedded-menu-front');
    };
}
