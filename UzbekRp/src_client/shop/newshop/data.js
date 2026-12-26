/** Точки примерки внутри каждого магазина одежды (№1–№10).
 * reference — центр магазина из settings/greenzones/clothes-greenzones.json (GTA5RP dump_40.js).
 * preview/heading — XYZ + поворот персонажа на примерке (сервер шлёт в client.shop.open).
 */
export const clothesShopPlacesData = [
    { // 1 — Paleto Bay
        reference: new mp.Vector3(0.54, 6514.22, 36.6),
        preview: new mp.Vector3(13.10, 6513.53, 31.88),
        heading: 87.22,
    },
    { // 2 — Strawberry
        reference: new mp.Vector3(79.48, -1395.02, 37.04),
        preview: new mp.Vector3(70.42, -1399.86, 29.38),
        heading: 318.45,
    },
    { // 3 — Vinewood
        reference: new mp.Vector3(125.45, -221.74, 55.47),
        preview: new mp.Vector3(123.40, -229.24, 54.56),
        heading: 33.72,
    },
    { // 4 — Mission Row
        reference: new mp.Vector3(427.81, -800.21, 28.71),
        preview: new mp.Vector3(430.54, -799.26, 29.50),
        heading: 130.20,
    },
    { // 5 — Vespucci
        reference: new mp.Vector3(-1196.04, -769.17, 29.53),
        preview: new mp.Vector3(-1188.27, -764.96, 17.32),
        heading: 179.06,
    },
    { // 6 — Vespucci Canals (Каналы Веспуччи / Паломино)
        reference: new mp.Vector3(-819.15, -1076.88, 14.94),
        preview: new mp.Vector3(-831.09, -1072.70, 11.34),
        heading: 260.58,
    },
    { // 7 — Chumash
        reference: new mp.Vector3(-3152.74, 1079.94, 20.68),
        preview: new mp.Vector3(-3173.26, 1038.44, 20.86),
        heading: 27.17,
    },
    { // 8 — Sandy Shores
        reference: new mp.Vector3(1189.79, 2688.26, 42.76),
        preview: new mp.Vector3(1189.67, 2715.06, 38.23),
        heading: 212.71,
    },
    { // 9 — Grapeseed
        reference: new mp.Vector3(1694, 4816.23, 47.71),
        preview: new mp.Vector3(1697.63, 4830.09, 42.06),
        heading: 149.32,
    },
    { // 10 — Route 68 / Grand Senora
        reference: new mp.Vector3(-1103.34, 2696.92, 25.51),
        preview: new mp.Vector3(-1109.97, 2709.51, 19.12),
        heading: 265.64,
    },
];

export function findClothesShopPlaceByPreview(preview) {
    if (!preview) return clothesShopPlacesData[0];

    for (let i = 0; i < clothesShopPlacesData.length; i++) {
        const place = clothesShopPlacesData[i];
        if (Math.abs(place.preview.x - preview.x) < 0.05
            && Math.abs(place.preview.y - preview.y) < 0.05
            && Math.abs(place.preview.z - preview.z) < 0.05) {
            return place;
        }
    }

    return findClothesShopPlaceByPosition(preview);
}

export function findClothesShopPlaceByPosition(position, maxDistance = 250) {
    let bestIndex = 0;
    let bestDist = maxDistance;

    for (let i = 0; i < clothesShopPlacesData.length; i++) {
        const ref = clothesShopPlacesData[i].reference;
        const dist = mp.game.system.vdist(position.x, position.y, position.z, ref.x, ref.y, ref.z);
        if (dist < bestDist) {
            bestDist = dist;
            bestIndex = i;
        }
    }

    return clothesShopPlacesData[bestIndex];
}

/** @deprecated используйте clothesShopPlacesData */
export const clothesShopPreviewData = clothesShopPlacesData[0];

/** Точки E-метки (reference) и примерки (preview+heading) тату-салонов №1–№6. */
export const tattooShopPlacesData = [
    { // 1 — Vespucci / La Puerta
        reference: new mp.Vector3(-1155.08, -1426.22, 4.95),
        preview: new mp.Vector3(-1155.90, -1426.55, 4.95),
        heading: 280.96,
    },
    { // 2 — Vinewood
        reference: new mp.Vector3(323.49, 179.97, 103.59),
        preview: new mp.Vector3(324.04, 179.46, 103.59),
        heading: 17.94,
    },
    { // 3 — Chumash
        reference: new mp.Vector3(-3169.19, 1076.57, 20.83),
        preview: new mp.Vector3(-3168.80, 1076.98, 20.83),
        heading: 146.67,
    },
    { // 4 — El Burro
        reference: new mp.Vector3(1321.86, -1652.85, 52.28),
        preview: new mp.Vector3(1321.13, -1653.07, 52.28),
        heading: 279.15,
    },
    { // 5 — Sandy Shores
        reference: new mp.Vector3(1864.36, 3747.89, 33.03),
        preview: new mp.Vector3(1863.65, 3747.37, 33.03),
        heading: 335.42,
    },
    { // 6 — Paleto Bay
        reference: new mp.Vector3(-294.11, 6199.87, 31.49),
        preview: new mp.Vector3(-293.85, 6200.37, 31.49),
        heading: 179.16,
    },
];
// preview XYZ + heading = stand pose for try-on / camera

