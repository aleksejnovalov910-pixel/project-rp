// ponytail: one check — Spank + org junk bag weights
const { getItemUnitWeightKg } = require('./inventoryConvert.js');

const junkUnit = getItemUnitWeightKg(800, { functionType: 0 });
if (junkUnit !== 4.9) {
    console.error('FAIL OrgJunkBag weight', junkUnit, 'expected 4.9');
    process.exit(1);
}

const spankUnit = getItemUnitWeightKg(32, { functionType: 6 });
const spank500 = Math.round(spankUnit * 500 * 100) / 100;

console.assert(spankUnit === 0.01, `Spank unit expected 0.01, got ${spankUnit}`);
console.assert(spank500 === 5, `500 Spank expected 5 kg, got ${spank500}`);
console.assert(spank500 <= 10, '500 Spank must fit in 10 kg inventory');
console.log('test_inventoryWeight: ok');
