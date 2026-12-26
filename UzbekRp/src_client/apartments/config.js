function createFloorPosList(basePositions, floorCount, floorHeight) {
    const result = [...basePositions];
    for (let floor = 0; floor < floorCount - 1; floor++) {
        for (let i = 0; i < basePositions.length; i++) {
            const pos = basePositions[i];
            result.push(new mp.Vector3(pos.x, pos.y, pos.z + floorHeight * (floor + 1)));
        }
    }
    return result;
}

const FLOOR_HEIGHT_TOWER = 3.7;
const FLOOR_COUNT_TOWER = 20;

const LOBBY_TEMPLATE_IDS = ['tower_697', 'tower_503', 'block_120', 'block_110', 'block_130'];

const LOBBY_TEMPLATES = {
    tower_697: {
        id: 'tower_697',
        floorHeight: FLOOR_HEIGHT_TOWER,
        floorCount: FLOOR_COUNT_TOWER,
        apartmentsPerFloor: 10,
        hasElevator: true,
        needFloorCheck: true,
        exit: new mp.Vector3(702.35, 1297.6, -191.27),
        garage: new mp.Vector3(702.35, 1297.6, -191.27 - FLOOR_HEIGHT_TOWER),
        getFloorBlockPosition(floorCount) {
            return [
                new mp.Vector3(706.2961, 1298.7881, -185.5799 + FLOOR_HEIGHT_TOWER * floorCount - FLOOR_HEIGHT_TOWER),
                0,
            ];
        },
        getElevatorPosition(floor) {
            return new mp.Vector3(697.39, 1299.92, -186.57 + FLOOR_HEIGHT_TOWER * (floor - 1));
        },
        apartmentDoors: createFloorPosList([
            new mp.Vector3(693.57, 1270.9, -187.57),
            new mp.Vector3(694.6, 1276, -187.57),
            new mp.Vector3(692.54, 1281.96, -187.57),
            new mp.Vector3(694.75, 1287.56, -187.57),
            new mp.Vector3(692.46, 1293.35, -187.57),
            new mp.Vector3(692.57, 1304.67, -187.57),
            new mp.Vector3(694.64, 1310.27, -187.57),
            new mp.Vector3(692.6, 1316.18, -187.57),
            new mp.Vector3(694.55, 1321.76, -187.57),
            new mp.Vector3(693.65, 1327.28, -187.57),
        ], FLOOR_COUNT_TOWER, FLOOR_HEIGHT_TOWER),
        elevatorPositions: createFloorPosList([
            new mp.Vector3(697.27, 1303.4, -187.57),
            new mp.Vector3(700.56, 1300.06, -187.57),
        ], FLOOR_COUNT_TOWER, FLOOR_HEIGHT_TOWER),
    },
    tower_503: {
        id: 'tower_503',
        floorHeight: FLOOR_HEIGHT_TOWER,
        floorCount: FLOOR_COUNT_TOWER,
        apartmentsPerFloor: 10,
        hasElevator: true,
        needFloorCheck: true,
        exit: new mp.Vector3(505.81, 1294.65, -191.33),
        garage: null,
        getFloorBlockPosition(floorCount) {
            return [
                new mp.Vector3(509.8916, 1295.8491, -189.3412 + FLOOR_HEIGHT_TOWER * floorCount),
                180,
            ];
        },
        getElevatorPosition(floor) {
            return new mp.Vector3(503.01, 1296.32, -187.63 + FLOOR_HEIGHT_TOWER * (floor - 1));
        },
        apartmentDoors: createFloorPosList([
            new mp.Vector3(499.4, 1267.65, -187.63),
            new mp.Vector3(500.35, 1273.08, -187.63),
            new mp.Vector3(498.21, 1278.83, -187.63),
            new mp.Vector3(500.45, 1284.51, -187.63),
            new mp.Vector3(498.22, 1290.38, -187.63),
            new mp.Vector3(498.16, 1301.75, -187.63),
            new mp.Vector3(500.53, 1307.37, -187.63),
            new mp.Vector3(498.27, 1313.12, -187.63),
            new mp.Vector3(500.49, 1318.74, -187.63),
            new mp.Vector3(499.39, 1324.32, -187.63),
        ], FLOOR_COUNT_TOWER, FLOOR_HEIGHT_TOWER),
        elevatorPositions: createFloorPosList([
            new mp.Vector3(503.07, 1298.43, -187.63),
        ], FLOOR_COUNT_TOWER, FLOOR_HEIGHT_TOWER),
    },
    block_120: {
        id: 'block_120',
        floorHeight: 3.7,
        floorCount: 3,
        apartmentsPerFloor: 4,
        hasElevator: false,
        needFloorCheck: false,
        exit: new mp.Vector3(-202.77, -119.37, -100),
        garage: new mp.Vector3(-202.81, -120.79, -100),
        apartmentDoors: [
            new mp.Vector3(-195.48, -118.1, -98.03),
            new mp.Vector3(-194.16, -119.04, -98.03),
            new mp.Vector3(-194.02, -121.15, -98.03),
            new mp.Vector3(-195.54, -121.75, -98.03),
            new mp.Vector3(-195.49, -118.18, -94.33),
            new mp.Vector3(-193.99, -119.11, -94.33),
            new mp.Vector3(-194.09, -121.2, -94.33),
            new mp.Vector3(-195.53, -122.03, -94.33),
            new mp.Vector3(-195.46, -118.2, -90.63),
            new mp.Vector3(-194.16, -119.11, -90.63),
            new mp.Vector3(-194.17, -121.2, -90.63),
            new mp.Vector3(-195.58, -121.89, -90.63),
        ],
        elevatorPositions: [],
    },
    block_110: {
        id: 'block_110',
        floorHeight: 3.7,
        floorCount: 2,
        apartmentsPerFloor: 4,
        hasElevator: false,
        needFloorCheck: false,
        exit: new mp.Vector3(-203.01, -109.47, -100),
        garage: new mp.Vector3(-202.97, -110.72, -100),
        apartmentDoors: [
            new mp.Vector3(-195.45, -108.07, -98.03),
            new mp.Vector3(-193.96, -109.1, -98.03),
            new mp.Vector3(-193.93, -111.14, -98.03),
            new mp.Vector3(-195.56, -111.99, -98.03),
            new mp.Vector3(-195.47, -108.11, -94.33),
            new mp.Vector3(-194.12, -109.06, -94.33),
            new mp.Vector3(-193.95, -111.17, -94.33),
            new mp.Vector3(-195.56, -111.96, -94.33),
        ],
        elevatorPositions: [],
    },
    block_130: {
        id: 'block_130',
        floorHeight: 3.7,
        floorCount: 4,
        apartmentsPerFloor: 4,
        hasElevator: false,
        needFloorCheck: false,
        exit: new mp.Vector3(-202.77, -129.37, -100),
        garage: new mp.Vector3(-202.81, -130.79, -100),
        apartmentDoors: [
            new mp.Vector3(-195.48, -128.1, -98.03),
            new mp.Vector3(-194.16, -129.04, -98.03),
            new mp.Vector3(-194.02, -131.15, -98.03),
            new mp.Vector3(-195.54, -131.75, -98.03),
            new mp.Vector3(-195.49, -128.18, -94.33),
            new mp.Vector3(-193.99, -129.11, -94.33),
            new mp.Vector3(-194.09, -131.2, -94.33),
            new mp.Vector3(-195.53, -132.03, -94.33),
            new mp.Vector3(-195.46, -128.2, -90.63),
            new mp.Vector3(-194.16, -129.11, -90.63),
            new mp.Vector3(-194.17, -131.2, -90.63),
            new mp.Vector3(-195.58, -131.89, -90.63),
            new mp.Vector3(-195.46, -128.2, -86.93),
            new mp.Vector3(-194.16, -129.11, -86.93),
            new mp.Vector3(-194.17, -131.2, -86.93),
            new mp.Vector3(-195.58, -131.89, -86.93),
        ],
        elevatorPositions: [],
    },
};

