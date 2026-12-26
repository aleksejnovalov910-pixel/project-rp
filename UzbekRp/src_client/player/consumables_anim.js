/**

 * Спанк / алко — анимации (из bloody-dm).

 * Алко: drink clip + server-synced bottle attachment (no client mp.objects).

 */



const FLAGS_UPPER_BODY = 49;
// 48 = upper-body + player control, no loop. 49/51 loop the drink clip and lock fire.
const FLAGS_ALCO_DRINK = 48;

// ItemId: Spank=32, Rus/Yak/Lcn/Arm drinks 20–31, RusDrink4=33, Mex drinks 34–36, wiki drinks 37–39 и 42–45
const SPANK_ALCO_ITEM_IDS = new Set([20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 42, 43, 44, 45]);
const GOV_FRACTION_IDS = new Set([6, 7, 8, 9, 14, 15, 17, 18, 19]);

global.isSpankOrAlcoConsumableItem = (itemId) => SPANK_ALCO_ITEM_IDS.has(Number(itemId));
global.canUseSpankOrAlcoConsumable = () => {
	const frac = Number(global.fractionId) || 0;
	if (!GOV_FRACTION_IDS.has(frac)) return true;
	try {
		return mp.players.local.getVariable('ON_DUTY') !== true;
	} catch (e) {
		return true;
	}
};

const SPANK_MS = 2450;
const ANALGESIC_MS = 2000;
const ALCO_MS = 5250;



const SPANK_DICT = 'mp_suicide';

const SPANK_NAME = 'pill_fp';

const ALCO_DICT = 'amb@world_human_drinking@beer@male@idle_a';

const ALCO_NAME = 'idle_b';



const ALCO_BOTTLE_MODEL = 'p_amb_bag_bottle_01';

const ALCO_BOTTLE_HASH = mp.game.joaat(ALCO_BOTTLE_MODEL);



const ALCO_BOTTLE_OFFSET = { x: 0.13, y: 0.02, z: 0.02 };

const ALCO_BOTTLE_ROT = { x: -80, y: -8, z: 170 };



const SYNC_CONFIG = [

	{ varName: 'ANIM_SPANK', dict: SPANK_DICT, name: SPANK_NAME, dur: SPANK_MS, speedIn: 8.0, speedOut: 1.0 },

	{ varName: 'ANIM_ALCOHOL', dict: ALCO_DICT, name: ALCO_NAME, dur: ALCO_MS, speedIn: 8.0, speedOut: 1.0 },

];



let itemUseAnimInProgress = false;

let consumableAnimKind = null;

let consumableAnimTimer = null;



function clearConsumableAnimTimer() {

	if (consumableAnimTimer) {

		try { clearTimeout(consumableAnimTimer); } catch (e) {}

		consumableAnimTimer = null;

	}

}



const alcoBottleByRemoteId = new Map();



function requestAnimDict(dict) {

	return new Promise((resolve) => {

		if (mp.game.streaming.hasAnimDictLoaded(dict)) {

			resolve(true);

			return;

		}

		mp.game.streaming.requestAnimDict(dict);

		let n = 0;

		const id = setInterval(() => {

			if (mp.game.streaming.hasAnimDictLoaded(dict) || ++n > 400) {

				clearInterval(id);

				resolve(mp.game.streaming.hasAnimDictLoaded(dict));

			}

		}, 25);

	});

}



function loadModel(hash) {

	return new Promise((resolve) => {

		try {

			if (mp.game.streaming.isModelInCdimage && !mp.game.streaming.isModelInCdimage(hash)) {

				resolve(false);

				return;

			}

		} catch (e) {}

		mp.game.streaming.requestModel(hash);

		let n = 0;

		const id = setInterval(() => {

			if (mp.game.streaming.hasModelLoaded(hash) || ++n > 200) {

				clearInterval(id);

				resolve(mp.game.streaming.hasModelLoaded(hash));

			}

		}, 25);

	});

}



const ALCO_ATTACH_NAME = 'p_amb_bag_bottle_01';

function attachLocalAlcoBottle() {
	try {
		if (mp.attachments && typeof mp.attachments.addLocal === 'function') {
			mp.attachments.addLocal(ALCO_ATTACH_NAME);
		}
	} catch (e) {}
}

