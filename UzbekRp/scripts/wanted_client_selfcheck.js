const assert = require('assert');
const fs = require('fs');
const path = require('path');

let wantedHandler;
const levels = [];

global.gm = {
    events: {
        add(name, handler) {
            if (name === 'client.charStore.Wanted') wantedHandler = handler;
        },
    },
};
global.mp = {
    game: {
        gameplay: {
            setFakeWantedLevel(level) {
                levels.push(level);
            },
        },
    },
};

require(path.join(__dirname, '..', 'src_client', 'fractions', 'wantedSystem.js'));

assert.strictEqual(typeof wantedHandler, 'function', 'wanted event handler is registered');
assert.match(
    fs.readFileSync(path.join(__dirname, '..', 'src_client', 'index.js'), 'utf8'),
    /require\(['"]\.\/fractions\/wantedSystem\.js['"]\)/,
    'wanted system is loaded by the client entry point',
);
[3, 0, 99, -2, '4', undefined].forEach(wantedHandler);
assert.deepStrictEqual(levels, [3, 0, 5, 0, 4, 0], 'levels are normalized for GTA HUD');

console.log('wanted client self-check: OK');
