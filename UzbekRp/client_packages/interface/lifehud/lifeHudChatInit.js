(function () {
    window.__lifeHudProductionChat = true;

    function getLifeHudChatRoot() {
        return document.querySelector("#lifehudCoreHost #chat") || document.getElementById("chat");
    }

    function pad(n) {
        return String(n).padStart(2, "0");
    }

    const recentChatMessageKeys = new Set();
    const RECENT_CHAT_MESSAGE_LIMIT = 80;

    function normalizeChatDedupKey(message) {
        return String(message || "").replace(/\s+/g, " ").trim();
    }

    function rememberChatMessageKey(key) {
        if (!key) return;
        recentChatMessageKeys.add(key);
        if (recentChatMessageKeys.size > RECENT_CHAT_MESSAGE_LIMIT) {
            recentChatMessageKeys.clear();
        }
    }

    window.lifeHudChatIsAdmin = false;

    window.lifeHudSetChatAdmin = function (isAdmin) {
        window.lifeHudChatIsAdmin = !!isAdmin;
    };

    function syncChatAdminFlag(rpcResult) {
        if (Array.isArray(rpcResult) && rpcResult.length >= 5) {
            window.lifeHudChatIsAdmin = !!rpcResult[4];
        }
    }

    function applyGtaChatTimestamp(html, hours, minutes, seconds) {
        if (typeof chat === "undefined" || !chat.enableTimestamp) return html;
        const stamp = "[" + pad(hours) + ":" + pad(minutes) + ":" + pad(seconds) + "]";
        const fontMatch = html.match(/<font(.*?)>/s);
        if (fontMatch && fontMatch.index === 0 && fontMatch[0]) {
            return html.slice(0, fontMatch[0].length) + stamp + " " + html.slice(fontMatch[0].length);
        }
        return stamp + " " + html;
    }

    function applyGtaChatInteractive(html) {
        let text = String(html || "");
        text = text.replace(
            /\|ph\|(\d+)\|ph\|/g,
            '<span onclick="smartphoneAppVue.openAppAndPhone(phoneApp, \'$1\'); return false;" class="chat-ico-button"><i class="fas fa-phone pe-none"></i></span><span onclick="smartphoneAppVue.openAppAndPhone(phoneAppMessanger, \'$1\');" class="chat-ico-button"><i class="far fa-envelope pe-none"></i></span>'
        );
        text = text.replace(
            /\|v\|([0-9-]+),([0-9-]+),([0-9-]+)\|v\|/g,
            '<span onclick="mp.trigger(\'client_smartphone_gps_start\', \'Пункт назначения\', $1, $2, $3); return false;" class="chat-ico-button"><i class="fas fa-map-marker-alt pe-none"></i></span>'
        );
        return text;
    }

    function animateChatShadowReveal() {
        if (typeof chat === "undefined" || !chat.shadow || !chat.active || chat.input != null) return;
        const root = getLifeHudChatRoot();
        if (!root || !window.jQuery) return;
        window.jQuery(root).stop(true, true).animate({ opacity: 1 }, 200);
        if (chat.hideTimeout != null) clearTimeout(chat.hideTimeout);
        chat.hideTimeout = setTimeout(function () {
            window.jQuery(root).animate({ opacity: 0.3 }, 1000);
        }, 5000);
    }

    function formatChatHtml(message) {
        if (typeof window.formatLifeHudChatMessage === 'function') {
            return window.formatLifeHudChatMessage(message);
        }

        let text = String(message || "");
        text = text
            .replace(/[<>]+/g, "")
            .replace(/!\{#([a-fA-F0-9]{3,6})\}/g, "<font color='#$1'>")
            .replace(/!{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g, "<font color='#$1'>");
        return text;
    }

    function ensureRpcGlobal() {
        if (typeof window.rpc !== "undefined") {
            try {
                if (typeof rpc === "undefined") {
                    // eslint-disable-next-line no-undef
                    rpc = window.rpc;
                }
            } catch (e) {}
        }
    }

    function notifyChatInputState(open) {
        try {
            if (typeof rpc !== "undefined" && typeof rpc.triggerClient === "function") {
                rpc.triggerClient("client_setGlobalValue", ["isChatOpen", !!open]);
            }
        } catch (e) {}
        try {
            if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                mp.trigger("client:OnChatInputChanged", !!open);
            }
        } catch (e) {}
    }

    function configureLifeHudChatUi() {
        if (typeof chat === "undefined") return;
        chat.active = true;
        if (typeof chatAPI !== "undefined" && typeof chatAPI.show === "function") {
            chatAPI.show(true);
        }
        const root = getLifeHudChatRoot();
        if (root && window.jQuery) {
            window.jQuery(root).stop(true, true).css({ opacity: 1, display: "block" });
        }
    }

    function rebindChatContainer() {
        if (typeof chat === "undefined") return false;
        const root = getLifeHudChatRoot();
        const list = root ? root.querySelector("ul#chat_messages") : document.querySelector("#chat ul#chat_messages");
        if (!list) return false;
        chat.container = window.jQuery ? window.jQuery(list) : list;
        return !!(chat.container && chat.container.length);
    }

    let pendingWelcomeMessages = null;

    function appendChatMessageSync(message) {
        const dedupKey = normalizeChatDedupKey(message);
        if (dedupKey && recentChatMessageKeys.has(dedupKey)) {
            return true;
        }

        if (typeof chat === "undefined") return false;
        if (!rebindChatContainer()) return false;

        const html = formatChatHtml(message);

        chat.size = (chat.size || 0) + 1;
        if (chat.size >= 50 && chat.container.children) {
            chat.container.children(":first").remove();
        }

        chat.container.append("<li>" + html + "</li>");
        rememberChatMessageKey(dedupKey);
        chat.container.scrollTop(9999);
        return true;
    }

    function flushWelcomeMessages() {
        if (!Array.isArray(pendingWelcomeMessages) || !pendingWelcomeMessages.length) return true;

        for (let i = 0; i < pendingWelcomeMessages.length; i++) {
            if (!appendChatMessageSync(String(pendingWelcomeMessages[i] || ""))) {
                return false;
            }
        }

        pendingWelcomeMessages = null;
        return true;
    }

    async function appendChatMessageDirect(message) {
        const dedupKey = normalizeChatDedupKey(message);
        if (dedupKey && recentChatMessageKeys.has(dedupKey)) {
            return true;
        }

        if (typeof chat === "undefined") return false;
        if (!rebindChatContainer()) return false;

        let html = formatChatHtml(message);
        let hours = new Date().getHours();
        let minutes = new Date().getMinutes();
        let seconds = new Date().getSeconds();

        let rpcResult = null;

        try {
            if (typeof rpc !== "undefined" && typeof rpc.callClient === "function") {
                rpcResult = await rpc.callClient("client_chat_procedure", String(message || ""));
                if (Array.isArray(rpcResult) && rpcResult.length) {
                    html = formatChatHtml(String(rpcResult[0] || message || ""));
                    hours = Number(rpcResult[1]) || hours;
                    minutes = Number(rpcResult[2]) || minutes;
                    seconds = Number(rpcResult[3]) || seconds;
                }
            }
        } catch (e) {}

        syncChatAdminFlag(rpcResult);
        html = applyGtaChatTimestamp(html, hours, minutes, seconds);
        html = applyGtaChatInteractive(html);

        chat.size = (chat.size || 0) + 1;
        if (chat.size >= 50 && chat.container.children) {
            chat.container.children(":first").remove();
        }

        chat.container.append("<li>" + html + "</li>");
        rememberChatMessageKey(dedupKey);
        chat.container.scrollTop(9999);

        animateChatShadowReveal();

        return true;
    }

    function setChatInputOverlay(open) {
        const hudEl = document.querySelector("#lifehudCoreHost #hudElement");
        if (hudEl) {
            if (open) hudEl.classList.add("chat-input-open");
            else hudEl.classList.remove("chat-input-open");
        }
        document.body.classList.toggle("lifehud-chat-open", !!open);
        // Recovery: menuOpen → App.svelte may have already called sync(false)
        // before this class existed; keepOpen only helps on the next call.
        if (open && typeof window.syncLifeHudVisibility === "function") {
            window.syncLifeHudVisibility(true);
        }
    }

    function patchChatModeButtons() {
        if (patchChatModeButtons.__done) return;
        patchChatModeButtons.__done = true;

        function applyChatModeFromButton(btn) {
            if (typeof chat === "undefined" || !chat.input || !btn) return;
            const mode = parseInt(btn.getAttribute("chat-btn-mode"), 10);
            if (!Number.isFinite(mode)) return;
            chat.mode = mode;
            if (typeof updateChatMode === "function") updateChatMode();
            try {
                if (chat.input && chat.input.find) chat.input.find("#chat_input").focus();
            } catch (e) {}
        }

        document.body.addEventListener(
            "mousedown",
            function (e) {
                const btn = e.target && e.target.closest ? e.target.closest("[chat-btn-mode]") : null;
                if (!btn || typeof chat === "undefined" || !chat.input) return;
                e.preventDefault();
                e.stopPropagation();
                applyChatModeFromButton(btn);
            },
            true
        );
    }

    function patchEnableChatInput() {
        if (typeof enableChatInput !== "function" || enableChatInput.__lifeHudPatched) return false;
        const original = enableChatInput;
        enableChatInput = function (open, mode) {
            const root = getLifeHudChatRoot();
            if (!open) {
                try {
                    if (chat.input != null) {
                        chat.input.remove();
                        chat.input = null;
                    }
                    if (root && window.jQuery) {
                        window.jQuery(root).removeClass("chat-open");
                    } else if (root) {
                        root.classList.remove("chat-open");
                    }
                    setChatInputOverlay(false);
                } catch (e) {}
            } else {
                // Class must exist before notify → client menuOpen → App.svelte sync(false),
                // or keepOpen in hudVisibility misses and panels stay hidden.
                if (root && window.jQuery) {
                    window.jQuery(root).addClass("chat-open");
                } else if (root) {
                    root.classList.add("chat-open");
                }
                setChatInputOverlay(true);
            }

            original(open, mode);
            notifyChatInputState(!!open);

            if (open) {
                setTimeout(function () {
                    try {
                        const input = document.querySelector("#chat_input");
                        if (input) input.focus();
                        else if (typeof chat !== "undefined" && chat.input && chat.input.find) {
                            chat.input.find("#chat_input").focus();
                        }
                    } catch (e) {}
                }, 0);
                setTimeout(function () {
                    try {
                        const input = document.querySelector("#chat_input");
                        if (input) input.focus();
                    } catch (e) {}
                }, 80);
            } else {
                chat.input = null;
            }
        };
        enableChatInput.__lifeHudPatched = true;
        return true;
    }

    function patchChatApi() {
        if (typeof chatAPI === "undefined" || typeof chatAPI.push !== "function") return false;
        if (chatAPI.__lifeHudPatched) return true;
        chatAPI.__lifeHudPatched = true;

        const originalPush = chatAPI.push.bind(chatAPI);
        chatAPI.push = async function (message) {
            try {
                const text = String(message || "");
                if (await appendChatMessageDirect(text)) return;
                return await originalPush(text);
            } catch (e) {
                console.error("[LifeHud] chat push failed", e);
                try {
                    await appendChatMessageDirect(String(message || ""));
                } catch (err2) {
                    console.error("[LifeHud] chat push fallback failed", err2);
                }
            }
        };
        return true;
    }

    window.lifeHudAppendChatMessage = appendChatMessageDirect;

    window.applyLifeRpChatSettings = function (settings) {
        const cfg = settings || {};
        const height = Number(cfg.height || 240);
        const lineHeight = Number(cfg.lineHeight || 24);
        const fontSize = Number(cfg.fontSize || 16);
        const shadow = cfg.shadow !== undefined ? !!cfg.shadow : true;
        const timestamp = cfg.timestamp !== undefined ? !!cfg.timestamp : false;
        if (typeof UI_setChatSettings === "function") {
            UI_setChatSettings(height, lineHeight, fontSize, shadow, timestamp);
        }
        if (cfg.width != null) {
            document.documentElement.style.setProperty("--ui-chat-width", Number(cfg.width) + "px");
            const root = getLifeHudChatRoot();
            if (root) root.style.width = Number(cfg.width) + "px";
        }
    };

    window.lifeHudReceiveChat = function (message) {
        if (typeof window.lifeHudChatPush === "function") {
            window.lifeHudChatPush(message);
            return;
        }
        appendChatMessageDirect(message);
    };

    window.lifeHudReceiveWelcomeChat = function (messages) {
        if (!Array.isArray(messages)) {
            try {
                messages = JSON.parse(String(messages || "[]"));
            } catch (e) {
                return;
            }
        }
        if (!Array.isArray(messages) || !messages.length) return;

        pendingWelcomeMessages = messages.slice();
        if (!flushWelcomeMessages()) {
            setTimeout(flushWelcomeMessages, 250);
            setTimeout(flushWelcomeMessages, 750);
            setTimeout(flushWelcomeMessages, 1500);
        }
    };

    window.lifeHudChatRebind = function () {
        ensureRpcGlobal();
        rebindChatContainer();
        patchEnableChatInput();
        patchChatModeButtons();
        patchChatApi();
        applyChatServerApi();
        configureLifeHudChatUi();
        flushWelcomeMessages();
        if (typeof window.__lifeHudFlushChatQueue === "function") {
            window.__lifeHudFlushChatQueue();
        }
    };

    function applyChatServerApi() {
        if (typeof window.installLifeHudChatServerApi === "function") {
            window.installLifeHudChatServerApi();
        }
    }

    window.lifeHudChatBoot = function () {
        ensureRpcGlobal();
        rebindChatContainer();
        patchEnableChatInput();
        patchChatModeButtons();
        patchChatApi();
        applyChatServerApi();
        configureLifeHudChatUi();
        if (typeof window.lifeHudStripDemoChatBoot === "function") {
            window.lifeHudStripDemoChatBoot();
        }
        flushWelcomeMessages();
        if (typeof window.__lifeHudFlushChatQueue === "function") {
            window.__lifeHudFlushChatQueue();
        }
    };

    if (!window.chat) {
        window.chat = {
            toggleInput(toggled) {
                if (toggled) {
                    const mode = typeof CHAT_MODE !== 'undefined' ? CHAT_MODE.SAY : 0;
                    if (typeof enableChatInput === 'function')
                        enableChatInput(true, mode);
                    try {
                        if (typeof mp !== 'undefined' && mp.invoke)
                            mp.invoke('focus', true);
                    } catch (e) {}
                } else if (typeof enableChatInput === 'function') {
                    enableChatInput(false);
                }
            },
            updateConfig(params) {
                try {
                    const config = typeof params === 'string' ? JSON.parse(params) : (params || {});
                    const height = Number(config.MenuChatHeight || config.height || config.MessageHeight || 240);
                    const lineHeight = Number(config.MenuChatLineHeight || config.lineHeight || 24);
                    const fontSize = Number(config.MenuChatFontSize || config.fontSize || config.Fontsize || 16);
                    const shadow = config.ChatShadow !== undefined ? !!config.ChatShadow : true;
                    const timestamp = config.Timestamp !== undefined ? !!config.Timestamp : !!config.chatTimestamp;
                    if (typeof UI_setChatSettings === "function") {
                        UI_setChatSettings(height, lineHeight, fontSize, shadow, timestamp);
                    } else if (typeof window.applyLifeRpChatSettings === "function") {
                        window.applyLifeRpChatSettings({
                            width: config.MenuChatWidth || config.width || 1050,
                            height: height,
                            lineHeight: lineHeight,
                            fontSize: fontSize,
                            shadow: shadow,
                            timestamp: timestamp,
                        });
                    }
                } catch (e) {}
            },
        };
    }

    ensureRpcGlobal();
    setTimeout(window.lifeHudChatRebind, 0);
    setTimeout(window.lifeHudChatRebind, 250);
    setTimeout(window.lifeHudChatRebind, 1000);
})();
