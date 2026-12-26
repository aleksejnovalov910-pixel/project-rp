const fs = require('fs');
const dump = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/AdminConsole/console.js', 'utf8');
const repo = fs.readFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js', 'utf8');

function sliceBetween(s, start, end) {
  const i = s.lastIndexOf(start);
  if (i < 0) return null;
  const j = s.indexOf(end, i + start.length);
  return s.substring(i, j);
}

const parts = ['manageTab', 'playerTab', 'vehicleTab', 'teleportTab', 'reportTab'];
for (const p of parts) {
  const start = `const ${p}=Vue.component`;
  const end = p === 'reportTab' ? 'const logTab' : `const ${parts[parts.indexOf(p)+1] || 'logTab'}=Vue.component`;
  const d = sliceBetween(dump, start, end);
  const r = sliceBetween(repo, start, end);
  console.log(p, 'dump', d?.length, 'repo', r?.length, 'equal', d === r);
  if (d !== r) {
    fs.writeFileSync(`c:/Users/Administrator/Desktop/Life5RP-repo/scripts/${p}-dump.txt`, d || '');
    fs.writeFileSync(`c:/Users/Administrator/Desktop/Life5RP-repo/scripts/${p}-repo.txt`, r || '');
  }
}

// loadCommand handler
for (const [name, s] of [['dump', dump], ['repo', repo]]) {
  const idx = s.indexOf('client_browser_adminConsole_loadCommand');
  console.log(name, 'loadCommand:', s.substring(idx, idx + 250));
}

// sendCommand rpc vs serverAPI
const idx = repo.indexOf('async sendCommand(e)');
const chunk = repo.substring(idx, idx + 4000);
console.log('\nREPO sendCommand uses serverAPI:', chunk.includes('serverAPI.getAsync'));
console.log('REPO sendCommand uses rpc:', chunk.includes('rpc.callServer'));
