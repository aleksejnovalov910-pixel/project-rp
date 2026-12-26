global.entity = null;
global.nearestObject = null;
global.boosted = false;

var lastEntCheck = 0;
var checkInterval = 200;

var backlightColor = [196, 17, 21];

global.cuffed = false;

global.isInSafeZone = false;
global.isInCity = false;

var lastCuffUpdate = new Date().getTime();
var lastTyreUpdate = new Date().getTime();

gm.events.add('CUFFED', function (argument) {
	try 
	{
		global.cuffed = argument;
    } 
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/render", "CUFFED", e.toString());
	}
});
/*
var safezonetimeout = null;

gm.events.add('safeZone', function (argument) {
	try 
	{
		global.isInSafeZone = argument;
		mp.gui.emmit(`window.hudStore.greenZone (${argument})`);
		if(global.isAdmin === true) return;
		if(!argument) 
		{
			if(safezonetimeout != null) 
			{
				clearTimeout(safezonetimeout);
				safezonetimeout = null;
			}
			global.localplayer.setInvincible(false);
			mp.events.callRemote('IsSafeZone', false);
			return;
		} 
		else 
		{
			if(safezonetimeout == null) 
			{
				safezonetimeout = setTimeout(function () 
				{
					if(global.isInSafeZone) {
						global.localplayer.setInvincible(true);
						mp.events.callRemote('IsSafeZone', true);
					}
					if(safezonetimeout != null) 
					{
						clearTimeout(safezonetimeout);
						safezonetimeout = null;
					}
				},	15000);
			}
		}
    } 
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/render", "safeZone", e.toString());
	}
});*/

gm.events.add('insideCity', function (argument) {
	global.isInCity = argument;
});

global.binderFunctions.openCircleMenu = () => {// G key
	try 
	{
		if (typeof global.recoverDoorHackStuckState === 'function') {
			global.recoverDoorHackStuckState();
		}

		if (global.menuCheck() || global.isDemorgan == true || global.attachedtotrunk || global.isDeath == true || global.cuffed || global.isFamilyWarZone === true || (global.inAirsoftLobby !== undefined && global.inAirsoftLobby >= 0) || new Date().getTime() - global.lastCheck < 1000) return;

		// Arena: no player-interaction radial — not in the lobby, not during a match
		// (also covers G on dead match targets, which the isDeath check can't see).
		if (global.inMazeBankArenaMatch === true) return;
		if (typeof global.lifeHudPhoneIsInArenaLobby === 'function' && global.lifeHudPhoneIsInArenaLobby()) return;

		// org-contract carry: G on/near vehicle → trunk, no radial/gmenu
		if (typeof global.orgContractTryPutInVehicle === 'function' && global.orgContractTryPutInVehicle()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.gunShopRobberyTryLoad === 'function' && global.gunShopRobberyTryLoad()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.trainRobberyTryLoad === 'function' && global.trainRobberyTryLoad()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.gunStoreHoldUpTryTake === 'function' && global.gunStoreHoldUpTryTake()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.jacobHouseRobberyTryLoad === 'function' && global.jacobHouseRobberyTryLoad()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.prostituteMissionTryInteract === 'function' && global.prostituteMissionTryInteract()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.gunShopRobberyTryLoad === 'function' && global.gunShopRobberyTryLoad()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.jacobHouseRobberyTryLoad === 'function' && global.jacobHouseRobberyTryLoad()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		if (typeof global.trainRobberyTryLoad === 'function' && global.trainRobberyTryLoad()) {
			global.lastCheck = new Date().getTime();
			return;
		}

		// G only on fresh aim at player/vehicle/interactable — not "always" (e.g. while seated).
		const target = getGMenuAimTarget();
		if (!global.loggedin || global.chatActive || !target || !target.doesExist || !target.doesExist()) {
			return;
		}

		global.entity = target;
		global.lastCheck = new Date().getTime();

		switch (target.type) {
			case "object":
				if (target.isAnObject && target.isAnObject() && target['dropData'] && target['dropData'].pId !== undefined) {
					switch (target['dropData'].ItemId) {
						case 249:
							global.OpenCircle(translateText("Кальян"), 0, target);
							break;
					}
				}
				return;
			case "player":
				if (global.GetGender(target) !== -1) {
					// EMS + dead: G uses medkit revive directly (menu untouched).
					if (Number(global.fractionId) === 8 && target.getVariable && target.getVariable('InDeath')) {
						mp.events.callRemote('pSelected', target, 'heal');
						return;
					}
					if (typeof global.lifeHudOpenGMenu === 'function') {
						global.lifeHudOpenGMenu(target);
					} else {
						global.OpenCircle(translateText("Игрок"), 0, target);
					}
				}
				return;
			case "vehicle":
				if (typeof global.lifeHudOpenGMenu === 'function') {
					global.lifeHudOpenGMenu(target);
				} else if (global.localplayer.vehicle === target) {
					global.OpenCircle(translateText("В машине"), 0, target);
				} else {
					global.OpenCircle(translateText("Машина"), 0, target);
				}
				return;
			default:
				return;
		}
	} 
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/render", "global.binderFunctions.openCircleMenu", e.toString());
	}
};

