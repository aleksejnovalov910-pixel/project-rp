const { getWeaponClipMax } = require('../lifehud/weaponItemUtils.js');

const normalizeWeaponHash = (hash) => (global.pInt(hash) | 0);

const getActiveWeaponClipMax = () => {
	if (!global.weaponData) return 0;
	return getWeaponClipMax(global.weaponData.weapon, global.weaponData.itemId);
};

const isPedReloading = (pedHandle) => {
	try {
		const r = mp.game.invoke(getNative("IS_PED_RELOADING"), pedHandle);
		return r === 1 || r === true;
	} catch (e) {
		return false;
	}
};

global.isPedReloading = isPedReloading;

const resetVanillaWeaponAnim = () => {
	try {
		const ped = global.localplayer && global.localplayer.handle;
		if (!ped) return;
		mp.game.invoke(getNative("SET_WEAPON_ANIMATION_OVERRIDE"), ped, 0);
	} catch (e) {}
};

gm.events.add('ready', resetVanillaWeaponAnim);
gm.events.add('client.spawnMenu.afterReady', resetVanillaWeaponAnim);

// Arena match guns get exactly one clip from the server. Any reserve ammo lets GTA
// native-auto-reload for free — that is the infinite-ammo exploit, so arena reserve is pinned to 0.
const arenaReserveAmmo = (normalReserve) => global.inMazeBankArenaMatch === true ? 0 : normalReserve;

const syncWeaponClipAmmo = (player, weaponHash, clipAmmo) => {
	const pedHandle = typeof player === 'object' && player != null && player.handle != null ? player.handle : player;
	const ammo = Math.max(0, global.pInt(clipAmmo));
	mp.game.invoke(getNative("SET_PED_AMMO"), pedHandle, weaponHash, arenaReserveAmmo(ammo));
	mp.game.invoke(getNative("SET_AMMO_IN_CLIP"), pedHandle, weaponHash, ammo);
	mp.gui.emmit(`window.hudStore.ammo (${ammo})`);
};

global.syncWeaponClipAmmo = syncWeaponClipAmmo;

global.weaponReloadInProgress = false;
let weaponReloadFinishTimer = null;
let weaponReloadAnimStarted = false;
global.weaponReloadAnimStarted = false;

const CLEAR_PED_SECONDARY_TASK = '0x176CECF6F920D707';

const holdEmptyWeapon = (pedHandle, weaponHash) => {
	const hash = normalizeWeaponHash(weaponHash);
	try {
		const current = normalizeWeaponHash(mp.game.invoke(getNative("GET_SELECTED_PED_WEAPON"), pedHandle));
		if (current !== hash) {
			// 0 ammo — any reserve > 0 makes GTA native-auto-reload 1 phantom round.
			mp.game.invoke(getNative("GIVE_WEAPON_TO_PED"), pedHandle, hash, 0, false, true);
			mp.game.invoke(getNative("SET_CURRENT_PED_WEAPON"), pedHandle, hash, true);
		}
		mp.game.invoke(getNative("SET_PED_AMMO"), pedHandle, hash, 0);
		mp.game.invoke(getNative("SET_AMMO_IN_CLIP"), pedHandle, hash, 0);
	} catch (e) {}
};

const abortUnauthorizedReload = (pedHandle, weaponHash) => {
	if (global.weaponReloadAnimStarted) return;
	if (!isPedReloading(pedHandle)) return;
	holdEmptyWeapon(pedHandle, weaponHash);
	try {
		mp.game.invoke(CLEAR_PED_SECONDARY_TASK, pedHandle);
	} catch (e) {}
};

global.holdEmptyWeapon = holdEmptyWeapon;

const ensurePedWeapon = (pedHandle, weaponHash, totalAmmo, clipAmmo) => {
	const total = Math.max(0, global.pInt(totalAmmo));
	const clip = Math.max(0, global.pInt(clipAmmo));
	const giveAmmo = Math.max(total, clip);
	// Re-giving the weapon the ped already holds (equipNow=true) makes GTA
	// replay the draw animation — the gun visibly leaves the hands mid-reload.
	const current = normalizeWeaponHash(mp.game.invoke(getNative("GET_SELECTED_PED_WEAPON"), pedHandle));
	if (current !== normalizeWeaponHash(weaponHash)) {
		mp.game.invoke(getNative("GIVE_WEAPON_TO_PED"), pedHandle, weaponHash, giveAmmo, false, true);
		mp.game.invoke(getNative("SET_CURRENT_PED_WEAPON"), pedHandle, weaponHash, true);
	}
	mp.game.invoke(getNative("SET_PED_AMMO"), pedHandle, weaponHash, giveAmmo);
	mp.game.invoke(getNative("SET_AMMO_IN_CLIP"), pedHandle, weaponHash, clip);
};

