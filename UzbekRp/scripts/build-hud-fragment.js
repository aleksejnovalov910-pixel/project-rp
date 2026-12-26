/**
 * Extracts HUD markup from LifeHud/index.html into hud.fragment.html
 * (everything inside #hudElement except #chat, #mMenuBlock, #embeddedMenus, #shop247Wrapper)
 */
const fs = require('fs');
const path = require('path');

const indexPath = process.argv[2] || path.join(__dirname, '..', '..', 'LifeHud', 'index.html');
const outPath = process.argv[3] || path.join(__dirname, '..', 'client_packages', 'interface', 'lifehud', 'hud.fragment.html');
const assetsDir = path.join(__dirname, '..', 'src_cef', 'src', 'lifehud', 'assets');
const lifeHudDir = path.dirname(outPath);

const html = fs.readFileSync(indexPath, 'utf8');
const startMarker = '<div id="hudElement">';
const startIdx = html.indexOf(startMarker);
if (startIdx === -1) throw new Error('hudElement not found');

let cursor = startIdx + startMarker.length;
const chatStart = html.indexOf('<div id="chat"', cursor);
const chatEnd = html.indexOf('</div>', html.indexOf('</ul>', html.indexOf('chat_messages', chatStart)));
if (chatStart !== -1 && chatEnd !== -1) {
    cursor = chatEnd + '</div>'.length;
}

const stopMarkers = [
    '<div id="mMenuBlock">',
    '<div id="embeddedMenus"',
    '<div id="shop247Wrapper"',
];
let endIdx = html.length;
for (const marker of stopMarkers) {
    const i = html.indexOf(marker, cursor);
    if (i !== -1 && i < endIdx) endIdx = i;
}

let fragment = html.slice(cursor, endIdx).trim();
fragment = fragment.replace(/<\/div>\s*$/i, '').trim();

fs.writeFileSync(outPath, fragment + '\n', 'utf8');
console.log('Wrote', outPath, '(' + fragment.length + ' chars)');

if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });
fs.writeFileSync(path.join(assetsDir, 'hud.fragment.html'), fragment + '\n', 'utf8');

const assetCopies = [
    ['embedded-menus.html', 'embedded-menus.html'],
    [path.join('Inventory', 'inventory.fragment.html'), 'inventory.fragment.html'],
    [path.join('24_7Shop', 'shop247.fragment.html'), 'shop247.fragment.html'],
];
for (const [srcRel, destName] of assetCopies) {
    const src = path.join(lifeHudDir, srcRel);
    const dest = path.join(assetsDir, destName);
    if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
        console.log('Copied', destName);
    }
}
console.log('Synced fragments to', assetsDir);
