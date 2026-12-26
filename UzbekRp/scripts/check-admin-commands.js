const fs = require('fs');
const path = require('path');

const root = 'C:\\Users\\Admin\\Desktop\\Life5RP-repo\\dotnet\\resources\\NeptuneEvo';

function decode(buf) {
    // UTF-16LE sniff: NUL in second byte of ASCII text
    if (buf.length > 3 && buf[1] === 0 && buf[3] === 0) return buf.toString('utf16le');
    return buf.toString('utf8');
}

function walk(dir, out = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
            if (e.name === 'obj' || e.name === 'bin') continue;
            walk(p, out);
        } else if (e.name.endsWith('.cs')) out.push(p);
    }
    return out;
}

const files = walk(root);
const texts = files.map(f => ({ f, text: decode(fs.readFileSync(f)) }));

const ca = texts.find(t => t.f.endsWith('CommandsAccess.cs')).text;

// 1. AdminCommands constants
const constMap = {};
for (const m of ca.matchAll(/public const string (\w+) = "([^"]*)"/g))
    constMap[m[1]] = m[2];

// 2. DefaultAdminAccess block
const block = ca.match(/DefaultAdminAccess = JsonConvert\.SerializeObject\(new Dictionary<string, sbyte>\(\)\s*\{([\s\S]*?)\}\);/)[1];
const access = {};
for (const m of block.matchAll(/\{\s*AdminCommands\.(\w+)\s*,\s*(\d+)\s*\}/g))
    if (constMap[m[1]]) access[constMap[m[1]]] = +m[2];
for (const m of block.matchAll(/\{\s*"([^"]+)"\s*,\s*(\d+)\s*\}/g))
    access[m[1]] = +m[2];

// aliases from AdminCommandAliases
const aliases = {};
const aliasBlock = ca.match(/AdminCommandAliases = new Dictionary<string, string>[\s\S]*?\{([\s\S]*?)\};/)[1];
for (const m of aliasBlock.matchAll(/\{\s*AdminCommands\.(\w+)\s*,\s*AdminCommands\.(\w+)\s*\}/g))
    if (constMap[m[1]] && constMap[m[2]]) aliases[constMap[m[1]]] = constMap[m[2]];
const resolve = n => aliases[n.toLowerCase()] || n;

// LoginAccess entries
const loginAccess = new Set();
const laBlock = ca.match(/LoginAccess = new string\[\]\s*\{([\s\S]*?)\};/)[1];
for (const m of laBlock.matchAll(/AdminCommands\.(\w+)/g))
    if (constMap[m[1]]) loginAccess.add(constMap[m[1]]);

// 3. [Command] registrations (skip commented-out attributes)
const reg = {};
for (const { f, text } of texts) {
    for (const m of text.matchAll(/\[Command\(\s*(?:"([^"]+)"|AdminCommands\.(\w+))((?:[^\]\n]*)\]\s*(?:\r?\n\s*)*(?:public|private|internal)?\s*(?:static\s+)?(?:async\s+)?[\w<>\[\]]+\s+(\w+)\s*\(([^)]*)\))?/g)) {
        // commented line? look back to previous newline
        const lineStart = text.lastIndexOf('\n', m.index) + 1;
        if (text.slice(lineStart, m.index).includes('//')) continue;
        const name = m[1] || constMap[m[2]];
        if (!name) continue;
        const sig = m[4] ? `${m[4]}(${(m[5] || '').split(',').filter(s => s.trim()).length})` : '?';
        (reg[name] = reg[name] || []).push(`${path.basename(f)}:${sig}`);
    }
}

// 4. CanUseCmd call sites
const canUse = new Set();
for (const { text } of texts) {
    for (const m of text.matchAll(/CanUseCmd\(\s*player\s*,\s*(?:"([^"]+)"|AdminCommands\.(\w+))/g)) {
        const name = m[1] || constMap[m[2]];
        if (name) canUse.add(name);
    }
}

console.log('=== A. In DefaultAdminAccess but NO [Command] handler (dead everywhere) ===');
const missing = Object.keys(access).filter(k => !reg[k]).sort();
missing.forEach(k => console.log(`  ${k} (lvl ${access[k]})`));
console.log(`Total: ${missing.length}`);

console.log('\n=== B. CanUseCmd checked but NOT resolvable to DefaultAdminAccess ===');
const noAccess = [...canUse].map(k => resolve(k)).filter(k => !(k in access) && !loginAccess.has(k)).sort();
noAccess.forEach(k => console.log(`  ${k}`));
console.log(`Total: ${noAccess.length}`);

// B context: lines around each CanUseCmd call for the B names
console.log('\n=== B-context (gate before CanUseCmd call) ===');
const bSet = new Set(noAccess);
for (const { f, text } of texts) {
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const mm = lines[i].match(/CanUseCmd\(\s*player\s*,\s*(?:"([^"]+)"|AdminCommands\.(\w+))/);
        if (!mm) continue;
        const raw = mm[1] || constMap[mm[2]];
        if (!raw || !bSet.has(resolve(raw))) continue;
        const ctx = [];
        for (let j = Math.max(0, i - 3); j <= i; j++) {
            const t = lines[j].trim();
            if (t) ctx.push(t.length > 110 ? t.slice(0, 110) + '...' : t);
        }
        console.log(`  [${path.basename(f)}:${i + 1}] ${resolve(raw)}`);
        ctx.forEach(c => console.log(`      ${c}`));
    }
}

console.log('\n=== C. Duplicate [Command] registrations ===');
const dups = Object.entries(reg).filter(([, v]) => new Set(v.map(x => x.split(':')[0])).size > 1 || v.length > 1);
dups.forEach(([k, v]) => console.log(`  ${k}: ${[...new Set(v)].join(' | ')}`));
console.log(`Total: ${dups.length}`);

console.log(`\n=== Stats: access=${Object.keys(access).length} registered=${Object.keys(reg).length} canUse=${canUse.size}`);

// Self-check: exit 1 if any gap found (duplicate check excluded: block-comment false positives)
if (missing.length || noAccess.length) {
    console.error('\nFAIL: admin command coverage gaps detected');
    process.exit(1);
}
console.log('\nOK: every admin command has an access entry and a handler');
