const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src_client', 'camera', 'other.js'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'client_packages', 'main.js'), 'utf8');

for (const marker of ['clothesShopPreview']) {
    assert(source.includes(marker), `source misses ${marker}`);
    assert(bundle.includes(marker), `client bundle is stale: ${marker}`);
}

console.log('clothes shop camera source and client bundle are in sync');
