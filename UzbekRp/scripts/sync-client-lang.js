/**
 * Sync src_client/lang/ru.js from dotnet Localization/Lang/LibraryRu.cs
 * and hardcoded Notify.Send / SendCoolMsg strings from server .cs files.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LIBRARY_RU = path.join(ROOT, 'dotnet/resources/Localization/Lang/LibraryRu.cs');
const RU_JS = path.join(ROOT, 'src_client/lang/ru.js');
const DOTNET = path.join(ROOT, 'dotnet');

function escapeJsString(s) {
    return s
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '')
        .replace(/\n/g, '\\n');
}

function parseLibraryRu(content) {
    const entries = new Map();
    const re = /RuText\[DataName\.[^\]]+\]\s*=\s*"((?:[^"\\]|\\.)*)"\s*;/g;
    let m;
    while ((m = re.exec(content)) !== null) {
        const raw = m[1]
            .replace(/\\n/g, '\n')
            .replace(/\\r/g, '\r')
            .replace(/\\t/g, '\t')
            .replace(/\\"/g, '"')
            .replace(/\\\\/g, '\\');
        if (raw.trim()) entries.set(raw, raw);
    }
    return entries;
}

function extractQuotedStrings(content) {
    const found = [];
    const patterns = [
        /Notify\.Send\([^;]+,\s*"((?:[^"\\]|\\.)*)"\s*,/g,
        /SendCoolMsg\([^,]+,\s*"((?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"\s*,\s*(?:\$?"|\{)/g,
    ];

    let m;
    while ((m = patterns[0].exec(content)) !== null) {
        found.push(unescapeCs(m[1]));
    }
    while ((m = patterns[1].exec(content)) !== null) {
        found.push(unescapeCs(m[1]));
        found.push(unescapeCs(m[2]));
    }
    return found;
}

function unescapeCs(s) {
    return s
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\r')
        .replace(/\\t/g, '\t')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\');
}

function walkCs(dir, files = []) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            if (name === 'bin' || name === 'obj') continue;
            walkCs(full, files);
        } else if (name.endsWith('.cs')) {
            files.push(full);
        }
    }
    return files;
}

function parseExistingRuJs(content) {
    const entries = new Map();
    const re = /^\s*'((?:\\.|[^'\\])*)'\s*:\s*'((?:\\.|[^'\\])*)'\s*,?\s*$/gm;
    let m;
    while ((m = re.exec(content)) !== null) {
        const key = m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
        const val = m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
        entries.set(key, val);
    }
    return entries;
}

// --- main ---
const libraryContent = fs.readFileSync(LIBRARY_RU, 'utf8');
const merged = parseLibraryRu(libraryContent);

// Preserve existing client-only entries
if (fs.existsSync(RU_JS)) {
    const existing = parseExistingRuJs(fs.readFileSync(RU_JS, 'utf8'));
    for (const [k, v] of existing) {
        if (!merged.has(k)) merged.set(k, v);
    }
}

// Add hardcoded server strings (skip mojibake)
for (const file of walkCs(path.join(DOTNET, 'resources'))) {
    const content = fs.readFileSync(file, 'utf8');
    for (const s of extractQuotedStrings(content)) {
        if (!s || s.length < 2) continue;
        if (/[\uFFFD]/.test(s)) continue;
        if (/^[\u0080-\u00FF\s]+$/.test(s) && !/[\u0400-\u04FF]/.test(s)) continue;
        if (!merged.has(s)) merged.set(s, s);
    }
}

// Y/N offer templates (identity for ru)
const offerExtras = [
    'Предложение',
    'Подтверждение',
    'Y/N - принять/отклонить',
    'Y/N - принять/отказаться',
    'Игрок хочет обменяться на недвижимость. Y/N - принять/отклонить',
    'Игрок хочет обменяться на бизнес. Y/N - принять/отклонить',
    'Игрок ({0}) хочет обменяться на т/с. Y/N - принять/отклонить',
    'гражданин ({0}) предложил Вам обменяться предметами. Y/N - принять/отклонить',
    'гражданин ({0}) хочет {1}. Y/N - принять/отклонить',
    'гражданин ({0}) хочет Вам {1}. Y/N - принять/отклонить',
    'гражданин ({0}) хочет с Вами {1}. Y/N - принять/отклонить',
    'Гражданин ({0}) хочет пожать Вам руку. Y/N - принять/отклонить',
    'Гражданин [{0}] хочет устроить с Вами уличную гонку на ${1}. Y/N - принять/отклонить',
    'Гражданин [{0}] хочет показать {1}. Y/N - принять/отклонить',
    'Игрок ({0}) заставляет вас поднять руки. Вы желаете подчиниться требованиям и поднять руки? Y/N - принять/отклонить',
    'Игрок #{0} предлагает вступить вам в группу!',
    'Вызов на гонку',
    'Поднять руки',
    'Парная анимация',
    'Рукопожатие!',
    'Вступить в группу!',
];
for (const s of offerExtras) merged.set(s, s);

const sorted = [...merged.entries()].sort((a, b) => a[0].localeCompare(b[0], 'ru'));

const lines = ['export default {'];
for (const [k, v] of sorted) {
    lines.push(`    '${escapeJsString(k)}': '${escapeJsString(v)}',`);
}
lines.push('};');
lines.push('');

fs.writeFileSync(RU_JS, lines.join('\n'), 'utf8');
console.log(`Wrote ${RU_JS} with ${sorted.length} entries.`);
