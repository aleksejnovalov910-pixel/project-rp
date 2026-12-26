(function () {
    'use strict';

    /* ================================================================
       MESSAGES MODULE — conversation list + chat view
       Listens to: messageInit, msgAdd, updMsgStatus, phoneChatUpdStatus, phone.notify
       Calls: client.phone.sendMsg, client.phone.startWrite, client.phone.endWrite,
              client.phone.closeMessage, rpc.phone.requestMessages, rpc.phone.getMessages
       ================================================================ */

    var MSG_MAX = 15; // messages per page
    var MAX_CHARS = 124;
    var draftKey = 'phmsg_draft_';

    var state = {
        listView: true,     // list vs chat
        selectedNumber: null,
        chatMessages: [],
        page: 0,
        draft: '',
        emojiOpen: false,
        attachOpen: false,
        typingTimer: null,
        // contacts cache (shared with calls module via window)
    };

    /* ================================================================
       REGISTRY
       ================================================================ */
    window.PhoneApps.register('messages', {
        open: function (arg) {
            // Called from dock — show conversation list
            state.selectedNumber = null;
            state.listView = true;
            renderMessagesScreen();
        },
        close: function () {
            clearTimers();
        }
    });

    /* ================================================================
       OPEN (from external callers)
       ================================================================ */
    window.msgOpenNumber = function (number) {
        state.selectedNumber = String(number);
        state.listView = false;
        state.page = 0;
        state.chatMessages = [];
        state.draft = '';
        loadChatMessages(number, function () { renderMessagesScreen(); });
    };

    /* ================================================================
       RENDER
       ================================================================ */
    function renderMessagesScreen() {
        var screen = window.appScreenEl ? window.appScreenEl() : document.getElementById('phoneAppScreen');
        if (!screen) return;
        window.clearScreenEl ? window.clearScreenEl() : null;

        if (state.listView || !state.selectedNumber) {
            screen.innerHTML = renderConversationList();
        } else {
            screen.innerHTML = renderChat();
        }
        window.openAppViewEl ? window.openAppViewEl() : null;

        bindMessagesDOM(screen);
    }

    /* ================================================================
       CONVERSATION LIST
       ================================================================ */
    function renderConversationList() {
        var raw = window.rpcCall ? window.rpcCall('rpc.phone.getMessages') : null;
        var conversations = [];
        try { conversations = JSON.parse(raw || '[]'); } catch (e) {}

        var html = '<div class="messages-list-shell">' +
            '<div class="msg-list-header">' +
                '<div class="msg-list-back" id="msgListBack">←</div>' +
                '<div class="msg-list-title">Сообщения</div>' +
                '<div class="msg-list-compose" id="msgComposeBtn">✏️</div>' +
            '</div>' +
            '<div class="msg-conversations" id="msgConversations">';
        if (!conversations.length) {
            html += '<div class="msg-empty">Нет сообщений</div>';
        } else {
            conversations.forEach(function (c) {
                html += '<div class="msg-conv-item" data-number="' + c.Number + '">' +
                    '<div class="msg-conv-avatar">' +
                        (c.Avatar ? '<img src="' + c.Avatar + '" class="msg-conv-avatar-img">' :
                         '<div class="msg-conv-avatar-letter">' + ((c.Name || String(c.Number || '?')).charAt(0).toUpperCase() + '</div>') +
                    '</div>' +
                    '<div class="msg-conv-body">' +
                        '<div class="msg-conv-name">' + (c.Name || c.Number || '—') + '</div>' +
                        '<div class="msg-conv-preview">' + (c.IsWrite ? '<span class="msg-conv-typing">печатает...</span>' :
                            (c.DraftText ? '<em>' + c.DraftText + '</em>' :
                            truncateText(c.Text || '—', 40)) + '</div>' +
                    '</div>' +
                    '<div class="msg-conv-meta">' +
                        '<div class="msg-conv-time">' + (c.Time || '') + '</div>' +
                        (c.Unread ? '<div class="msg-conv-unread">●</div>' : '') +
                    '</div>' +
                '</div>';
            });
        }
        html += '</div></div>';
        return html;
    }

    /* ================================================================
       CHAT VIEW
       ================================================================ */
    function renderChat() {
        var number = state.selectedNumber;
        var contact = getContactInfo(number);
        var name = contact.name;
        var avatar = contact.avatar;
        var init = (name || '?').charAt(0).toUpperCase();

        var html = '<div class="chat-shell">' +
            // Header
            '<div class="chat-header">' +
                '<div class="chat-back" id="chatBack">←</div>' +
                '<div class="chat-avatar">' +
                    (avatar ? '<img src="' + avatar + '" class="chat-avatar-img">' :
                     '<div class="chat-avatar-letter">' + init + '</div>') +
                '</div>' +
                '<div class="chat-contact">' +
                    '<div class="chat-name">' + (name || number) + '</div>' +
                    '<div class="chat-status">' + (contact.status || '—') + '</div>' +
                '</div>' +
                '<div class="chat-contact-action" id="chatContactBtn">ℹ️</div>' +
            '</div>' +
            // Messages
            '<div class="chat-messages" id="chatMessages">';
        state.chatMessages.forEach(function (m) {
            html += renderMessageBubble(m);
        });
        html += '</div>' +
            // Draft
            '<div class="chat-draft-bar" id="chatDraftBar"></div>' +
            // Input
            '<div class="chat-input-bar">' +
                '<div class="chat-emoji' + (state.emojiOpen ? ' active' : '') + '" id="chatEmojiBtn">😀</div>' +
                '<div class="chat-attach' + (state.attachOpen ? ' active' : '') + '" id="chatAttachBtn">📎</div>' +
                '<input class="chat-input" id="chatInput" placeholder="Сообщение..." maxlength="' + MAX_CHARS + '" autocomplete="off">' +
                '<button class="chat-send" id="chatSend">➤</button>' +
            '</div>' +
            // Emoji / attach panels
            (state.emojiOpen ? renderEmojiPanel() : '') +
            (state.attachOpen ? renderAttachPanel() : '') +
        '</div>';
        return html;
    }

    function renderMessageBubble(m) {
        var isMe = m.Me || m.IsMe;
        var type = m.Type || 0; // 0=text 1=map 2=img
        var cls = isMe ? 'chat-bubble-me' : 'chat-bubble-them';
        var content = '';
        if (type === 1) content = '<div class="chat-geo">📍 Геопозиция</div>';
        else if (type === 2) content = '<div class="chat-img"><img src="' + (m.Text || '') + '"></div>';
        else content = '<div class="chat-text">' + escapeHtml(m.Text || '') + '</div>';
        return '<div class="chat-msg ' + cls + '">' +
            content +
            '<div class="chat-meta"><span>' + (m.Date || m.Time || '') + '</span>' +
            (isMe ? '<span class="chat-status-icon">' + (m.Status === 1 ? '✓' : m.Status === 2 ? '✓✓' : '') + '</span>' : '') +
            '</div></div>';
    }

    /* ================================================================
       CHAT PANELS
       ================================================================ */
    function renderEmojiPanel() {
        var cats = ['😀😃😄😁😆😅🤣😂🙂🙃', '😍🥰😘😜🤪😎', '👍👎👌✌️🤞', '🎮🎯🎲♟️🎱', '🚗🏠🏪🏥🏫'];
        return '<div class="chat-panel chat-emoji-panel" id="chatEmojiPanel">' +
            cats.map(function (g, i) {
                return '<div class="emoji-group" data-cat="' + i + '">' + g.split('').map(function (e) {
                    return '<span class="emoji-btn" data-emoji="' + e + '">' + e + '</span>';
                }).join('') + '</div>';
            }).join('') +
        '</div>';
    }

    function renderAttachPanel() {
        return '<div class="chat-panel chat-attach-panel" id="chatAttachPanel">' +
            '<div class="attach-btn" data-attach="geo">📍 Геопозиция</div>' +
            '<div class="attach-btn" data-attach="photo">📷 Фото</div>' +
        '</div>';
    }

    /* ================================================================
       SEND MESSAGE
       ================================================================ */
    function sendMessage(type, text) {
        var num = state.selectedNumber;
        if (!num) return;
        var key = Date.now();
        window.mpTrigger ? window.mpTrigger('client.phone.sendMsg', key, text, type) : null;
        // Optimistic UI — add to chat immediately
        state.chatMessages.push({
            Text: text,
            Type: type,
            Date: new Date().toLocaleTimeString('ru').substring(0, 5),
            Me: true,
            Status: 0,
            key: key,
        });
        state.draft = '';
        renderMessagesScreen();
    }

    /* ================================================================
       DOM EVENTS
       ================================================================ */
    function bindMessagesDOM(screen) {
        if (!screen) return;
        // Back from list
        var listBack = document.getElementById('msgListBack');
        if (listBack) listBack.addEventListener('click', function () {
            state.listView = true;
            renderMessagesScreen();
        });
        // Compose
        var comp = document.getElementById('msgComposeBtn');
        if (comp) comp.addEventListener('click', function () {
            openCompose();
        });
        // Conversation tap
        screen.querySelectorAll('.msg-conv-item').forEach(function (row) {
            row.addEventListener('click', function () {
                var num = row.dataset.number;
                state.selectedNumber = num;
                state.listView = false;
                state.page = 0;
                state.chatMessages = [];
                loadChatMessages(num, function () { renderMessagesScreen(); });
            });
        });
        // Chat back
        var chatBack = document.getElementById('chatBack');
        if (chatBack) chatBack.addEventListener('click', function () {
            window.mpTrigger ? window.mpTrigger('client.phone.closeMessage') : null;
            state.listView = true;
            state.selectedNumber = null;
            renderMessagesScreen();
        });
        // Send
        var sendBtn = document.getElementById('chatSend');
        var inputEl = document.getElementById('chatInput');
        if (sendBtn && inputEl) {
            sendBtn.addEventListener('click', function () {
                var text = inputEl.value.trim();
                if (!text) return;
                sendMessage(0, text);
                inputEl.value = '';
            });
            inputEl.addEventListener('keyup', function (e) {
                if (e.keyCode === 13) sendBtn.click();
            });
        }
        // Emoji
        var emojiBtn = document.getElementById('chatEmojiBtn');
        if (emojiBtn) emojiBtn.addEventListener('click', function () {
            state.emojiOpen = !state.emojiOpen;
            state.attachOpen = false;
            renderMessagesScreen();
        });
        screen.querySelectorAll('.emoji-btn').forEach(function (eb) {
            eb.addEventListener('click', function () {
                if (!inputEl) return;
                inputEl.value += eb.dataset.emoji;
                inputEl.focus();
            });
        });
        // Attach
        var attachBtn = document.getElementById('chatAttachBtn');
        if (attachBtn) attachBtn.addEventListener('click', function () {
            state.attachOpen = !state.attachOpen;
            state.emojiOpen = false;
            renderMessagesScreen();
        });
        screen.querySelectorAll('.attach-btn').forEach(function (ab) {
            ab.addEventListener('click', function () {
                var type = ab.dataset.attach;
                if (type === 'geo') {
                    window.mpTrigger ? window.mpTrigger('client.phone.getPhoneChatStatus', state.selectedNumber) : null;
                    openGeoAttach();
                }
                if (type === 'photo') {
                    window.selectedImage ? window.selectedImageFunc : null;
                    // open gallery picker, callback sets photo
                }
                state.attachOpen = false;
            });
        });
        // Chat scroll to bottom on new messages
        setTimeout(function () {
            var msgs = document.getElementById('chatMessages');
            if (msgs) msgs.scrollTop = msgs.scrollHeight;
        }, 50);
        // Input focus/blur → startWrite/endWrite
        if (inputEl) {
            inputEl.addEventListener('focus', function () {
                window.mpTrigger ? window.mpTrigger('client.phone.startWrite') : null;
            });
            inputEl.addEventListener('blur', function () {
                window.mpTrigger ? window.mpTrigger('client.phone.endWrite') : null;
            });
        }
    }

    /* ================================================================
       COMPOSE NEW MESSAGE
       ================================================================ */
    function openCompose() {
        var screen = window.appScreenEl ? window.appScreenEl() : document.getElementById('phoneAppScreen');
        if (!screen) return;
        var html = '<div class="compose-shell">' +
            '<div class="compose-header"><div class="compose-back" id="composeBack">←</div><div class="compose-title">Новое</div></div>' +
            '<div class="compose-body">' +
                '<input class="compose-number" id="composeNumber" placeholder="Номер телефона" type="tel" maxlength="15">' +
                '<textarea class="compose-text" id="composeText" placeholder="Текст сообщения" maxlength="' + MAX_CHARS + '"></textarea>' +
            '</div>' +
            '<button class="compose-send" id="composeSend">Отправить</button>' +
        '</div>';
        screen.innerHTML = html;
        window.openAppViewEl ? window.openAppViewEl() : null;
        var back = document.getElementById('composeBack');
        if (back) back.addEventListener('click', function () { renderMessagesScreen(); });
        var send = document.getElementById('composeSend');
        if (send) send.addEventListener('click', function () {
            var num = (document.getElementById('composeNumber') || {}).value || '';
            var text = (document.getElementById('composeText') || {}).value || '';
            if (!num || !text) return;
            window.mpTrigger ? window.mpTrigger('client.phone.sendPopupMsg', num, Date.now(), text, 0) : null;
            window.msgOpenNumber ? window.msgOpenNumber(num) : null;
        });
        var numEl = document.getElementById('composeNumber');
        if (numEl) numEl.focus();
    }

    /* ================================================================
       OPEN GEO POSITION
       ================================================================ */
    function openGeoAttach() {
        if (window.selectedImage && window.selectedImageFunc) {
            // Not implemented yet — placeholder
        }
    }

    /* ================================================================
       LOAD MESSAGES
       ================================================================ */
    function loadChatMessages(number, cb) {
        if (!cb) cb = function () {};
        if (!number) return cb();
        var raw = window.rpcCall ? window.rpcCall('rpc.phone.requestMessages', state.page) : null;
        try {
            state.chatMessages = JSON.parse(raw || '[]');
        } catch (e) {
            state.chatMessages = [];
        }
        cb();
    }

    /* ================================================================
       CONTACT INFO (from global cache)
       ================================================================ */
    function getContactInfo(number) {
        var name = String(number);
        var avatar = null;
        var status = '—';
        return { name: name, avatar: avatar, status: status };
    }

    /* ================================================================
       PUSH EVENT LISTENERS
       ================================================================ */
    window.PhoneApps.listen('messages', 'messageInit', function (data) {
        try {
            var messages = typeof data === 'string' ? JSON.parse(data) : data;
            if (!state.listView && state.selectedNumber) {
                state.chatMessages = messages || [];
                renderMessagesScreen();
            }
        } catch (e) { /* ignore */ }
    });

    window.PhoneApps.listen('messages', 'msgAdd', function (text, date, type) {
        var msg = { Text: text, Date: date, Type: type || 0, Me: false, Status: 1 };
        state.chatMessages.push(msg);
        if (!state.listView) renderMessagesScreen();
    });

    window.PhoneApps.listen('messages', 'updMsgStatus', function (key, date, status) {
        var msg = state.chatMessages.find(function (m) { return m.key === key; });
        if (msg) { msg.Status = status; msg.Date = date; }
    });

    window.PhoneApps.listen('messages', 'phoneChatUpdStatus', function (statusId) {
        // 0=offline 1=online 3=typing
        var statusMap = { 0: 'Был(а) недавно', 1: 'В сети', 3: 'печатает...' };
        var el = document.querySelector('.chat-status');
        if (el) el.textContent = statusMap[statusId] || '—';
    });

    window.PhoneApps.listen('messages', 'phone.notify', function (data) {
        // Notification badge — handled globally
    });

    /* ================================================================
       HELPERS
       ================================================================ */
    function clearTimers() {
        if (state.typingTimer) { clearTimeout(state.typingTimer); state.typingTimer = null; }
    }

    function truncateText(text, max) {
        if (!text) return '';
        return text.length > max ? text.substring(0, max) + '…' : text;
    }

    function escapeHtml(str) {
        if (!str) return '';
        return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

})();
