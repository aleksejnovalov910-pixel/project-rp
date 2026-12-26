// ponytail: zone name parse + cinema queue skip logic (no game runtime)
const assert = require('assert');

function tryParseZone(zoneName) {
  const names = { EMS: 5, lspd: 1, Spawn: 57 };
  if (names[zoneName] != null) return names[zoneName];
  if (/^\d+$/.test(zoneName)) return Number(zoneName);
  return null;
}

assert.strictEqual(tryParseZone('EMS'), 5);
assert.strictEqual(tryParseZone('57'), 57);
assert.strictEqual(tryParseZone('nope'), null);

const queue = ['a', 'b'];
let current = null;
function skip() {
  current = queue.length ? queue.shift() : null;
}
skip();
assert.strictEqual(current, 'a');
assert.deepStrictEqual(queue, ['b']);
skip();
assert.strictEqual(current, 'b');
skip();
assert.strictEqual(current, null);

console.log('OK: admin mechanics smoke');
