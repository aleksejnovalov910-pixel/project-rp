const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', 'dotnet');

function walk(dir, files = []) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (!fs.statSync(full).isDirectory()) {
            if (name.endsWith('.cs') && name !== 'Commands.cs') files.push(full);
        } else if (!['bin', 'obj'].includes(name)) walk(full, files);
    }
    return files;
}

const set = new Set();
for (const file of walk(ROOT)) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    let bc = false;
    for (const line of lines) {
        if (line.includes('/*')) bc = true;
        if (bc) { if (line.includes('*/')) bc = false; continue; }
        if (line.trim().startsWith('//')) continue;
        if (!line.includes('\uFFFD')) continue;
        if (!/Notify\.Send|SendCoolMsg/.test(line)) continue;
        if (/LangFunc\.GetText/.test(line)) continue;
        const m = line.match(/"([^"]*\uFFFD[^"]*)"/) || line.match(/\$"([^"]*\uFFFD[^"]*)"/);
        if (m) set.add(m[1]);
    }
}

[...set].sort().forEach((s) => console.log(JSON.stringify(s)));
