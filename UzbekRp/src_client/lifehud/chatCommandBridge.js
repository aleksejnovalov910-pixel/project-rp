const CHAT_COMMAND_MAP = {

    server_faction_radio: 'f',

    server_faction_radio_nrp: 'fb',

    server_faction_dep: 'dep',

    server_chat_scream: 's',

    server_chat_whisper: 'w',

    server_chat_nonrp: 'b',

    server_chat_rp_me: 'me',

    server_chat_rp_do: 'do',

    server_chat_rp_try: 'try',

    server_chat_rp_todo: 'todo',

    server_playerFamily_chat: 'fc',

    server_playerFamily_chatb: 'fcb',

    server_faction_megafon: 'm',

};

const CHAT_REMOTE_EVENTS = new Set([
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



function invokeChatCommandFromCef(commandText) {

    const text = String(commandText || '').trim();

    if (!text) return;

    try {

        mp.gui.emmit(`window.mp && window.mp.invoke && window.mp.invoke('command', ${JSON.stringify(text)})`);

    } catch (e) {}

}



function invokeChatCommand(cmd, text) {

    const msg = String(text || '').trim();

    if (!msg) return 'ok';

    invokeChatCommandFromCef(`${cmd} ${msg}`);

    return 'ok';

}



function handleLifeHudChatRemote(event, args) {

    const a = Array.isArray(args) ? args : (args == null ? [] : [args]);



    if (CHAT_REMOTE_EVENTS.has(event)) {
        const message = String(a[0] || '').trim();
        if (event === 'server_chat_roll') {
            mp.events.callRemote(String(event), Number(a[0]) || 0, Number(a[1]) || 100);
            return 'ok';
        }
        if (!message && event !== 'server_chat_roll') return 'ok';
        mp.events.callRemote(String(event), message);
        return 'ok';
    }



    switch (event) {

        case 'server_chat_roll': {

            const first = Number(a[0]) || 0;

            const second = Number(a[1]) || 100;

            mp.events.callRemote('server_chat_roll', first, second);

            return 'ok';

        }

        case 'server_faction_news_sendNews': {

            const text = String(a[0] || '').trim();

            if (!text) return 'Введите текст новости';

            mp.events.callRemote('server.lifehud.chatNews', text);

            return 'ok';

        }

        case 'server_player_mainMenuOpen': {

            if (Number(a[0]) === 7) {

                const text = String(a[1] || '').trim();

                if (text) mp.events.callRemote('sendReportFromClient', text);

            }

            return 'ok';

        }

        case 'server_mp_exit':

            invokeChatCommandFromCef('exit');

            return 'ok';

        default:

            return null;

    }

}



function handleLifeHudChatInvoke(cmd, arg1, arg2) {

    const command = String(cmd || '').trim();

    if (!command) return;



    if (command === 'roll') {

        const first = Number(arg1) || 0;

        const second = Number(arg2) || 100;

        invokeChatCommandFromCef(`roll ${first} ${second}`);

        return;

    }



    if (command === 'exit') {

        invokeChatCommandFromCef('exit');

        return;

    }

    if (command === 'report') {

        const reportText = String(arg1 || '').trim();

        if (reportText) mp.events.callRemote('sendReportFromClient', reportText);

        return;

    }



    const text = String(arg1 || '').trim();

    if (!text) return;

    invokeChatCommandFromCef(`${command} ${text}`);

}



global.handleLifeHudChatRemote = handleLifeHudChatRemote;

global.handleLifeHudChatInvoke = handleLifeHudChatInvoke;