global.ensurePedWeapon = ensurePedWeapon;

const startWeaponReloadAnim = (pedHandle, weaponHash, clipBefore, ammoToAdd, force = false) => {
	if (weaponReloadAnimStarted && !force) return;
	weaponReloadAnimStarted = true;
	global.weaponReloadAnimStarted = true;
	const clip = Math.max(0, global.pInt(clipBefore));
	const addAmmo = Math.max(1, global.pInt(ammoToAdd));
	const clipSize = getWeaponClipMax(weaponHash, global.weaponData?.itemId);
	const maxClip = clipSize > 0 ? clipSize : clip + addAmmo;
	const reserveTotal = global.inMazeBankArenaMatch === true ? 1 : Math.max(clip + addAmmo + 100, maxClip + 50);

	if (clip <= 0) {
		ensurePedWeapon(pedHandle, weaponHash, reserveTotal, 0);
	} else {
		try {
			mp.game.invoke(getNative("SET_PED_AMMO"), pedHandle, weaponHash, reserveTotal);
		} catch (e) {}
	}

	setTimeout(() => {
		if (normalizeWeaponHash(global.weaponData.weapon) !== normalizeWeaponHash(weaponHash) || !global.weaponReloadAnimStarted) return;
		try {
			mp.game.controls.enableControlAction(0, 45, true);
			mp.game.controls.enableControlAction(2, 45, true);
			startNativeMovingReload(pedHandle);
		} catch (e) {}
	}, 50);
};

const startNativeMovingReload = (pedHandle) => {
	try {
		// MAKE_PED_RELOAD plays the weapon's own GTA reload clip without TASK_RELOAD_WEAPON
		// (the task stops locomotion). Retry once if the first tick is too early.
		mp.game.invoke(getNative("MAKE_PED_RELOAD"), pedHandle);
		setTimeout(() => {
			if (!global.weaponReloadAnimStarted) return;
			if (!isPedReloading(pedHandle)) {
				mp.game.invoke(getNative("MAKE_PED_RELOAD"), pedHandle);
			}
		}, 120);
	} catch (e) {}
};

const clearWeaponReloadFinishTimer = () => {
	if (!weaponReloadFinishTimer) return;
	clearTimeout(weaponReloadFinishTimer);
	clearInterval(weaponReloadFinishTimer);
	weaponReloadFinishTimer = null;
};

const applyWeaponClip = (pedHandle, weaponHash, clipAmmo) => {
	const hash = normalizeWeaponHash(weaponHash);
	const ammo = Math.max(0, global.pInt(clipAmmo));
	const reserve = ammo;
	global.weaponData.ammo = ammo;
	global.weaponData.weapon = hash;
	mp.gui.emmit(`window.hudStore.ammo (${ammo})`);
	try {
		mp.game.invoke(getNative("SET_PED_AMMO"), pedHandle, hash, reserve);
		mp.game.invoke(getNative("SET_AMMO_IN_CLIP"), pedHandle, hash, ammo);
		if (normalizeWeaponHash(mp.game.invoke(getNative("GET_SELECTED_PED_WEAPON"), pedHandle)) !== hash)
			mp.game.invoke(getNative("SET_CURRENT_PED_WEAPON"), pedHandle, hash, true);
	} catch (e) {}
};

const scheduleWeaponReloadFinish = (pedHandle, weaponHash, newClipTotal) => {
	clearWeaponReloadFinishTimer();
	const expectedHash = normalizeWeaponHash(weaponHash);
	const ammo = Math.max(0, global.pInt(newClipTotal));
	const reloadMult = Math.max(0.7, Math.min(1, Number(global._hobbyReloadMult) || 1));
	const finishMs = Math.round(1500 * reloadMult);

	weaponReloadFinishTimer = setTimeout(() => {
		weaponReloadFinishTimer = null;
		if (normalizeWeaponHash(global.weaponData.weapon) !== expectedHash) {
			resetWeaponReloadState();
			return;
		}
		finishWeaponReload(pedHandle, expectedHash, ammo);
	}, finishMs);
};