global.binderFunctions.dropObject = () => {// F2 key
	try 
	{
		if (global.menuCheck() || global.isDeath == true || global.isDemorgan == true || global.attachedtotrunk) 
			return;
		// player
		if (global.circleOpen) {
			global.CloseCircle();
			return;
		}
		
		global.entity = GetLooking (true, true);

		if (!global.loggedin || global.chatActive || global.entity == null || new Date().getTime() - global.lastCheck < 1000) 
			return;

		global.lastCheck = new Date().getTime();
		if (global.entity != null && global.entity.doesExist() && global.entity.type == 'object' && global.entity.isAnObject()) {				
			if (global.entity['furniture'])
				mp.events.callRemote('oSelected', global.entity.remoteId);
			else if (global.entity['dropData'] && global.entity['dropData'].ItemId !== 249) {
				if (typeof global.tryOpenGroundTakePopup === 'function') {
					global.tryOpenGroundTakePopup();
				} else {
					mp.events.callRemote('server.raise', global.entity);
				}
			}
		} /*else if (global.entity && mp.players.exists(global.entity)) {
			if(global.GetGender (global.entity) !== -1) {
				mp.gui.cursor.visible = true;
				global.OpenCircle(translateText("Игрок"), 0, global.entity);
			}
		}*/
    } 
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/render", "global.binderFunctions.dropObject", e.toString());
	}
};

var engpm = 0;
var engtm = 1;
gm.events.add('svem', (pm, tm) => 
{
	engpm = pm;
	engtm = tm;
});



/*
const systemdata = mp.system;
systemdata.isFocused
*/

const WEAPON_STUNGAN = mp.game.joaat("weapon_stungun");

const isNotAttack = () => {
	if (global.isAlcoConsumableAnimActive && global.isAlcoConsumableAnimActive()) {
		return false;
	}
	// Match combat must work even if Maze Bank Arena greenzone flag stuck true.
	if (global.inMazeBankArenaMatch === true)
		return false;
	// Silent/aim reload must not lock fire/ADS controls.
	if (global.shouldBlockShootingDuringConsumableAnim && global.shouldBlockShootingDuringConsumableAnim())
		return true;
	if ([7, 9].includes (global.fractionId) && [911657153].includes (global.weaponData.weapon)) 
		return false;
	else if ([600439132, 126349499, WEAPON_STUNGAN].includes (global.weaponData.weapon))
		return false;
	else if (global.isInSafeZone) 
		return true;
	else if (global.isDemorgan == true)
		return true;
	else if (global.attachedtotrunk)
		return true;
	else if (global.dmgdisabled)
		return true;
	
	return false;
}