const UNIT_TEMPLATES = [
    { exit: new mp.Vector3(-103.89, 2.65, -51.5) },
    { exit: new mp.Vector3(-68.85, 2.64, -51.5) },
    { exit: new mp.Vector3(-33.82, 2.64, -51.5) },
    { exit: new mp.Vector3(1.02, 2.65, -51.5) },
    { exit: new mp.Vector3(35.97, 2.65, -51.5) },
    { exit: new mp.Vector3(-103.84, 36.61, -51.5) },
    { exit: new mp.Vector3(-69.08, 36.61, -51.5) },
    { exit: new mp.Vector3(-34.05, 36.61, -51.5) },
    { exit: new mp.Vector3(0.96, 36.62, -51.5) },
    { exit: new mp.Vector3(35.97, 36.62, -51.5) },
    { exit: new mp.Vector3(-104.06, 64.77, -51.5) },
    { exit: new mp.Vector3(-69.02, 64.76, -51.5) },
    { exit: new mp.Vector3(-33.91, 64.79, -51.5) },
    { exit: new mp.Vector3(0.99, 64.77, -51.5) },
    { exit: new mp.Vector3(36.01, 64.78, -51.5) },
    { exit: new mp.Vector3(-106.19, 103.7, -51.5) },
    { exit: new mp.Vector3(-71.15, 103.65, -51.5) },
    { exit: new mp.Vector3(-36.16, 103.7, -51.5) },
    { exit: new mp.Vector3(-1.13, 103.65, -51.5) },
    { exit: new mp.Vector3(33.9, 103.68, -51.5) },
    { exit: new mp.Vector3(-105.91, 144.11, -51.5) },
    { exit: new mp.Vector3(-71, 144.14, -51.5) },
    { exit: new mp.Vector3(-35.8, 144.16, -51.5) },
    { exit: new mp.Vector3(-1.03, 144.16, -51.5) },
    { exit: new mp.Vector3(33.99, 144.18, -51.5) },
    { exit: new mp.Vector3(-106.05, 177.08, -51.5) },
    { exit: new mp.Vector3(-71.06, 177.04, -51.5) },
    { exit: new mp.Vector3(-36.11, 177.05, -51.5) },
    { exit: new mp.Vector3(-1.1, 177.11, -51.5) },
    { exit: new mp.Vector3(33.87, 177.11, -51.5) },
    { exit: new mp.Vector3(-106, 209.88, -51.5) },
    { exit: new mp.Vector3(-70.95, 209.92, -51.5) },
    { exit: new mp.Vector3(-35.97, 209.93, -51.5) },
    { exit: new mp.Vector3(-0.97, 209.93, -51.5) },
    { exit: new mp.Vector3(34.05, 209.99, -51.5) },
    { exit: new mp.Vector3(-106.07, 244.46, -51.5) },
    { exit: new mp.Vector3(-70.94, 244.5, -51.5) },
    { exit: new mp.Vector3(-35.89, 244.48, -51.5) },
    { exit: new mp.Vector3(-0.95, 244.49, -51.5) },
    { exit: new mp.Vector3(34.06, 244.45, -51.5) },
    { exit: new mp.Vector3(-105.86, 276.59, -51.5) },
    { exit: new mp.Vector3(-70.88, 276.54, -51.5) },
    { exit: new mp.Vector3(-35.86, 276.57, -51.5) },
    { exit: new mp.Vector3(-0.9, 276.5, -51.5) },
    { exit: new mp.Vector3(33.7, 276.94, -51.5) },
];

const GARAGE_TEMPLATE = {
    exit: new mp.Vector3(505.98, -2.11, -100),
};

module.exports = {
    createFloorPosList,
    LOBBY_TEMPLATE_IDS,
    LOBBY_TEMPLATES,
    UNIT_TEMPLATES,
    GARAGE_TEMPLATE,
};