gm.events.add('client.weapon.give', (weaponHash, ammo, isReload = false, ItemId = 0) => {
	try
	{
		weaponHash = normalizeWeaponHash(weaponHash);
		ammo = parseInt(ammo);
		ammo = ammo >= 9999 ? 9999 : ammo;
		
		const player = global.localplayer.handle;
		const itemId = parseInt(ItemId) || 0;
		const clipMax = getWeaponClipMax(weaponHash, itemId);

		global.weaponData.weapon = weaponHash;
		global.weaponData.group = mp.game.weapon.getWeapontypeGroup(global.weaponData.weapon);
		global.weaponData.isMelee = [global.weaponGroup.Unarmed, global.weaponGroup.Melee].includes(global.weaponData.group);
		global.weaponData.itemId = itemId;
		global.weaponData.clipMax = clipMax;
		
		mp.gui.emmit(`window.hudStore.weaponItemId (${itemId})`);
		mp.gui.emmit(`window.hudStore.clipSize (${clipMax})`);

		if (!isReload)
		{
			clearWeaponReloadFinishTimer();
			global.weaponReloadInProgress = false;
			weaponReloadAnimStarted = false;
			global.weaponReloadAnimStarted = false;
			mp.game.invoke(getNative("REMOVE_ALL_PED_WEAPONS"), player, true);
			mp.game.invoke(getNative("SET_PED_AMMO"), player, weaponHash, 0);
			mp.game.invoke(getNative("SET_AMMO_IN_CLIP"), player, weaponHash, 0);
			global.weaponData.ammo = ammo;
			mp.gui.emmit(`window.hudStore.ammo (${ammo})`);
			mp.game.invoke(getNative("GIVE_WEAPON_TO_PED"), player, weaponHash, ammo, false, true);
			syncWeaponClipAmmo(player, weaponHash, ammo);
			return;
		}

		const clipBefore = global.pInt(global.weaponData.ammo);
		const clipSize = getWeaponClipMax(weaponHash, itemId);
		const maxClip = clipSize > 0 ? clipSize : clipBefore + ammo;
		const newClipTotal = Math.min(clipBefore + ammo, maxClip);

		global.weaponReloadInProgress = true;
		startWeaponReloadAnim(player, weaponHash, clipBefore, ammo, true);
		scheduleWeaponReloadFinish(player, weaponHash, newClipTotal);
		return;
	}
	catch (e) 
    {
		global.weaponReloadInProgress = false;
        mp.events.callRemote("client_trycatch", "player/weapon", "client.weapon.give", e.toString());
    }
});

global.IsWeaponSniper = function() {
	if(global.weaponData.weapon == 100416529 || global.weaponData.weapon == 205991906 || global.weaponData.weapon == -952879014 || global.weaponData.weapon == 177293209 || global.weaponData.weapon == 1785463520) return true;
	return false;
}

const resetWeaponReloadState = () => {
	clearWeaponReloadFinishTimer();
	global.weaponReloadInProgress = false;
	weaponReloadAnimStarted = false;
	global.weaponReloadAnimStarted = false;
};

global.binderFunctions.playerReload = () => {// R key
	try {
		if (!global.loggedin || global.chatActive || mp.gui.cursor.visible) return;
		if (global.weaponReloadInProgress || global.weaponReloadAnimStarted) return;
		if (!global.weaponData || global.weaponData.weapon == -1569615261 || global.weaponData.weapon == 911657153) return;
		if (global.weaponData.isMelee || !global.antiFlood("weaponManualReload", 350)) return;

		// Do not reject a manual R press using client clip metadata. The server
		// owns the weapon type, clip size and available ammunition and performs
		// the authoritative checks. This also covers custom weapons whose clip
		// size is not known by the local UI table yet.
		global.weaponReloadInProgress = true;
		mp.events.callRemote("server.weapon.reload", Math.max(0, global.pInt(global.weaponData.ammo)));
		setTimeout(() => {
			if (global.weaponReloadInProgress && !weaponReloadFinishTimer) resetWeaponReloadState();
		}, 5000);
	} catch(e) { }
};