gm.events.add("render", () => {
	if (!global.loggedin) return;

	if (global.freeze) {
		global.ToggleFightControls();
		global.ToggleMovementControls();
		mp.game.controls.disableControlAction(0, global.Inputs.SPRINT, true);
		mp.game.controls.disableControlAction(0, global.Inputs.VEH_PUSHBIKE_SPRINT, true);
	}

	mp.game.player.restoreStamina(100);
	global.localplayer.setRagdollFlag(2);
	global.localplayer.setAccuracy(0);
	mp.game.player.setHealthRechargeMultiplier(0.0);
	mp.game.player.setLockonRangeOverride(1.5);
	mp.game.controls.disableControlAction(1, 7, true); // SlowMo в машине

	//thanks to kemperrr
	if (mp.game.invoke(getNative('IS_CUTSCENE_ACTIVE')))
		mp.game.invoke(getNative('STOP_CUTSCENE_IMMEDIATELY'));
	if (mp.game.invoke(getNative('GET_RANDOM_EVENT_FLAG')))
		mp.game.invoke(getNative('SET_RANDOM_EVENT_FLAG'), false);
	if (mp.game.invoke(getNative('GET_MISSION_FLAG')))
		mp.game.invoke(getNative('SET_MISSION_FLAG'), false);

	if (pocketEnabled)
		mp.game.controls.disableControlAction(2, 0, true);

	if (isNotAttack ())
	{
		mp.game.controls.disableControlAction(2, 24, true);
		mp.game.controls.disableControlAction(2, 69, true);
		mp.game.controls.disableControlAction(2, 70, true);
		mp.game.controls.disableControlAction(2, 92, true);
		mp.game.controls.disableControlAction(2, 114, true);
		mp.game.controls.disableControlAction(2, 121, true);
		mp.game.controls.disableControlAction(2, 140, true);
		mp.game.controls.disableControlAction(2, 141, true);
		mp.game.controls.disableControlAction(2, 142, true);
		mp.game.controls.disableControlAction(2, 257, true);
		mp.game.controls.disableControlAction(2, 263, true);
		mp.game.controls.disableControlAction(2, 264, true);
		mp.game.controls.disableControlAction(2, 331, true);
		mp.game.player.disableFiring(true);
	}
	else if (global.isAlcoConsumableAnimActive && global.isAlcoConsumableAnimActive())
	{
		mp.game.controls.enableControlAction(0, 24, true);
		mp.game.controls.enableControlAction(0, 25, true);
		mp.game.controls.enableControlAction(0, 257, true);
		mp.game.controls.enableControlAction(2, 24, true);
		mp.game.controls.enableControlAction(2, 25, true);
		mp.game.controls.enableControlAction(2, 257, true);
		mp.game.player.disableFiring(false);
	}
	if (global.localplayer.isInAnyVehicle(false) && global.localplayer.vehicle)
	{
		let mvs = global.localplayer.vehicle;
		if(mvs.getPedInSeat(-1) == global.localplayer.handle)
		{
			let mvsclass = mvs.getClass();
			mvs.setTyresCanBurst(true);
			if(engtm != 1) mvs.setEngineTorqueMultiplier(engtm);
			if(engpm == 0)
			{
				if (new Date().getTime() - lastTyreUpdate >= 1000)
				{
					lastTyreUpdate = new Date().getTime();
					if(mvsclass != 8 && mvsclass != 13 && (mvs.isTyreBurst(4, true) || mvs.isTyreBurst(5, true))) mvs.setEnginePowerMultiplier(-90);
					else
					{
						if(global.isInCity) mvs.setEnginePowerMultiplier(-40);
						else if(global.boosted) mvs.setEnginePowerMultiplier(20);
						else mvs.setEnginePowerMultiplier(0);
					}
				}
			} else mvs.setEnginePowerMultiplier(engpm);
			if(mvs.isInAir() && global.localplayer.isInAnyPlane()) mp.game.controls.disableControlAction(0, global.Inputs.VEH_FLY_THROTTLE_DOWN, true);
		}
	} else if (global.cuffed && !global.localplayer.vehicle && new Date().getTime() - lastCuffUpdate >= 3000) {
		mp.events.callRemote("cuffUpdate");
		lastCuffUpdate = new Date().getTime();
	}

});


//*************************************************************** */

const activeResolution = mp.game.graphics.getScreenActiveResolution(1, 1);

const getEntityPointToPoint = (flags) => {
	const getBoneCoords = mp.players.local.getBoneCoords(12844, 0.5, 0, 0);

	const screen2dToWorld3d = mp.game.graphics.screen2dToWorld3d([
		activeResolution.x / 2,
		activeResolution.y / 2,
		2 | 4 | 8
	]);

	if (!screen2dToWorld3d)
		return null;

	getBoneCoords.z -= 0.3;

	const testPointToPoint = mp.raycasting.testPointToPoint(getBoneCoords, screen2dToWorld3d, mp.players.local, flags);

	if (testPointToPoint) {			
		if (testPointToPoint.entity.type === void(0))
			return null;
			
		return testPointToPoint.entity;
	}
	return null;
}

const getLookingAtEntity = (flags) => {
	try {
		const useFlags = flags != null
			? flags
			: (global.RAYCASTING_FLAGS.vehicles | global.RAYCASTING_FLAGS.players | global.RAYCASTING_FLAGS.players2 | global.RAYCASTING_FLAGS.objects);
		const testPointToPoint = getEntityPointToPoint(useFlags);

		if (testPointToPoint) {			
			if (testPointToPoint.type !== "player" && testPointToPoint.type !== "vehicle")
				return null;

			const ePosition = testPointToPoint.position;
			const pPosition = localplayer.position;
	
			if (mp.game.gameplay.getDistanceBetweenCoords(ePosition.x, ePosition.y, ePosition.z, pPosition.x, pPosition.y, pPosition.z, true) > 6.0)
				return null;
	
			return testPointToPoint;
		}
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/render", "getLookingAtEntity", e.toString());
	}
	
	return null;
}

