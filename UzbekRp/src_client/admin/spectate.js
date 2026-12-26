let spectateViewMode = null;
let unfreezeTimer = null;
let targetResolveTimer = null;
let spectateRequestId = 0;

const setSpectatorMode = (toggle, target) =>
	mp.game.invoke("0x423DE3854BB50894", !!toggle, target && mp.players.exists(target) ? target.handle : global.localplayer.handle);

const clearUnfreezeTimer = () => {
	if (unfreezeTimer != null) {
		clearTimeout(unfreezeTimer);
		unfreezeTimer = null;
	}
};

const clearTargetResolveTimer = () => {
	if (targetResolveTimer != null) {
		clearTimeout(targetResolveTimer);
		targetResolveTimer = null;
	}
};

const hideSpectatorPed = () => {
	global.localplayer.detach(true, true);
	global.localplayer.freezePosition(true);
	global.localplayer.setCollision(false, false);
	global.localplayer.setVisible(false, false);
	global.localplayer.setAlpha(0);
};

const restoreSpectatorPed = () => {
	const remainsInvisible = Boolean(global.localplayer.getVariable('INVISIBLE'));
	global.localplayer.setCollision(true, false);
	global.localplayer.setAlpha(remainsInvisible ? 0 : 255);
	global.localplayer.setVisible(!remainsInvisible, false);
};

const startSpectatingTarget = (target) => {
	clearTargetResolveTimer();
	global.sptarget = target;
	global.spectating = true;
	if (spectateViewMode === null)
		spectateViewMode = mp.game.invoke("0x8D4D46230B2C353A");

	// Native spectator camera follows the target itself. Attaching the admin ped
	// here made it visible/audible to the target and shifted the camera off-axis.
	hideSpectatorPed();
	setSpectatorMode(true, target);
	mp.game.cam.setFollowPedCamViewMode(1);
};

const resolveSpectateTarget = (targetId, requestId, attempt = 0) => {
	if (requestId !== spectateRequestId || !global.spectating) return;
	const target = mp.players.atRemoteId(Number(targetId));
	if (target && mp.players.exists(target)) {
		startSpectatingTarget(target);
		return;
	}

	// Dimension/position streaming is asynchronous. Wait up to 3 seconds instead
	// of cancelling immediately, which was the cause of the first /re2 failure.
	if (attempt >= 60) {
		mp.events.callRemote("UnSpectate");
		return;
	}
	targetResolveTimer = setTimeout(() => resolveSpectateTarget(targetId, requestId, attempt + 1), 50);
};

gm.events.add("spmode", (targetId, toggle, isSwitch) => {
	try
	{
		if (toggle)
		{
			clearUnfreezeTimer();
			clearTargetResolveTimer();
			spectateRequestId++;
			if (global.flymode == true) global.toggleFlyCam(false);
			global.spectating = true;
			hideSpectatorPed();
			resolveSpectateTarget(targetId, spectateRequestId);
		}
		else
		{
			spectateRequestId++;
			clearTargetResolveTimer();
			setSpectatorMode(false, global.sptarget);
			global.localplayer.detach(true, true);
			global.sptarget = null;
			if (isSwitch)
			{
				// Target hop: stay frozen until next attach.
				global.localplayer.freezePosition(true);
				return;
			}
			if (spectateViewMode !== null)
			{
				mp.game.cam.setFollowPedCamViewMode(spectateViewMode);
				spectateViewMode = null;
			}
			global.spectating = false;
			restoreSpectatorPed();
			// Keep freeze briefly so server position/dim sync lands before physics.
			global.localplayer.freezePosition(true);
			clearUnfreezeTimer();
			unfreezeTimer = setTimeout(() => {
				unfreezeTimer = null;
				if (!global.spectating)
					global.localplayer.freezePosition(false);
			}, 150);
		}
	}
	catch (e)
	{
		mp.events.callRemote("client_trycatch", "admin/spectate", "spmode", e.toString());
	}
});

// V (NEXT_CAMERA) не блокируем во время слежки
gm.events.add("render", () => {
	if (!global.spectating) return;
	// Other systems can restore visibility/alpha while data is syncing. Enforce
	// the hidden, non-colliding state for the whole spectate session.
	hideSpectatorPed();
	mp.game.controls.enableControlAction(0, 0, true);
	mp.game.controls.enableControlAction(2, 0, true);
});

mp.keys.bind(global.Keys.VK_LEFT, true, () => {
	try {
		if (!global.spectating) return;
		mp.events.callRemote("SpectateSelect", false);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "admin/spectate", "VK_LEFT", e.toString());
	}
});

mp.keys.bind(global.Keys.VK_RIGHT, true, () => {
	try {
		if (!global.spectating) return;
		mp.events.callRemote("SpectateSelect", true);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "admin/spectate", "VK_RIGHT", e.toString());
	}
});

gm.events.add("escape", () => {
	try {
		if (!global.spectating) return;
		mp.events.callRemote("UnSpectate");
	} catch (e) {
		mp.events.callRemote("client_trycatch", "admin/spectate", "escape", e.toString());
	}
});
