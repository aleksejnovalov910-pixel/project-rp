const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const casino = read('src_client/newCasino/casino/casino.js');
const casinoUi = read('client_packages/cef/Casino/Roullete/index.html');
const casinoCss = read('client_packages/cef/Casino/Roullete/assets/css/casinobet.css');
const casinoUiJs = read('client_packages/cef/Casino/Roullete/assets/js/casinobet.js');
const casinoServer = read('dotnet/resources/NeptuneEvo/Casino/DiamondCasino.cs');
const newbie = read('src_client/lifehud/newbieQuestBridge.js');
const newbieServer = read('dotnet/resources/NeptuneEvo/Quests/Main/NewbieQuestHelper.cs');

assert.ok(!casino.includes('screen2dToWorld3d'));
assert.ok(casino.includes('const localX = 0.35 + ((cursorX / res.x) * 2 - 1) * halfWidth'));
assert.ok(casino.includes('const localY = (1 - (cursorY / res.y) * 2) * halfHeight'));
assert.ok(casino.includes('getClosestChipSpot(tablePosition)'));
assert.ok(!casino.includes('isRouletteRightClick'));
assert.ok(!casino.includes('server_remove_roulette_bet'));
assert.ok(casino.includes('setTimeout(hideRouletteChairs, 10000);'));
assert.ok(!casino.includes('getGamePool("CObject")'));
assert.ok(casino.includes('createModelHide(table.x, table.y, table.z, 2.2'));
assert.ok(casino.includes('if (i > 37 && i < 142) continue;'));
assert.ok(!casino.includes('let betObject'));
assert.ok(!casino.includes('rouletteCamera.setCoord'));
assert.ok(casino.includes("mp.events.add('bet_roulette', function(table, spot, chips)"));
const startRoulette = casino.slice(casino.indexOf("mp.events.add('start_roulette'"), casino.indexOf("mp.events.add('stop_roulette'"));
assert.ok(!startRoulette.includes('casino.hide()'));
assert.ok(!casinoUi.includes('ПКМ — убрать'));
assert.ok(casinoUi.includes('class="bet-delta"'));
assert.ok(casinoCss.includes('chip1.png'));
assert.ok(casinoCss.includes('font-family: "Geometria Regular"'));
assert.ok(casinoCss.includes('fonts/geometria/Geometria.ttf'));
assert.ok(!casinoUi.includes('fonts.googleapis.com'));
assert.ok(fs.existsSync(path.join(root, 'client_packages/cef/Casino/Roullete/assets/images/casino/chip1.png')));
assert.ok(casinoUiJs.includes('showBet(chips)'));
assert.ok(casinoServer.includes('playerBets.Count >= 3'));
assert.ok(casinoServer.includes('playerBets.Any(bet => bet.Spot == spot)'));
assert.ok(casinoServer.includes('(spot > 37 && spot < 142)'));
assert.ok(casinoServer.includes('bet.Spot >= 130 && bet.Spot <= 141'));
assert.ok(!casinoServer.includes('Ваши ставки проиграли'));
assert.ok(!casinoServer.includes('Вы выиграли {prize} фишек'));
assert.ok(casinoServer.includes('"bet_roulette", table, spot, chips'));
const spinMethod = casinoServer.slice(casinoServer.indexOf('public static void Spin'), casinoServer.indexOf('public static void Roulette'));
assert.ok(!spinMethod.includes('UpdateCasinoRecentNumbersGUI'));
assert.ok(casinoServer.indexOf('SleepInterruptible(25000);') < casinoServer.lastIndexOf('UpdateCasinoRecentNumbersGUI(seatPlayer)'));
assert.ok(newbie.includes('[0, 150, 400, 1000, 2500, 5000]'));

const restoreHud = newbieServer.slice(
    newbieServer.indexOf('public static void RestoreHudOnSpawn'),
    newbieServer.indexOf('public static void PersistQuestProgress')
);
assert.ok(restoreHud.includes('characterData.QuestsData'));
assert.ok(!restoreHud.includes('player.GetQuest()'));
assert.ok(restoreHud.includes('Trigger.ClientEvent('));

console.log('Roulette and newbie HUD smoke checks passed');
