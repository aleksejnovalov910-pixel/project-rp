const pendingLifeHudChatMessages = [];
const recentLifeHudChatKeys = new Set();
const RECENT_LIFEHUD_CHAT_LIMIT = 80;
let pendingWelcomeChatJson = null;
let _welcomeChatRequested = false;

function normalizeLifeHudChatKey(message) {
    return String(message || '').replace(/\s+/g, ' ').trim();
}

function rememberLifeHudChatKey(key) {
    if (!key) return;
    recentLifeHudChatKeys.add(key);
    if (recentLifeHudChatKeys.size > RECENT_LIFEHUD_CHAT_LIMIT) {
        recentLifeHudChatKeys.clear();
    }
}

function emitLifeHudChatToCef(message) {
    const text = String(message || '');
    if (!text) return;

    const payload = JSON.stringify(text);
    mp.gui.emmit(
        `(function(m){if(window.lifeHudReceiveChat)window.lifeHudReceiveChat(m);else if(window.lifeHudChatPush)window.lifeHudChatPush(m);})(${payload})`
    );
}

function lifeHudDeliverChatMessage(message) {
    emitLifeHudChatToCef(message);
}

function canDeliverLifeHudChat() {
    return !!global.loggedin && !!global.lifeHudCefMenusReady;
}

function emitWelcomeChatToCef(json) {
    const payload = typeof json === 'string' ? json : JSON.stringify(json || []);
    mp.gui.emmit(`window.lifeHudReceiveWelcomeChat && window.lifeHudReceiveWelcomeChat(${payload})`);
}

function deliverWelcomeChat() {
    if (!pendingWelcomeChatJson || !global.loggedin) return false;
    if (!canDeliverLifeHudChat()) return false;
    emitWelcomeChatToCef(pendingWelcomeChatJson);
    pendingWelcomeChatJson = null;
    return true;
}

function scheduleWelcomeChatRetries() {
    [0, 250, 750, 1500, 3000, 5000].forEach((ms) => {
        setTimeout(() => {
            if (!global.loggedin) return;
            if (deliverWelcomeChat()) return;
            requestWelcomeChatOnce();
        }, ms);
    });
}

function flushPendingLifeHudChat() {
    deliverWelcomeChat();
    if (!canDeliverLifeHudChat()) return;
    while (pendingLifeHudChatMessages.length) {
        lifeHudDeliverChatMessage(pendingLifeHudChatMessages.shift());
    }
}

function scheduleChatFlushRetries() {
    [0, 100, 300, 800, 1500, 3000].forEach((ms) => {
        setTimeout(() => {
            if (!global.loggedin) return;
            flushPendingLifeHudChat();
        }, ms);
    });
}

function lifeHudPushChatMessage(message) {
    try {
        const text = String(message || '');
        const dedupKey = normalizeLifeHudChatKey(text);
        if (!dedupKey) return;
        // if (recentLifeHudChatKeys.has(dedupKey)) return;
        rememberLifeHudChatKey(dedupKey);
        pendingLifeHudChatMessages.push(text);
        flushPendingLifeHudChat();
    } catch (e) {}
}

function registerChatRpc() {
    const rpcObj = typeof global !== 'undefined' && global.rpc ? global.rpc : (typeof rpc !== 'undefined' ? rpc : null);
    if (!rpcObj || typeof rpcObj.register !== 'function') return false;

    if (!registerChatRpc.registered) {
        rpcObj.register('client_chat_canBeOpen', () => {
            try {
                if (!global.loggedin || !global.showhud) return false;
                // menuOpened leftover from chat/menus ghost-blocks open — allow if already chatting
                if (global.chatActive || global.isChatOpen) return true;
                if (global.menuCheck && global.menuCheck()) return false;
                return true;
            } catch (e) {
                return false;
            }
        });

        rpcObj.register('client_chat_procedure', (text) => {
            try {
                let message = String(text || '');
                if (typeof global.playerFriendsReplaceString === 'function') {
                    message = global.playerFriendsReplaceString(message);
                }
                const now = new Date();
                return [message, now.getHours(), now.getMinutes(), now.getSeconds(), !!global.isAdmin];
            } catch (e) {
                return [String(text || ''), 0, 0, 0, false];
            }
        });

        registerChatRpc.registered = true;
    }

    return true;
}

function installChatPushBridge() {
    if (installChatPushBridge.installed) return;
    installChatPushBridge.installed = true;

    mp.gui.chat.push = (message) => {
        lifeHudPushChatMessage(message);
    };
}

function ensureChatBridgeReady() {
    registerChatRpc();
    installChatPushBridge();
}

registerChatRpc.registered = false;

try {
    ensureChatBridgeReady();
} catch (e) {
    mp.events.callRemote('client_trycatch', 'lifehud/chatBridge', 'init', e.toString());
}

gm.events.add('lifehud.chat.push', (message) => {
    lifeHudPushChatMessage(message);
});

gm.events.add('lifehud.chat.welcome', (json) => {
    try {
        pendingWelcomeChatJson = typeof json === 'string' ? json : JSON.stringify(json || []);
        if (!deliverWelcomeChat()) scheduleWelcomeChatRetries();
    } catch (e) {}
});

gm.events.add('lifehud.chat.invoke', (cmd, arg1, arg2) => {
    if (typeof global.handleLifeHudChatInvoke === 'function') {
        global.handleLifeHudChatInvoke(cmd, arg1, arg2);
    }
});

function requestWelcomeChatOnce() {
    if (!global.loggedin || _welcomeChatRequested) return;
    _welcomeChatRequested = true;
    try {
        mp.events.callRemote('server.lifeHud.welcomeChat');
    } catch (e) {}
}

gm.events.add('ready', () => {
    ensureChatBridgeReady();
    setTimeout(ensureChatBridgeReady, 1000);
    requestWelcomeChatOnce();
    scheduleWelcomeChatRetries();
    flushPendingLifeHudChat();
});

gm.events.add('client:OnBrowserInit', () => {
    ensureChatBridgeReady();
    flushPendingLifeHudChat();
    requestWelcomeChatOnce();
    scheduleWelcomeChatRetries();
});

gm.events.add('client:AuthInit', () => {
    flushPendingLifeHudChat();
    requestWelcomeChatOnce();
    scheduleWelcomeChatRetries();
    mp.gui.emmit(`if(window.lifeHudSetChatAdmin)window.lifeHudSetChatAdmin(${!!global.isAdmin})`);
});

gm.events.add('client.lifeHud.ready', () => {
    scheduleChatFlushRetries();
    scheduleWelcomeChatRetries();
    requestWelcomeChatOnce();
});

gm.events.add('client:OnSelectCharacterv2', (...args) => {
    _welcomeChatRequested = false;
    pendingWelcomeChatJson = null;
});

gm.events.add('client.lifeHud.revealed', () => {
    scheduleChatFlushRetries();
    scheduleWelcomeChatRetries();
    requestWelcomeChatOnce();
});

global.lifeHudPushChatMessage = lifeHudPushChatMessage;
global.lifeHudDeliverChatMessage = lifeHudDeliverChatMessage;
