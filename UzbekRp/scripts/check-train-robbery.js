// Smoke asserts for train robbery redesign constants / flow.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function assert(cond, msg) {
    if (!cond) throw new Error(msg);
}

const trainCs = fs.readFileSync(
    path.join(root, 'dotnet/resources/NeptuneEvo/Core/TrainRobbery.cs'),
    'utf8',
);
const client = fs.readFileSync(
    path.join(root, 'src_client/fractions/trainRobbery.js'),
    'utf8',
);
const supply = fs.readFileSync(
    path.join(root, 'dotnet/resources/NeptuneEvo/Fractions/FactionSupplyManager.cs'),
    'utf8',
);
const unloadClient = fs.readFileSync(
    path.join(root, 'client_packages/factionSupplyUnload.js'),
    'utf8',
);

assert(/TrainMaxHp\s*=\s*10000/.test(trainCs), 'TrainMaxHp must be 10000');
assert(/MaxDamagePerHit\s*=\s*500/.test(trainCs), 'MaxDamagePerHit must be 500');
assert(/MaxTruckCrates\s*=\s*150/.test(trainCs), 'MaxTruckCrates must be 150');
assert(/MatsPerCrate\s*=\s*10/.test(trainCs), 'MatsPerCrate must be 10');
assert(/MoneyPerCrate\s*=\s*500/.test(trainCs), 'MoneyPerCrate must be 500');
assert(/WeaponChancePercent\s*=\s*5/.test(trainCs), 'WeaponChancePercent must be 5');
assert(/PickupMs\s*=\s*7000/.test(trainCs), 'PickupMs must be 7000');
assert(/RepairMs\s*=\s*30000/.test(trainCs), 'RepairMs must be 30000');
assert(/VehicleHash\.Mule/.test(trainCs), 'heist truck must be Mule');
assert(/TrainRobberyBox/.test(trainCs), 'TrainRobberyBox attachment');
assert(/Транспорт: \|v\|/.test(trainCs), 'chat GPS icon for matka');
assert(/Поезд: \|v\|/.test(trainCs), 'chat GPS icon for train');
assert(/SendGovStopAlert/.test(trainCs), 'gov alert after stop');
assert(!/SendGovAttackAlert/.test(trainCs), 'no early gov alert on first shot');
assert(/DepositRewards\(fractionId, heist\.CratesLoaded\)/.test(trainCs), 'no participant multiplier');
assert(/FactionSupplyManager\.IsAtDedicatedUnloadPoint/.test(trainCs), 'dedicated unload point');
assert(/isTrainRobberyTruck/.test(trainCs), 'shared truck flag');
assert(/ShouldCancelTrainPvpDamage/.test(trainCs), 'combat zone border block');

assert(client.includes('server.trainRobbery.sector'), 'client submits sector');
assert(client.includes('trainRobberyAllowsSafezoneDamage'), 'client safezone bypass');
assert(client.includes('MAX_TRUCK_CRATES'), 'client truck cap');
assert(client.includes('COMBAT_HALF'), 'client combat box');

assert(/FactionSupplyUnload/.test(supply), 'dedicated unload colshape');
assert(/DedicatedUnloadPoints/.test(supply), '18 unload points');
assert(supply.match(/new UnloadPoint/g).length === 18, '18 named unload points');
assert(/IS_SUPPLY_TRUCK/.test(unloadClient), 'client supply truck markers');
assert(/isTrainRobberyTruck/.test(unloadClient), 'client train truck markers');
assert(/isGunShopRobberyTruck/.test(unloadClient), 'client gunshop truck markers');
assert(/getPedInSeat\(-1\)/.test(unloadClient), 'client driver-only unload markers');

console.log('check-train-robbery: ok');
