/**
 * Smoke: nametag/hitmarker heights, teleport AC grace, burst damage aggregation.
 * Run: node scripts/check-combat-fixes.js
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const gamertag = read("src_client/player/gamertag.js");
const hit = read("src_client/player/damage/hit.js");
const queue = read("src_client/player/damage/damageQueue.js");
const damage = read("dotnet/resources/NeptuneEvo/Events/CustomDamage.cs");
const main = read("dotnet/resources/NeptuneEvo/Main.cs");
const acController = read("dotnet/resources/NeptuneEvo/EternalDev/Anticheat/Controller.cs");

// ── 1. nametag sits above the head, hitmarkers spawn above the nametag ──────────
const nameZ = Number(/world3dToScreen2d\(head\.x, head\.y, head\.z \+ ([\d.]+)\)/.exec(gamertag)[1]);
const hitZ = Number(/HEAD_OFFSET_Z = ([\d.]+)/.exec(hit)[1]);
assert.ok(nameZ > 0.42, `nametag must be raised above the old 0.42, got ${nameZ}`);
assert.ok(hitZ > nameZ, `hitmarkers must start above the nametag (${hitZ} vs ${nameZ})`);

// ── 2. every dimension teleport graces the anticheat ───────────────────────────
assert.ok(main.includes("GraceAnticheatForTeleport"), "Trigger.Dimension must grace AC");
assert.ok(
    /GraceAnticheatForTeleport\(playerEntity\);[\s\S]*GraceAnticheatForTeleport\(playerEntity\);/.test(main),
    "both Main-thread and deferred dimension paths must grace"
);
assert.ok(main.includes("client.anticheat.disable"), "must mute client AC reports too");
assert.ok(
    /var now = DateTime\.UtcNow;\s*\/\/ Scripted teleports[\s\S]{0,120}if \(now < track\.GraceUntil\) return;/.test(acController),
    "LAC7 invis check must respect teleport grace (fade-out is not a cheat)"
);

// ── 3. a burst is one batch on the client, one health write on the server ──────
assert.ok(queue.includes("FLUSH_MS"), "client must coalesce a burst into one batch");
assert.ok(Number(/FLUSH_MS = (\d+)/.exec(queue)[1]) > 0, "flush window must be > 0ms");
assert.ok(damage.includes("List<PlayerDamageHit> hits"), "server must take the whole burst");
assert.ok(damage.includes("totalDamage"), "server must sum the burst");
assert.ok(
    !/foreach \(var hit in hits\)[\s\S]{0,600}ApplyPlayerToPlayerDamage\(player, target, hit/.test(damage),
    "must not re-enter per-hit apply (that is the stale-read bug)"
);
assert.ok(damage.includes("SendHitMarkers"), "one hitmarker per bullet must survive aggregation");

// ── 4. aggregated damage == sequential damage (armor then health) ──────────────
function applyOnce(armor, health, dmg) {
    if (armor > 0) {
        const oldArmor = armor;
        if (dmg > oldArmor) {
            armor = 0;
            dmg -= oldArmor;
        } else {
            armor -= dmg;
            dmg = 0;
        }
    }
    if (dmg > 0) health = dmg >= health ? 0 : health - dmg;
    return { armor, health };
}

for (const [armor, health, shot, count] of [
    [0, 100, 10, 7],
    [50, 100, 12, 6],
    [30, 100, 7, 3],
    [100, 100, 25, 4],
    [20, 40, 9, 9],
]) {
    let seq = { armor, health };
    for (let i = 0; i < count; i++) seq = applyOnce(seq.armor, seq.health, shot);
    const agg = applyOnce(armor, health, shot * count);
    assert.deepStrictEqual(
        agg,
        seq,
        `aggregate must equal sequential for armor=${armor} hp=${health} ${count}x${shot}`
    );
}

console.log("OK nametag/hitmarker height, teleport AC grace, burst damage aggregation");