const getNearestVehicle = (maxDist) => {
	let nearest = null;
	let nearestDist = maxDist;
	const pos = mp.players.local.position;

	mp.vehicles.forEachInStreamRange((veh) => {
		try {
			if (!veh.doesExist()) return;
			const dist = mp.game.system.vdist(pos.x, pos.y, pos.z, veh.position.x, veh.position.y, veh.position.z);
			if (dist < nearestDist) {
				nearestDist = dist;
				nearest = veh;
			}
		} catch (e) {}
	});

	return nearest;
};

/** Crosshair target for G, falling back to own / nearby vehicle. */
const getGMenuAimTarget = () => {
	try {
		const inVeh = !!global.localplayer.vehicle;
		// Seated: players only — own vehicle blocks the raycast otherwise.
		const flags = inVeh
			? (global.RAYCASTING_FLAGS.players | global.RAYCASTING_FLAGS.players2)
			: (global.RAYCASTING_FLAGS.vehicles | global.RAYCASTING_FLAGS.players | global.RAYCASTING_FLAGS.players2 | global.RAYCASTING_FLAGS.objects);

		const aimed = getLookingAtEntity(flags);
		if (aimed && aimed.doesExist && aimed.doesExist()) {
			if (aimed.type === 'vehicle') {
				if (inVeh && aimed === global.localplayer.vehicle) return null;
				if (aimed.getVariable && aimed.getVariable('isDrone')) return null;
				return aimed;
			}
			if (aimed.type === 'player') {
				if (!global.localplayer.hasClearLosTo(aimed.handle, 17)) return null;
				if (aimed['INVISIBLE'] || global.GetGender(aimed) === -1) return null;
				return aimed;
			}
		}

		// Seated with nobody aimed: G is the vehicle menu (doors/trunk/seats).
		if (inVeh) {
			const own = global.localplayer.vehicle;
			return own && mp.vehicles.exists(own) ? own : null;
		}

		// Hookah / drop objects: only on foot, must be under crosshair near the ray hit.
		const obj = getNearestLookingObject();
		if (obj && obj.type === 'object' && obj['dropData'] && obj['dropData'].pId !== undefined) {
			return obj;
		}

		// Standing next to a car counts as aiming at it — pixel-perfect crosshair on a
		// door handle was making G look dead.
		return getNearestVehicle(3.0);
	} catch (e) {
		mp.events.callRemote('client_trycatch', 'player/render', 'getGMenuAimTarget', e.toString());
	}
	return null;
};

global.clearScript = (entity) => {
	if (typeof(entity) === 'number' && entity !== 0/* && mp.game.entity.isAnObject(entity)*/)
		mp.game.shapetest.releaseScriptGuidFromEntity(entity);
}

const getNearestLookingObject = () => {
	try {
		let getBoneCoords = localplayer.getBoneCoords(12844, 0.5, 0, 0);

		const screen2dToWorld3d = mp.game.graphics.screen2dToWorld3d([
			activeResolution.x / 2,
			activeResolution.y / 2,
			2 | 4 | 8
		]);

		if (!screen2dToWorld3d)
			return null;	
			
		getBoneCoords.z -= 0.3;
	
		const testPointToPoint = mp.raycasting.testPointToPoint(getBoneCoords, screen2dToWorld3d, global.localplayer, -1);
		if (!testPointToPoint)
			return null;

		const
			position = testPointToPoint.position,
			objects = [];

		//global.clearScript (testPointToPoint.entity);

		mp.objects.forEachInStreamRangeItems(object => {
			const getCoords = object.getCoords(true),
				objectDist = global.vdist2(position, getCoords), 
				playerDist = global.vdist2(global.localplayer.position, getCoords);
			if (objectDist <= 2.2 && playerDist <= 3.0) {
				objects.push({
					'distance': objectDist,
					'entity': object
				});
			}
		});
		const object = objects.sort((object1, object2) => object1.distance - object2.distance)[0];
		
		return object ? object.entity : null;
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/render", "getNearestLookingObject", e.toString());
	}
}


gm.events.add(global.renderName ["500ms"], () => {
	if (!global.loggedin) return;
	GetLooking ();
});

