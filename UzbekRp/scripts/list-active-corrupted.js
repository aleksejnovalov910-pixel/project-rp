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

function isCommentLine(line) {
    const t = line.trim();
    return t.startsWith('//') || t.startsWith('*') || t.startsWith('/*');
}

const hits = [];
for (const file of walk(ROOT)) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
        if (!line.includes('\uFFFD')) return;
        if (isCommentLine(line)) return;
        if (!/(Notify\.Send|SendCoolMsg|Trigger\.SendChatMessage|sendFractionMessage|CreateTextLabel|CreateQuest|Notify\.SendToAll)/.test(line)) return;
        hits.push({ file: path.relative(ROOT, file), line: i + 1, text: line.trim() });
    });
}

console.log('Active corrupted user-facing lines:', hits.length);
hits.forEach((h) => console.log(`${h.file}:${h.line}\n  ${h.text}\n`));
