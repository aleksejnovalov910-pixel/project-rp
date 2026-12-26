// Org contracts gameplay (phase 1) — coords/flow from downtown GTA5RP dump.

const JunkPoints = [
    new mp.Vector3(-337.49, -2786.47, 4),
    new mp.Vector3(-528.3, -2888.13, 5),
    new mp.Vector3(-374.68, -2732.93, 5.04),
    new mp.Vector3(-318.65, -2728.54, 5),
    new mp.Vector3(628.8, -2992.58, 5.05),
    new mp.Vector3(785.36, -3188.76, 4.9),
    new mp.Vector3(996.89, -2540.46, 27.46),
    new mp.Vector3(1279.2, -2560.54, 42.64),
    new mp.Vector3(1071.03, -2387.63, 29.48),
    new mp.Vector3(948.49, -2365.34, 29.53),
    new mp.Vector3(873.46, -2419.55, 26.99),
    new mp.Vector3(811.66, -2228.49, 28.75),
    new mp.Vector3(842.43, -2252.65, 29.22),
    new mp.Vector3(887.43, -2201.98, 29.52),
    new mp.Vector3(856.11, -2197.28, 29.67),
    new mp.Vector3(167.26, -2225.73, 5.17),
    new mp.Vector3(97.57, -2222.96, 5.17),
    new mp.Vector3(102.83, -2182.52, 4.95),
    new mp.Vector3(-60.15, -2252.58, 6.81),
    new mp.Vector3(-161.2, -2217.41, 6.81),
    new mp.Vector3(-463.98, -2284.45, 6.61),
    new mp.Vector3(-701.11, -2446.88, 12.94),
    new mp.Vector3(-641.62, -2348.36, 12.94),
    new mp.Vector3(-1052.03, -2085.31, 12.35),
    new mp.Vector3(-820.54, -2094.73, 7.81),
    new mp.Vector3(-608.88, -1785.03, 22.64),
    new mp.Vector3(-1084.7, -1667.73, 3.7),
    new mp.Vector3(-1096.86, -1630.72, 3.4),
    new mp.Vector3(-1109.86, -1626.25, 3.49),
    new mp.Vector3(-1126.38, -1599.61, 3.38),
    new mp.Vector3(-1145.25, -1539.92, 3.37),
    new mp.Vector3(-1161.18, -1456.44, 3.33),
    new mp.Vector3(-1126.75, -1455.74, 3.94),
    new mp.Vector3(-1192.53, -1514.6, 3.37),
    new mp.Vector3(-1099.28, -1287.32, 4.46),
    new mp.Vector3(-1130.82, -1414.64, 4.15),
    new mp.Vector3(-1095.11, -1253.8, 4.33),
    new mp.Vector3(-1255.84, -864.59, 11.33),
    new mp.Vector3(-1284.49, -825.45, 16.11),
    new mp.Vector3(-1304.92, -799.18, 16.57),
    new mp.Vector3(-1815.13, -1231.67, 12.02),
    new mp.Vector3(-1305.54, -773.12, 18.7),
    new mp.Vector3(-1502.11, -889.29, 9.11),
    new mp.Vector3(-1478.15, -899.51, 9.02),
    new mp.Vector3(-1989.07, -489.34, 10.61),
    new mp.Vector3(-1461.24, -626.35, 29.76),
    new mp.Vector3(-1422.67, -661.65, 27.67),
    new mp.Vector3(-1452.3, -676.95, 25.47),
    new mp.Vector3(-1146.13, -1445.96, 3.65),
    new mp.Vector3(-1151.26, -1266.25, 5.85),
    new mp.Vector3(-1228.05, -1219.07, 5.99),
    new mp.Vector3(-1094.2, -1253.75, 4.35),
    new mp.Vector3(-1170.56, -1100.38, 1.42),
    new mp.Vector3(-1180.64, -1090.53, 1.27),
    new mp.Vector3(-1127.82, -943.65, 1.64),
    new mp.Vector3(-1367.51, -667.21, 25.68),
    new mp.Vector3(-1379.12, -639.43, 27.67),
    new mp.Vector3(-1792.67, -397.32, 43.99),
    new mp.Vector3(-1799.91, -407.2, 43.74),
    new mp.Vector3(-2034.26, -257.29, 22.39),
    new mp.Vector3(-347.49, -101.95, 44.66),
    new mp.Vector3(-360.45, -145.64, 37.25),
    new mp.Vector3(-965, -185.44, 36.8),
    new mp.Vector3(-1394.08, -444.4, 33.48),
    new mp.Vector3(-1503.99, -511.41, 31.81),
    new mp.Vector3(-1558.53, -478.39, 34.44),
    new mp.Vector3(-1565.46, -426.44, 36.91),
    new mp.Vector3(-1433.09, -395.24, 35.23),
    new mp.Vector3(-1440.43, -380.35, 37.04),
    new mp.Vector3(-1483.62, -335.3, 44.91),
    new mp.Vector3(-1499.22, -187.18, 49.4),
    new mp.Vector3(-310.51, 74.87, 65.18),
    new mp.Vector3(-261.05, 74.24, 64.95),
    new mp.Vector3(-548.14, 297.49, 82.02),
    new mp.Vector3(-619.48, 325.66, 81.26),
    new mp.Vector3(-622.32, 302.02, 81.24),
    new mp.Vector3(265.15, 276.03, 104.62),
    new mp.Vector3(373.47, 351.42, 101.8),
    new mp.Vector3(380.08, 251.36, 102.04),
    new mp.Vector3(320.38, -183.07, 56.43),
    new mp.Vector3(351.4, -195.47, 56.23),
    new mp.Vector3(316.08, -215.83, 53.09),
    new mp.Vector3(258.89, 377.59, 104.53),
    new mp.Vector3(220.87, 390.37, 105.75),
    new mp.Vector3(195.69, 335.82, 104.55),
    new mp.Vector3(175.34, 306.42, 104.37),
    new mp.Vector3(449.38, -574.66, 27.5),
    new mp.Vector3(475.64, -599.97, 27.5),
    new mp.Vector3(452.72, -917.19, 27.47),
    new mp.Vector3(-43.6, -1300, 28.07),
    new mp.Vector3(-77.33, -1383.53, 28.32),
    new mp.Vector3(94.52, -1437.87, 28.29),
    new mp.Vector3(83.74, -1292.33, 28.26),
    new mp.Vector3(120.99, -1326.93, 28.38),
    new mp.Vector3(164.52, -1286.51, 28.3),
    new mp.Vector3(144.28, -1262.78, 28.25),
    new mp.Vector3(146.26, -1289.06, 28.33),
    new mp.Vector3(732.22, -1333.75, 25.3),
    new mp.Vector3(739.76, -987.84, 23.59),
    new mp.Vector3(693.81, -970.51, 22.84),
    new mp.Vector3(870.29, -1140.69, 23.16),
    new mp.Vector3(1070.98, -2387.35, 29.47),
    new mp.Vector3(-27.32, -78.2, 56.25),
    new mp.Vector3(-591.82, 343, 84.12),
    new mp.Vector3(345.44, 353.58, 104.29),
    new mp.Vector3(2491.61, 1569.37, 31.72),
    new mp.Vector3(2542.52, 342.69, 107.46),
    new mp.Vector3(2570.78, 484.4, 107.68),
    new mp.Vector3(564.2, 2803.29, 41.16),
    new mp.Vector3(571.52, 2791.34, 41.09),
    new mp.Vector3(562.58, 2670.96, 41.12),
    new mp.Vector3(274.83, 2574.13, 44.18),
    new mp.Vector3(464.95, 3551.63, 32.24),
    new mp.Vector3(1386.33, 3601.58, 33.89),
    new mp.Vector3(1722.37, 3697.64, 33.47),
    new mp.Vector3(1558.34, 3803.93, 33.25),
    new mp.Vector3(1975.86, 3786.67, 31.18),
    new mp.Vector3(2042.82, 3198.48, 44.19),
    new mp.Vector3(2657.2, 3270.1, 54.24),
    new mp.Vector3(2540.37, 4674.12, 32.87),
    new mp.Vector3(2019.69, 4982.32, 40.21),
    new mp.Vector3(1771.94, 4587.63, 36.71),
    new mp.Vector3(1731.74, 4791.77, 40.83),
    new mp.Vector3(1686.57, 4972.26, 41.7),
    new mp.Vector3(1639.46, 4821.53, 40.97),
    new mp.Vector3(1636.7, 4875.83, 41.03),
    new mp.Vector3(2019.72, 4982.41, 40.21),
    new mp.Vector3(1462.1, 6540.23, 13.65),
    new mp.Vector3(146.9, 6389.93, 30.31),
    new mp.Vector3(144.96, 6388.92, 30.31),
    new mp.Vector3(106.2, 6369.66, 30.38),
    new mp.Vector3(85.42, 6360.11, 30.38),
    new mp.Vector3(-93.55, 6494.64, 30.49),
    new mp.Vector3(-95.37, 6496.8, 30.49),
    new mp.Vector3(-82.14, 6479.71, 30.49),
    new mp.Vector3(-190.66, 6430.6, 30.52),
    new mp.Vector3(-436.12, 6144.09, 30.48),
    new mp.Vector3(-384.58, 6041.63, 30.5),
    new mp.Vector3(-128.12, 6230.12, 30.34),
    new mp.Vector3(-268.93, 6173.65, 30.42),
    new mp.Vector3(-842.35, 5405.96, 33.62),
    new mp.Vector3(-3190.91, 1230.36, 9.05),
    new mp.Vector3(-3172.77, 1096.4, 19.84),
    new mp.Vector3(-2954.3, 445.35, 14.28),
    new mp.Vector3(-2949.34, 58.61, 10.61),
    new mp.Vector3(-2950.16, 420.91, 14.28),
    new mp.Vector3(-2954.08, 389.38, 14.02),
    new mp.Vector3(-3050.25, 175.32, 10.6),
];

