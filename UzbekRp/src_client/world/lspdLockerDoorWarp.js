// LSPD locker wing: door at ~452.67,-982.58 stays locked natively.
// Warp through with 2s cooldown so players can pass both ways.
const DOOR_A = new mp.Vector3(452.67, -982.58, 30.69);
const DOOR_B = new mp.Vector3(453.40, -982.61, 30.69);
const RADIUS = 1.15;
const COOLDOWN_MS = 2000;

let lastWarpAt = 0;

function dist2(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
}

setInterval(() => {
    try {
        const p = mp.players.local;
        if (!p || !mp.players.exists(p)) return;
        const now = Date.now();
        if (now - lastWarpAt < COOLDOWN_MS) return;
        const pos = p.position;
        const dA = dist2(pos, DOOR_A);
        const dB = dist2(pos, DOOR_B);
        const r2 = RADIUS * RADIUS;
        if (dA <= r2) {
            lastWarpAt = now;
            p.position = new mp.Vector3(DOOR_B.x, DOOR_B.y, DOOR_B.z);
            return;
        }
        if (dB <= r2) {
            lastWarpAt = now;
            p.position = new mp.Vector3(DOOR_A.x, DOOR_A.y, DOOR_A.z);
        }
    } catch (e) {}
}, 200);