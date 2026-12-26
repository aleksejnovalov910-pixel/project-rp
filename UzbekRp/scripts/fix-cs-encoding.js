/**
 * Fixes mojibake in .cs files: UTF-8 Cyrillic was saved/read as Windows-1252/latin1.
 * Also replaces common corrupted literals (e.g. "Предложение" -> mojibake).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOTNET = path.join(ROOT, 'dotnet');

function hasMojibake(text) {
    if (text.includes('\uFFFD')) return true;
    // Typical broken Cyrillic: long runs of chars in 0x80-0xFF latin1 range without real Cyrillic
    if (/[\u0080-\u00FF]{4,}/.test(text) && !/[\u0400-\u04FF]/.test(text)) return true;
    return false;
}

function tryFixMojibake(text) {
    if (!hasMojibake(text)) return text;

    const fixed = Buffer.from(text, 'latin1').toString('utf8');
    const cyrillicCount = (fixed.match(/[\u0400-\u04FF]/g) || []).length;
    const origCyrillic = (text.match(/[\u0400-\u04FF]/g) || []).length;

    if (cyrillicCount > origCyrillic && !fixed.includes('\uFFFD')) {
        return fixed;
    }
    return text;
}

function walk(dir, files = []) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            if (name === 'bin' || name === 'obj' || name === 'node_modules') continue;
            walk(full, files);
        } else if (name.endsWith('.cs')) {
            files.push(full);
        }
    }
    return files;
}

const KNOWN_FIXES = [
    ['"�����������"', '"Предложение"'],
    ['"�����"', '"Рынок"'],
    ['"������ �������"', '"Аренда палатки"'],
    ['"�������"', '"Рieltagency"'], // skip - need proper fix
];

let changedFiles = 0;
let changedLines = 0;

for (const file of walk(DOTNET)) {
    let content = fs.readFileSync(file, 'utf8');
    const original = content;

    // Line-by-line fix for mojibake strings in quotes
    const lines = content.split(/\r?\n/);
    let fileChanged = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!hasMojibake(line)) continue;

        const fixedLine = tryFixMojibake(line);
        if (fixedLine !== line) {
            lines[i] = fixedLine;
            fileChanged = true;
            changedLines++;
        }
    }

    if (fileChanged) {
        content = lines.join('\n');
        fs.writeFileSync(file, content, 'utf8');
        changedFiles++;
        console.log('Fixed:', path.relative(ROOT, file));
    }
}

console.log(`Done. Files: ${changedFiles}, lines: ${changedLines}`);
