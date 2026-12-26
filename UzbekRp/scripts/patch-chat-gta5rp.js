const fs = require('fs');
const path = require('path');

const GTA_CHAT = 'c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/Player/ChatAndUI/Chat/chat.js';
const GTA_CSS = 'c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/Player/ChatAndUI/Chat/chat.css';
const OUT_JS = 'c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/interface/lifehud/Chat/chat.js';
const OUT_CSS = 'c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/interface/lifehud/Chat/chat.css';

let s = fs.readFileSync(GTA_CHAT, 'utf8');

// Life5RP production flag
if (!s.startsWith('window.__lifeHudProductionChat')) {
    s = 'window.__lifeHudProductionChat=!0;' + s;
}

// Asset path for CEF package loader
s = s.replace(
    '<img src="Chat/chat-ico.png" style="margin-right: 10px;">',
    '<img src="package://interface/lifehud/Chat/chat-ico.png" style="margin-right: 10px;" alt="">'
);

// Route /report from SAY mode to server (GTA only uses REPORT mode tab)
s = s.replace(
    'if("/exit"===a)return serverAPI.triggerRemote("server_mp_exit"),void enableChatInput(!1);mp.invoke("chatMessage",a)',
    'if("/exit"===a)return serverAPI.triggerRemote("server_mp_exit"),void enableChatInput(!1);if(a.startsWith("/report")){const b=a.replace(/^\\/report\\s*/i,"").trim();return b?("function"==typeof serverAPI.send?serverAPI.send("server_player_mainMenuOpen",[7,b]):serverAPI.triggerRemote("server_player_mainMenuOpen",7,b),chat.previous.push("/report "+b),void enableChatInput(!1)):void serverAPI.notifyError("Введите текст репорта.")}mp.invoke("chatMessage",a)'
);

// Use Life5RP admin login bridge
s = s.replace(
    'if("/alogin13"==a)return rpc.triggerClient("client_setGlobalValue",["startAdminAuth",!0]),void enableChatInput(!1);',
    'if("/alogin13"==a.trim())return enableChatInput(!1),void mp.invoke("command","alogin13");'
);

// Shared formatter from chatFormat.js (~x~ colors, player refs, etc.)
s = s.replace(
    'a=a.replace(/[<>]+/g,"").replace(/!{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g,`<font color=\'#$1\'>`);',
    'a=typeof formatLifeHudChatMessage==="function"?formatLifeHudChatMessage(a):a.replace(/[<>]+/g,"").replace(/!{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g,`<font color=\'#$1\'>`);'
);

// Remove hardcoded demo boot — welcome lines come from server (lifehud.chat.welcome)
s = s.replace(/chatAPI\.push\("!{FFA500}[^"]+"\),/g, '');
s = s.replace(/chatAPI\.push\("!{50C878}[^"]+"\),/g, '');

// CSS: GTA base + Life5RP layout fixes
const gtaCss = fs.readFileSync(GTA_CSS, 'utf8');
const lifeOverrides = `
:root {
	--ui-chat-width: 50%;
}

#chat {
	width: var(--ui-chat-width);
}

#chat.chat-open {
	position: relative;
	z-index: 200000;
}

#chat_input_box {
	flex-direction: column;
	align-items: stretch;
}

#chat_mode_text {
	white-space: nowrap;
	user-select: none;
}

#chat_input_buttons_block {
	z-index: 200001;
	pointer-events: auto;
}

.chat-btn {
	cursor: pointer;
	pointer-events: auto;
	user-select: none;
}

ul#chat_messages > li font {
	font-family: inherit;
	font-size: inherit;
	font-weight: inherit;
	line-height: inherit;
	text-shadow: inherit;
}
`;

fs.writeFileSync(OUT_JS, s);
fs.writeFileSync(OUT_CSS, gtaCss + lifeOverrides);

require('child_process').execSync(`node --check "${OUT_JS.replace(/\//g, '\\\\')}"`, { stdio: 'inherit' });

// Export welcome messages parsed from original GTA boot for server sync
const bootMatches = fs.readFileSync(GTA_CHAT, 'utf8').match(/chatAPI\.push\("([^"]+)"\)/g) || [];
const welcome = bootMatches
    .map((line) => line.replace(/^chatAPI\.push\("/, '').replace(/"\)$/, ''))
    .filter((msg) => msg.startsWith('!{FFA500}') || msg.startsWith('!{50C878}'));
fs.writeFileSync(
    path.join(__dirname, 'gta5rp-welcome-chat.json'),
    JSON.stringify(welcome, null, 2),
    'utf8'
);

console.log('Patched chat.js and chat.css from GTA5RP');
console.log('Welcome messages:', welcome.length);