const MeatLoads = [
    new mp.Vector3(180.07, 6397.23, 30.35),
    new mp.Vector3(145.66, 6366.19, 30.53),
    new mp.Vector3(-55.13, 6271.76, 30.39),
    new mp.Vector3(-117.78, 6210.93, 30.2),
];

const JunkDeliver = new mp.Vector3(-454.63, -1721.53, 17.7);
const MeatDeliver = new mp.Vector3(-415.64, -2175.94, 9.32);
const FishDeliver = new mp.Vector3(-1194.72, -892.55, 13.99);
const BnbMine = new mp.Vector3(287.17, 2843.53, 43.7);
const BnbPart1Drop = new mp.Vector3(299.36, 2897.28, 42.61);
const BnbDeliver = new mp.Vector3(-446.77, -990.12, 22.7);

const VolunteerLoads = [
    new mp.Vector3(1864.92, 2705.94, 44.91),
    new mp.Vector3(1860.26, 2714.02, 44.93),
    new mp.Vector3(1863.08, 2728.62, 44.82),
    new mp.Vector3(1872.39, 2732.68, 44.81),
    new mp.Vector3(1884.85, 2724.24, 44.83),
];
const VolunteerDeliver = new mp.Vector3(752.41, -968.97, 23.89);
const SewingStations = [
    [714.79, -967.89, 29.4, 88], [714.92, -970.23, 29.4, 88], [715.02, -972.58, 29.4, 88],
    [711.46, -969.76, 29.4, 88], [716.63, -959.94, 29.4, 167], [719.29, -959.87, 29.4, 167],
    [714.28, -959.99, 29.4, 167], [716.57, -962.26, 29.4, 167], [719.15, -962.4, 29.4, 167],
    [713.77, -974.07, 29.4, 167], [712.06, -974.02, 29.4, 167],
];
const SewingNpcNpc = new mp.Vector3(718.5, -964.5, 29.4);
const PathSites = [
    new mp.Vector3(2284.51, 1717.81, 68.04),
    new mp.Vector3(2134.38, 1940.06, 93.79),
    new mp.Vector3(2100.2, 2329.26, 94.28),
];
// downtown crimeContracts.js generator groups (per site index)
const PathGenerators = [
    [[2295.5,1711.91,68.04,180],[2302.24,1720.09,68.04,270],[2294.15,1722.34,68.04,270],[2286.31,1718.2,68.04,270],[2286.24,1720.94,68.04,270],[2275.59,1720.15,68.04,270],[2278.68,1718.15,68.04,270],[2281.13,1716.56,68.04,0],[2281.07,1722.57,68.04,180]],
    [[2139.39,1926.78,93.82,180],[2139.49,1924.41,93.93,0],[2131.23,1924.35,93.93,0],[2131.09,1927.1,93.93,180],[2131.49,1930.96,93.93,180],[2140.18,1931.02,93.93,180],[2141.19,1936.93,93.77,270],[2136.75,1934.76,93.93,270],[2135.77,1947.69,93.82,270],[2137.71,1950.17,93.93,180],[2142.21,1947.7,93.84,90]],
    [[2108.01,2316.18,94.28,0],[2108.8,2318.93,94.28,0],[2108.74,2321.54,94.28,180],[2106.87,2323.19,94.29,0],[2110.61,2322.95,94.28,0],[2112.49,2324.87,94.28,90],[2104.83,2324.75,94.29,270],[2092.51,2317.35,94.29,0],[2092.34,2319.57,94.28,180],[2094.06,2319.94,94.29,0],[2095.83,2322.52,94.29,90],[2089.24,2322.41,94.28,270],[2089.26,2328.28,94.29,270],[2095.69,2328.15,94.29,90],[2094.12,2334.6,94.29,0],[2090.39,2334.73,94.29,0],[2108.31,2340.78,94.28,0]],
];
const PathDeliver = new mp.Vector3(2419.93, 4988.94, 46.06);
const SchemeStations = [
    [696.55,169.57,79.95,158],[694.89,164.79,79.75,346],[675.58,164.49,79.93,346],[681.55,162.22,79.93,346],
    [692.59,146.92,79.96,346],[671.97,144.8,79.75,346],[674.08,150.71,79.75,157],[684.93,128.37,79.75,157],
    [664.27,125.8,79.92,157],[666.19,121.37,79.92,336],[682.62,122.15,79.75,336],[680.21,105.16,79.91,336],
    [674.26,107.22,79.91,336],[678.43,110.01,79.91,163],[703.38,106.53,79.94,335],[707.61,108.93,79.94,161],
    [711.53,128.49,79.75,161],[701.66,111.27,79.94,161],[709.16,122.52,79.9,337],
];
const SchemeNpcNpc = new mp.Vector3(2419.93, 4988.94, 46.06); // same green-check NPC as path (downtown)

