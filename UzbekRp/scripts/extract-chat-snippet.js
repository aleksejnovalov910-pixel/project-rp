const fs = require('fs');
const g = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/Player/ChatAndUI/Chat/chat.js', 'utf8');
const l = fs.readFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/interface/lifehud/Chat/chat.js', 'utf8');

function extractInputData(s) {
  const start = s.indexOf('chatInputData=`');
  const end = s.indexOf('`;function enableChatInput', start);
  return s.substring(start, end + 2);
}

console.log('=== GTA chatInputData ===');
console.log(extractInputData(g));
console.log('\n=== LIFE chatInputData ===');
console.log(extractInputData(l));

const boot = g.indexOf('chatAPI.push("!{FFA500}');
console.log('\n=== GTA boot ===');
console.log(g.substring(boot, boot + 900));

const push = g.indexOf('chatAPI={push:');
console.log('\n=== GTA push fn ===');
console.log(g.substring(push, push + 1200));
