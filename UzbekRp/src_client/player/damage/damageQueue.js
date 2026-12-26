import boneIdGtaToRage from './boneIdGtaToRage';

function resolveRageBoneId(boneIndex) {
	if (boneIndex === 34414 || boneIndex === 24806 || boneIndex === 31086 ||
		boneIndex === 39317 || boneIndex === 12844 || boneIndex === 60734) {
		return boneIndex;
	}
	const rageBoneId = boneIdGtaToRage[boneIndex];
	return rageBoneId !== undefined ? rageBoneId : 60734;
}

const pendingByTarget = new Map();
let flushTimer = null;

function getShotDistance(targetEntity) {
	try {
		const local = global.localplayer;
		if (!local || !targetEntity || !targetEntity.position || !local.position) return 0;
		return local.position.subtract(targetEntity.position).length();
	} catch (_e) {
		return 0;
	}
}

// 200ms window: the server applies each batch with ONE read-modify-write of
// client-synced health. Health set by the server takes ~100-150ms to round-trip
// back (client applies, then re-syncs), so writes spaced tighter than that read a
// stale base and overwrite each other — at 50ms roughly two of three batches were
// lost, which is why a held trigger registered a third of the hits.
const FLUSH_MS = 200;

function scheduleFlush(delay = FLUSH_MS) {
	if (flushTimer !== null) return;
	flushTimer = setTimeout(() => {
		flushTimer = null;
		flushDamageQueue();
	}, delay);
}

function sendPlayerToPlayerDamage(target, rageBoneId, weaponHash = 0) {
	if (!target || target.type !== 'player' || typeof target.remoteId !== 'number') return;
	if (typeof mp.players.exists === 'function' && !mp.players.exists(target)) return;

	const key = target.remoteId;
	let entry = pendingByTarget.get(key);
	if (!entry) {
		entry = { target, hits: [] };
		pendingByTarget.set(key, entry);
	}

	entry.hits.push({
		b: rageBoneId >> 0,
		w: weaponHash >> 0,
	});
	scheduleFlush();
}

function flushDamageQueue() {
	if (pendingByTarget.size === 0) return;

	pendingByTarget.forEach((entry, key) => {
		if (!entry.target || (typeof mp.players.exists === 'function' && !mp.players.exists(entry.target))) {
			pendingByTarget.delete(key);
			return;
		}

		const hits = entry.hits.slice(0, 40);
		if (hits.length === 0) {
			pendingByTarget.delete(key);
			return;
		}

		try {
			mp.events.callRemote(
				'server.damage.playerToPlayerBatch',
				entry.target,
				JSON.stringify(hits)
			);
		} catch (_e) {
			scheduleFlush(50);
			return;
		}

		entry.hits.splice(0, hits.length);

		if (entry.hits.length === 0) {
			pendingByTarget.delete(key);
		} else {
			scheduleFlush();
		}
	});
}

export {
	resolveRageBoneId,
	sendPlayerToPlayerDamage,
	getShotDistance,
	flushDamageQueue,
};
