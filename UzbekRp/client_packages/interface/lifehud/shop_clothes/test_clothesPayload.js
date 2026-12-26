const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const item = {
    Id: 7,
    Variation: 107,
    TName: '',
    Textures: [0, 2],
    Torso: 15,
};

class PackageXhr {
    open() {}
    send() {
        this.status = 0;
        this.responseText = JSON.stringify({ 7: item });
    }
}

const context = {
    window: {},
    XMLHttpRequest: PackageXhr,
};
vm.runInNewContext(fs.readFileSync(__dirname + '/clothesPayload.js', 'utf8'), context);

const payload = context.window.buildClothesShopPayload(
    true,
    JSON.stringify(['Tops']),
    JSON.stringify({ Tops: [[7, 500]] }),
    0,
);

assert.strictEqual(payload.list[0].clothes[4], 'Верхняя одежда #7');
assert.strictEqual(payload.catalog[0].variation, 107);
assert.deepStrictEqual(Array.from(payload.catalog[0].textures), [0, 2]);
console.log('shop clothes payload: ok');