export function findTattooShopPlaceByPosition(position) {
    let bestIndex = 0;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let i = 0; i < tattooShopPlacesData.length; i++) {
        const ref = tattooShopPlacesData[i].reference;
        const dist = mp.game.system.vdist(position.x, position.y, position.z, ref.x, ref.y, ref.z);
        if (dist < bestDist) {
            bestDist = dist;
            bestIndex = i;
        }
    }

    return tattooShopPlacesData[bestIndex];
}

/** Match by preview stand (or nearest reference). */
export function findTattooShopPlaceByPreview(preview) {
    if (!preview) return tattooShopPlacesData[0];
    let bestIndex = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < tattooShopPlacesData.length; i++) {
        const p = tattooShopPlacesData[i].preview;
        const dist = mp.game.system.vdist(preview.x, preview.y, preview.z, p.x, p.y, p.z);
        if (dist < bestDist) {
            bestDist = dist;
            bestIndex = i;
        }
    }
    if (bestDist < 8) return tattooShopPlacesData[bestIndex];
    return findTattooShopPlaceByPosition(preview);
}

export const barberPlacesData = [
    { // 0
        interior: 165377,
        animDict: "misshair_shop@hair_dressers",
        interaction: {
            origin: new mp.Vector3(-817.9705, -184.5802, 36.56892),
            edge: new mp.Vector3(-812.0129, -181.2539, 38.56892),
            angle: 5.8
        },
        pedModel: 0x418DFF92, // 0x163B875B
        chair: {
            position: new mp.Vector3(-816.22, -182.97, 36.57),
            heading: -238.969
        },
        cam: {
            position: new mp.Vector3(-816.306, -182.914, 37.8927),
            offset: new mp.Vector3(0.586, -1.1006, -0.1042),
            heading: 180
        },
        scissorsPosition: new mp.Vector3(-815.86, -183.75, 36.5689),
        exit: { position: new mp.Vector3(-820.53, -186.87, 37.57), heading: 120 }
    },
    { // 1
        interior: 198657,
        animDict: "misshair_shop@barbers",
        interaction: {
            origin: new mp.Vector3(139.6911, -1706.982, 28.29159),
            edge: new mp.Vector3(136.3526, -1710.825, 30.30162),
            angle: 5.4
        },
        pedModel: 0x163B875B,
        chair: {
            position: new mp.Vector3(138.3646, -1709.252, 28.3182),
            heading: -399.97
        },
        cam: {
            position: new mp.Vector3(138.4104, -1709.326, 29.8074),
            offset: new mp.Vector3(1.0109, -0.8391, -0.1795),
            heading: 0
        },
        scissorsPosition: new mp.Vector3(135.0426, -1707.733, 28.2916),
        exit: { position: new mp.Vector3(134.51, -1710.22, 29.29), heading: 135 }
    },
    { // 2
        interior: 171009,
        animDict: "misshair_shop@barbers",
        interaction: {
            origin: new mp.Vector3(-1280.183, -1118.613, 5.99159),
            edge: new mp.Vector3(-1285.273, -1118.539, 8.001621),
            angle: 5.4
        },
        pedModel: 0x163B875B,
        chair: {
            position: new mp.Vector3(-1282.774, -1119.063, 6.018199),
            heading: -449.8173
        },
        cam: {
            position: new mp.Vector3(-1282.801, -1119.146, 7.5074),
            offset: new mp.Vector3(1.0109, -0.8391, -0.1795),
            heading: -49.84734
        },
        scissorsPosition: new mp.Vector3(-1283.755, -1115.544, 5.9916),
        exit: { position: new mp.Vector3(-1285.999, -1116.741, 6.990001), heading: 85.15266 }
    },
    { // 3
        interior: 199937,
        animDict: "misshair_shop@barbers",
        interaction: {
            origin: new mp.Vector3(1931.628, 3733.236, 31.84159),
            edge: new mp.Vector3(1934.09, 3728.78, 33.85162),
            angle: 5.4
        },
        pedModel: 0x163B875B,
        chair: {
            position: new mp.Vector3(1933.304, 3731.21, 31.8682),
            heading: -330.0692
        },
        cam: {
            position: new mp.Vector3(1933.389, 3731.227, 33.3574),
            offset: new mp.Vector3(1.0109, -0.8391, -0.1795),
            heading: 69.90086
        },
        scissorsPosition: new mp.Vector3(1930.736, 3728.612, 31.8416),
        exit: { position: new mp.Vector3(1932.889, 3727.257, 32.84), heading: 204.9009 }
    },
    { // 4
        interior: 155905,
        animDict: "misshair_shop@barbers",
        interaction: {
            origin: new mp.Vector3(1214.553, -474.7919, 65.20159),
            edge: new mp.Vector3(1209.653, -473.4121, 67.21162),
            angle: 5.4
        },
        pedModel: 0x163B875B,
        chair: {
            position: new mp.Vector3(1211.934, -474.5607, 65.2282),
            heading: -464.7142
        },
        cam: {
            position: new mp.Vector3(1211.887, -474.6337, 66.7174),
            offset: new mp.Vector3(1.0109, -0.8391, -0.1795),
            heading: -64.74422
        },
        scissorsPosition: new mp.Vector3(1211.891, -470.9081, 65.2016),
        exit: { position: new mp.Vector3(1209.414, -471.4875, 66.2), heading: 70.25578 }
    },
    { // 5
        interior: 140545,
        animDict: "misshair_shop@barbers",
        interaction: {
            origin: new mp.Vector3(-35.2074, -154.372, 56.07159),
            edge: new mp.Vector3(-33.38145, -149.6202, 58.08162),
            angle: 5.4
        },
        pedModel: 0x163B875B,
        chair: {
            position: new mp.Vector3(-34.73554, -151.7856, 56.0982),
            heading: -200.0077
        },
        cam: {
            position: new mp.Vector3(-34.80389, -151.7316, 57.5874),
            offset: new mp.Vector3(1.0109, -0.8391, -0.1795),
            fov: 38,
        },
        scissorsPosition: new mp.Vector3(-31.09458, -152.0791, 56.0716),
        exit: { position: new mp.Vector3(-31.44301, -149.5598, 57.07), heading: 334.9623 }
    },
    { // 6
        interior: 180225,
        animDict: "misshair_shop@barbers",
        interaction: {
            origin: new mp.Vector3(-277.3488, 6225.342, 30.69159),
            edge: new mp.Vector3(-280.9155, 6228.975, 32.70162),
            angle: 5.4
        },
        pedModel: 0x163B875B,
        chair: {
            position: new mp.Vector3(-279.5066, 6226.844, 30.7182),
            heading: -494.508
        },
        cam: {
            position: new mp.Vector3(-279.5841, 6226.805, 32.2074),
            offset: new mp.Vector3(1.0109, -0.8391, -0.1795),
            heading: -94.53801
        },
        scissorsPosition: new mp.Vector3(-277.7296, 6230.036, 30.6916),
        exit: { position: new mp.Vector3(-280.1666, 6230.764, 31.69), heading: 40.46199 }
    }
];