gm.events.add(global.renderName ["2.5ms"], () => {
	if (!global.loggedin) return;
	GetLooking (true);
});

let antiFloodLooking = 0; 

const GetLooking = (isObj = false, isBtn = false) => {
	try {
		if (!global.loggedin) 
			return null;
		else if (antiFloodLooking > new Date().getTime())
			return global.entity;

		/*if (!isBtn && global.entity !== null && global.entity.doesExist()) {

			const ePosition = global.entity.position;
			const pPosition = localplayer.position;
	
			//if (mp.game.gameplay.getDistanceBetweenCoords(ePosition.x, ePosition.y, ePosition.z, pPosition.x, pPosition.y, pPosition.z, true) <= 3.0) return global.entity;
		}
		*/


		antiFloodLooking = new Date().getTime() + 250;

		if (!global.localplayer.vehicle) {
			let getEntity = null;

			if (!isObj)
				getEntity = getLookingAtEntity();
			
			if ((getEntity || ((isObj || isBtn) && (getEntity = getNearestLookingObject()))) && getEntity && getEntity.type && [
				"vehicle",
				"object",
				"player"
			].includes(getEntity.type)) {
				if (getEntity === global.entity) 
					return getEntity;
				if ("player" === getEntity.type && !global.localplayer.hasClearLosTo(getEntity.handle, 17)) {
					global.entity = null;
					return null;
				}
				if ("vehicle" === getEntity.type && getEntity.getVariable("isDrone")) {
					global.entity = null;
					return null;
				}
				if ("player" === getEntity.type && (getEntity['INVISIBLE'] || global.GetGender (getEntity) === -1)) {
					global.entity = null;
					return null;
				}

				global.entity = getEntity;
				
				return getEntity;
			}
		}/* else {
			mp.players.forEachInStreamRange(player => {
				if(player !== global.localplayer && global.localplayer.vehicle == ) 
			});
		}*/
		global.entity = null;
	}
	catch (e) 
	{
		if(new Date().getTime() - global.trycatchtime["player/render1"] < 60000) return;
		global.trycatchtime["player/render1"] = new Date().getTime();
		mp.events.callRemote("client_trycatch", "player/render", "time.5s", e.toString());
	}
	return null;
};


const colorsData = [
	[255, 255, 255]
];

const interactionKeyStyle = {
	font: 4,
	color: [255, 255, 255, 255],
	scale: [0.45, 0.45],
	outline: true
};

let focusObject = null;

gm.events.add("render", () => {
	if (!global.loggedin) return;
	else if (!global.showhud) return;

	if (global.entity && (!global.entity.doesExist() || global.entity['INVISIBLE'] || mp.game.gameplay.getDistanceBetweenCoords(global.entity.position.x, global.entity.position.y, global.entity.position.z, localplayer.position.x, localplayer.position.y, localplayer.position.z, true) > 6.0)) {
		//global.entity = null;

		GetLooking ();
		return;
	}

	//

	/*
	if (global.circleOpen) {
		global.UpdateCircle (global.entity);
		return;
	}
	*/

	if (global.entity) {
		const type = global.entity.type;
		const position = global.entity.position;

		if (type == "player") {
			if (global.localplayer.isInAnyVehicle(false)) {
				mp.game.graphics.drawText(global.Keys[global.userBinder[32].keyCode], [position.x, position.y, position.z], interactionKeyStyle);
			} else {
				mp.game.graphics.drawText(global.Keys[global.userBinder[31].keyCode], [position.x, position.y, position.z], interactionKeyStyle);
			}
		} else if(global.entity.type == "vehicle" && global.entity != localplayer.vehicle) {
			mp.game.graphics.drawText(global.Keys[global.userBinder[31].keyCode], [position.x, position.y, position.z], interactionKeyStyle);
		} else if(global.entity.type == "object") {
			// Ground drops: lifehud/groundPickup draws green E + label — never a second key prompt
			if (global.entity['dropData'] && global.entity['dropData'].ItemId != undefined) {
				if (global.isAdmin && global.entity['dropData'].pId != undefined) {
					const player = mp.players.atRemoteId(global.entity['dropData'].pId);
					if (player) {
						mp.game.graphics.drawText(`(( ${player.name} ))`, [position.x, position.y, position.z + 0.4], interactionKeyStyle);
					}
				}
			} else {
				if (global.entity !== focusObject) {
					global.GetItemData (global.entity);
					focusObject = global.entity;
				} else {
					mp.gui.emmit(`window.hudItem.dropFocus ()`);
				}
				mp.game.graphics.drawText(global.Keys[global.userBinder[32].keyCode], [position.x, position.y, position.z], interactionKeyStyle);
			}
		}
	}
});



