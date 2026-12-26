// ponytail: smoke for AdminRestrictionRepository key/expiry logic (no game runtime)
const assert = require('assert');

function key(uuid, type) {
  return `${uuid}:${type}`;
}

function isActive(map, uuid, type, now = Date.now()) {
  const k = key(uuid, type);
  const e = map[k];
  if (!e) return false;
  if (e.until > now) return true;
  delete map[k];
  return false;
}

const map = {};
const now = Date.now();
map[key(10, 1)] = { until: now + 60_000 };
map[key(10, 2)] = { until: now - 1 };

assert.strictEqual(isActive(map, 10, 1, now), true);
assert.strictEqual(isActive(map, 10, 2, now), false);
assert.strictEqual(map[key(10, 2)], undefined);
assert.strictEqual(isActive(map, 11, 1, now), false);

console.log('OK: admin restriction key/expiry smoke');
