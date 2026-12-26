const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'dotnet/resources/NeptuneEvo/Core/Commands.cs');
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
let bc = false;
const set = new Set();
lines.forEach((line) => {
    if (line.includes('/*')) bc = true;
    if (bc) { if (line.includes('*/')) bc = false; return; }
    if (line.trim().startsWith('//')) return;
    if (!line.includes('\uFFFD')) return;
    if (!/Notify\.Send/.test(line)) return;
    const m = line.match(/"([^"]*\uFFFD[^"]*)"/) || line.match(/\$"([^"]*\uFFFD[^"]*)"/);
    if (m) set.add(m[1]);
});
console.log('unique', set.size);
[...set].sort().forEach((s) => console.log(JSON.stringify(s)));
