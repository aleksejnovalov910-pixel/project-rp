/**
 * Restore GOV/LSPD/EMS/FIB/LSSD fleets at the parking slots from the user list.
 * Models from wiki.gta5rp.com faction pages; headings where supplied.
 */
const fs = require('fs');
const { execFileSync } = require('child_process');

const ROOT = 'c:/Users/Admin/Desktop/Life5RP-repo';
const MYSQL = [
  'C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe',
  'C:\\Program Files\\MariaDB 11.4\\bin\\mysql.exe',
].find((p) => fs.existsSync(p));
if (!MYSQL) throw new Error('mysql.exe not found');

const COMP = {
  NeonColor: { Red: 0, Green: 0, Blue: 0, Alpha: 0 },
  PrimColor: { Red: 0, Green: 0, Blue: 0, Alpha: 255 },
  SecColor: { Red: 0, Green: 0, Blue: 0, Alpha: 255 },
  PrimModColor: 0, SecModColor: 0,
  Muffler: -1, SideSkirt: -1, Hood: -1, Spoiler: -1, Lattice: -1, Wings: -1, Roof: -1, Vinyls: -1,
  FrontBumper: -1, RearBumper: -1, Engine: -1, Turbo: -1, Horn: -1, Transmission: -1,
  WindowTint: 0, Suspension: -1, Brakes: -1, Headlights: -1, NumberPlate: 0,
  Wheels: -1, WheelsType: 0, WheelsColor: 0, ColorAdditional: 0, Cover: 0, CoverColor: 1,
  Frame: -1, NeonIndex: -1, Hash: 0,
};

const COLORS = { 6: 0, 7: 64, 8: 27, 9: 0, 18: 134 };

function slotRank(model) {
  if (/mav|frogger|luxor|supervolito|maverick/i.test(model)) return 5;
  if (/insurgent|riot|predator/i.test(model)) return 3;
  return 1;
}

function v(number, model, x, y, z, hz = 0) {
  return { number, model, pos: { x, y, z }, rot: { x: 0, y: 0, z: hz } };
}