let activeCode = null;
let junkIdx = -1;
let junkBlip = null;
let junkMarker = null;
let junkCol = null;
let deliverBlip = null;
let deliverMarker = null;
let deliverCol = null;
let meatLoadCol = null;
let meatLoadBlip = null;
let meatLoadMarker = null;
let carrying = false;
let takingJunk = false;
let bnbPhase = 1;
let fishCol = null;
let fishBlip = null;
let bnbCols = [];
let phase2Cols = [];
let phase2Blips = [];
let phase2Markers = [];
let minigameBusy = false;

try {
    // downtown attachment names for scenario sync
    mp.attachments.register('scenNeutralContractJunkItem', 'bkr_prop_fakeid_binbag_01', 28422, new mp.Vector3(-0.08, 0.06, -0.55), new mp.Vector3(0, 0, 2));
    mp.attachments.register('orgContractJunk', 'bkr_prop_fakeid_binbag_01', 28422, new mp.Vector3(-0.08, 0.06, -0.55), new mp.Vector3(0, 0, 2));
    mp.attachments.register('orgContractMeat', 'prop_hat_box_05', 28422, new mp.Vector3(0, -0.17, -0.19), new mp.Vector3(0, 0, 0));
    mp.attachments.register('orgContractBnb', 'prop_boxpile_05a', 28422, new mp.Vector3(0, -0.1, -0.2), new mp.Vector3(0, 0, 0));
    mp.attachments.register('orgContractBox', 'prop_cs_cardbox_01', 28422, new mp.Vector3(0, -0.12, -0.18), new mp.Vector3(0, 0, 0));
} catch (e) {}

