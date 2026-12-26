'use strict';

// Хитмаркеры 1:1 со скрина: белый `-N`, чёрная обводка, уход вверх + fade
let hitsData = [];
const STORAGE_HITMARKER = 'settingsHitmarkerEnabled';
const LIFE_MS = 1600;
const RISE_Z = 0.85;
const HEAD_BONE = 12844;
// Start clear of the head (and of the nametag at +0.55) so numbers fly out above it
const HEAD_OFFSET_Z = 0.62;
const SCALE = 0.38;
const FADE_START = 0.45;
const STACK_Z = 0.22;

function isHitmarkerEnabled() {
    if (global.inMazeBankArenaMatch) return true;
    const local = mp.storage && mp.storage.data ? mp.storage.data[STORAGE_HITMARKER] : undefined;
    return local === undefined ? true : (local === true || local === 1 || local === '1');
}

function resolveTargetPlayer(id) {
    let p = typeof global.getPlayerByRemoteId === 'function'
        ? global.getPlayerByRemoteId(parseInt(id, 10))
        : null;

    if (p && p.handle !== 0) return p;

    mp.players.forEach((player) => {
        if (player.remoteId === id || player.getVariable('static') == id) p = player;
    });

    return p;
}

function pushHit(amount, netPlayer) {
    if (!isHitmarkerEnabled()) return;
    if (!netPlayer) return;

    // Stack newer hits higher so they don't sit on the fading number.
    // Capped: at spray fire rates more than a dozen hits are alive at once and an
    // uncapped column towers meters above the player's head.
    let stack = 0;
    for (let i = 0; i < hitsData.length; i++) {
        if (hitsData[i].entity === netPlayer) stack++;
    }
    stack = Math.min(stack, 2);

    hitsData.push({
        amount: Math.max(0, Math.round(Number(amount) || 0)),
        entity: netPlayer,
        start: Date.now(),
        stack,
    });

    if (hitsData.length > 12) hitsData.splice(0, hitsData.length - 12);
}

const addHit = (amount, remoteId) => {
    pushHit(amount, resolveTargetPlayer(remoteId));
};

gm.events.add('client.addHit', addHit);

gm.events.add('client::displayHitMarker', (targetId, _isHead, damage) => {
    pushHit(damage, resolveTargetPlayer(targetId));
});

mp.events.add('c:damageSystem:damage', (packed) => {
    const remoteId = packed & 65535;
    const damage = (packed >> 16) & 65535;
    pushHit(damage, resolveTargetPlayer(remoteId));
});

function getHitAlpha(t) {
    if (t <= FADE_START) return 255;
    const fadeT = (t - FADE_START) / (1 - FADE_START);
    return Math.max(0, Math.floor(255 * (1 - fadeT)));
}

gm.events.add('render', () => {
    const now = Date.now();

    for (let i = hitsData.length - 1; i >= 0; i--) {
        const data = hitsData[i];
        const netPlayer = data.entity;
        const age = now - data.start;
        const t = age / LIFE_MS;

        if (t >= 1 || !netPlayer || !mp.players.exists(netPlayer)) {
            hitsData.splice(i, 1);
            continue;
        }
        if (netPlayer.handle === 0) continue;

        let head;
        try {
            head = netPlayer.getBoneCoords(HEAD_BONE, 0, 0, 0);
        } catch (e) {
            hitsData.splice(i, 1);
            continue;
        }

        const alpha = getHitAlpha(t);
        if (alpha <= 0) {
            hitsData.splice(i, 1);
            continue;
        }

        const lift = RISE_Z * t + (Number(data.stack) || 0) * STACK_Z;
        mp.game.graphics.setDrawOrigin(head.x, head.y, head.z + HEAD_OFFSET_Z + lift, 0);
        mp.game.graphics.drawText(`-${data.amount}`, [0.0, 0.0], {
            font: 4,
            color: [255, 255, 255, alpha],
            scale: [SCALE, SCALE],
            centre: true,
            outline: true,
        });
        mp.game.graphics.clearDrawOrigin();
    }
});

gm.events.add('settingsSetHitmarkerEnabled', (v) => {
    if (!mp.storage || !mp.storage.data) return;
    mp.storage.data[STORAGE_HITMARKER] = !!(v === true || v === 1 || v === '1');
    try { mp.storage.flush(); } catch (e) {}
});

gm.events.add('settingsResetHitmarkerDefaults', () => {
    if (!mp.storage || !mp.storage.data) return;
    mp.storage.data[STORAGE_HITMARKER] = true;
    try { mp.storage.flush(); } catch (e) {}
    mp.events.call('menuOpenSettings');
});

global.getHitmarkerEnabledForMenu = () => isHitmarkerEnabled();
