const fs = require("fs");
const { execFileSync } = require("child_process");
const MYSQL = [
  "C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe",
  "C:\\Program Files\\MariaDB 11.4\\bin\\mysql.exe",
].find((p) => fs.existsSync(p));

// user list → DB plates (prefix FAMIL/BALLAS/VAGOS/MARAB/BLOODS)
const slots = [
  // Ballas
  ["BALLAS01", 172.33, -1704.65, 28.72, 139.57],
  ["BALLAS02", 180.39, -1710.73, 28.72, 139.82],
  ["BALLAS03", 188.82, -1722.34, 28.68, 94.05],
  ["BALLAS04", 138.85, -1685.48, 29.26, 229.11],
  ["BALLAS05", 141.88, -1681.84, 29.32, 229.99],
  ["BALLAS07", 155.44, -1691.92, 28.98, 232.23],
  ["BALLAS08", 186.30, -1716.96, 28.76, 115.81],
  ["BALLAS09", 189.22, -1727.31, 28.67, 108.17],
  // Vagos
  ["VAGOS01", 821.28, -2366.28, 30.09, 269.70],
  ["VAGOS02", 821.74, -2360.82, 30.14, 267.15],
  ["VAGOS03", 868.74, -2334.87, 29.67, 173.51],
  ["VAGOS04", 846.57, -2327.11, 30.04, 264.76],
  ["VAGOS05", 846.92, -2323.34, 30.04, 264.67],
  ["VAGOS10", 847.34, -2319.18, 30.04, 264.12],
  // Families
  ["FAMIL01", -30.84, -1387.84, 28.79, 358.62],
  ["FAMIL02", -27.21, -1387.94, 28.79, 358.65],
  ["FAMIL03", -30.22, -1400.25, 28.76, 270.96],
  ["FAMIL04", -30.11, -1403.47, 28.99, 270.25],
  ["FAMIL05", -29.96, -1397.04, 29.02, 268.99],
  ["FAMIL06", -83.38, -1405.61, 29.14, 270.65],
  ["FAMIL07", -83.49, -1401.39, 29.13, 270.77],
  ["FAMIL09", -30.17, -1408.49, 28.84, 270.27],
  ["FAMIL10", -30.06, -1412.29, 28.50, 268.59],
  // Bloods
  ["BLOODS01", 891.23, -1552.48, 30.13, 40.58],
  ["BLOODS02", 880.56, -1527.81, 29.66, 218.56],
  ["BLOODS03", 924.92, -1579.75, 29.92, 1.08],
  ["BLOODS05", 928.73, -1579.56, 29.88, 1.18],
  ["BLOODS06", 877.29, -1534.02, 29.42, 219.49],
  ["BLOODS07", 896.89, -1547.70, 29.90, 42.63],
  ["BLOODS08", 902.90, -1542.33, 29.88, 42.02],
  ["BLOODS09", 912.83, -1579.73, 30.44, 2.44],
  ["BLOODS10", 917.00, -1579.58, 30.39, 3.73],
  // Marabunta
  ["MARAB01", 1367.37, -2061.98, 51.35, 222.05],
  ["MARAB02", 1366.52, -2084.71, 51.81, 41.08],
  ["MARAB03", 1363.90, -2086.96, 51.82, 40.53],
  ["MARAB04", 1363.58, -2065.06, 51.66, 216.99],
  ["MARAB06", 1374.41, -2079.87, 51.70, 39.22],
  ["MARAB09", 1356.32, -2070.93, 51.50, 220.77],
  ["MARAB10", 1360.25, -2067.81, 51.50, 218.81],
];

const posCase = slots
  .map(([n, x, y, z]) => `WHEN '${n}' THEN '{"x":${x},"y":${y},"z":${z}}'`)
  .join("\n        ");
const rotCase = slots
  .map(([n, , , , h]) => `WHEN '${n}' THEN '{"x":0,"y":0,"z":${h}}'`)
  .join("\n        ");
const nums = slots.map(([n]) => `'${n}'`).join(",");

const sql = `-- Gang faction spawn slots from provided coords (#97).
UPDATE fractionvehicles
SET
    position = CASE number
        ${posCase}
        ELSE position
    END,
    rotation = CASE number
        ${rotCase}
        ELSE rotation
    END,
    isDimension = 0
WHERE number IN (${nums});
`;

const mig = "DB/migrations/2026-07-25_gang_vehicle_positions.sql";
fs.writeFileSync(mig, sql, "utf8");
execFileSync(MYSQL, ["-uroot", "-proot", "-e", sql, "next"]);

const check = execFileSync(
  MYSQL,
  [
    "-uroot", "-proot", "-N", "-e",
    `SELECT number, position, rotation FROM fractionvehicles WHERE number IN ('BALLAS01','BALLAS04','VAGOS01','FAMIL01','BLOODS01','MARAB01','MARAB10') ORDER BY number;`,
    "next",
  ],
  { encoding: "utf8" }
);
console.log(check);
console.log("updated", slots.length, "→", mig);
