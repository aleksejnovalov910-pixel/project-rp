const assert = require('node:assert');
const fs = require('node:fs');

const base = 'client_packages/interface/lifehud/orgContracts/orgContracts.';
const js = fs.readFileSync(base + 'js', 'utf8');
const css = fs.readFileSync(base + 'css', 'utf8');

assert(js.includes("items.push({ k: pick.k") && js.includes("item.offset >= 270 && item.offset <= 315"));
assert(css.includes('width: 600px;') && css.includes('height: 70px;') && css.includes('border: 4px solid #d69f27;'));
console.log('org contract arrow game: OK');