// wiki order + user plate→spot annotations (heli/boat/bike/lambo)
const FLEETS = {
  6: [ // GOV — wiki.gta5rp.com/factions/gov
    v('GOV01', 'fbi2', -578.26, -127.09, 34.26, 200),
    v('GOV02', 'fbi2', -583.82, -128.42, 34.07, 200),
    v('GOV03', 'fbi2', -580.91, -172.13, 37.83, 202),
    v('GOV04', 'fbi2', -575.05, -170.10, 37.94, 202),
    v('GOV05', 'fbi2', -570.25, -168.22, 38.01, 202),
    v('GOV06', 'fbi2', -564.11, -165.68, 38.09, 202),
    v('GOV07', 'xls2', -558.77, -163.42, 38.15, 202),
    v('GOV08', 'xls2', -551.61, -160.46, 38.22, 202),
    v('GOV09', 'xls2', -549.21, -141.46, 38.29, 200),
    v('GOV10', 'xls2', -552.98, -142.65, 38.27, 200),
    v('GOV11', 'cognoscenti2', -558.09, -144.12, 38.27, 200),
    v('GOV12', 'cognoscenti2', -561.80, -145.94, 38.17, 200),
    v('GOV13', 'stretch', -500.76, -173.33, 37.74, 121),
    v('GOV14', 'stretch', -498.28, -177.59, 37.61, 121),
    v('GOV15', 'cogcabrio', -496.13, -181.46, 37.50, 121),
    v('GOV16', 'cogcabrio', -493.60, -185.09, 37.38, 121),
    v('GOV17', 'cogcabrio', -490.98, -189.93, 37.24, 121),
    v('GOV18', 'cognoscenti', -487.79, -195.67, 37.07, 121),
    v('GOV19', 'cognoscenti', -485.04, -200.52, 36.92, 121),
    v('GOV20', 'cognoscenti', -482.97, -204.65, 36.80, 121),
    v('GOV21', 'cognoscenti', -479.60, -208.84, 36.67, 121),
    v('GOV22', 'cognoscenti', -476.88, -214.68, 36.50, 121),
    v('GOV23', 'cognoscenti', -473.85, -218.53, 36.38, 121),
    v('GOV24', 'supervolito2', -1112.77, -2884.12, 13.97, 330),
    v('GOV25', 'luxor2', -970.98, -2998.56, 13.95, 60),
    v('GOV26', 'revolter', -142.44, 6312.30, 31.50, 135),
    v('GOV27', 'revolter', -140.16, 6310.63, 31.48, 135),
    v('GOV28', 'revolter', -137.66, 6307.47, 31.47, 135),
    v('GOV29', 'revolter', -129.99, 6287.13, 31.35, 42),
    v('GOV30', 'revolter', -132.84, 6285.22, 31.34, 42),
    v('GOV31', 'dilettante', -135.05, 6282.14, 31.34, 42),
    v('GOV32', 'dilettante', -137.61, 6280.20, 31.34, 42),
  ],
  18: [ // LSSD — wiki + user type notes (skip LSSD29)
    v('LSSD01', 'poltahoe', -433.83, 6029.74, 31.34, 32),
    v('LSSD02', 'poltahoe', -437.85, 6027.26, 31.34, 32),
    v('LSSD03', 'poltahoe', -440.90, 6025.15, 31.34, 32),
    v('LSSD04', 'polsvr', -445.58, 6055.83, 31.34, 135),
    v('LSSD05', 'polsvr', -450.34, 6053.88, 31.34, 135),
    v('LSSD06', 'poltaurus', -454.48, 6051.51, 31.34, 225),
    v('LSSD07', 'poltaurus', -454.41, 6041.33, 31.34, 225),
    v('LSSD08', 'poltaurus', -456.62, 6044.93, 31.34, 225),
    v('LSSD09', 'poltaurus', -460.57, 6047.79, 31.34, 225),
    v('LSSD10', 'poltaurus', -469.87, 6039.86, 31.34, 225),
    v('LSSD11', 'poltaurus', -473.30, 6036.68, 31.34, 225),
    v('LSSD12', 'polcharger', -476.31, 6032.64, 31.34, 225),
    v('LSSD13', 'polcharger', -480.02, 6028.85, 31.34, 225),
    v('LSSD14', 'polcharger', -483.27, 6026.04, 31.34, 225),
    v('LSSD15', 'polexplorer', -487.11, 6023.04, 31.34, 225),
    v('LSSD16', 'polexplorer', -490.08, 6018.88, 31.30, 225),
    v('LSSD17', 'polexplorer', -493.76, 6015.54, 31.29, 225),
    v('LSSD18', 'polgallardo', -461.36, 6009.15, 31.34, 135),
    v('LSSD19', 'polgallardo', -457.51, 6005.55, 31.34, 135),
    v('LSSD20', 'polexplorer', -453.51, 6002.08, 31.34, 135),
    v('LSSD21', 'polexplorer', -449.54, 5998.09, 31.34, 135),
    v('LSSD22', 'polexplorer', -446.24, 5993.78, 31.34, 135),
    v('LSSD23', 'frogger', -471.85, 5984.76, 31.34, 315),
    v('LSSD24', 'frogger', -461.25, 5971.60, 31.30, 315),
    v('LSSD25', 'policeb', -498.57, 6011.45, 31.30, 45),
    v('LSSD26', 'policeb', -499.29, 6010.23, 31.30, 45),
    v('LSSD27', 'policeb', -500.23, 6009.50, 31.30, 45),
    v('LSSD28', 'policeb', -501.27, 6008.70, 31.30, 45),
    v('LSSD30', 'predator', -789.53, 6251.80, -0.69, 45),
    v('LSSD31', 'predator', -782.29, 6257.44, -0.37, 45),
    v('LSSD32', 'predator', -777.82, 6262.82, -0.11, 45),
    v('LSSD33', 'predator', -770.14, 6264.46, 0.20, 45),
    v('LSSD34', 'predator', -770.52, 6267.51, -0.01, 45),
    v('LSSD35', 'polexplorer', -490.65, 5984.39, 31.30, 135),
    v('LSSD36', 'polexplorer', -494.41, 5988.03, 31.30, 135),
    v('LSSD37', 'polexplorer', -497.67, 5990.55, 31.31, 135),
  ],
  7: [ // LSPD — wiki + user model notes (43 plates)
    v('LSPD01', 'poltahoe', 486.56, -1079.86, 29.20, 270),
    v('LSPD02', 'poltaurus', 409.24, -981.06, 29.27, 50),
    v('LSPD03', 'poltaurus', 409.08, -985.35, 29.27, 50),
    v('LSPD04', 'poltaurus', 409.08, -989.78, 29.27, 50),
    v('LSPD05', 'poltaurus', 408.80, -994.05, 29.27, 50),
    v('LSPD06', 'policet', 436.82, -1006.10, 27.32, 5),
    v('LSPD07', 'policet', 431.82, -1004.66, 26.93, 5),
    v('LSPD08', 'riot', 452.69, -1004.71, 26.95, 5),
    v('LSPD09', 'riot', 447.26, -1004.31, 26.79, 5),
    v('LSPD10', 'fbiford', 456.40, -1019.86, 28.30, 5),
    v('LSPD11', 'polcharger', 434.28, -1028.61, 28.87, 5),
    v('LSPD12', 'polcharger', 439.28, -1027.41, 28.78, 5),
    v('LSPD13', 'polcharger', 443.62, -1026.75, 28.70, 5),
    v('LSPD14', 'polcharger', 447.84, -1025.69, 28.61, 5),
    v('LSPD15', 'policeb', 421.15, -1013.74, 29.10, 180),
    v('LSPD16', 'policeb', 422.20, -1011.38, 29.08, 180),
    v('LSPD17', 'polmav', 447.12, -981.11, 43.69, 90),
    v('LSPD18', 'polmav', 481.74, -981.95, 41.01, 90),
    v('LSPD19', 'polsvr', 487.13, -1102.34, 29.20, 270),
    v('LSPD20', 'polsvr', 487.17, -1105.86, 29.20, 270),
    v('LSPD21', 'polcharger', 473.57, -1088.97, 29.20, 270),
    v('LSPD22', 'polcharger', 473.81, -1092.44, 29.20, 270),
    v('LSPD23', 'polcharger', 473.58, -1095.62, 29.20, 270),
    v('LSPD24', 'polexplorer', 457.79, -1080.27, 29.20, 270),
    v('LSPD25', 'polexplorer', 457.40, -1084.00, 29.20, 270),
    v('LSPD26', 'polexplorer', 457.84, -1087.73, 29.20, 270),
    v('LSPD27', 'polexplorer', 457.58, -1091.27, 29.20, 270),
    v('LSPD28', 'polexplorer', 457.61, -1095.20, 29.20, 270),
    v('LSPD29', 'policeb', 484.31, -1096.17, 29.20, 270),
    v('LSPD30', 'policeb', 486.66, -1095.50, 29.20, 270),
    v('LSPD31', 'policeb', 486.41, -1098.54, 29.20, 270),
    v('LSPD32', 'polcharger', 474.32, -1099.17, 29.20, 270),
    // ponytail: user listed same xyz as LSPD32 — slot between 32 and 34
    v('LSPD33', 'polcharger', 474.17, -1100.93, 29.20, 270),
    v('LSPD34', 'polcharger', 474.02, -1102.69, 29.20, 270),
    v('LSPD35', 'polcharger', 474.05, -1106.04, 29.20, 270),
    v('LSPD36', 'insurgent2', 457.61, -1098.63, 29.20, 270),
    v('LSPD37', 'poltahoe', 473.53, -1109.35, 29.20, 270),
    v('LSPD38', 'poltahoe', 474.54, -1112.88, 29.20, 270),
    v('LSPD39', 'poltahoe', 487.09, -1083.52, 29.20, 270),
    v('LSPD40', 'fbiford', 456.54, -1015.35, 28.38, 5),
    v('LSPD41', 'polgallardo', 457.54, -1109.12, 29.20, 270),
    v('LSPD42', 'polgallardo', 457.83, -1112.93, 29.20, 270),
    v('LSPD43', 'poltahoe', 457.60, -1112.96, 29.20, 268.45),
  ],
  9: [ // FIB — wiki + user headings
    v('FIB01', 'poltaurus', 151.74, -729.22, 33.13, 160.89),
    v('FIB02', 'poltaurus', 147.95, -727.97, 33.13, 158.79),
    v('FIB03', 'poltaurus', 144.36, -726.85, 33.13, 163.66),
    v('FIB04', 'poltaurus', 140.59, -725.02, 33.13, 156.98),
    v('FIB05', 'polcharger', 136.82, -724.17, 33.13, 156.42),
    v('FIB06', 'polcharger', 133.18, -722.58, 33.13, 158.25),
    v('FIB07', 'polcharger', 129.54, -721.11, 33.13, 159.38),
    v('FIB08', 'polcharger', 125.53, -720.05, 33.13, 152.87),
    v('FIB09', 'fbiford', 121.49, -718.34, 33.13, 160.7),
    v('FIB10', 'fbiford', 117.81, -716.84, 33.13, 156.3),
    v('FIB11', 'fbiford', 154.28, -749.74, 33.13, 338.5),
    v('FIB12', 'fbiford', 151.00, -748.10, 33.13, 340.69),
    v('FIB13', 'poltahoe', 147.31, -747.19, 33.13, 338.42),
    v('FIB14', 'poltahoe', 163.59, -741.70, 33.13, 69.99),
    v('FIB15', 'poltahoe', 161.96, -744.97, 33.13, 64.54),
    v('FIB16', 'polsvr', 140.53, -744.75, 33.13, 336.31),
    v('FIB17', 'polsvr', 166.00, -733.98, 33.13, 68.6),
    v('FIB18', 'polsvr', 164.68, -737.56, 33.13, 69.87),
    v('FIB19', 'insurgent2', 96.54, -708.55, 33.13, 247.01),
    v('FIB20', 'insurgent2', 95.64, -712.14, 33.13, 246.95),
    v('FIB21', 'polexplorer', 94.58, -716.17, 33.13, 248.82),
    v('FIB22', 'polexplorer', 92.60, -719.77, 33.13, 248.25),
    v('FIB23', 'polexplorer', 100.14, -729.71, 33.13, 342.64),
    v('FIB24', 'polexplorer', 103.90, -730.61, 33.13, 339.96),
    v('FIB25', 'polgallardo', 107.65, -732.05, 33.13, 338.69),
    v('FIB26', 'frogger2', 148.92, -752.94, 262.88, 160.39),
    v('FIB27', 'frogger2', 121.02, -742.48, 262.85, 338.54),
    v('FIB28', 'polgallardo', 96.16, -728.35, 33.13, 340.45),
    v('FIB29', 'polgallardo', 114.10, -715.47, 33.13, 154.32),
    v('FIB30', 'polgallardo', 110.66, -713.99, 33.13, 157.63),
  ],
  8: [ // EMS — wiki (ambusprinter/lguard/maverick) + user headings
    v('EMS01', 'ambusprinter', 403.13, -1422.50, 29.44, 232.01),
    v('EMS02', 'ambusprinter', 400.33, -1425.15, 29.44, 234.21),
    v('EMS03', 'ambusprinter', 416.72, -1433.78, 29.36, 30.25),
    v('EMS04', 'ambusprinter', 413.50, -1435.70, 29.36, 34.64),
    v('EMS05', 'ambusprinter', 409.26, -1437.36, 29.37, 29.94),
    v('EMS06', 'ambusprinter', 405.64, -1439.75, 29.37, 29.77),
    v('EMS07', 'ambusprinter', 402.18, -1441.45, 29.37, 32.12),
    v('EMS08', 'ambusprinter', 398.49, -1443.66, 29.37, 29.74),
    v('EMS09', 'ambusprinter', 394.69, -1445.99, 29.36, 27.33),
    v('EMS10', 'ambusprinter', 391.29, -1448.09, 29.36, 28.4),
    v('EMS11', 'ambusprinter', 387.58, -1450.26, 29.36, 25.51),
    v('EMS12', 'ambusprinter', 384.05, -1452.48, 29.36, 30.79),
    v('EMS13', 'ambusprinter', 1828.28, 3661.95, 33.86, 205.64),
    v('EMS14', 'lguard', 321.76, -1478.35, 29.81, 232.96),
    v('EMS15', 'lguard', 324.74, -1474.67, 29.81, 232.89),
    v('EMS16', 'lguard', 327.85, -1471.31, 29.77, 232.19),
    v('EMS17', 'maverick', 313.59, -1465.01, 46.51, 136.87),
    v('EMS18', 'maverick', 299.61, -1453.36, 46.51, 138.21),
    v('EMS19', 'ambusprinter', 1824.52, 3660.19, 33.94, 211.27),
    v('EMS20', 'ambusprinter', 1831.43, 3663.53, 33.80, 215.22),
    v('EMS21', 'ambusprinter', 1835.62, 3665.38, 33.70, 206.74),
    v('EMS22', 'ambusprinter', 1847.08, 3673.09, 33.72, 209.19),
    v('EMS23', 'ambusprinter', 1850.16, 3674.62, 33.78, 214.14),
    v('EMS24', 'ambusprinter', 1818.19, 3656.58, 34.07, 208.62),
    v('EMS25', 'lguard', 330.57, -1468.07, 29.73, 227.73),
  ],
};

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function rowSql(id, frac, item) {
  const color = COLORS[frac];
  const rank = slotRank(item.model);
  const comps = { ...COMP, PrimModColor: color, SecModColor: color };
  return `(${id}, ${frac}, '${esc(item.number)}', '${esc(item.model)}', '${esc(JSON.stringify(item.pos))}', '${esc(JSON.stringify(item.rot))}', ${rank}, ${rank}, ${color}, ${color}, '${esc(JSON.stringify(comps))}', 0)`;
}

