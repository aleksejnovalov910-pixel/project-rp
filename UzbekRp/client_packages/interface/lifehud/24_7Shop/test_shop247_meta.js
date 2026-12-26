/** Runnable check: shop247 payload match + buyable. node test_shop247_meta.js */
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var dir = __dirname;

var ctx = { window: {}, console: console };
vm.runInNewContext(fs.readFileSync(path.join(dir, 'shop247DampCatalog.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(dir, 'shop247ProductMeta.js'), 'utf8'), ctx);

var raw = [
    { Id: 0, Name: 'Чипсы', Price: '50$', ItemId: 3 },
    { Id: 1, Name: 'Бургер', Price: '109$', ItemId: 6 },
    { Id: 4, Name: 'eCola', Price: '183$', ItemId: 9 },
];
var data = ctx.window.normalizeShop247Payload(raw);
var food = data.products.filter(function (p) { return p.categoryId === 'categoryFood'; });
var chips = food.find(function (p) { return p.name === 'Чипсы'; });
var cola = food.find(function (p) { return p.name === 'Кола'; });

if (!chips || !chips.buyable || chips.shopIndex !== 0) {
    throw new Error('chips buyable/shopIndex failed: ' + JSON.stringify(chips));
}
var fullRaw = ctx.window.SHOP247_DAMP_CATALOG.map(function (entry, index) {
    return { Id: index, Name: entry.name, Price: '100$', ItemId: entry.itemId };
});
fullRaw[4].Name = 'eCola';
var full = ctx.window.normalizeShop247Payload(fullRaw);
var fullCola = full.products.find(function (product) { return product.name === 'Кола'; });
if (!fullCola || !fullCola.buyable || fullCola.price !== 100 || fullCola.shopIndex !== 4) {
    throw new Error('cola match by eCola/itemId failed: ' + JSON.stringify(fullCola));
}
if (full.products.length !== ctx.window.SHOP247_DAMP_CATALOG.length
    || full.products.some(function (product) { return !product.buyable || product.shopIndex < 0; })) {
    throw new Error('catalog rows were dropped or made unavailable');
}
console.log('ok shop247 meta', { chips: chips.shopIndex, cola: fullCola.price });
