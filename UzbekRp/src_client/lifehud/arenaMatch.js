// Логика активного матча Maze Bank Arena (зона, таймер, HUD, блипы на радаре).

const arenaMatch = {
    active: false,
    zone: null,
    timerInterval: null,
    secondsLeft: 0,
    mode: 'dm_1x1',
    modeName: 'DM 1x1',
    myKills: 0,
    enemyKills: 0,
    leaderboard: [],
};

const arenaMatchBlipPool = new Map();

const ARENA_BLIP_COLOR_LEADER = 1;
const ARENA_BLIP_COLOR_DEFAULT = 0;
const ARENA_BLIP_COLOR_DEAD = 70;

function arenaMatchGetLeaderName() {
    const board = Array.isArray(arenaMatch.leaderboard) ? arenaMatch.leaderboard : [];
    if (!board.length) return '';

    const topKills = parseInt(board[0]?.kills, 10) || 0;
    if (topKills <= 0) return '';

    const leaders = board.filter((entry) => (parseInt(entry?.kills, 10) || 0) === topKills);
    if (leaders.length !== 1) return '';

    return String(leaders[0]?.name || '');
}

function arenaMatchGetPlayerBlipColor(player, leaderName) {
    if (!player || player.getVariable('InDeath')) return ARENA_BLIP_COLOR_DEAD;
    if (leaderName && player.name === leaderName) return ARENA_BLIP_COLOR_LEADER;
    return ARENA_BLIP_COLOR_DEFAULT;
}

function arenaMatchSyncKillLogLeader() {
    const leaderName = arenaMatchGetLeaderName();
    if (typeof mp.gui.json === 'function') {
        mp.gui.json('window.__arenaKillLog', { leaderName });
        return;
    }

    const safeLeader = leaderName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`window.__arenaKillLogSetLeader && window.__arenaKillLogSetLeader('${safeLeader}')`);
}

function arenaMatchIsFreeForAllMode(mode) {
    return mode === 'dm_10' || mode === 'dm' || mode === 'dm_random' || mode === 'gun_race'
        || mode === 'deathmatch' || mode === 'last_man';
}

const ARENA_WAR_IPLS = [
    'xs_arena_interior',
    'xs_arena_interior_mod',
    'xs_arena_interior_mod_2',
    'xs_arena_interior_vip',
    'xs_int_placement_xs',
    'xs_arena_banners_ipl',
];

let arenaWorldMode = '';

function arenaApplyWorld(mode, enable) {
    try {
        const on = !!enable;
        const m = String(mode || '');

        if (!on) {
            if (arenaWorldMode === 'dm_10' || m === 'dm_10' || arenaWorldMode === '') {
                if (mp.game.invoke) mp.game.invoke('0x9A9D1BA639675CF1', 'HeistIsland', false);
            }
            arenaWorldMode = '';
            return;
        }

        arenaWorldMode = m;

        if (m === 'dm_10') {
            if (mp.game.invoke) mp.game.invoke('0x9A9D1BA639675CF1', 'HeistIsland', true);
            return;
        }

        if (m === 'deathmatch' || m === 'team_deathmatch' || m === 'last_man') {
            // ponytail: leave IPLs loaded after match — they are client-global
            for (let i = 0; i < ARENA_WAR_IPLS.length; i++) {
                mp.game.streaming.requestIpl(ARENA_WAR_IPLS[i]);
            }
            try {
                const interior = mp.game.interior.getInteriorAtCoords(2800.0, -3800.0, 100.0);
                if (interior) {
                    mp.game.interior.enableInteriorProp(interior, 'Set_Dystopian_Scene');
                    mp.game.interior.enableInteriorProp(interior, 'Set_Dystopian_03');
                    mp.game.interior.enableInteriorProp(interior, 'Set_Crowd_A');
                    mp.game.interior.refreshInterior(interior);
                }
            } catch (e) {}
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/arenaMatch', 'world', e.toString());
    }
}

function arenaMatchBuildSubtitle(timeStr) {
    if (arenaMatchIsFreeForAllMode(arenaMatch.mode) && Array.isArray(arenaMatch.leaderboard) && arenaMatch.leaderboard.length > 0) {
        const top = arenaMatch.leaderboard
            .slice(0, 5)
            .map((entry, index) => `${index + 1}. ${entry.name} - ${entry.kills}`)
            .join(' | ');
        return `${top} | ${timeStr}`;
    }

    return `Счёт: ${arenaMatch.myKills} : ${arenaMatch.enemyKills} | ${timeStr}`;
}

function arenaMatchIsInsideZone(pos) {
    const z = arenaMatch.zone;
    if (!z || !pos) return true;
    if (pos.z < z.minZ || pos.z > z.maxZ) return false;

    if (Array.isArray(z.corners) && z.corners.length >= 3) {
        let inside = false;
        const corners = z.corners;
        for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
            const xi = corners[i][0];
            const yi = corners[i][1];
            const xj = corners[j][0];
            const yj = corners[j][1];
            if (((yi > pos.y) !== (yj > pos.y)) && (pos.x < (xj - xi) * (pos.y - yi) / (yj - yi) + xi)) {
                inside = !inside;
            }
        }
        return inside;
    }

    return pos.x >= z.minX && pos.x <= z.maxX
        && pos.y >= z.minY && pos.y <= z.maxY;
}