function main() {
  const maxId = +execFileSync(MYSQL, ['-uroot', '-proot', '-N', '-e',
    'SELECT COALESCE(MAX(id),0) FROM next.fractionvehicles;', 'next'], { encoding: 'utf8' }).trim();

  let id = maxId + 1;
  const values = [];
  for (const frac of [6, 7, 8, 9, 18]) {
    for (const item of FLEETS[frac]) values.push(rowSql(id++, frac, item));
  }

  const sql = `-- Restore gov faction fleets at open-world parking (wiki models + user coords).
DELETE FROM fractionvehicles WHERE fraction IN (6,7,8,9,18);
INSERT INTO fractionvehicles (id, fraction, number, model, position, rotation, rank, defaultrank, colorprim, colorsec, components, isDimension) VALUES
${values.join(',\n')};
`;

  const migPath = `${ROOT}/DB/migrations/2026-07-25_restore_gov_faction_vehicles.sql`;
  fs.writeFileSync(migPath, sql);
  execFileSync(MYSQL, ['-uroot', '-proot', 'next'], { input: sql, encoding: 'utf8' });

  const check = execFileSync(MYSQL, ['-uroot', '-proot', '-N', '-e',
    `SELECT fraction, COUNT(*) FROM next.fractionvehicles WHERE fraction IN (6,7,8,9,18) GROUP BY fraction ORDER BY fraction;
     SELECT number, model, position FROM next.fractionvehicles WHERE number IN ('GOV01','GOV24','LSSD18','LSSD23','LSPD01','LSPD43','FIB01','EMS17') ORDER BY number;`,
    'next'], { encoding: 'utf8' });
  console.log(check);
  console.log('Wrote', migPath, 'rows:', values.length);
}

main();
