/** Runnable check: gov payday day/night + Gold VIP. node test_gov_payday.js */
function applyPaydayMultipliers(dayRateSalary, vipLvl, hour) {
    if (dayRateSalary <= 0) return 0;
    var salary = hour >= 12 ? dayRateSalary : Math.floor(dayRateSalary / 2);
    if (vipLvl >= 2) salary = Math.floor(salary * 1.5);
    return salary;
}

var checks = [
    [1670, 0, 14, 1670],
    [1670, 0, 3, 835],
    [1670, 2, 14, 2505],
    [1670, 2, 3, 1252],
];
for (var i = 0; i < checks.length; i++) {
    var c = checks[i];
    var got = applyPaydayMultipliers(c[0], c[1], c[2]);
    if (got !== c[3]) throw new Error(JSON.stringify(c) + ' got ' + got);
}
console.log('ok gov payday multipliers');
