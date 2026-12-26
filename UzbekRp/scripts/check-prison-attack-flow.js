/**
 * Smoke check: fort/prison attack wiring (constants + event names).
 * Run: node scripts/check-prison-attack-flow.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let failed = 0;

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failed++;
  } else {
    console.log('OK:', msg);
  }
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

const fortCs = read('dotnet/resources/NeptuneEvo/Core/FortZancudoAttack.cs');
const prisonCs = read('dotnet/resources/NeptuneEvo/Core/PrisonAttack.cs');
const fortJs = read('src_client/fractions/fortZancudoAttack.js');
const prisonJs = read('src_client/fractions/prisonAttack.js');
const indexJs = read('src_client/index.js');
const evanCs = read('dotnet/resources/NeptuneEvo/Core/EvanShop.cs');
const mainCs = read('dotnet/resources/NeptuneEvo/Main.cs');
const prisonFracCs = read('dotnet/resources/NeptuneEvo/Fractions/Prison.cs');
const gmenuCfg = read('client_packages/interface/lifehud/GMenu/js/gMenuConfig.js');
const gmenuAct = read('src_client/lifehud/gmenuActions.js');
const hints = read('src_cef/src/lifehud/enterHints.js');
const colshape = read('dotnet/resources/NeptuneEvo/Functions/CustomColShape.cs');

assert(fortCs.includes('-2250.45f'), 'FZ EMP at downtown coords');
assert(fortCs.includes('-2405.72f'), 'FZ repair panel coords');
assert(fortCs.includes('FortZancudoRepairPanel'), 'FZ repair colshape enum usage');
assert(fortCs.includes('PORT_OF_LS_HEIST_FORT_ZANCUDO_ALARMS'), 'FZ alarm on begin/end');
assert(fortJs.includes('setLightsState'), 'FZ client lights');
assert(fortJs.includes('client.fortZancudoAttack.start'), 'FZ client start event');

assert(prisonCs.includes('RepairDurationSeconds = 600'), 'Prison repair 10 min');
assert(prisonCs.includes('MaxReleasesPerAttack = 10'), 'Prison max 10 releases');
assert(prisonCs.includes('server.prisonAttack.release'), 'Prison release remote');
assert(prisonCs.includes('jail_1'), 'Prison opens jail_* doors');
assert(prisonJs.includes('client.prisonAttack.start'), 'Prison client start');
assert(indexJs.includes("require('./fractions/prisonAttack.js')"), 'prisonAttack required in index');

assert(evanCs.includes('TodayKeyCardData'), 'Evan stamps KeyCard day');
assert(mainCs.includes('PrisonAttack.HasValidKeyCard'), 'jail doors allow KeyCard during attack');
assert(prisonFracCs.includes('!PrisonAttack.IsActive'), 'perimeter open during attack');

assert(gmenuCfg.includes('server.prisonAttack.release'), 'GMenu Освободить action');
assert(gmenuCfg.includes('free-prisoner.svg'), 'GMenu free-prisoner icon');
assert(gmenuAct.includes("server.prisonAttack.release"), 'gmenuActions routes release');

assert(hints.includes('PrisonEmpPanel'), 'enterHints PrisonEmpPanel');
assert(hints.includes('FortZancudoRepairPanel'), 'enterHints FortZancudoRepairPanel');
assert(colshape.includes('PrisonEmpPanel'), 'ColShapeEnums PrisonEmpPanel');
assert(colshape.includes('FortZancudoRepairPanel'), 'ColShapeEnums FortZancudoRepairPanel');

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log('\nAll checks passed');
