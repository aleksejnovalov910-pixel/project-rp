// Runnable sanity checks for Life5RP bugfix wave (node tools/check_bugfix_wave1.js)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exitCode = 1;
  } else {
    console.log('ok:', msg);
  }
}

const wedding = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Quests/Wedding.cs'), 'utf8');
assert(/WeddingPrice\s*=\s*50_000/.test(wedding), 'WeddingPrice == 50000');

const gmenu = fs.readFileSync(path.join(root, 'src_client/lifehud/gmenuActions.js'), 'utf8');
assert(!/server_vehicle_sellCar[\s\S]{0,200}vehicleSelected\(\s*vehicle\s*,\s*3\s*\)/.test(gmenu), 'sellCar does not call vehicleSelected(..., 3)');
assert(/callPlayerSelected\(player,\s*'sellcar'\)/.test(gmenu), 'sellCar uses sellcar offer');

const house = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Houses/HouseManager.cs'), 'utf8');
assert(/id == 962/.test(house), 'house 962 price forced to 0');

console.log(process.exitCode ? 'CHECKS FAILED' : 'ALL CHECKS PASSED');