function detachLocalAlcoBottle() {
	try {
		if (mp.attachments && typeof mp.attachments.removeLocal === 'function') {
			mp.attachments.removeLocal(ALCO_ATTACH_NAME);
		}
	} catch (e) {}
}



function pedStillValid(ped) {

	if (!ped) return false;

	try {

		if (ped.type === 'player' && !mp.players.exists(ped)) return false;

		return !!ped.handle;

	} catch (e) {

		return false;

	}

}



function clearAlcoBottle(remoteId) {

	const rid = Number(remoteId);

	const entry = alcoBottleByRemoteId.get(rid);

	if (!entry) return;

	if (entry.timerId) {

		try { clearTimeout(entry.timerId); } catch (e) {}

	}

	try {
		const o = entry.obj;
		if (o && typeof mp.objects.exists === 'function' && mp.objects.exists(o)) o.destroy();
		else if (o && o.destroy) o.destroy();
	} catch (e) {}
	detachLocalAlcoBottle();
	alcoBottleByRemoteId.delete(rid);

}



function spawnAlcoBottleAttached(ped, durationMs) {
	if (!ped || ped !== mp.players.local) return;
	clearAlcoBottle(ped.remoteId);
	attachLocalAlcoBottle();
	const rid = ped.remoteId;
	const timerId = setTimeout(() => clearAlcoBottle(rid), durationMs);
	alcoBottleByRemoteId.set(rid, { obj: null, timerId });
}



function playAlcoConsumableTaskAnim(player, dict, name, durationMs) {
	startDrinkKeepAlive(dict, name, durationMs);
	player.taskPlayAnim(dict, name, 8.0, 1.0, durationMs, FLAGS_ALCO_DRINK, 0, false, false, false);
	clearConsumableAnimTimer();
	consumableAnimTimer = setTimeout(() => {
		finishConsumableAnim(player, dict, name, player.remoteId);
	}, durationMs);
}

function playConsumableTaskAnim(player, dict, name, durationMs, onFinish) {

	player.taskPlayAnim(dict, name, 8.0, 1.0, -1, FLAGS_UPPER_BODY, 0, false, false, false);

	clearConsumableAnimTimer();

	consumableAnimTimer = setTimeout(() => {

		finishConsumableAnim(player, dict, name, player.remoteId);

		if (typeof onFinish === 'function') {

			onFinish();

		}

	}, durationMs);

}



function finishConsumableAnim(player, dict, name, remoteId) {

	clearConsumableAnimTimer();

	if (!player || !mp.players.exists(player)) {

		itemUseAnimInProgress = false;

		consumableAnimKind = null;

		return;

	}

	try {

		player.stopAnimTask(dict, name, 3);

	} catch (e) {}

	clearAlcoBottle(remoteId);

	clearDrinkKeepAlive();

	itemUseAnimInProgress = false;

	consumableAnimKind = null;

}



global.isConsumableAnimInProgress = () => itemUseAnimInProgress;

global.isAlcoConsumableAnimActive = () => {
	if (itemUseAnimInProgress && (consumableAnimKind === 'alco' || consumableAnimKind === 'drink')) return true;
	try {
		const player = mp.players.local;
		if (player && player.getVariable && player.getVariable('ANIM_ALCOHOL')) return true;
	} catch (e) {}
	return false;
};

global.shouldBlockShootingDuringConsumableAnim = () => itemUseAnimInProgress && consumableAnimKind === 'spank';



gm.events.add('playSpankConsumableAnim', () => {

	const player = mp.players.local;

	if (!player || player.vehicle || itemUseAnimInProgress) return;

	itemUseAnimInProgress = true;

	consumableAnimKind = 'spank';

	global.spankConsumableAnimActive = true;



	requestAnimDict(SPANK_DICT).then((ok) => {

		if (!ok) {

			itemUseAnimInProgress = false;

			consumableAnimKind = null;

			global.spankConsumableAnimActive = false;

			return;

		}

		playConsumableTaskAnim(player, SPANK_DICT, SPANK_NAME, SPANK_MS, () => {

			global.spankConsumableAnimActive = false;

		});

	});

});