// downtown: hands-only junk bag via cSen scenario
try {
    if (typeof global.CustomScenarioAnimWithItem === 'function') {
        new global.CustomScenarioAnimWithItem(
            'scenNeutralContractJunk',
            'scenNeutralContractJunkItem',
            'anim@heists@narcotics@trash',
            'idle',
            49
        );
    }
} catch (e) {}

function clearJunkPickup() {
    if (junkBlip && mp.blips.exists(junkBlip)) junkBlip.destroy();
    if (junkMarker && mp.markers.exists(junkMarker)) junkMarker.destroy();
    if (junkCol) junkCol.destroy();
    junkBlip = junkMarker = junkCol = null;
}

function clearDeliver() {
    if (deliverBlip && mp.blips.exists(deliverBlip)) deliverBlip.destroy();
    if (deliverMarker && mp.markers.exists(deliverMarker)) deliverMarker.destroy();
    if (deliverCol) deliverCol.destroy();
    deliverBlip = deliverMarker = deliverCol = null;
}

function clearMeatLoad() {
    if (meatLoadBlip && mp.blips.exists(meatLoadBlip)) meatLoadBlip.destroy();
    if (meatLoadMarker && mp.markers.exists(meatLoadMarker)) meatLoadMarker.destroy();
    if (meatLoadCol) meatLoadCol.destroy();
    meatLoadBlip = meatLoadMarker = meatLoadCol = null;
}

function clearFish() {
    if (fishBlip && mp.blips.exists(fishBlip)) fishBlip.destroy();
    if (fishCol) fishCol.destroy();
    fishBlip = fishCol = null;
}

function clearBnb() {
    bnbCols.forEach((c) => c && c.destroy());
    bnbCols = [];
    clearDeliver();
}

function clearPhase2() {
    phase2Cols.forEach((c) => c && c.destroy());
    phase2Blips.forEach((b) => b && mp.blips.exists(b) && b.destroy());
    phase2Markers.forEach((m) => m && mp.markers.exists(m) && m.destroy());
    phase2Cols = [];
    phase2Blips = [];
    phase2Markers = [];
}

function clearAll() {
    clearJunkPickup();
    clearDeliver();
    clearMeatLoad();
    clearFish();
    clearBnb();
    clearPhase2();
    setCarryVisual(null, false);
    minigameBusy = false;
    activeCode = null;
}

function nextJunkPoint() {
    clearJunkPickup();
    if (junkIdx < 0) junkIdx = Math.floor(Math.random() * JunkPoints.length);
    else {
        const cur = JunkPoints[junkIdx];
        const ranked = JunkPoints
            .map((p, i) => ({ p, i, d: mp.game.system.vdist(cur.x, cur.y, cur.z, p.x, p.y, p.z) }))
            .filter((x) => x.i !== junkIdx)
            .sort((a, b) => a.d - b.d)
            .slice(0, Math.floor(JunkPoints.length * 0.6));
        junkIdx = ranked[Math.floor(Math.random() * ranked.length)].i;
    }
    const h = JunkPoints[junkIdx];
    junkBlip = mp.blips.new(318, h, { color: 1, scale: 1.5, shortRange: false, name: 'Мусор' }); // red truck
    junkMarker = mp.markers.new(27, new mp.Vector3(h.x, h.y, h.z + 1), 4.5, {
        color: [255, 0, 0, 150], bobUpAndDown: true,
    });
    junkCol = new global.ActionColshape(h, 0, 2, 'взять мусор', () => {
        if (takingJunk || carrying) return;
        if (!ocFlood('server_neutralContract_getDiverJunk', 5000)) return;
        takingJunk = true;
        mp.events.callRemote('server_neutralContract_getDiverJunk');
    });
}

