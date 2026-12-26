/**
 * Runnable check: house.Type → loot count (4..10) and unload payable count.
 * Mirrors JacobHouseRobbery.GetLootCountForHouseType / CountPayableLoot.
 */
function getLootCountForHouseType(houseType) {
  if (houseType < 0) houseType = 0;
  let count = 4 + houseType;
  if (count > 10) count = 10;
  if (count < 4) count = 4;
  return count;
}

function countPayableLoot(trunkItemCount, missionLoadedCount) {
  if (trunkItemCount < 0) trunkItemCount = 0;
  if (missionLoadedCount < 0) missionLoadedCount = 0;
  return Math.min(trunkItemCount, missionLoadedCount);
}

function assertEq(actual, expected, label) {
  if (actual !== expected) {
    console.error(`FAIL ${label}: got ${actual}, expected ${expected}`);
    process.exitCode = 1;
    return;
  }
  console.log(`ok  ${label}`);
}

assertEq(getLootCountForHouseType(0), 4, 'type0→4');
assertEq(getLootCountForHouseType(1), 5, 'type1→5');
assertEq(getLootCountForHouseType(6), 10, 'type6→10');
assertEq(getLootCountForHouseType(99), 10, 'type99→10');
assertEq(getLootCountForHouseType(-3), 4, 'typeNeg→4');

assertEq(countPayableLoot(10, 6), 6, 'payable min(trunk,loaded)');
assertEq(countPayableLoot(3, 6), 3, 'payable when trunk short');
assertEq(countPayableLoot(0, 6), 0, 'payable empty trunk');
assertEq(countPayableLoot(5, 5), 5, 'payable equal');

if (process.exitCode) {
  console.error('jacob house robbery self-check FAILED');
  process.exit(1);
}
console.log('jacob house robbery self-check OK');