//
/*
gm.interaction = new class {
	constructor() {
		this.interactionDistance = 2.5;

		gm.events.add("ready", () => {
			//mp.game.graphics.hasStreamedTextureDictLoaded("commonmenu") || mp.game.graphics.requestStreamedTextureDict("commonmenu", !0);
			this.load();
		});

		gm.events.add("render", () => {
			if (global.cameraManager.gameplayCam()) {
				if (this.entityWorldPosition) {
					const position = mp.game.graphics.world3dToScreen2d(this.entityWorldPosition);
					if (position) {
						const ratio = mp.game.graphics.getScreenAspectRatio(true);
						mp.game.graphics.drawSprite("commonmenu", "common_medal", position.x, position.y, 0.01, 0.01 * ratio, 0, 256, 256, 256, 128);
					}
				} else if (mp.players.local.vehicle && mp.game.controls.isControlJustPressed(0, 86))
					this.processHornAction();
			}
		});

	}
	load() {
		gm.timers.setInterval(() => {
			delete this.entityWorldPosition;
			delete this.entity;
			if (!global.cameraManager.gameplayCam()) return;
			if (!this.isAvailable()) return;
			const e = this.getRaycastData(),
				r = this.getEntityFromRaycastData(e);
			r && this.isInteractionEntity(r) && this.isEntityInInteractionDistance(r) && ((this.entity = r), this.updateEntityWorldPosition());
		}, 200);
	}
	getRaycastData() {
		const getDirection = gm.player.camera.gameplayCamera.getDirection();
		const getBoneCoords = mp.players.local.vehicle ?
			mp.players.local.getBoneCoords(31086, 0.2, 0, 0) :
			mp.players.local.getBoneCoords(11816, -0.2, 0, 0);

		const a = getDirection.multiply(this.interactionDistance).add(getBoneCoords);
		return mp.raycasting.testPointToPoint(getBoneCoords, a, mp.players.local, RAYCASTING_FLAGS.vehicles | RAYCASTING_FLAGS.players);
	}
	getEntityFromRaycastData(e) {
		if (!e) return null;
		let r = null;
		if ("number" == typeof e.entity) {
			const a = gm.player.peds.get({ handle: e.entity });
			a && a.props && a.props.interaction && (r = this.getPedEntity(a.props));
		} else t.y.IS_ENTITY_VISIBLE(e.entity.handle) && (r = e.entity);
		return r;
	}
	isInteractionEntity(e) {
		return ["vehicle", "player", "ped"].includes(e.type);
	}
	updateEntityWorldPosition() {
		const e = new mp.Vector3(0, 0, 1);
		if ("vehicle" === this.entity.type) {
			const r = mp.game.gameplay.getModelDimensions(this.entity.model);
			e.z = r.max.z;
		}
		this.entityWorldPosition = utils.makeVector3(this.entity.position).add(e);
	}
	isAvailable() {
		return (
			!mp.players.local.isFaint &&
			!gm.player.actions.isPlayerInvisible(mp.players.local) &&
			!!gm.player.actions.isVisible(mp.players.local) &&
			!gm.vehicleShove.isShovedInTrunk() &&
			!(!gm.competitions || gm.competitions.isOnCompetition()) &&
			!gm.inventories.isInteractionDisabled()
		);
	}
	isEntityInInteractionDistance(e) {
		const r = 2 * this.interactionDistance,
			a = 3 * this.interactionDistance;
		let t = r;
		if (mp.vehicles.exists(e)) {
			const o = mp.game.gameplay.getModelDimensions(e.model),
				i = Math.abs(o.min.y) + o.max.y;
			(t = r), i > t && (t = i), t > a && (t = a);
		}
		return utils.isPositionsInRadius(e.position, mp.players.local.position, t);
	}
	processHornAction() {
		gm.player.peds
			.filter((e) => !1 !== gm.player.peds.getProps({ index: e.index }).hornInteraction)
			.some((e) => {
				const r = gm.player.peds.getProps({ index: e.index });
				return !!utils.isPositionsInRadius(mp.players.local.position, r.position, r.hornInteraction) && ((this.entity = this.getPedEntity(r)), !0);
			});
	}
	getPedEntity(e) {
		return { ...e, type: "ped", isPed: !0 };
	}
}



*/


