function setupJunkDeliver() {
    clearDeliver();
    deliverBlip = mp.blips.new(652, JunkDeliver, { color: 11, shortRange: false, name: 'Сдача мусора' });
    deliverMarker = mp.markers.new(27, new mp.Vector3(JunkDeliver.x, JunkDeliver.y, JunkDeliver.z + 1), 4.5, {
        color: [255, 0, 0, 150], bobUpAndDown: true,
    });
    deliverCol = new global.TriggerColshape(JunkDeliver, 0, 3, () => {
        const p = mp.players.local;
        if (!p.vehicle || p.vehicle.getPedInSeat(-1) !== p.handle) return;
        if (p.vehicle.getSpeed() * 3.6 > 60) return;
        if (!ocFlood('server_neutralContract_putDiverJunk', 5000)) return;
        mp.events.callRemote('server_neutralContract_putDiverJunk');
    }, () => {});
}

function startJunk() {
    clearAll();
    activeCode = 'DIVERJUNK';
    junkIdx = -1;
    setupJunkDeliver();
    nextJunkPoint();
}

function startMeat(loadIndex) {
    clearAll();
    activeCode = 'MEATFACTORY';
    const idx = Math.max(0, Math.min(MeatLoads.length - 1, loadIndex | 0));
    const load = MeatLoads[idx];
    meatLoadBlip = mp.blips.new(478, load, { color: 38, shortRange: false, name: 'Погрузка' });
    meatLoadMarker = mp.markers.new(27, new mp.Vector3(load.x, load.y, load.z + 1), 4.5, {
        color: [255, 0, 0, 150], bobUpAndDown: true,
    });
    meatLoadCol = new global.ActionColshape(load, 0, 2, 'взять ящик', () => {
        if (!ocFlood('server_neutralContract_getMeatBox', 7000)) return;
        mp.events.callRemote('server_neutralContract_getMeatBox');
    });
    deliverBlip = mp.blips.new(652, MeatDeliver, { color: 38, shortRange: false, name: 'Сдача' });
    deliverMarker = mp.markers.new(27, new mp.Vector3(MeatDeliver.x, MeatDeliver.y, MeatDeliver.z + 1), 4.5, {
        color: [255, 0, 0, 150], bobUpAndDown: true,
    });
    deliverCol = new global.TriggerColshape(MeatDeliver, 0, 3, () => {
        const p = mp.players.local;
        if (!p.vehicle || p.vehicle.getPedInSeat(-1) !== p.handle) return;
        if (p.vehicle.getSpeed() * 3.6 > 60) return;
        if (!ocFlood('server_neutralContract_putMeatBox', 5000)) return;
        mp.events.callRemote('server_neutralContract_putMeatBox');
    }, () => {});
}

function startFish() {
    clearAll();
    activeCode = 'FISH';
    fishBlip = mp.blips.new(68, FishDeliver, { color: 3, shortRange: false, name: 'Сдача рыбы' });
    fishCol = new global.ActionColshape(FishDeliver, 0, 2, 'сдать лосося', () => {
        mp.events.callRemote('server.orgContract.deliverFish');
    });
}

function ocFlood(key, ms) {
    if (typeof global.actionAntiFlood === 'function') return global.actionAntiFlood(key, ms);
    return true;
}

