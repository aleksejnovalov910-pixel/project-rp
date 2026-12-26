// Self-check for TrainRobbery constants / combat-box / reward math.
// Run: node tools/trainRobbery.selfcheck.js

const TRAIN_MAX_HP = 10000;
const MAX_TRAIN_CRATES = 240;
const MAX_TRUCK_CRATES = 150;
const WAGONS = 6;
const CRATES_PER_WAGON = 40;
const MATS_PER = 10;
const MONEY_PER = 500;
const WEAPON_CHANCE = 5;
const COMBAT_HALF = 300;
const PICKUP_MS = 7000;
const REPAIR_MS = 30000;
const GLOBAL_CD_MS = 60 * 60 * 1000;
const FACTION_CD_MS = 2 * 60 * 60 * 1000;

function assert(cond, msg) {
    if (!cond) throw new Error(msg);
}

function isInsideCombatBox(pos, center) {
    return Math.abs(pos.x - center.x) <= COMBAT_HALF
        && Math.abs(pos.y - center.y) <= COMBAT_HALF
        && Math.abs(pos.z - center.z) <= COMBAT_HALF;
}

function canDeal(attacker, target, center) {
    const a = isInsideCombatBox(attacker, center);
    const b = isInsideCombatBox(target, center);
    return a === b;
}

function depositPreview(crates) {
    return {
        mats: crates * MATS_PER,
        money: crates * MONEY_PER,
    };
}

function isWithinHours(hour) {
    return hour >= 12 && hour < 24;
}

// --- checks ---
assert(WAGONS * CRATES_PER_WAGON === MAX_TRAIN_CRATES, 'wagon crate total mismatch');
assert(MAX_TRUCK_CRATES < MAX_TRAIN_CRATES, 'truck should hold less than full train');
assert(TRAIN_MAX_HP === 10000, 'trainHp must be 10000');
assert(FACTION_CD_MS === 2 * GLOBAL_CD_MS, 'faction CD should be 2h, global 1h');

const center = { x: 0, y: 0, z: 0 };
assert(isInsideCombatBox({ x: 299, y: 0, z: 0 }, center), 'inside edge');
assert(!isInsideCombatBox({ x: 301, y: 0, z: 0 }, center), 'outside edge');
assert(canDeal({ x: 0, y: 0, z: 0 }, { x: 10, y: 10, z: 0 }, center), 'both inside');
assert(canDeal({ x: 500, y: 0, z: 0 }, { x: 600, y: 0, z: 0 }, center), 'both outside');
assert(!canDeal({ x: 0, y: 0, z: 0 }, { x: 500, y: 0, z: 0 }, center), 'cross boundary blocked');

const rewards = depositPreview(150);
assert(rewards.mats === 1500, 'mats reward');
assert(rewards.money === 75000, 'money reward');

assert(isWithinHours(12) && isWithinHours(23) && !isWithinHours(0) && !isWithinHours(11), 'contract hours 12-00');
assert(PICKUP_MS === 7000 && REPAIR_MS === 30000, 'pickup/repair ms');

// expected shots for stop at ~120 dmg/shot
const shots = Math.ceil(TRAIN_MAX_HP / 120);
assert(shots >= 80 && shots <= 90, `shot count sanity got ${shots}`);

console.log('trainRobbery.selfcheck: OK');
