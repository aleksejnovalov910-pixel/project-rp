const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'dotnet');

function walk(dir, files = []) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            if (name === 'bin' || name === 'obj') continue;
            walk(full, files);
        } else if (name.endsWith('.cs')) files.push(full);
    }
    return files;
}

const hits = [];
for (const file of walk(ROOT)) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
        if (line.includes('\uFFFD')) {
            hits.push({ file: path.relative(ROOT, file), line: i + 1, text: line.trim().slice(0, 160) });
        }
    });
}

console.log('Total lines with U+FFFD:', hits.length);
hits.slice(0, 80).forEach((h) => console.log(`${h.file}:${h.line} ${h.text}`));