function setupBnbPhase(phase) {
    clearBnb();
    bnbPhase = phase;
    if (phase === 1) {
        bnbCols.push(new global.ActionColshape(BnbMine, 0, 1.5, 'взять стройматериалы', () => {
            if (!ocFlood('server_bnbContract_getMaterial', 5000)) return;
            mp.events.callRemote('server_bnbContract_getMaterial');
        }));
        bnbCols.push(new global.ActionColshape(BnbPart1Drop, 0, 2, 'сдать мешок', () => {
            if (!ocFlood('server_bnbContract_putMaterial', 5000)) return;
            mp.events.callRemote('server_bnbContract_putMaterial');
        }));
        deliverBlip = mp.blips.new(478, BnbMine, { color: 5, shortRange: false, name: 'ЛНС ч.1 добыча' });
        phase2Blips.push(mp.blips.new(478, BnbPart1Drop, { color: 5, shortRange: false, name: 'ЛНС ч.1 сдача' }));
        phase2Markers.push(mp.markers.new(1, BnbPart1Drop, 1.5, { color: [237, 194, 21, 180], bobUpAndDown: true }));
    } else {
        bnbCols.push(new global.ActionColshape(BnbMine, 0, 1.5, 'взять тяжёлый мешок', () => {
            if (!ocFlood('server_bnbContract_getMaterial', 5000)) return;
            mp.events.callRemote('server_bnbContract_getMaterial');
        }));
        deliverBlip = mp.blips.new(652, BnbDeliver, { color: 5, shortRange: false, name: 'Сдача ЛНС' });
        deliverMarker = mp.markers.new(27, new mp.Vector3(BnbDeliver.x, BnbDeliver.y, BnbDeliver.z + 1), 4.5, {
            color: [255, 0, 0, 150], bobUpAndDown: true,
        });
        deliverCol = new global.TriggerColshape(BnbDeliver, 0, 3, () => {
            const p = mp.players.local;
            if (!p.vehicle || p.vehicle.getPedInSeat(-1) !== p.handle) return;
            if (p.vehicle.getSpeed() * 3.6 > 60) return;
            if (!ocFlood('server.orgContract.bnbDeliver', 5000)) return;
            mp.events.callRemote('server.orgContract.bnbDeliver');
        }, () => {});
    }
}

function startBnb(phase) {
    clearAll();
    activeCode = 'BNB';
    setupBnbPhase(phase || 1);
}

function setCarryVisual(code, on) {
    carrying = !!on;
    const p = mp.players.local;
    try {
        ['orgContractJunk', 'orgContractMeat', 'orgContractBnb', 'orgContractBox'].forEach((n) => {
            try { mp.attachments.removeFor(p, mp.game.joaat(n)); } catch (e) {}
            try { mp.attachments.removeLocal(n); } catch (e) {}
        });
        if (on) {
            let name = 'orgContractJunk';
            if (code === 'MEATFACTORY') name = 'orgContractMeat';
            else if (code === 'BNB') name = 'orgContractBnb';
            else if (code === 'MOTIVATED_VOLUNTEERING' || code === 'DANGEROUS_PATH') name = 'orgContractBox';
            try { mp.attachments.addLocal(name); } catch (e) {
                try { mp.attachments.addFor(p, mp.game.joaat(name)); } catch (e2) {}
            }
            p.taskPlayAnim('anim@heists@box_carry@', 'idle', 8.0, -8.0, -1, 49, 0, false, false, false);
        } else {
            p.clearTasksImmediately();
        }
    } catch (e) {}
}

function startVolunteer() {
    clearAll();
    activeCode = 'MOTIVATED_VOLUNTEERING';
    phase2Blips.push(mp.blips.new(764, new mp.Vector3(1874.32, 2715.55, 55.82), { color: 3, shortRange: false, name: 'Волонтёрство' }));
    VolunteerLoads.forEach((p) => {
        phase2Cols.push(new global.ActionColshape(p, 0, 2, 'взять ящик', () => {
            if (!ocFlood('server_govContract_takeMotivatedVolunteering', 5000)) return;
            mp.events.callRemote('server_govContract_takeMotivatedVolunteering');
        }));
        phase2Markers.push(mp.markers.new(1, p, 2, { color: [237, 194, 21, 255], bobUpAndDown: true }));
    });
    phase2Cols.push(new global.TriggerColshape(VolunteerDeliver, 0, 3, () => {
        const a = mp.players.local;
        if (!a.vehicle || a.vehicle.getPedInSeat(-1) !== a.handle) return;
        if (a.vehicle.getSpeed() * 3.6 > 60) return;
        if (!ocFlood('server_govContract_endMotivatedVolunteering', 5000)) return;
        mp.events.callRemote('server_govContract_endMotivatedVolunteering');
    }, () => {}));
    phase2Markers.push(mp.markers.new(27, new mp.Vector3(VolunteerDeliver.x, VolunteerDeliver.y, VolunteerDeliver.z), 2, {
        color: [255, 0, 0, 150], bobUpAndDown: true,
    }));
    phase2Blips.push(mp.blips.new(367, VolunteerDeliver, { color: 25, shortRange: false, name: 'Сдача ткани', scale: 1.5 }));
}

function startSewing() {
    clearAll();
    activeCode = 'SEWING';
    SewingStations.forEach((c) => {
        const pos = new mp.Vector3(c[0], c[1], c[2]);
        phase2Cols.push(new global.ActionColshape(pos, 0, 2, 'начать работать', () => {
            if (minigameBusy) return;
            mp.players.local.setHeading(c[3]);
            mp.events.callRemote('server_govContract_startMakeClothes');
        }));
    });
    phase2Cols.push(new global.ActionColshape(SewingNpcNpc, 0, 2, 'сдать форму', () => {
        mp.events.callRemote('server.orgContract.sewingDeliver');
    }));
    phase2Blips.push(mp.blips.new(366, SewingNpcNpc, { color: 3, shortRange: false, name: 'Швейка' }));
}