// R is a mandatory gameplay control. Keep a direct binding in addition to the
// configurable binder so a stale/saved bind cannot disable weapon reloading.
mp.keys.bind(global.Keys.VK_R, true, () => {
	if (global.chatActive) return;
	global.binderFunctions.playerReload();
});

const canRequestWeaponReload = (clipAmmo) => {
	if (global.weaponReloadInProgress || global.weaponReloadAnimStarted) return false;
	if (!global.weaponData || global.weaponData.weapon == -1569615261 || global.weaponData.weapon == 911657153) return false;
	if (global.weaponData.isMelee) return false;
	const clipSize = getActiveWeaponClipMax();
	return clipSize > 0 && clipSize > global.pInt(clipAmmo);
};

const tryRequestWeaponReload = (ammoInClip, manual = false) => {
	if (!canRequestWeaponReload(global.pInt(ammoInClip))) return false;
	if (manual) {
		if (!global.antiFlood("weaponManualReload", 350)) return false;
	} else if (!global.antiFlood("weaponAutoReload", 400)) {
		return false;
	}
	if (!global.weaponReloadInProgress) global.weaponReloadInProgress = true;
	mp.events.callRemote("server.weapon.reload", global.pInt(ammoInClip));
	setTimeout(() => {
		if (global.weaponReloadInProgress && !weaponReloadFinishTimer) {
			resetWeaponReloadState();
		}
	}, 5000);
	return true;
};

gm.events.add('client.weapon.reloadFailed', () => {
	resetWeaponReloadState();
	try {
		const ped = global.localplayer && global.localplayer.handle;
		const hash = global.weaponData && global.weaponData.weapon;
		if (ped && hash && hash !== -1569615261) {
			global.weaponData.ammo = 0;
			mp.gui.emmit(`window.hudStore.ammo (0)`);
			holdEmptyWeapon(ped, hash);
			abortUnauthorizedReload(ped, hash);
		}
	} catch (e) {}
});

const finishWeaponReload = (player, weaponHash, newClipTotal) => {
	clearWeaponReloadFinishTimer();
	const ammo = Math.max(0, global.pInt(newClipTotal));
	const hash = normalizeWeaponHash(weaponHash);
	applyWeaponClip(player, hash, ammo);
	global.weaponReloadInProgress = false;
	weaponReloadAnimStarted = false;
	global.weaponReloadAnimStarted = false;
};

global.binderFunctions.unequipWeapon = () => {
    if (!global.binocularsEnabled && (!global.loggedin || global.chatActive || global.menuCheck () || mp.gui.cursor.visible || global.isDemorgan == true || global.attachedtotrunk || (global.inAirsoftLobby !== undefined && global.inAirsoftLobby >= 0))) return;
    updateWeaponShotAmmo();
    mp.events.callRemote('TakeWeapon', 0);
};

const holsterActiveWeapon = () => {
	if (!global.binocularsEnabled && (!global.loggedin || global.chatActive || global.menuCheck () || mp.gui.cursor.visible || global.isDemorgan == true || global.attachedtotrunk || (global.inAirsoftLobby !== undefined && global.inAirsoftLobby >= 0))) return false;
	const wHash = global.weaponData.weapon;
	if (!wHash || wHash === -1569615261 || wHash === 911657153) return false;
	updateWeaponShotAmmo();
	mp.events.callRemote('TakeWeapon', 0);
	global.lastCheck = new Date().getTime();
	return true;
};

const drawFastSlotWeapon = (slotIndex) => {
	if (global.localplayer.isInAnyVehicle(false)) return;
	if (!global.binocularsEnabled && (!global.loggedin || global.chatActive || global.menuCheck () || mp.gui.cursor.visible || global.isDemorgan == true || global.attachedtotrunk || (global.inAirsoftLobby !== undefined && global.inAirsoftLobby >= 0))) return;
	if (!global.antiFlood("changeweap", 300)) return;
	updateWeaponShotAmmo();
	mp.events.callRemote('changeweap', slotIndex, global.pInt(global.weaponData.ammo));
	global.lastCheck = new Date().getTime();
};

