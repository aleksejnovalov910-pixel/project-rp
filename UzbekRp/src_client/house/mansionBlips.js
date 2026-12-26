const MANSION_SPRITE = 363;
const DEFAULT_COLOR = 47;
const OWN_COLOR = 25;
const MANSION_PRICE = 30000000;

const MANSIONS = [
    { index: 1, x: -1135.8727, y: 375.80655, z: 70.17978 },
    { index: 2, x: -1806.19, y: 439.39, z: 127.93 },
    { index: 3, x: -830.38586, y: 115.06256, z: 54.91516 },
    { index: 4, x: 228.74663, y: 765.6603, z: 203.85658 },
    { index: 5, x: -1189.9878, y: 292.35147, z: 68.7724 },
    { index: 6, x: -1549.18, y: -87.88, z: 55.72 },
    { index: 7, x: -1579.00, y: -33.85, z: 56.94 },
    { index: 8, x: -1465.2354, y: -34.393745, z: 53.930443 },
    { index: 9, x: -2587.8591, y: 1910.8915, z: 166.37892 },
    { index: 10, x: -1516.86, y: 852.00, z: 181.20 },
    { index: 11, x: 3313.22, y: 5175.29, z: 18.81 },
    { index: 12, x: -712.52, y: -1298.13, z: 5.01 },
    { index: 13, x: -1274.98, y: 496.90, z: 97.04 },
    { index: 14, x: -1026.1399, y: 360.58215, z: 70.24143 },
    { index: 15, x: -881.3493, y: 363.6705, z: 84.24271 },
    { index: 16, x: -877.321, y: 306.54025, z: 83.03431 },
    { index: 17, x: -701.00, y: 647.72, z: 154.53 },
    { index: 18, x: -1038.0684, y: 222.1995, z: 63.255665 },
    { index: 19, x: -998.32263, y: 158.15761, z: 61.1988 },
    { index: 20, x: -949.16437, y: 196.93056, z: 66.269936 },
    { index: 21, x: -903.10, y: 191.32, z: 69.17 },
    { index: 22, x: -971.511, y: 122.11405, z: 55.928577 },
    { index: 23, x: -842.2658, y: -25.038107, z: 39.2784 },
    { index: 24, x: -883.74, y: 39.66, z: 49.47 },
    { index: 25, x: -1732.53, y: 380.27, z: 88.98 },
    { index: 26, x: -1863.78, y: 309.64, z: 88.94 },
    { index: 27, x: -1873.1273, y: 202.07802, z: 83.255196 },
    { index: 28, x: -1344.88, y: 481.11, z: 101.58 },
    { index: 29, x: -1899.1388, y: 132.43663, z: 80.864655 },
    { index: 30, x: -2797.85, y: 1431.46, z: 99.35 },
];

const formatMansionPrice = (price) => {
    const value = Number(price) || 0;
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

const buildMansionLabelText = (index, data = {}) => {
    if (data.owner)
        return `Особняк (${index})\nВладелец: ${data.owner}`;

    const price = formatMansionPrice(data.price ?? MANSION_PRICE);
    return `Особняк (${index})\nЦена: ${price}$`;
};

const mansionLabelsByIndex = new Map();

const applyMansionLabel = (index, data = {}) => {
    const label = mansionLabelsByIndex.get(index);
    if (!label || !mp.labels.exists(label))
        return;

    label.text = buildMansionLabelText(index, data);
};

const applyMansionLabels = (items) => {
    if (!Array.isArray(items))
        return;

    items.forEach((item) => {
        const index = Number(item?.index) || 0;
        if (index <= 0)
            return;

        applyMansionLabel(index, item);
    });
};

let mansionBlips = [];
let ownMansionIndex = 0;
let worldInitPromise = null;

const ensureWorld = async () => {
    if (mansionBlips.length)
        return;

    mansionBlips = MANSIONS.map((mansion) => ({
        index: mansion.index,
        blip: mp.blips.new(MANSION_SPRITE, new mp.Vector3(mansion.x, mansion.y, mansion.z), {
            name: 'Особняк',
            color: DEFAULT_COLOR,
            scale: 1.2,
            alpha: 255,
            shortRange: true,
            drawDistance: 100,
            rotation: 0,
            dimension: 0,
        }),
    }));

    MANSIONS.forEach((mansion) => {
        mansionLabelsByIndex.set(
            mansion.index,
            mp.labels.new(
                buildMansionLabelText(mansion.index, { price: MANSION_PRICE }),
                new mp.Vector3(mansion.x, mansion.y, mansion.z + 1.35),
                {
                    los: false,
                    font: 0,
                    drawDistance: 15,
                    color: [255, 255, 255, 255],
                    dimension: 0,
                }
            )
        );
    });
};

const ensureBlips = () => {
    if (mansionBlips.length)
        return Promise.resolve();

    if (!worldInitPromise)
        worldInitPromise = ensureWorld().finally(() => {
            worldInitPromise = null;
        });

    return worldInitPromise;
};

const applyColors = () => {
    mansionBlips.forEach((entry) => {
        if (!entry?.blip || !mp.blips.exists(entry.blip))
            return;

        const color = entry.index === ownMansionIndex ? OWN_COLOR : DEFAULT_COLOR;
        entry.blip.color = color;
        try {
            entry.blip.setColour(color);
        } catch (e) {}
    });
};

gm.events.add('client.mansionBlips.sync', (index) => {
    ownMansionIndex = Number(index) || 0;
    ensureBlips().then(applyColors);
});

gm.events.add('client.mansionBlips.updateLabels', (payload) => {
    let items = payload;

    if (typeof payload === 'string') {
        try {
            items = JSON.parse(payload);
        } catch (e) {
            return;
        }
    }

    ensureBlips().then(() => applyMansionLabels(items));
});

gm.events.add('ready', () => {
    ensureBlips().then(applyColors);
});

gm.events.add('client.spawnMenu.afterReady', () => {
    ensureBlips().then(applyColors);
});