function startDangerousPath(siteIdx) {
    clearAll();
    activeCode = 'DANGEROUS_PATH';
    let idx = Number(siteIdx);
    if (!Number.isFinite(idx) || idx < 0 || idx >= PathSites.length) idx = 0;
    const site = PathSites[idx];
    phase2Blips.push(mp.blips.new(769, site, { color: 75, shortRange: false, name: 'Генераторы' }));
    (PathGenerators[idx] || []).forEach((g) => {
        const pos = new mp.Vector3(g[0], g[1], g[2]);
        phase2Cols.push(new global.ActionColshape(pos, 0, 2, 'украсть схемы', () => {
            if (minigameBusy) return;
            if (!ocFlood('server.orgContract.pathStart', 5000)) return;
            try { mp.players.local.setHeading(g[3]); } catch (e) {}
            // downtown: camera + anim while minigame runs
            try {
                if (typeof global.setCameraToPlayer === 'function') {
                    global.setCameraToPlayer(1, new mp.Vector3(0, 0, 1), new mp.Vector3(0, 0, 0.4), 180, 1300);
                }
                const dict = 'mp_missheist_countrybank@fetch_code';
                mp.game.streaming.requestAnimDict(dict);
                mp.players.local.taskPlayAnim(dict, 'fetch_code_loop_high', 1, 0, -1, 1, 1, false, false, false);
            } catch (e) {}
            mp.events.callRemote('server.orgContract.pathStart');
        }));
    });
    phase2Cols.push(new global.ActionColshape(PathDeliver, 0, 2, 'сдать схемы', () => {
        if (!ocFlood('server.orgContract.pathDeliver', 5000)) return;
        mp.events.callRemote('server.orgContract.pathDeliver');
    }));
    phase2Blips.push(mp.blips.new(367, PathDeliver, { color: 25, shortRange: false, name: 'Сдача схем', scale: 1.5 }));
}

function startAwaitedMeeting() {
    clearAll();
    activeCode = 'AWAITED_MEETING';
    SchemeStations.forEach((c) => {
        const pos = new mp.Vector3(c[0], c[1], c[2]);
        phase2Cols.push(new global.ActionColshape(pos, 0, 2, 'достать схему', () => {
            if (minigameBusy) return;
            try { mp.players.local.setHeading(c[3]); } catch (e) {}
            mp.events.callRemote('server_crimeContract_startRobECircuit');
        }));
    });
    phase2Cols.push(new global.ActionColshape(SchemeNpcNpc, 0, 2, 'сдать схемы', () => {
        mp.events.callRemote('server.orgContract.schemeDeliver');
    }));
    phase2Blips.push(mp.blips.new(367, SchemeNpcNpc, { color: 25, shortRange: false, name: 'Чёрный рынок', scale: 1.5 }));
}

function openMinigame(kind) {
    minigameBusy = true;
    if (typeof global.disableChatAndKeys === 'function') global.disableChatAndKeys(true);
    mp.gui.cursor.visible = false;
    mp.gui.emmit(`window.orgContractsStartMinigame&&window.orgContractsStartMinigame(${JSON.stringify(kind)})`);
}

function hideOrgContractsHud() {
    if (typeof global.lifeHudCancelRestore === 'function') global.lifeHudCancelRestore();
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudForceHide=true;' +
        'window.__lifeHudForceShowNative=false;' +
        'if(window.hudStore){window.hudStore.isHudVisible(false);if(typeof window.hudStore.isHelp==="function")window.hudStore.isHelp(false);}' +
        'if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(false);'
    );
}

function restoreOrgContractsHud() {
    if (typeof global.lifeHudCancelRestore === 'function') global.lifeHudCancelRestore();
    mp.events.call('showHUD', true);
    mp.gui.emmit(
        'window.__lifeHudForceHide=false;' +
        'window.__lifeHudForceShowNative=false;' +
        'if(window.hudStore)window.hudStore.isHudVisible(true);' +
        'if(typeof window.syncLifeHudVisibility==="function")window.syncLifeHudVisibility(true);' +
        'if(typeof UI_showUI==="function")UI_showUI(true);' +
        'if(typeof window.resyncLifeHudState==="function")window.resyncLifeHudState();'
    );
}

gm.events.add('client.orgContract.openMenu', (json) => {
    hideOrgContractsHud();
    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('orgContractsMenu', json);
    }
});

gm.events.add('client.orgContract.take', (code) => {
    mp.events.callRemote('server.orgContract.take', code);
});

gm.events.add('client.orgContract.menuClosed', () => {
    if (typeof global.menuClose === 'function') global.menuClose();
    restoreOrgContractsHud();
});

