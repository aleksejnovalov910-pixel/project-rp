const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'dotnet/resources/NeptuneEvo/Core/Commands.cs');
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
let bc = false;
lines.forEach((line, i) => {
    if (line.includes('/*')) bc = true;
    if (bc) { if (line.includes('*/')) bc = false; return; }
    if (line.trim().startsWith('//')) return;
    if (!line.includes('\uFFFD')) return;
    if (!/Notify\.Send|SendChatMessage|AdminLog|Trigger\.Send/.test(line)) return;
    console.log((i + 1) + ': ' + line.trim().slice(0, 160));
});
