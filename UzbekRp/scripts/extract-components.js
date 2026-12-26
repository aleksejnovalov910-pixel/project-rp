const fs = require('fs');
const dump = fs.readFileSync('c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/AdminConsole/console.js', 'utf8');
const repo = fs.readFileSync('c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js', 'utf8');

const components = [
  ['manageTab', 'const playerTab'],
  ['playerTab', 'const testTab'],
  ['vehicleTab', 'const reportTab'],
  ['teleportTab', 'var VEHICLE_LIST'],
  ['reportTab', 'const logTab'],
];

for (const [name, end] of components) {
  const start = `const ${name}=Vue.component("${name}"`;
  const di = dump.indexOf(start);
  const dj = dump.indexOf(end, di + start.length);
  const ri = repo.indexOf(start);
  const rj = repo.indexOf(end, ri + start.length);
  const dChunk = di >= 0 ? dump.substring(di, dj) : null;
  const rChunk = ri >= 0 ? repo.substring(ri, rj) : null;
  console.log(name, 'dump', dChunk?.length, 'repo', rChunk?.length, 'equal', dChunk === rChunk);
  if (dChunk !== rChunk && dChunk && rChunk) {
    fs.writeFileSync(`c:/Users/Administrator/Desktop/Life5RP-repo/scripts/${name}-dump.txt`, dChunk);
    fs.writeFileSync(`c:/Users/Administrator/Desktop/Life5RP-repo/scripts/${name}-repo.txt`, rChunk);
    // find button/action differences
    const btnDump = (dChunk.match(/actionAsync|sendCommand|@click/g) || []).length;
    const btnRepo = (rChunk.match(/actionAsync|sendCommand|@click/g) || []).length;
    console.log('  clicks dump/repo', btnDump, btnRepo);
  }
}
