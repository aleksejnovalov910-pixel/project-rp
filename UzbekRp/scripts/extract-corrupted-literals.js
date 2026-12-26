const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'dotnet/resources/NeptuneEvo');

function walk(dir, files = []) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (!fs.statSync(full).isDirectory()) {
            if (name.endsWith('.cs')) files.push(full);
        } else if (!['bin', 'obj'].includes(name)) walk(full, files);
    }
    return files;
}

const set = new Set();
for (const file of walk(ROOT)) {
    const content = fs.readFileSync(file, 'utf8');
    const re = /"([^"\n]*\uFFFD[^"\n]*)"/g;
    let m;
    while ((m = re.exec(content)) !== null) set.add(m[1]);
    const re2 = /\$"([^"\n]*\uFFFD[^"\n]*)"/g;
    while ((m = re2.exec(content)) !== null) set.add(m[1]);
}

console.log('Unique corrupted literals:', set.size);
[...set].sort().slice(0, 100).forEach((s) => console.log(JSON.stringify(s)));