gm.events.add('playAnalgesicConsumableAnim', () => {
	const player = mp.players.local;
	if (!player || player.vehicle || itemUseAnimInProgress) return;

	itemUseAnimInProgress = true;
	consumableAnimKind = 'spank';
	global.spankConsumableAnimActive = true;

	requestAnimDict(SPANK_DICT).then((ok) => {
		if (!ok) {
			itemUseAnimInProgress = false;
			consumableAnimKind = null;
			global.spankConsumableAnimActive = false;
			return;
		}

		playConsumableTaskAnim(player, SPANK_DICT, SPANK_NAME, ANALGESIC_MS, () => {
			global.spankConsumableAnimActive = false;
		});
	});
});



const cancelSpankConsumableAnim = () => {

	const player = mp.players.local;

	if (!player) return;

	try {

		player.stopAnimTask(SPANK_DICT, SPANK_NAME, 3);

	} catch (e) {}

	itemUseAnimInProgress = false;

	consumableAnimKind = null;

	global.spankConsumableAnimActive = false;

};



gm.events.add('cancelSpankConsumableAnim', cancelSpankConsumableAnim);



gm.events.add('playAlcoConsumableAnim', () => {

	const player = mp.players.local;

	if (!player || player.vehicle || itemUseAnimInProgress) return;

	itemUseAnimInProgress = true;

	consumableAnimKind = 'alco';



	requestAnimDict(ALCO_DICT).then((ok) => {

		if (!ok) {

			itemUseAnimInProgress = false;

			consumableAnimKind = null;

			return;

		}

		spawnAlcoBottleAttached(player, ALCO_MS);

		playAlcoConsumableTaskAnim(player, ALCO_DICT, ALCO_NAME, ALCO_MS);

	});

});

const SOFT_DRINK_DICT = 'amb@world_human_drinking@beer@male@idle_a';
const SOFT_DRINK_NAME = 'idle_b';
const SOFT_DRINK_MS = 3200;

let drinkKeepAlive = null;

function startDrinkKeepAlive(dict, name, durationMs) {
	const until = Date.now() + Math.max(500, Number(durationMs) || 0);
	drinkKeepAlive = { dict, name, until, pausedForCombat: false, lastApplyAt: 0 };
}

function clearDrinkKeepAlive() {
	drinkKeepAlive = null;
}

function drinkAnimStillNeeded() {
	return drinkKeepAlive && Date.now() < drinkKeepAlive.until;
}

function isPlayerAimingOrFiring() {
	return mp.game.controls.isControlPressed(0, 24)
		|| mp.game.controls.isDisabledControlPressed(0, 24)
		|| mp.game.controls.isControlPressed(0, 25)
		|| mp.game.controls.isDisabledControlPressed(0, 25)
		|| mp.game.controls.isControlPressed(0, 257)
		|| mp.game.controls.isDisabledControlPressed(0, 257);
}

function releaseDrinkArmsForCombat(player) {
	if (!player || !player.handle || !drinkKeepAlive) return;
	try {
		if (player.isPlayingAnim && player.isPlayingAnim(drinkKeepAlive.dict, drinkKeepAlive.name, 3)) {
			player.stopAnimTask(drinkKeepAlive.dict, drinkKeepAlive.name, 8.0);
		}
	} catch (e) {}
	try {
		mp.game.invoke(global.getNative("CLEAR_PED_SECONDARY_TASK"), player.handle);
	} catch (e) {}
	drinkKeepAlive.pausedForCombat = true;
}

function forceEnableShootingDuringDrink() {
	const shootControls = [24, 25, 257, 69, 70, 92, 114, 140, 141, 142, 263, 264, 331];
	for (let i = 0; i < shootControls.length; i++) {
		const controlId = shootControls[i];
		mp.game.controls.enableControlAction(0, controlId, true);
		mp.game.controls.enableControlAction(1, controlId, true);
		mp.game.controls.enableControlAction(2, controlId, true);
	}
	try { mp.game.player.disableFiring(false); } catch (e) {}
	try {
		const handle = mp.players.local && mp.players.local.handle;
		if (handle) {
			mp.game.invoke(global.getNative("SET_PED_CAN_PLAY_GESTURE_ANIMS"), handle, true);
			mp.game.invoke(global.getNative("SET_PED_RESET_FLAG"), handle, 47, true);
		}
	} catch (e) {}
}