function arenaMatchStopIntervals() {
    if (arenaMatch.timerInterval) {
        clearInterval(arenaMatch.timerInterval);
        arenaMatch.timerInterval = null;
    }
}

function arenaMatchUpdateHud() {
    const mins = Math.floor(Math.max(0, arenaMatch.secondsLeft) / 60);
    const secs = Math.max(0, arenaMatch.secondsLeft) % 60;
    const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    const title = arenaMatch.modeName || 'DM 1x1';
    mp.gui.emmit(
        `window.updateGameTime && window.updateGameTime(${arenaMatch.secondsLeft}, '${title}', '${arenaMatchBuildSubtitle(timeStr)}')`
    );
}

function arenaMatchDestroyBlip(player) {
    if (!player) return;

    const blip = arenaMatchBlipPool.get(player.remoteId);
    if (blip != null) {
        try {
            if (mp.game.ui.doesBlipExist(blip)) mp.game.ui.removeBlip(blip);
        } catch (e) {}
        arenaMatchBlipPool.delete(player.remoteId);
    }

    if (player.blipId) {
        try {
            if (mp.game.ui.doesBlipExist(player.blipId)) mp.game.ui.removeBlip(player.blipId);
        } catch (e) {}
        delete player.blipId;
    }
}

function arenaMatchClearAllBlips() {
    arenaMatchBlipPool.forEach((blip) => {
        try {
            if (mp.game.ui.doesBlipExist(blip)) mp.game.ui.removeBlip(blip);
        } catch (e) {}
    });
    arenaMatchBlipPool.clear();

    mp.players.forEach((player) => {
        if (player && player.blipId && arenaMatchBlipPool.size === 0) {
            try {
                if (mp.game.ui.doesBlipExist(player.blipId)) mp.game.ui.removeBlip(player.blipId);
            } catch (e) {}
            delete player.blipId;
        }
    });
}

function arenaMatchUpdateBlips() {
    if (!arenaMatch.active) return;

    const local = mp.players.local;
    if (!local) return;

    mp.players.forEachInStreamRange((player) => {
        if (!player || player === local || !player.handle) return;

        if (player.dimension !== local.dimension) {
            arenaMatchDestroyBlip(player);
            return;
        }

        const leaderName = arenaMatchGetLeaderName();
        const color = arenaMatchGetPlayerBlipColor(player, leaderName);

        if (arenaMatchBlipPool.has(player.remoteId)) {
            const existingBlip = arenaMatchBlipPool.get(player.remoteId);
            if (mp.game.ui.doesBlipExist(existingBlip)) {
                mp.game.ui.setBlipColour(existingBlip, color);
                player.blipId = existingBlip;
                return;
            }
            arenaMatchBlipPool.delete(player.remoteId);
        }

        const blip = mp.game.ui.addBlipForEntity(player.handle);
        mp.game.ui.setBlipColour(blip, color);
        mp.game.ui.setBlipCategory(blip, 7);
        mp.game.ui.showHeadingIndicatorOnBlip(blip, true);
        mp.game.ui.setBlipAsShortRange(blip, false);
        arenaMatchBlipPool.set(player.remoteId, blip);
        player.blipId = blip;
    });
}

