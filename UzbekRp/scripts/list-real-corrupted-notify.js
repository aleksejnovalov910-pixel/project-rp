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
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    let blockComment = false;
    lines.forEach((line, i) => {
        if (line.includes('/*')) blockComment = true;
        if (blockComment) {
            if (line.includes('*/')) blockComment = false;
            return;
        }
        if (line.trim().startsWith('//')) return;
        if (!line.includes('\uFFFD')) return;
        if (!/Notify\.Send|SendCoolMsg/.test(line)) return;
        if (/LangFunc\.GetText/.test(line)) return;
        hits.push({ file: path.relative(ROOT, file), line: i + 1, text: line.trim() });
    });
}

console.log('Uncorrupted-active Notify/SendCoolMsg without LangFunc:', hits.length);
hits.forEach((h) => console.log(`${h.file}:${h.line} ${h.text.slice(0, 140)}`));
