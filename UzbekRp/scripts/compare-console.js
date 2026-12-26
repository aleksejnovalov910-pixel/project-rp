const fs = require('fs');
const dump = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/AdminConsole/console.js', 'utf8');
const repo = fs.readFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js', 'utf8');

function extractBetween(s, start, end) {
  const i = s.indexOf(start);
  if (i < 0) return null;
  const j = s.indexOf(end, i + start.length);
  return s.substring(i, j + end.length);
}

const sendDump = extractBetween(dump, 'async sendCommand(e){', '},async onInput');
const sendRepo = extractBetween(repo, 'async sendCommand(e){', '},async onInput');
console.log('sendCommand equal:', sendDump === sendRepo);
if (sendDump !== sendRepo) {
  console.log('DUMP len', sendDump?.length, 'REPO len', sendRepo?.length);
}

// tabs
const tabsDump = dump.match(/tabs:\[\{name:"[^"]+",template:\w+\}[^\]]+\]/);
const tabsRepo = repo.match(/tabs:\[\{name:"[^"]+",template:\w+\}[^\]]+\]/);
console.log('DUMP tabs:', tabsDump?.[0]);
console.log('REPO tabs:', tabsRepo?.[0]);

// playerTab buttons
const ptDump = extractBetween(dump, 'const playerTab=Vue.component', 'const testTab');
const ptRepo = extractBetween(repo, 'const playerTab=Vue.component', 'const testTab');
console.log('playerTab equal:', ptDump === ptRepo);

// manageTab template start
const mtDump = extractBetween(dump, 'const manageTab=Vue.component', 'const playerTab');
const mtRepo = extractBetween(repo, 'const manageTab=Vue.component', 'const playerTab');
console.log('manageTab equal:', mtDump === mtRepo);

// modal in AdminConsole class
const modalDump = dump.includes('promiseModal');
const modalRepo = repo.includes('promiseModal');
console.log('modal:', modalDump, modalRepo);