export const hairIDList = [
    // male 67 (сейчас 72)
    [
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
        10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
        20, 21, 22, 30, 31, 32, 33, 34, 73, 41,
        79, 80, 81, 82, 84, 85/*, 86, 88*/, 89, 74,
        91, 94, 98, 99, 108, 109, 110, 75/*, 87*/, 90,
        92, 93, 95/*, 96*/, 97, 101, 102, 103, 105, 106,
        107, 111, 112, 113, 114, 115, 116, 77, 78, 83, 100, 104
        
        /*0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
        10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
        20, 21, 22, 30, 31, 32, 33, 34, 73, 41,
        76, 77, 78, 79, 80, 81, 82, 83, 84, 85,
        86, 88, 89, 74, 91, 94, 98, 99, 108, 109, 110*/
    ],
    // female 73
    [
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
        10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
        20, 21, 22, 31, 32, 33, 34, 76, 77, 95,
        96, 97, 98, 99, 94, 79, 80, 82, 84, 85,
        86, 100, 101, 103, 104, 105, 106, 107, 108, 109,
        110, 111, 112, 113, 114, 115, 116, 117, 118, 119,
        120, 121, 122, 81, 83, 87, 88, 89, 90, 91, 92, 93, 102

        /*0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
        10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
        20, 21, 22, 31, 32, 33, 34, 76, 77, 95,
        96, 97, 98, 99, 87, 88, 89, 90, 91, 92,
        93, 94, 79, 80, 81, 82, 83, 84, 85, 86, 100*/
    ]
];

export const barberIdsNew = ["hair", "beard", "eyebrows", "chesthair", "lenses", "lipstick", "blush", "makeup"];

export const HeadOverlayData = {
	"beard": 1,
	"eyebrows": 2,
	"chesthair": 10,
	"lipstick": 8,
	"blush": 5,
	"makeup": 4,
}

export const topsComponentsToRemove = [ 3, 5, 7, 8, 9, 10, 11 ];