global.binderFunctions.changeweap_1 = () => {// 1 key
	drawFastSlotWeapon(1);
};

global.binderFunctions.changeweap_2 = () => {// 2 key
	drawFastSlotWeapon(2);
};

global.binderFunctions.changeweap_3 = () => {// 3 key
	drawFastSlotWeapon(3);
};

global.binderFunctions.changeweap_4 = () => {// 4 key — убрать оружие
	holsterActiveWeapon();
};
global.binderFunctions.changeweap_5 = () => {// 5 key
    if (!global.binocularsEnabled && (!global.loggedin || global.chatActive || global.menuCheck () || mp.gui.cursor.visible || global.isDemorgan == true || global.attachedtotrunk || (global.inAirsoftLobby !== undefined && global.inAirsoftLobby >= 0))) return;

	if (!global.antiFlood("changeweap", 500))
		return;

	updateWeaponShotAmmo ();
	mp.events.callRemote('changeweap', 5);
    global.lastCheck = new Date().getTime();
};

gm.events.add('client.weapon.take', (sendback) => {
	try
	{
		resetWeaponReloadState();
		if(sendback && global.pInt (global.weaponData.ammo) > 0)
			mp.events.callRemote("server.weapon.ammoin", global.weaponData.weapon, global.pInt (global.weaponData.ammo));

		global.weaponData.ammo = 0;
		global.weaponData.weapon = -1569615261;
		global.weaponData.itemId = 0;
		global.weaponData.group = mp.game.weapon.getWeapontypeGroup(global.weaponData.weapon);
		global.weaponData.isMelee = [global.weaponGroup.Unarmed, global.weaponGroup.Melee].includes(global.weaponData.group);
		mp.gui.emmit(`window.hudStore.ammo (0)`);
		mp.gui.emmit(`window.hudStore.clipSize (0)`);
		mp.gui.emmit(`window.hudStore.weaponItemId (0)`);
		mp.game.invoke(getNative("REMOVE_ALL_PED_WEAPONS"), global.localplayer.handle, true);
	}
	catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weapon", "client.weapon.take", e.toString());
    }
});

let countWeaponShotAmmo = 0;

const sendWeaponShotAmmo = (gm.createTimeout)(() => {
	updateWeaponShotAmmo ();
}, 1000);

gm.events.add('playerWeaponShot', function (targetPosition, targetEntity) {
	try
	{
		if (global.weaponReloadAnimStarted) return;
		if (global.shouldBlockShootingDuringConsumableAnim && global.shouldBlockShootingDuringConsumableAnim()) return;
		if (global.weaponData.weapon == 911657153) return;
		if (global.weaponData.ammo <= 0) return;
		
		mp.game.cam.shakeGameplayCam('SMALL_EXPLOSION_SHAKE', 0.005);
		global.weaponData.ammo--;
		mp.gui.emmit(`window.hudStore.ammo (${global.weaponData.ammo})`);
		
		if (global.weaponData.ammo <= 0) 
		{
			global.weaponData.ammo = 0;
			mp.gui.emmit(`window.hudStore.ammo (0)`);
			if (!global.weaponReloadInProgress && !global.weaponReloadAnimStarted) {
				tryRequestWeaponReload(0);
			}
		}
		else
		{
			syncWeaponClipAmmo(global.localplayer.handle, global.weaponData.weapon, global.weaponData.ammo);
		}

		if (!global.binocularsEnabled && (!global.loggedin || global.chatActive || global.menuCheck () || mp.gui.cursor.visible || global.isDemorgan == true || global.attachedtotrunk || (global.inAirsoftLobby !== undefined && global.inAirsoftLobby >= 0)))
			return;

		countWeaponShotAmmo++;
		sendWeaponShotAmmo ();
	}
	catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weapon", "playerWeaponShot", e.toString());
    }
});

const updateWeaponShotAmmo = () => {
	if (!countWeaponShotAmmo)
		return;

	mp.events.callRemote('server.weaponShot', countWeaponShotAmmo);
	countWeaponShotAmmo = 0;
};

global.lifeHudHolsterWeapon = () => {
	updateWeaponShotAmmo();
	mp.events.callRemote('server.weapon.holsterHands');
};

