const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, '../client_packages/interface/lifehud/index.html');
const outPath = path.join(__dirname, '../client_packages/interface/lifehud/hud.fragment.html');

const html = fs.readFileSync(indexPath, 'utf8');
const start = html.indexOf('<div id="hudElement">');
const embed = html.indexOf('<div id="embeddedMenus"');
if (start < 0 || embed < 0) {
    console.error('markers not found', start, embed);
    process.exit(1);
}

let chunk = html.slice(start, embed);
chunk = chunk.replace(/^<div id="hudElement">\s*/, '');

const skipIds = ['chat', 'mMenuBlock', 'playerTargetMenuBlock', 'shop247Wrapper'];
const lines = chunk.split(/\r?\n/);
const out = [];
let skipping = false;
let skipDepth = 0;

for (const line of lines) {
    if (!skipping) {
        for (const id of skipIds) {
            if (line.includes(`id="${id}"`)) {
                skipping = true;
                skipDepth = 0;
                break;
            }
        }
    }
    if (skipping) {
        skipDepth += (line.match(/<div/g) || []).length;
        skipDepth -= (line.match(/<\/div>/g) || []).length;
        if (skipDepth <= 0) skipping = false;
        continue;
    }
    out.push(line);
}

const fragment = out.join('\n').trim();
fs.writeFileSync(outPath, fragment);
console.log('wrote', outPath, fragment.length, 'chars', out.length, 'lines');