function arenaMatchDrawSquareZone() {
    const z = arenaMatch.zone;
    if (!z) return;

    const gz = z.centerZ || z.minZ;

    if (Array.isArray(z.corners) && z.corners.length >= 3) {
        const c = z.corners;
        for (let i = 1; i < c.length - 1; i++) {
            mp.game.graphics.drawPoly(
                c[0][0], c[0][1], gz,
                c[i][0], c[i][1], gz,
                c[i + 1][0], c[i + 1][1], gz,
                160, 160, 160, 22
            );
        }
        for (let i = 0; i < c.length; i++) {
            const a = c[i];
            const b = c[(i + 1) % c.length];
            mp.game.graphics.drawLine(a[0], a[1], gz, b[0], b[1], gz, 180, 180, 180, 45);
        }
        return;
    }

    const x1 = z.minX;
    const x2 = z.maxX;
    const y1 = z.minY;
    const y2 = z.maxY;

    mp.game.graphics.drawPoly(x1, y1, gz, x2, y1, gz, x2, y2, gz, 160, 160, 160, 22);
    mp.game.graphics.drawPoly(x1, y1, gz, x2, y2, gz, x1, y2, gz, 160, 160, 160, 22);

    mp.game.graphics.drawLine(x1, y1, gz, x2, y1, gz, 180, 180, 180, 45);
    mp.game.graphics.drawLine(x2, y1, gz, x2, y2, gz, 180, 180, 180, 45);
    mp.game.graphics.drawLine(x2, y2, gz, x1, y2, gz, 180, 180, 180, 45);
    mp.game.graphics.drawLine(x1, y2, gz, x1, y1, gz, 180, 180, 180, 45);
}

function arenaMatchEnsureWeapon() {
    if (!arenaMatch.active) return;

    const hash = global.weaponData ? global.weaponData.weapon : 0;
    if (!hash || hash === -1569615261) return;

    try {
        const ped = mp.players.local.handle;
        mp.game.invoke(getNative('SET_CURRENT_PED_WEAPON'), ped, hash, true);
    } catch (e) {}
}

function arenaMatchStartIntervals() {
    arenaMatchStopIntervals();

    arenaMatch.timerInterval = setInterval(() => {
        if (!arenaMatch.active) return;
        arenaMatch.secondsLeft -= 1;
        arenaMatchUpdateHud();
        if (arenaMatch.secondsLeft <= 0) {
            clearInterval(arenaMatch.timerInterval);
            arenaMatch.timerInterval = null;
        }
    }, 1000);
}

function arenaMatchEmitKillLog(payload) {
    if (typeof mp.gui.json === 'function') {
        mp.gui.json('window.__arenaKillLog', payload);
        return;
    }

    const json = JSON.stringify(payload).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`window.__arenaKillLog && window.__arenaKillLog('${json}')`);
}

function arenaMatchShowKillLog(show) {
    mp.gui.emmit(`window.__arenaKillLogVisible && window.__arenaKillLogVisible(${show ? 'true' : 'false'})`);
}

function arenaMatchClearKillLog() {
    mp.gui.emmit('window.kill && window.kill.clear && window.kill.clear()');
}

function arenaMatchPushKill(killerId, victimId, weapon) {
    if (!arenaMatch.active) return;
    // no kill-list for suicides / environmental deaths
    if (killerId < 0 || victimId < 0 || killerId === victimId) return;

    let killerName = '';
    let victimName = '';

    const killer = mp.players.atRemoteId(killerId);
    if (killer && mp.players.exists(killer)) killerName = killer.name;

    const victim = mp.players.atRemoteId(victimId);
    if (victim && mp.players.exists(victim)) victimName = victim.name;

    if (!killerName || !victimName) return;

    const leader = arenaMatchGetLeaderName();

    arenaMatchEmitKillLog({
        killerName,
        killerColor: leader && killerName === leader ? '#e7072e' : '#ffffff',
        victimName,
        victimColor: leader && victimName === leader ? '#e7072e' : '#ffffff',
        weapon: Number(weapon) || 0,
        leaderName: leader,
    });
}

