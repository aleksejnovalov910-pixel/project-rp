import fs from 'fs';

const mansions = [
    { i: 1, x: -1135.29, y: 375.56, z: 70.11 },
    { i: 2, x: -1806.19, y: 439.39, z: 127.93 },
    { i: 3, x: -834.32, y: 114.14, z: 56.21 },
    { i: 4, x: 228.25, y: 765.94, z: 204.56 },
    { i: 5, x: -1188.68, y: 289.34, z: 70.50 },
    { i: 6, x: -1549.18, y: -87.88, z: 55.72 },
    { i: 7, x: -1579.00, y: -33.85, z: 56.94 },
    { i: 8, x: -1462.32, y: -32.05, z: 55.54 },
    { i: 9, x: -2584.95, y: 1913.73, z: 166.90 },
    { i: 10, x: -1516.86, y: 852.00, z: 181.20 },
    { i: 11, x: 3313.22, y: 5175.29, z: 18.81 },
    { i: 12, x: -712.52, y: -1298.13, z: 5.01 },
    { i: 13, x: -1274.98, y: 496.90, z: 97.04 },
    { i: 14, x: -1025.39, y: 360.01, z: 71.31 },
    { i: 15, x: -882.32, y: 365.56, z: 84.64 },
    { i: 16, x: -877.60, y: 306.26, z: 82.09 },
    { i: 17, x: -701.00, y: 647.72, z: 154.53 },
    { i: 18, x: -1040.43, y: 222.49, z: 63.27 },
    { i: 19, x: -997.97, y: 156.94, z: 60.83 },
    { i: 20, x: -951.94, y: 195.32, z: 67.43 },
    { i: 21, x: -903.10, y: 191.32, z: 69.17 },
    { i: 22, x: -969.00, y: 124.09, z: 55.95 },
    { i: 23, x: -837.51, y: -25.94, z: 40.20 },
    { i: 24, x: -883.74, y: 39.66, z: 49.47 },
    { i: 25, x: -1732.53, y: 380.27, z: 88.98 },
    { i: 26, x: -1863.78, y: 309.64, z: 88.94 },
    { i: 27, x: -1874.37, y: 201.60, z: 85.13 },
    { i: 28, x: -1344.88, y: 481.11, z: 101.58 },
    { i: 29, x: -1897.34, y: 132.56, z: 80.94 },
    { i: 30, x: -2797.85, y: 1431.46, z: 99.35 },
];

const sql = fs.readFileSync('DB/next.sql', 'utf8');
const start = sql.indexOf('REPLACE INTO `houses`');
const end = sql.indexOf(';', start);
const chunk = sql.slice(start, end);

const houses = [];
const rowRe = /\('(\d+)',\s*'([^']*)',\s*(\d+),\s*'\{"x":([^,]+),"y":([^,]+),"z":([^}]+)\}',\s*(\d+)/g;
let match;
while ((match = rowRe.exec(chunk)) !== null) {
    houses.push({
        id: Number(match[1]),
        owner: match[2],
        type: Number(match[3]),
        x: Number(match[4]),
        y: Number(match[5]),
        z: Number(match[6]),
        price: Number(match[7]),
    });
}

const dist2d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const dist3d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const radius = Number(process.argv[2] || 3);
const results = [];

for (const mansion of mansions) {
    const nearby = houses
        .map((house) => ({ ...house, d2: dist2d(mansion, house), d3: dist3d(mansion, house) }))
        .filter((house) => house.d2 <= radius)
        .sort((a, b) => a.d2 - b.d2);

    if (!nearby.length) {
        const best = houses
            .map((house) => ({ ...house, d2: dist2d(mansion, house), d3: dist3d(mansion, house) }))
            .sort((a, b) => a.d2 - b.d2)[0];

        results.push({
            mansion: mansion.i,
            found: false,
            mansionPos: mansion,
            nearest: best,
        });
        continue;
    }

    results.push({
        mansion: mansion.i,
        found: true,
        mansionPos: mansion,
        house: nearby[0],
        count: nearby.length,
    });
}

console.log(`houses parsed: ${houses.length}`);
console.log(`matches within ${radius}m: ${results.filter((r) => r.found).length}/30\n`);

for (const row of results) {
    if (row.found) {
        const h = row.house;
        console.log([
            `#${String(row.mansion).padStart(2, '0')}`,
            'OK',
            `house=${h.id}`,
            `type=${h.type}`,
            `dist2d=${h.d2.toFixed(2)}m`,
            `dist3d=${h.d3.toFixed(2)}m`,
            `houseZ=${h.z.toFixed(2)}`,
            `mansionZ=${row.mansionPos.z.toFixed(2)}`,
            `dz=${(h.z - row.mansionPos.z).toFixed(2)}`,
            `pos=(${h.x.toFixed(2)}, ${h.y.toFixed(2)}, ${h.z.toFixed(2)})`,
        ].join(' | '));
    } else {
        const h = row.nearest;
        console.log([
            `#${String(row.mansion).padStart(2, '0')}`,
            'NOT FOUND',
            `nearest=${h.id}`,
            `type=${h.type}`,
            `dist2d=${h.d2.toFixed(2)}m`,
            `dist3d=${h.d3.toFixed(2)}m`,
            `houseZ=${h.z.toFixed(2)}`,
            `mansionZ=${row.mansionPos.z.toFixed(2)}`,
            `pos=(${h.x.toFixed(2)}, ${h.y.toFixed(2)}, ${h.z.toFixed(2)})`,
        ].join(' | '));
    }
}
