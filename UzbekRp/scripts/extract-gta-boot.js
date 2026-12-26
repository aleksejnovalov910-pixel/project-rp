const fs = require('fs');
const g = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/Player/ChatAndUI/Chat/chat.js', 'utf8');
const boot = g.indexOf('chatAPI.push("!{FFA500}');
const end = g.indexOf('chat.container=$("#chat ul#chat_messages")', boot);
console.log(g.substring(boot, end));
