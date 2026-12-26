// TK countdown: freeze + block shoot/move (freezePosition alone still allows firing).
let tkLockUntil = 0;
let tkLockActive = false;

const TK_LOCK_CONTROLS = [
	21, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 36, 37, 44, 45,
	68, 69, 70, 91, 92, 140, 141, 142, 257, 263, 264,
];

function setTkLock(on) {
	on = !!on;
	if (tkLockActive === on) return;
	tkLockActive = on;
	global.dmgdisabled = on;
	try {
		mp.players.local.freezePosition(on);
		if (on) mp.players.local.clearTasksImmediately();
	} catch (e) {}
}

function snapGroundZ(x, y, fallbackZ) {
	try {
		const gz = mp.game.gameplay.getGroundZFor3dCoord(x, y, fallbackZ + 50, 0, false);
		if (gz && Math.abs(gz) > 0.01) return gz;
	} catch (e) {}
	return null;
}

function placeOnGround(x, y, z, h) {
	try {
		const lp = mp.players.local;
		mp.game.streaming.requestCollisionAtCoord(x, y, z);
		if (typeof h === 'number') lp.setHeading(h);

		// Immediate snap: arena/training respawns stay in the same streamed area, so
		// collision is usually already loaded and the player lands directly on the
		// surface instead of materializing at z+1 and falling.
		const gzNow = snapGroundZ(x, y, z);
		if (gzNow !== null) {
			lp.setCoordsNoOffset(x, y, gzNow + 0.3, false, false, false);
			return;
		}
		lp.setCoordsNoOffset(x, y, z + 1.0, false, false, false);

		// Collision still streaming: poll until ground resolves, then snap ONCE.
		// Abort if the player walked away — the old fixed 250/800ms re-teleports
		// yanked moving players back to the spawn point.
		let tries = 0;
		const pollId = setInterval(() => {
			try {
				if (++tries > 15) { clearInterval(pollId); return; }
				const gz = snapGroundZ(x, y, z);
				if (gz === null) return;
				const pos = lp.position;
				const dx = pos.x - x, dy = pos.y - y;
				if (dx * dx + dy * dy > 2.25 || Math.abs(pos.z - gz) < 0.5) { clearInterval(pollId); return; }
				lp.setCoordsNoOffset(x, y, gz + 0.3, false, false, false);
				clearInterval(pollId);
			} catch (e) { clearInterval(pollId); }
		}, 100);
	} catch (e) {}
}

gm.events.add('client.trainingClub.place', (x, y, z, h) => {
	placeOnGround(Number(x), Number(y), Number(z), Number(h));
});

// Arena (MazeBank) spawns: same ground snap — DM zone is uneven terrain,
// fixed server Z used to spawn players in the sky or under the map.
gm.events.add('client.arena.place', (x, y, z, h) => {
	placeOnGround(Number(x), Number(y), Number(z), Number(h));
});

gm.events.add('client.trainingClub.countdown', (sec) => {
	try {
		let left = Math.max(0, Math.floor(Number(sec) || 0));
		setTkLock(true);
		tkLockUntil = Date.now() + left * 1000 + 200;
		if (left <= 0) {
			mp.gui.emmit('typeof startGameCounterSec === "function" && startGameCounterSec(0)');
			setTkLock(false);
			return;
		}
		mp.gui.emmit(`typeof startGameCounterSec === "function" && startGameCounterSec(${left})`);
		setTimeout(() => {
			if (Date.now() >= tkLockUntil - 50) setTkLock(false);
		}, left * 1000 + 250);
	} catch (e) {}
});

gm.events.add('render', () => {
	if (!tkLockActive && Date.now() >= tkLockUntil) return;
	if (!tkLockActive) setTkLock(true);
	const controls = mp.game.controls;
	for (const c of TK_LOCK_CONTROLS) controls.disableControlAction(0, c, true);
	try {
		mp.players.local.freezePosition(true);
	} catch (e) {}
});
