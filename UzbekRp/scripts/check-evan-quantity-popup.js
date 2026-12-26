// ponytail: Evan dump flow — items carry Количество params, no intermediate Купить screen
const assert = require('assert');

function buildShopAnswers(hasLeaderItems) {
    const answers = [
        ['action', 'Генератор помех', ['Количество']],
        ['action', 'Отмычки', ['Количество']],
        ['action', 'Стяжки', ['Количество']],
        ['action', 'Мешок', ['Количество']],
    ];
    if (hasLeaderItems) {
        answers.push(['action', 'Комплект для ЭМИ']);
        answers.push(['action', 'Ключ-карта']);
    }
    answers.push(['action', '[ Не мешать ]']);
    return answers;
}

const basic = buildShopAnswers(false);
assert.strictEqual(basic.length, 5);
assert.deepStrictEqual(basic[0][2], ['Количество']);
assert.strictEqual(basic[4][1], '[ Не мешать ]');

const leader = buildShopAnswers(true);
assert.strictEqual(leader.length, 7);
assert.strictEqual(leader[4][1], 'Комплект для ЭМИ');
assert.strictEqual(leader[4][2], undefined);

console.log('ok');
