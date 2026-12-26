import { executeClient } from 'api/rage';

function parseConfig(params) {
    if (typeof params === 'string') {
        try {
            return JSON.parse(params);
        } catch (e) {
            return {};
        }
    }
    return params || {};
}

const chatMessageQueue = [];

async function pushToNativeChat(message) {
    const text = String(message || '');
    if (!text) return false;

    if (typeof window.lifeHudChatRebind === 'function') {
        window.lifeHudChatRebind();
    }

    if (typeof window.lifeHudAppendChatMessage === 'function') {
        try {
            const appended = await window.lifeHudAppendChatMessage(text);
            if (appended) return true;
        } catch (e) {}
    }

    if (typeof chatAPI !== 'undefined' && typeof chatAPI.push === 'function') {
        try {
            await chatAPI.push(text);
            return true;
        } catch (e) {}
    }

    return false;
}

function waitForChatApi(callback, attempts = 0) {
    if (typeof chatAPI !== 'undefined' && typeof enableChatInput === 'function') {
        callback();
        return;
    }
    if (attempts > 600) return;
    setTimeout(() => waitForChatApi(callback, attempts + 1), 50);
}

async function flushChatQueue() {
    while (chatMessageQueue.length) {
        const msg = chatMessageQueue[0];
        if (!(await pushToNativeChat(msg))) break;
        chatMessageQueue.shift();
    }
}

function enqueueChatMessage(message) {
    const text = String(message || '');
    if (!text) return;

    pushToNativeChat(text).then((delivered) => {
        if (delivered) return;
        chatMessageQueue.push(text);
        waitForChatApi(flushChatQueue);
    });
}

export function initLifeHudChatBridge() {
    if (window.__lifeHudChatBridgeInit) return;
    window.__lifeHudChatBridgeInit = true;

    window.__lifeHudFlushChatQueue = flushChatQueue;
    window.lifeHudChatPush = enqueueChatMessage;
    window.lifeHudReceiveChat = enqueueChatMessage;

    window.chat = {
        updateConfig(params) {
            const config = parseConfig(params);
            const height = Number(config.MessageHeight || config.chatHeight || config.Pagesize * 24 || 240);
            const fontSize = Number(config.Fontsize || config.chatFontSize || 16);
            const lineHeight = Number(config.chatLineHeight || fontSize * 1.25);
            const shadow = config.ChatShadow !== undefined ? !!config.ChatShadow : true;
            const timestamp = config.Timestamp !== undefined ? !!config.Timestamp : !!config.chatTimestamp;
            waitForChatApi(() => {
                if (typeof UI_setChatSettings === 'function') {
                    UI_setChatSettings(height, lineHeight, fontSize, shadow, timestamp);
                }
            });
        },
        toggleInput(toggled, clearchat, updatelastbuffer, event) {
            waitForChatApi(() => {
                if (toggled) {
                    const mode = typeof CHAT_MODE !== 'undefined' ? CHAT_MODE.SAY : 0;
                    enableChatInput(true, mode);
                    if (event !== false) executeClient('client:OnChatInputChanged', true);
                } else {
                    enableChatInput(false);
                    if (event !== false) executeClient('client:OnChatInputChanged', false);
                }
            });
        },
        addMessage(message) {
            enqueueChatMessage(message);
        },
    };
}
