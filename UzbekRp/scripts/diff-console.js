const fs = require('fs');
const dump = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/AdminConsole/console.js', 'utf8');
const repo = fs.readFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js', 'utf8');

function extractBetween(s, start, end) {
  const i = s.indexOf(start);
  if (i < 0) return null;
  const j = s.indexOf(end, i + start.length);
  return s.substring(i, j);
}

const mtDump = extractBetween(dump, 'const manageTab=Vue.component', 'const playerTab');
const mtRepo = extractBetween(repo, 'const manageTab=Vue.component', 'const playerTab');
fs.writeFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/scripts/mt-dump.txt', mtDump);
fs.writeFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/scripts/mt-repo.txt', mtRepo);

const sendDump = extractBetween(dump, 'async sendCommand(e){', '},async onInput');
const sendRepo = extractBetween(repo, 'async sendCommand(e){', '},async onInput');
fs.writeFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/scripts/send-dump.txt', sendDump);
fs.writeFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/scripts/send-repo.txt', sendRepo);

console.log('manageTab dump', mtDump.length, 'repo', mtRepo.length);
console.log('sendCommand dump', sendDump.length, 'repo', sendRepo.length);

// find first diff in manageTab
for (let i = 0; i < Math.min(mtDump.length, mtRepo.length); i++) {
  if (mtDump[i] !== mtRepo[i]) {
    console.log('manageTab diff at', i);
    console.log('DUMP:', JSON.stringify(mtDump.substring(i, i + 200)));
    console.log('REPO:', JSON.stringify(mtRepo.substring(i, i + 200)));
    break;
  }
}

for (let i = 0; i < Math.min(sendDump.length, sendRepo.length); i++) {
  if (sendDump[i] !== sendRepo[i]) {
    console.log('sendCommand diff at', i);
    console.log('DUMP:', JSON.stringify(sendDump.substring(i, i + 300)));
    console.log('REPO:', JSON.stringify(sendRepo.substring(i, i + 300)));
    break;
  }
}
