const fs = require('fs');
const d = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/AdminConsole/console.js', 'utf8');
const r = fs.readFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js', 'utf8');

function extractPlayerTab(s) {
  const key = 'Vue.component("playerTab"';
  const i = s.indexOf(key);
  const j = s.indexOf('const testTab=Vue.component', i);
  return s.substring(i, j);
}

const pd = extractPlayerTab(d);
const pr = extractPlayerTab(r);
console.log('playerTab equal:', pd === pr);
if (pd !== pr) {
  const btns = (s) => [...s.matchAll(/actionAsync\('([^']+)'/g)].map(m => m[1]);
  console.log('dump actions:', btns(pd));
  console.log('repo actions:', btns(pr));
}

// verify tabs structure
for (const name of ['vehicleTab', 'reportTab', 'manageTab', 'teleportTab']) {
  const marker = `const ${name}=Vue.component("${name}"`;
  console.log(name, 'found', r.includes(marker));
}

const vi = r.indexOf('const vehicleTab');
const ri = r.indexOf('const reportTab', vi);
const li = r.indexOf('const logTab', ri);
console.log('vehicle->report bytes', ri - vi, 'report->log bytes', li - ri);