gm.events.add("removeAllWeapons", function () {
	try
	{
		global.weaponData.ammo = 0;
		global.weaponData.weapon = -1569615261;
		global.weaponData.itemId = 0;
		global.weaponData.group = mp.game.weapon.getWeapontypeGroup(global.weaponData.weapon);
		global.weaponData.isMelee = [global.weaponGroup.Unarmed, global.weaponGroup.Melee].includes(global.weaponData.group);
		mp.gui.emmit(`window.hudStore.ammo (0)`);
		mp.gui.emmit(`window.hudStore.clipSize (0)`);
		mp.gui.emmit(`window.hudStore.weaponItemId (0)`);
	}
	catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weapon", "removeAllWeapons", e.toString());
    }
});

gm.events.add("playerDeath", function (player, reason, killer) {
	try
	{
		if (!global.loggedin) return;
        else if (player !== global.localplayer) return;
		global.weaponData.ammo = 0;
		global.weaponData.weapon = -1569615261;
		global.weaponData.itemId = 0;
		global.weaponData.group = mp.game.weapon.getWeapontypeGroup(global.weaponData.weapon);
		global.weaponData.isMelee = [global.weaponGroup.Unarmed, global.weaponGroup.Melee].includes(global.weaponData.group);
		mp.gui.emmit(`window.hudStore.ammo (0)`);
		mp.gui.emmit(`window.hudStore.clipSize (0)`);
		mp.gui.emmit(`window.hudStore.weaponItemId (0)`);
	}
	catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weapon", "playerDeath", e.toString());
    }
});

var resistStages = {
    0: 0.0,
    1: 0.05,
    2: 0.07,
    3: 0.1,
    4: 0.1,
};

gm.events.add("setResistStage", function (stage) {
    mp.game.player.setMeleeWeaponDefenseModifier(0.25 + resistStages[stage]);
    mp.game.player.setWeaponDefenseModifier(1.3 + resistStages[stage]);
});

const pinEquippedWeaponInHands = () => {
	if (!global.loggedin || !global.weaponData) return;
	const wHash = global.weaponData.weapon;
	if (!wHash || wHash === -1569615261 || wHash === 911657153) return;
	const ped = global.localplayer;
	if (!ped || !ped.handle) return;
	const clipAmmo = Math.max(0, global.pInt(global.weaponData.ammo));
	const isAuthorizedReload = global.weaponReloadInProgress || global.weaponReloadAnimStarted;
	if (isAuthorizedReload) return;
	if (clipAmmo > 0) return;
	try {
		holdEmptyWeapon(ped.handle, wHash);
		abortUnauthorizedReload(ped.handle, wHash);
	} catch (e) {}
};

const handleWeaponReloadInput = () => {
	if (!global.loggedin || global.chatActive || mp.gui.cursor.visible || global.menuCheck()) return;
	const clipAmmo = global.pInt(global.weaponData.ammo);
	if (!canRequestWeaponReload(clipAmmo)) return;

	const reloadPressed = mp.game.controls.isDisabledControlJustPressed(0, 45)
		|| mp.game.controls.isDisabledControlJustPressed(2, 45);
	if (reloadPressed) {
		tryRequestWeaponReload(clipAmmo, true);
	}
};

gm.events.add('render', () => {
	if (global.weaponReloadAnimStarted) {
		mp.game.controls.enableControlAction(0, 45, true);
		mp.game.controls.enableControlAction(2, 45, true);
		mp.game.controls.enableControlAction(0, 25, true);
		mp.game.controls.enableControlAction(0, 1, true);
		mp.game.controls.enableControlAction(0, 2, true);
		const moveControls = [21, 22, 30, 31, 32, 33, 34, 35, 36];
		for (let i = 0; i < moveControls.length; i++) {
			mp.game.controls.enableControlAction(0, moveControls[i], true);
			mp.game.controls.enableControlAction(2, moveControls[i], true);
		}
		try {
			const handle = global.localplayer && global.localplayer.handle;
			if (handle) mp.game.invoke(getNative("SET_PED_CAN_PLAY_GESTURE_ANIMS"), handle, true);
		} catch (e) {}
		mp.game.controls.disableControlAction(0, 24, true);
		mp.game.controls.disableControlAction(0, 257, true);
	}
	pinEquippedWeaponInHands();
	handleWeaponReloadInput();
});
