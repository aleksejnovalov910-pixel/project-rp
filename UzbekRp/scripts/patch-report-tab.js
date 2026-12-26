const fs = require('fs');

const consolePath = 'c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js';
const reportTabPath = 'c:/Users/Administrator/Desktop/Life5RP-repo/scripts/reportTab-new.js';

let consoleJs = fs.readFileSync(consolePath, 'utf8');
const newReportTab = fs.readFileSync(reportTabPath, 'utf8').trim();

const startMarker = 'const reportTab=Vue.component("reportTab"';
const endMarker = 'function console_reportNewMessage';

const startIdx = consoleJs.indexOf(startMarker);
const endIdx = consoleJs.indexOf(endMarker, startIdx);

if (startIdx < 0 || endIdx < 0) {
  console.error('reportTab markers not found', { startIdx, endIdx });
  process.exit(1);
}

consoleJs = consoleJs.slice(0, startIdx) + newReportTab + consoleJs.slice(endIdx);
fs.writeFileSync(consolePath, consoleJs);

require('child_process').execSync(`node --check "${consolePath.replace(/\//g, '\\\\')}"`, { stdio: 'inherit' });
console.log('Patched reportTab OK');
