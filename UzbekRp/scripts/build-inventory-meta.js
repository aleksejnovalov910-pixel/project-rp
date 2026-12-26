/**
 * Builds compact item metadata for LifeHud inventory (CEF + client).
 * Run: node scripts/build-inventory-meta.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srcPath = path.join(root, 'json', 'itemsInfo.js');
const src = fs.readFileSync(srcPath, 'utf8');

const meta = {};
const itemLineRe = /\[ItemId\.(\w+)\]:\s*\{"Name":"([^"]*)","Description":"[^"]*","Icon":"([^"]*)","Type":"[^"]*","Stack":(\d+),"functionType":(\d+)\}/g;
let m;
while ((m = itemLineRe.exec(src)) !== null) {
    meta[m[1]] = { name: m[2], icon: m[3], stack: Number(m[4]), functionType: Number(m[5]) };
}

const idMap = {};
const idBlockStart = src.indexOf('export const ItemId = {');
const idBlockEnd = src.indexOf('export const itemsInfo = {');
if (idBlockStart >= 0 && idBlockEnd > idBlockStart) {
    const idBlock = src.slice(idBlockStart, idBlockEnd);
    const idRe = /^\s*(\w+):\s*(-?\d+)/gm;
    let im;
    while ((im = idRe.exec(idBlock)) !== null) {
        idMap[im[1]] = Number(im[2]);
    }
}

const byId = {};
Object.keys(idMap).forEach((name) => {
    const id = idMap[name];
    const row = meta[name];
    if (row) byId[String(id)] = row;
});

const outDir = path.join(root, 'client_packages', 'interface', 'lifehud', 'Inventory');
const clientOut = path.join(root, 'src_client', 'lifehud', 'inventoryItemsMeta.json');

const jsBody = `window.__inventoryItemsMeta = ${JSON.stringify(byId)};\n`;
fs.writeFileSync(path.join(outDir, 'itemsMeta.js'), jsBody, 'utf8');
fs.writeFileSync(clientOut, JSON.stringify(byId), 'utf8');

console.log('[build-inventory-meta] items:', Object.keys(byId).length);