function arenaMatchStart(payloadJson) {
    try {
        const data = typeof payloadJson === 'string' ? JSON.parse(payloadJson) : payloadJson;
        if (!data || !data.zone) return;

        arenaMatch.active = true;
        global.inMazeBankArenaMatch = true;
        // Greenzone polygon often does not fire exit on dimension teleport — clear so shooting works.
        global.isInSafeZone = false;
        try { mp.events.call('safeZone', false); } catch (e) {}
        arenaMatch.zone = data.zone;
        arenaMatch.mode = data.mode || 'dm_1x1';
        arenaMatch.modeName = data.modeName || 'DM 1x1';
        arenaMatch.secondsLeft = parseInt(data.seconds) || 300;
        arenaMatch.myKills = parseInt(data.myKills) || 0;
        arenaMatch.enemyKills = parseInt(data.enemyKills) || 0;
        arenaMatch.leaderboard = Array.isArray(data.leaderboard) ? data.leaderboard : [];

        arenaApplyWorld(arenaMatch.mode, true);

        arenaMatchClearKillLog();
        arenaMatchShowKillLog(true);
        arenaMatchSyncKillLogLeader();
        arenaMatchStartIntervals();
        arenaMatchUpdateHud();
        arenaMatchUpdateBlips();
        setTimeout(arenaMatchEnsureWeapon, 200);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/arenaMatch', 'start', e.toString());
    }
}

function arenaMatchUpdate(payloadJson) {
    try {
        const data = typeof payloadJson === 'string' ? JSON.parse(payloadJson) : payloadJson;
        if (!data) return;
        if (data.myKills != null) arenaMatch.myKills = parseInt(data.myKills) || 0;
        if (data.enemyKills != null) arenaMatch.enemyKills = parseInt(data.enemyKills) || 0;
        if (data.mode) arenaMatch.mode = data.mode;
        if (data.modeName) arenaMatch.modeName = data.modeName;
        if (Array.isArray(data.leaderboard)) arenaMatch.leaderboard = data.leaderboard;
        if (data.seconds != null) arenaMatch.secondsLeft = parseInt(data.seconds) || arenaMatch.secondsLeft;
        if (data.zone) arenaMatch.zone = data.zone;
        arenaMatchUpdateHud();
        arenaMatchSyncKillLogLeader();
        arenaMatchUpdateBlips();
    } catch (e) {}
}

function arenaMatchRespawn() {
    if (!arenaMatch.active) return;
    setTimeout(arenaMatchEnsureWeapon, 100);
    setTimeout(arenaMatchEnsureWeapon, 500);
    setTimeout(arenaMatchEnsureWeapon, 1200);
}

function arenaMatchEnd() {
    arenaMatch.active = false;
    global.inMazeBankArenaMatch = false;
    arenaApplyWorld(arenaWorldMode, false);
    arenaMatch.zone = null;
    arenaMatch.leaderboard = [];
    arenaMatchStopIntervals();
    arenaMatchClearAllBlips();
    arenaMatchClearKillLog();
    arenaMatchShowKillLog(false);
    mp.gui.emmit(`window.updateGameTime && window.updateGameTime(0, '', '')`);
}

gm.events.add('client.lifehud.arena.matchStart', arenaMatchStart);
gm.events.add('client.lifehud.arena.matchUpdate', arenaMatchUpdate);
gm.events.add('client.lifehud.arena.matchRespawn', arenaMatchRespawn);
gm.events.add('client.lifehud.arena.matchEnd', arenaMatchEnd);
gm.events.add('client.lifehud.arena.kill', arenaMatchPushKill);
gm.events.add('client.lifehud.arena.world', arenaApplyWorld);
// legacy alias
gm.events.add('client.lifehud.arena.cayo', (enable) => arenaApplyWorld('dm_10', enable));

gm.events.add('playerStreamIn', (player) => {
    if (!arenaMatch.active || !player || player.type !== 'player') return;
    arenaMatchUpdateBlips();
});

gm.events.add('playerStreamOut', (player) => {
    if (!player || player.type !== 'player') return;
    arenaMatchDestroyBlip(player);
});

gm.events.add(global.renderName['250ms'], () => {
    if (!arenaMatch.active) return;
    arenaMatchUpdateBlips();
});

gm.events.add('render', () => {
    if (!global.loggedin || !arenaMatch.active || !arenaMatch.zone) return;
    arenaMatchDrawSquareZone();
});
