# Train robbery constants self-check (ponytail)
# Run: python tools/train_robbery_check.py

TRAIN_MAX_HP = 10000
MAX_TRAIN_CRATES = 240
MAX_TRUCK_CRATES = 150
WAGONS = 6
CRATES_PER_WAGON = 40
MATS_PER = 10
MONEY_PER = 500
WEAPON_CHANCE = 5
GLOBAL_CD_H = 1
FACTION_CD_H = 2
CONTRACT_PRICE = 50000
COMBAT_HALF = 300
PICKUP_MS = 7000
REPAIR_MS = 30000

def assert_eq(name, got, expected):
    assert got == expected, f"{name}: got {got}, expected {expected}"

def in_combat_box(px, py, pz, cx, cy, cz, half=COMBAT_HALF):
    return abs(px - cx) <= half and abs(py - cy) <= half and abs(pz - cz) <= half

def can_damage(ax, ay, az, tx, ty, tz, center):
    a = in_combat_box(ax, ay, az, *center)
    t = in_combat_box(tx, ty, tz, *center)
    return a == t

def main():
    assert_eq("wagons*crates", WAGONS * CRATES_PER_WAGON, MAX_TRAIN_CRATES)
    assert_eq("truck < train", MAX_TRUCK_CRATES < MAX_TRAIN_CRATES, True)
    assert_eq("reward mats 150", 150 * MATS_PER, 1500)
    assert_eq("reward money 150", 150 * MONEY_PER, 75000)
    assert_eq("contract", CONTRACT_PRICE, 50000)
    assert_eq("hp start", TRAIN_MAX_HP, 10000)
    assert_eq("pickup", PICKUP_MS, 7000)
    assert_eq("repair", REPAIR_MS, 30000)
    assert_eq("global cd", GLOBAL_CD_H, 1)
    assert_eq("faction cd", FACTION_CD_H, 2)
    assert_eq("weapon%", WEAPON_CHANCE, 5)

    center = (0.0, 0.0, 0.0)
    assert can_damage(10, 10, 0, 20, 20, 0, center) is True  # both in
    assert can_damage(10, 10, 0, 500, 0, 0, center) is False  # cross
    assert can_damage(500, 0, 0, 600, 0, 0, center) is True  # both out
    assert in_combat_box(300, 0, 0, 0, 0, 0) is True
    assert in_combat_box(301, 0, 0, 0, 0, 0) is False

    # HP drain estimate: 80 dmg/shot -> shots to stop
    shots = (TRAIN_MAX_HP + 79) // 80
    assert shots == 125, f"shots expected 125, got {shots}"

    print("OK train_robbery_check")

if __name__ == "__main__":
    main()
