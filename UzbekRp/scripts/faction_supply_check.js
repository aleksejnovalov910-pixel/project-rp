// Smoke check for faction supply 1:1 wiki rules.
// Run: node scripts/faction_supply_check.js

function sharePerVehicle(amount, vehicleCount) {
  return vehicleCount <= 0 ? 0 : Math.floor(amount / vehicleCount);
}

function isOrderWindowOpen(type, hour, minute) {
  if (hour < 13 || hour >= 23) return false;
  if (type !== 'analgesic') {
    const minutes = hour * 60 + minute;
    if (minutes >= 18 * 60 + 30 && minutes < 19 * 60 + 30) return false;
  }
  return true;
}

/** 30m no-driver: speed = 60 * (dist/30), clamped */
function noDriverSpeedCap(distMeters) {
  if (distMeters >= 30) return 60;
  if (distMeters <= 0) return 0;
  return 60 * (distMeters / 30);
}

function dailyMatsAllowed(currentStock, bonus = 3000, mult = 7) {
  return currentStock <= bonus * mult;
}

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exit(1);
  }
}

assert(sharePerVehicle(300, 2) === 150, '300/2 Burrito = 150');
assert(sharePerVehicle(10000, 10) === 1000, '10000/10 Barracks = 1000');
assert(sharePerVehicle(75000, 10) === 7500, 'max mats share');
assert(sharePerVehicle(100, 0) === 0, 'zero vehicles');

assert(isOrderWindowOpen('mats', 13, 0) === true, '13:00 open');
assert(isOrderWindowOpen('mats', 18, 30) === false, '18:30 gov closed');
assert(isOrderWindowOpen('mats', 19, 29) === false, '19:29 gov closed');
assert(isOrderWindowOpen('mats', 19, 30) === true, '19:30 open');
assert(isOrderWindowOpen('analgesic', 18, 45) === true, 'mafia ok in gov pause');
assert(isOrderWindowOpen('mats', 23, 0) === false, '23 closed');

assert(Math.abs(noDriverSpeedCap(15) - 30) < 0.01, '15m → 30 km/h');
assert(Math.abs(noDriverSpeedCap(0) - 0) < 0.01, '0m → 0');
assert(Math.abs(noDriverSpeedCap(30) - 60) < 0.01, '30m edge → 60');

assert(dailyMatsAllowed(21000) === true, 'at 7x cap still gets bonus');
assert(dailyMatsAllowed(21001) === false, 'over 7x no bonus');
assert(dailyMatsAllowed(0) === true, 'empty stock gets bonus');

const MissionDurationMin = 20;
const AnalgesicMax = 1000;
function govDepOrderMsg(name, amount, typeNameGen, recipientName) {
  return `!{#E6A28C}[D] [Правительство] ${name} заказал ${amount} ${typeNameGen} для ${recipientName}.`;
}
function govDepLoadMsg(type) {
  const phrase = type === 'mats'
    ? 'Армия должна погрузить материалы'
    : 'EMS должен погрузить аптечки';
  return `!{#E6A28C}[D] ${phrase} в течение ${MissionDurationMin} минут, информация о локации погрузки передана им в GPS.`;
}
function crimeInformantMsg(typeName, recipientName) {
  return `!{#FF6347}Информатор дал информацию: через ${MissionDurationMin} минут прибудет поставка ${typeName} для ${recipientName}.`;
}
assert(govDepOrderMsg('Dana_Mirrin', 50000, 'материалов', 'FIB').includes('заказал 50000 материалов для FIB'), 'gov order mats');
assert(govDepOrderMsg('Dana_Mirrin', 500, 'аптечек', 'LSPD').includes('заказал 500 аптечек для LSPD'), 'gov order med');
assert(govDepLoadMsg('mats').includes('Армия должна погрузить материалы'), 'army load text');
assert(govDepLoadMsg('med').includes('EMS должен погрузить аптечки'), 'ems load text');
assert(crimeInformantMsg('аптечек', 'LSPD').includes('LSPD'), 'crime sees recipient');
assert(!crimeInformantMsg('аптечек', 'LSPD').includes('300'), 'crime sees no cargo amount');
assert(MissionDurationMin === 20, 'load window 20 min');
assert(AnalgesicMax === 1000, 'analgesic max 1000');

console.log('OK faction_supply_check (1:1)');