function ensureDrinkAnimPlaying() {
	if (!drinkAnimStillNeeded()) {
		if (drinkKeepAlive && Date.now() >= drinkKeepAlive.until) clearDrinkKeepAlive();
		return;
	}
	const player = mp.players.local;
	if (!player || !player.handle || player.vehicle) return;
	if (isPlayerAimingOrFiring()) {
		releaseDrinkArmsForCombat(player);
		forceEnableShootingDuringDrink();
		return;
	}
	if (drinkKeepAlive.pausedForCombat) {
		drinkKeepAlive.pausedForCombat = false;
		drinkKeepAlive.lastApplyAt = 0;
	}
	const now = Date.now();
	if (now - (drinkKeepAlive.lastApplyAt || 0) < 350) return;
	try {
		const playing = player.isPlayingAnim && player.isPlayingAnim(drinkKeepAlive.dict, drinkKeepAlive.name, 3);
		if (!playing) {
			const remaining = drinkKeepAlive.until - now;
			if (remaining < 250) return;
			player.taskPlayAnim(drinkKeepAlive.dict, drinkKeepAlive.name, 8.0, 1.0, remaining, FLAGS_ALCO_DRINK, 0, false, false, false);
			drinkKeepAlive.lastApplyAt = now;
		}
	} catch (e) {}
}

gm.events.add('playSoftDrinkConsumableAnim', () => {
	const player = mp.players.local;
	if (!player || player.vehicle) return;
	itemUseAnimInProgress = true;
	consumableAnimKind = 'drink';
	clearConsumableAnimTimer();
	clearDrinkKeepAlive();
	requestAnimDict(SOFT_DRINK_DICT).then((ok) => {
		if (!ok) {
			itemUseAnimInProgress = false;
			consumableAnimKind = null;
			return;
		}
		startDrinkKeepAlive(SOFT_DRINK_DICT, SOFT_DRINK_NAME, SOFT_DRINK_MS);
		try {
			player.taskPlayAnim(SOFT_DRINK_DICT, SOFT_DRINK_NAME, 8.0, 1.0, SOFT_DRINK_MS, FLAGS_ALCO_DRINK, 0, false, false, false);
		} catch (e) {}
	});
	consumableAnimTimer = setTimeout(() => {
		try { player.stopAnimTask(SOFT_DRINK_DICT, SOFT_DRINK_NAME, 3); } catch (e) {}
		clearDrinkKeepAlive();
		itemUseAnimInProgress = false;
		consumableAnimKind = null;
		consumableAnimTimer = null;
	}, SOFT_DRINK_MS);
});



const remoteAnimEdge = new Map();



function syncRemoteConsumableAnims() {

	mp.players.forEach((p) => {

		if (!mp.players.exists(p) || p === mp.players.local) return;

		const rid = p.remoteId;

		for (let i = 0; i < SYNC_CONFIG.length; i++) {

			const cfg = SYNC_CONFIG[i];

			const key = rid + '_' + cfg.varName;

			const on = !!p.getVariable(cfg.varName);

			const was = !!remoteAnimEdge.get(key);

			if (on && !was) {

				remoteAnimEdge.set(key, true);

				if (!p.vehicle) {

					const si = cfg.speedIn;

					const so = cfg.speedOut;

					requestAnimDict(cfg.dict).then((ok) => {

						if (!ok || !mp.players.exists(p) || !p.getVariable(cfg.varName)) return;

						p.taskPlayAnim(cfg.dict, cfg.name, si, so, -1, FLAGS_UPPER_BODY, 0, false, false, false);

					});

				}

			} else if (!on && was) {

				remoteAnimEdge.set(key, false);

				if (cfg.varName === 'ANIM_ALCOHOL') {

					clearAlcoBottle(rid);

				}

				try {

					p.stopAnimTask(cfg.dict, cfg.name, 3);

				} catch (e) {}

			}

		}

	});

}



gm.events.add('render', syncRemoteConsumableAnims);

gm.events.add('render', () => {
	ensureDrinkAnimPlaying();
	if (typeof global.isAlcoConsumableAnimActive !== 'function' || !global.isAlcoConsumableAnimActive()) return;
	forceEnableShootingDuringDrink();
});