gm.events.add('client.orgContract.start', (code, phaseOrMeatIdx) => {
    if (code === 'DIVERJUNK') startJunk();
    else if (code === 'MEATFACTORY') startMeat(phaseOrMeatIdx);
    else if (code === 'FISH') startFish();
    else if (code === 'BNB') startBnb(phaseOrMeatIdx || 1);
    else if (code === 'MOTIVATED_VOLUNTEERING') startVolunteer();
    else if (code === 'SEWING') startSewing();
    else if (code === 'DANGEROUS_PATH') startDangerousPath(phaseOrMeatIdx);
    else if (code === 'AWAITED_MEETING') startAwaitedMeeting();
});

gm.events.add('client.orgContract.buyReputationShop', (uId) => {
    mp.events.callRemote('server.orgContract.buyReputationShop', uId);
});

gm.events.add('client.orgContract.end', (code, ok, msg) => {
    clearAll();
    if (msg && typeof mp.gui !== 'undefined') {
        mp.gui.chat.push(String(msg));
    }
});

gm.events.add('client.orgContract.progress', () => {});

gm.events.add('client.orgContract.bnbPhase', (phase) => {
    if (activeCode === 'BNB') setupBnbPhase(phase);
});

gm.events.add('client.orgContract.carry', (code, on) => {
    // DIVERJUNK: visual via PlayScenario(cSen) — only track local carry flag for G / drop
    if (code === 'DIVERJUNK') {
        carrying = !!on;
        if (!on) {
            try { mp.players.local.clearTasksImmediately(); } catch (e) {}
        }
        return;
    }
    setCarryVisual(code, on);
});

// Enter vehicle while holding junk bag → drop (downtown: cannot sit with bag)
gm.events.add('playerEnterVehicle', () => {
    if (activeCode !== 'DIVERJUNK' || !carrying) return;
    mp.events.callRemote('server.orgContract.dropJunk');
});

gm.events.add('client.orgContract.minigame', (kind) => {
    openMinigame(kind);
});

gm.events.add('client.orgContract.minigameResult', (kind, ok) => {
    minigameBusy = false;
    mp.gui.cursor.visible = false;
    if (typeof global.disableChatAndKeys === 'function') global.disableChatAndKeys(false);
    try {
        if (typeof global.resetCameraToPlayer === 'function') global.resetCameraToPlayer();
        else if (typeof global.setCameraToPlayer === 'function') global.setCameraToPlayer(0);
        mp.players.local.clearTasksImmediately();
    } catch (e) {}
    if (kind === 'arrow') mp.events.callRemote('server.orgContract.pathEnd', !!ok);
    else if (kind === 'sewing') mp.events.callRemote('server_govContract_endMakeClothes', !!ok);
    else if (kind === 'circuit') mp.events.callRemote('server_crimeContract_endRobECircuit', !!ok);
});

gm.events.add('client_contract_startMakeClothes', () => { minigameBusy = true; });
gm.events.add('client_contract_endMakeClothes', () => { minigameBusy = false; });

gm.events.add('client_neutralContractJunk_takeOk', () => {
    takingJunk = false;
    nextJunkPoint();
});

gm.events.add('client_neutralContractJunk_takeError', () => {
    takingJunk = false;
});

/** G near vehicle while carrying: put into trunk, skip radial/gmenu. Returns true if handled. */
global.orgContractTryPutInVehicle = () => {
    if (!carrying || !activeCode) return false;
    if (mp.gui.cursor.visible || global.isChatOpen || global.disableKeys) return false;
    if (activeCode === 'BNB' && bnbPhase !== 2) return false;
    if (activeCode !== 'DIVERJUNK' && activeCode !== 'MEATFACTORY'
        && activeCode !== 'BNB' && activeCode !== 'MOTIVATED_VOLUNTEERING') return false;

    const p = mp.players.local;
    let veh = p.vehicle;
    if (!veh && global.entity && global.entity.type === 'vehicle'
        && global.entity.doesExist && global.entity.doesExist()) {
        veh = global.entity;
    }
    if (!veh) {
        let best = 5.5;
        mp.vehicles.forEachInRange(p.position, 5, (v) => {
            const d = mp.game.system.vdist(p.position.x, p.position.y, p.position.z, v.position.x, v.position.y, v.position.z);
            if (d < best) { best = d; veh = v; }
        });
    }
    if (!veh) return false;

    const vid = veh.remoteId;
    if (activeCode === 'DIVERJUNK') mp.events.callRemote('server.orgContract.putJunkVehicle', vid);
    else if (activeCode === 'MEATFACTORY') mp.events.callRemote('server.orgContract.putMeatVehicle', vid);
    else if (activeCode === 'BNB') mp.events.callRemote('server_bnbContract_putMaterial', vid);
    else if (activeCode === 'MOTIVATED_VOLUNTEERING') mp.events.callRemote('server.orgContract.putVolunteerVehicle', vid);
    return true;
};

// ponytail: smoke helper — /orgcontractprog on server
