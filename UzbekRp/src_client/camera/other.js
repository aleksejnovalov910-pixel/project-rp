

global.cameraInfo = {
	activeMovementCamera: false,
    overlayToggled: true,
	polarAngleDeg: 0,
	azimuthAngleDeg: 0,
	azimutMax: 0,
    azimutMin: 0,
    lookZ: 0,
    radius: 0,
    radiusMax: 0,
    radiusMin: 0,
    toggled: false
};

global.cameraPosition = {
	poistionPoint: new mp.Vector3(-816.306, -182.914, 37.8927)
};

let useBone = "hat";
global.updateCameraToBone = (bone, entity = null, isBone = false, speed = 500) => {
	try
	{
		if (!isBone && useBone === bone) return;

		if (!entity) 
			entity = global.localplayer;

		useBone = bone;
		if (bone == "hat") calculateCameraParamsAndStartInterp(entity, 12844, new mp.Vector3(), 80, 160, speed);
		else if (bone == "top") calculateCameraParamsAndStartInterp(entity, 11816, new mp.Vector3(-0.13, 0.13, 0), 90, 170, speed);
		else if (bone == "leftarm") calculateCameraParamsAndStartInterp(entity, 45509, new mp.Vector3(0.05, 0.02, 0), 90, 150, speed);
		else if (bone == "rightarm") calculateCameraParamsAndStartInterp(entity, 40269, new mp.Vector3(-0.05, 0.02, 0), 90, 150, speed);
		else if (bone == "legs") calculateCameraParamsAndStartInterp(entity, 11816, new mp.Vector3(0.5, 0.05, 0), 100, 150, speed);
		else if (bone == "leftleg") calculateCameraParamsAndStartInterp(entity, 58271, new mp.Vector3(0.05, 0.02, 0), 100, 150, speed);
		else if (bone == "rightleg") calculateCameraParamsAndStartInterp(entity, 51826, new mp.Vector3(-0.05, 0.02, 0), 100, 150, speed);
		else if (bone == "shoes") calculateCameraParamsAndStartInterp(entity, 65245, new mp.Vector3(-0.168, 0, 0.1), 110, 150, speed);
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "camera/other", "global.updateCameraToBone", e.toString());
	}
}

const HEAD_BONE_ID = 12844;

const getHeadFaceCameraCoords = (entity, distance = 0.70, faceOffsetZ = 0.04, faceOffsetY = 0.06) => {
	const lookAt = entity.getBoneCoords(HEAD_BONE_ID, 0, faceOffsetY, faceOffsetZ);
	const headingRad = entity.getHeading() * Math.PI / 180;
	const fx = -Math.sin(headingRad);
	const fy = Math.cos(headingRad);
	const camPos = new mp.Vector3(
		lookAt.x + fx * distance,
		lookAt.y + fy * distance,
		lookAt.z
	);
	const headBase = entity.getBoneCoords(HEAD_BONE_ID, 0, 0, 0);

	return { headBase, lookAt, camPos };
};

const polarAngleByHeading = (heading, fixHeading) => {
	heading = ((heading + 360.0) % 360.0) + 180.0;
	heading = heading > 360.0 ? (-360.0 + heading) : heading;
	return 360 - heading + fixHeading;
};

const getBoneAnchoredCameraCoords = (entity, boneId, boneOffset, lookZ, distance) => {
	const boneCoords = entity.getBoneCoords(boneId, boneOffset.x, boneOffset.y, boneOffset.z);
	const lookAt = new mp.Vector3(boneCoords.x, boneCoords.y, boneCoords.z + (lookZ || 0));
	const polarAngleDeg = polarAngleByHeading(entity.getHeading(), 90);
	const azimuthAngleDeg = 90 + global.fixRotation;
	const polarAngleRad = polarAngleDeg * Math.PI / 180.0;
	const azimuthAngleRad = azimuthAngleDeg * Math.PI / 180.0;
	const r = -Math.abs(distance);
	const camPos = new mp.Vector3(
		lookAt.x + r * (Math.sin(azimuthAngleRad) * Math.cos(polarAngleRad)),
		lookAt.y - r * (Math.sin(azimuthAngleRad) * Math.sin(polarAngleRad)),
		lookAt.z - r * Math.cos(azimuthAngleRad)
	);

	return { boneCoords, lookAt, camPos, polarAngleDeg, azimuthAngleDeg, radius: r };
};

let barbershopCameraLocked = false;
let barbershopHeadFollow = false;

const updateBarbershopHeadCamera = (entity, distance = 0.68, faceOffsetZ = 0.05, faceOffsetY = 0.08, fov = 38) => {
	if (!entity || !entity.handle) entity = global.localplayer;
	const { headBase, lookAt, camPos } = getHeadFaceCameraCoords(entity, distance, faceOffsetZ, faceOffsetY);
	const camera = global.cameraManager.getCamera('createCharacter', true);
	if (!camera) return;

	global.cameraPosition.poistionPoint = headBase;
	global.cameraManager.setActiveCamera(camera, true);
	camera.setCoord(camPos.x, camPos.y, camPos.z);
	camera.setFov(fov);
	camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
	mp.game.cam.renderScriptCams(true, false, 0, true, false);
};

global.clearBarbershopCameraFollow = () => {
	barbershopCameraLocked = false;
	barbershopHeadFollow = false;
	try {
		const camera = global.cameraManager.getCamera('createCharacter', true);
		if (camera && camera.handle) {
			camera.stopPointing();
			mp.game.invoke('0xA2FABBE87F4BAD82', camera.handle);
		}
	} catch (e) {}
};

global.lockBarbershopStaticCamera = () => {
	barbershopHeadFollow = false;
	barbershopCameraLocked = true;
};

global.setBarbershopCameraEntity = (entity) => {
	if (!entity || !entity.handle) return;
	global.setBarbershopCamera(entity);
};

global.setBarbershopCameraFollow = (entity = null) => {
	if (!entity || !entity.handle) entity = global.localplayer;
	barbershopHeadFollow = true;
	useBone = '';
	global.cameraInfo.overlayToggled = false;
	global.cameraInfo.heightToggled = false;
	global.cameraInfo.activeMovementCamera = false;
	global.cameraInfo.toggled = true;
	updateBarbershopHeadCamera(entity);
	barbershopCameraLocked = true;
};

const getBarberHeadingForward = (place) => {
	const heading = place.chair.heading;
	const headingRad = heading * Math.PI / 180;

	return {
		fx: -Math.sin(headingRad),
		fy: Math.cos(headingRad),
	};
};

const getBarberCameraPosition = (place) => {
	if (place.cam && place.cam.position && place.cam.faceDistance == null) {
		return place.cam.position;
	}

	const chair = place.chair;
	const { fx, fy } = getBarberHeadingForward(place);
	const distance = place.cam && place.cam.faceDistance != null ? place.cam.faceDistance : 0.95;
	const height = place.cam && place.cam.faceHeight != null ? place.cam.faceHeight : 1.6;
	const side = place.cam && place.cam.faceSide === 'mirror' ? 1 : -1;

	return new mp.Vector3(
		chair.position.x + fx * distance * side,
		chair.position.y + fy * distance * side,
		chair.position.z + height
	);
};

const getBarberFaceLookAt = (place) => {
	if (place.cam && place.cam.lookAt && place.cam.faceDistance == null) {
		return place.cam.lookAt;
	}

	if (place.cam && place.cam.faceDistance != null) {
		const chair = place.chair;
		const lookHeight = place.cam.faceLookHeight != null ? place.cam.faceLookHeight : 0.95;

		return new mp.Vector3(
			chair.position.x,
			chair.position.y,
			chair.position.z + lookHeight
		);
	}

	const chair = place.chair;
	const offset = place.cam && place.cam.offset ? place.cam.offset : null;

	if (offset) {
		const headingRad = chair.heading * Math.PI / 180;
		const cos = Math.cos(headingRad);
		const sin = Math.sin(headingRad);
		const ox = offset.x * cos - offset.y * sin;
		const oy = offset.x * sin + offset.y * cos;

		return new mp.Vector3(
			chair.position.x + ox,
			chair.position.y + oy,
			chair.position.z + 0.98 + offset.z
		);
	}

	if (place.cam && place.cam.heading != null) {
		const { fx, fy } = getBarberHeadingForward(place);
		const distance = place.cam.lookDistance || 6.0;
		const baseZ = place.chair.position.z + (place.cam.lookHeight || 0.5);
		const origin = place.cam.position || place.chair.position;

		return new mp.Vector3(
			origin.x + fx * distance,
			origin.y + fy * distance,
			baseZ
		);
	}

	return new mp.Vector3(chair.position.x, chair.position.y, chair.position.z + 0.98);
};

global.setBarbershopStaticCamera = (place) => {
	try {
		if (!place || !place.cam || !place.chair) return;

		barbershopHeadFollow = false;
		global.clearBarbershopCameraFollow();
		useBone = '';
		global.cameraInfo.overlayToggled = false;
		global.cameraInfo.heightToggled = false;
		global.cameraInfo.activeMovementCamera = false;
		global.cameraInfo.toggled = true;

		const lookAt = getBarberFaceLookAt(place);
		const camPos = getBarberCameraPosition(place);
		const camera = global.cameraManager.getCamera('createCharacter');
		global.cameraPosition.poistionPoint = lookAt;

		global.cameraManager.setActiveCamera(camera, true);
		camera.setCoord(camPos.x, camPos.y, camPos.z);
		camera.setFov(place.cam.fov || 40);
		camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
		mp.game.cam.renderScriptCams(true, false, 0, true, false);
		barbershopCameraLocked = true;
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setBarbershopStaticCamera", e.toString());
	}
};

global.setBarbershopCamera = (entity = null) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		global.clearBarbershopCameraFollow();
		barbershopHeadFollow = true;
		useBone = '';
		global.cameraInfo.overlayToggled = false;
		global.cameraInfo.heightToggled = false;
		global.cameraInfo.activeMovementCamera = false;
		global.cameraInfo.toggled = true;

		updateBarbershopHeadCamera(entity);
		barbershopCameraLocked = true;
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setBarbershopCamera", e.toString());
	}
};

global.setBarbershopCameraFromPlace = (entity, place) => {
	global.setBarbershopStaticCamera(place);
};

// Snapshots the camera to a bone-anchored position with no interpolation animation
const snapCameraToEntity = (cameraName, entity, boneId, boneOffset, lookZ, distance, fov) => {
	const camera = global.cameraManager.getCamera(cameraName);
	const { boneCoords, lookAt, camPos, polarAngleDeg, azimuthAngleDeg, radius } =
		getBoneAnchoredCameraCoords(entity, boneId, boneOffset, lookZ, distance);

	global.cameraPosition.poistionPoint = boneCoords;
	global.cameraInfo.polarAngleDeg = polarAngleDeg;
	global.cameraInfo.azimuthAngleDeg = azimuthAngleDeg;
	global.cameraInfo.azimutMin = 80 + global.fixRotation;
	global.cameraInfo.azimutMax = 160 + global.fixRotation;
	global.cameraInfo.radius = radius;
	global.cameraInfo.lookZ = lookZ || 0;
	global.cameraInfo.toggled = true;
	global.cameraInfo.activeMovementCamera = false;

	global.cameraManager.setActiveCamera(camera, true);
	camera.setCoord(camPos.x, camPos.y, camPos.z);
	if (fov) camera.setFov(fov);
	camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
	mp.game.cam.renderScriptCams(true, false, 0, true, false);
};

global.setStaticShopCameraOnEntity = (entity, boneId, boneOffset, lookZ, distance, fov = 40) => {
	if (!entity || !entity.handle) entity = global.localplayer;
	const camera = global.cameraManager.getCamera('createCharacter');
	const boneCoords = entity.getBoneCoords(boneId, boneOffset.x, boneOffset.y, boneOffset.z);
	const lookAt = new mp.Vector3(boneCoords.x, boneCoords.y, boneCoords.z + (lookZ || 0));
	const headingRad = entity.getHeading() * Math.PI / 180;
	const fx = -Math.sin(headingRad);
	const fy = Math.cos(headingRad);
	const camPos = new mp.Vector3(
		lookAt.x + fx * distance,
		lookAt.y + fy * distance,
		lookAt.z
	);

	global.cameraPosition.poistionPoint = boneCoords;
	global.cameraInfo.toggled = true;
	global.cameraInfo.activeMovementCamera = false;

	global.cameraManager.setActiveCamera(camera, true);
	camera.setCoord(camPos.x, camPos.y, camPos.z);
	if (fov) camera.setFov(fov);
	camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
	mp.game.cam.renderScriptCams(true, false, 0, true, false);
};

global.setShopCameraToPlayer = (distance, boneId, boneOffset, lookZ, entity = null, fov = 40) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		useBone = '';
		global.cameraInfo.overlayToggled = false;
		global.cameraInfo.radiusMin = -Math.abs(distance);
		global.cameraInfo.radiusMax = -0.5;
		global.setStaticShopCameraOnEntity(entity, boneId, boneOffset, lookZ, distance, fov);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setShopCameraToPlayer", e.toString());
	}
};

/** GTA5RP/Damp: камера от позиции игрока (offset + look + дистанция по heading). */
global.setCameraToPlayer = (distance, offsetVec, lookVec, angleOffset = 0, interpMs = 0, fov = 40) => {
	try {
		const entity = global.localplayer;
		if (!entity || !entity.handle) return;

		const offset = offsetVec instanceof mp.Vector3
			? offsetVec
			: new mp.Vector3(Number(offsetVec?.x) || 0, Number(offsetVec?.y) || 0, Number(offsetVec?.z) || 0);
		const look = lookVec instanceof mp.Vector3
			? lookVec
			: new mp.Vector3(Number(lookVec?.x) || 0, Number(lookVec?.y) || 0, Number(lookVec?.z) || 0);

		const basePos = new mp.Vector3(
			entity.position.x + offset.x,
			entity.position.y + offset.y,
			entity.position.z + offset.z
		);
		const angleRad = (entity.getRotation(2).z + 90 + (Number(angleOffset) || 0)) * Math.PI / 180;
		const camPos = new mp.Vector3(
			basePos.x + distance * Math.cos(angleRad),
			basePos.y + distance * Math.sin(angleRad),
			basePos.z
		);
		const lookAt = new mp.Vector3(
			entity.position.x + look.x,
			entity.position.y + look.y,
			entity.position.z + look.z
		);

		useBone = '';
		global.cameraInfo.overlayToggled = false;
		global.cameraInfo.activeMovementCamera = false;
		global.cameraInfo.toggled = true;
		global.cameraPosition.poistionPoint = lookAt;

		const camera = global.cameraManager.getCamera('createCharacter');
		global.cameraManager.setActiveCamera(camera, true);
		camera.setCoord(camPos.x, camPos.y, camPos.z);
		camera.setFov(Math.min(80, Math.max(30, fov || 40)));
		camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
		mp.game.cam.renderScriptCams(true, interpMs > 0, interpMs > 0 ? interpMs : 0, true, false);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setCameraToPlayer", e.toString());
	}
};

/** GTA5RP/Damp: сброс script-камеры после мини-игр (взлом, магазины). */
global.resetCamera = (interpMs = 0) => {
	try {
		global.cameraInfo.toggled = false;
		global.cameraInfo.activeMovementCamera = false;
		if (global.cameraManager && typeof global.cameraManager.stopCamera === 'function') {
			global.cameraManager.stopCamera(interpMs > 0, interpMs > 0 ? interpMs : 0);
			return;
		}
		mp.game.cam.renderScriptCams(false, interpMs > 0, interpMs > 0 ? interpMs : 0, true, false);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.resetCamera", e.toString());
	}
};

const TATTOO_ZONE_TO_CAMERA_MODE = {
	0: 0,
	1: 1,
	2: 1,
	3: 1,
	4: 2,
	5: 2,
	6: 1,
	7: 3,
};

/** Zone → ped bone. Look-at stays on spin axis (entity XY + bone Z) so LMB rotate still shows all sides. */
const TATTOO_ZONE_CAMERA = {
	// 0 head, 1 torso, 2 L arm, 3 R arm, 4 L leg, 5 R leg, 6 torso alt, 7 full
	// Anatomical L/R + forearm/calf so the whole limb fits the frame.
	0: { bone: 12844, distance: 0.70, angle: 0, fov: 36, camZOff: 0.02 },
	1: { bone: 24818, distance: 1.15, angle: 0, fov: 40, camZOff: 0.05 },
	2: { bone: 61163, distance: 1.75, angle: -55, fov: 42, camZOff: -0.10 }, // L forearm
	3: { bone: 28252, distance: 1.75, angle: 55, fov: 42, camZOff: -0.10 },  // R forearm
	4: { bone: 63931, distance: 2.10, angle: -35, fov: 44, camZOff: 0.05 },  // L calf
	5: { bone: 36864, distance: 2.10, angle: 35, fov: 44, camZOff: 0.05 },   // R calf
	6: { bone: 24818, distance: 1.15, angle: 0, fov: 40, camZOff: 0.05 },
	7: { bone: 11816, distance: 2.05, angle: 0, fov: 42, camZOff: 0.20 },
};

const applyTattooShopZoneCamera = (entity, zoneId) => {
	const preset = TATTOO_ZONE_CAMERA[Number(zoneId)] || TATTOO_ZONE_CAMERA[1];
	const pos = entity.position;
	const boneZ = entity.getBoneCoords(preset.bone, 0, 0, 0).z;
	const lookAt = new mp.Vector3(pos.x, pos.y, boneZ);
	const angleRad = (entity.getRotation(2).z + 90 + (preset.angle || 0)) * Math.PI / 180;
	const camPos = new mp.Vector3(
		pos.x + preset.distance * Math.cos(angleRad),
		pos.y + preset.distance * Math.sin(angleRad),
		boneZ + (preset.camZOff || 0)
	);
	const camera = global.cameraManager.getCamera('createCharacter');
	try {
		if (camera && camera.handle) camera.stopPointing();
	} catch (e) {}

	useBone = '';
	global.tattooShopCameraLocked = true;
	global.cameraPosition.poistionPoint = lookAt;
	global.cameraInfo.toggled = true;
	global.cameraInfo.activeMovementCamera = false;
	global.cameraInfo.overlayToggled = false;
	global.cameraInfo.heightToggled = false;
	global.cameraInfo.init = false;

	global.cameraManager.setActiveCamera(camera, true);
	camera.setCoord(camPos.x, camPos.y, camPos.z);
	camera.setFov(preset.fov);
	camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
	mp.game.cam.renderScriptCams(true, false, 0, true, false);
};

global.setTattooShopCameraPreset = (zoneId, entity = null) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		applyTattooShopZoneCamera(entity, zoneId);
		const mode = TATTOO_ZONE_TO_CAMERA_MODE[Number(zoneId)];
		return mode != null ? mode : 0;
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setTattooShopCameraPreset", e.toString());
		return 0;
	}
};

const SHOP_FIXED_CAMERA = {
	distance: 1.4,
	lookOffsetZ: 0.35,
	fov: 42,
};

const applyFacingShopCamera = (entity, lookAt, distance, fov = 40) => {
	const camera = global.cameraManager.getCamera('createCharacter');
	const headingRad = entity.getHeading() * Math.PI / 180;
	const fx = -Math.sin(headingRad);
	const fy = Math.cos(headingRad);
	const camPos = new mp.Vector3(
		lookAt.x + fx * distance,
		lookAt.y + fy * distance,
		lookAt.z
	);

	global.cameraPosition.poistionPoint = lookAt;
	global.cameraInfo.toggled = true;
	global.cameraInfo.activeMovementCamera = false;
	global.cameraInfo.overlayToggled = false;

	global.cameraManager.setActiveCamera(camera, true);
	camera.setCoord(camPos.x, camPos.y, camPos.z);
	camera.setFov(Math.min(70, Math.max(30, fov || 40)));
	camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
	mp.game.cam.renderScriptCams(true, false, 0, true, false);
};

global.setFixedShopCamera = (entity = null) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		const pos = entity.position;
		const lookAt = new mp.Vector3(pos.x, pos.y, pos.z + SHOP_FIXED_CAMERA.lookOffsetZ);
		applyFacingShopCamera(entity, lookAt, SHOP_FIXED_CAMERA.distance, SHOP_FIXED_CAMERA.fov);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setFixedShopCamera", e.toString());
	}
};

/** bodyPart → bone look-at + distance (view axis locked to shop heading, not ped spin).
 *  Bones: Head 12844, Neck 39317, Spine3 24818, Pelvis 11816, L_Foot 14201, L_UpperArm 45509, L/R Hand 18905/57005
 */
const CLOTHES_SHOP_BONE_PRESETS = {
	0: { bone: 12844, ox: 0, oy: 0.02, oz: 0.02, dist: 1.15, fov: 42, angle: 0 },      // hats
	1: { bone: 12844, ox: 0, oy: 0.02, oz: 0, dist: 1.20, fov: 42, angle: 0 },         // masks
	'-1': { bone: 12844, ox: 0, oy: 0.04, oz: 0.01, dist: 1.10, fov: 40, angle: 0 },    // glasses
	'-2': { bone: 12844, ox: 0.06, oy: 0, oz: 0, dist: 1.10, fov: 40, angle: 0 },       // ears
	11: { bone: 24818, ox: 0, oy: 0.06, oz: 0, dist: 2.10, fov: 48, angle: 0 },         // tops
	8: { bone: 24818, ox: 0, oy: 0.08, oz: 0, dist: 1.90, fov: 46, angle: 0 },          // undershirts
	7: { bone: 39317, ox: 0, oy: 0.04, oz: 0, dist: 1.20, fov: 40, angle: 0 },          // accessories (neck)
	5: { bone: 24818, ox: 0, oy: -0.12, oz: 0, dist: 2.20, fov: 48, angle: 0 },         // bags
	4: { bone: 11816, ox: 0.55, oy: 0.05, oz: 0, dist: 2.20, fov: 48, angle: 0 },       // legs
	6: { bone: 14201, ox: 0, oy: 0.02, oz: 0, dist: 1.60, fov: 44, angle: 90 },           // shoes
	3: { bone: 18905, ox: 0, oy: 0.02, oz: 0, dist: 1.30, fov: 42, angle: 0 },          // gloves / hand
	'-6': { bone: 18905, ox: 0, oy: 0.02, oz: 0, dist: 1.10, fov: 40, angle: 50 },      // watches
	'-7': { bone: 57005, ox: 0, oy: 0.02, oz: 0, dist: 1.10, fov: 40, angle: -50 },     // bracelets
	9: { bone: 24818, ox: 0, oy: 0.06, oz: 0, dist: 2.10, fov: 48, angle: 0 },          // body armor
};

let clothesShopLookAt = null;
let clothesShopViewHeading = null;
let clothesShopBodyPart = 11;
let clothesCamInterpId = null;

const getClothesShopBonePreset = (bodyPart) => {
	const key = String(Number(bodyPart));
	const base = CLOTHES_SHOP_BONE_PRESETS[key] || CLOTHES_SHOP_BONE_PRESETS['11'];
	// Faction locker: pull camera back so full outfit is visible
	if (global.__factionClothesCamOrbit) {
		return Object.assign({}, base, {
			dist: Math.max(base.dist * 1.55, 2.6),
			fov: Math.min((base.fov || 48) + 8, 60),
		});
	}
	return base;
};

const clothesCamLerp = (a, b, t) => new mp.Vector3(
	a.x + (b.x - a.x) * t,
	a.y + (b.y - a.y) * t,
	a.z + (b.z - a.z) * t
);

const getClothesShopBoneLookAt = (entity, bodyPart) => {
	const preset = getClothesShopBonePreset(bodyPart);
	return entity.getBoneCoords(preset.bone, preset.ox, preset.oy, preset.oz);
};

const getClothesShopCamPos = (lookAt, bodyPart) => {
	const preset = getClothesShopBonePreset(bodyPart);
	const heading = clothesShopViewHeading != null ? clothesShopViewHeading : 0;
	const angleRad = (heading + (preset.angle || 0)) * Math.PI / 180;
	const fx = -Math.sin(angleRad);
	const fy = Math.cos(angleRad);
	return new mp.Vector3(
		lookAt.x + fx * preset.dist,
		lookAt.y + fy * preset.dist,
		lookAt.z
	);
};

/** Bone look-at on a fixed shop view axis; category switch lerps cam pos + look. */
const applyClothesShopBoneCamera = (entity, bodyPart) => {
	bodyPart = Number(bodyPart);
	if (!Number.isFinite(bodyPart)) bodyPart = 11;

	const preset = getClothesShopBonePreset(bodyPart);
	if (clothesShopViewHeading == null) {
		clothesShopViewHeading = entity.getHeading();
	}

	let lookAt;
	try {
		lookAt = getClothesShopBoneLookAt(entity, bodyPart);
	} catch (e) {
		const p = entity.position;
		lookAt = new mp.Vector3(p.x, p.y, p.z + 0.7);
	}
	if (!lookAt || (lookAt.x === 0 && lookAt.y === 0 && lookAt.z === 0)) {
		const p = entity.position;
		lookAt = new mp.Vector3(p.x, p.y, p.z + 0.7);
	}

	const camPos = getClothesShopCamPos(lookAt, bodyPart);
	const camera = global.cameraManager.getCamera('createCharacter');
	if (!camera) return;

	let fromPos = null;
	let fromLook = null;
	try {
		if (clothesShopLookAt) {
			fromLook = new mp.Vector3(clothesShopLookAt.x, clothesShopLookAt.y, clothesShopLookAt.z);
			fromPos = camera.getCoord();
		}
	} catch (e) {}
	const speed = 0;

	if (clothesCamInterpId) {
		clearInterval(clothesCamInterpId);
		clothesCamInterpId = null;
	}

	clothesShopBodyPart = bodyPart;
	clothesShopLookAt = lookAt;
	useBone = String(bodyPart);
	global.cameraPosition.poistionPoint = lookAt;
	// Faction locker needs orbit; clothes shop keeps lock. Toggle via flag.
	global.clothesShopCameraLocked = !global.__factionClothesCamOrbit;
	global.tattooShopCameraLocked = false;
	global.cameraInfo.toggled = true;
	global.cameraInfo.activeMovementCamera = !!global.__factionClothesCamOrbit;
	global.cameraInfo.overlayToggled = !!global.__factionClothesCamOrbit;
	global.cameraInfo.heightToggled = false;

	global.cameraManager.setActiveCamera(camera, true);
	try { camera.stopPointing(); } catch (e) {}
	camera.setFov(preset.fov);
	mp.game.cam.renderScriptCams(true, false, 0, true, false);

	const applyFrame = (pos, look) => {
		camera.setCoord(pos.x, pos.y, pos.z);
		camera.pointAtCoord(look.x, look.y, look.z);
	};

	if (speed <= 0) {
		applyFrame(camPos, lookAt);
		return;
	}

	const start = Date.now();
	clothesCamInterpId = setInterval(() => {
		let t = (Date.now() - start) / speed;
		if (t >= 1) {
			t = 1;
			clearInterval(clothesCamInterpId);
			clothesCamInterpId = null;
		}
		applyFrame(clothesCamLerp(fromPos, camPos, t), clothesCamLerp(fromLook, lookAt, t));
	}, 16);
};

/** Keep cam world-fixed while ped spins — only re-point at the active bone. */
global.nudgeClothesShopCameraLookAt = (entity = null, bodyPart = null) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		if (bodyPart == null || !Number.isFinite(Number(bodyPart))) bodyPart = clothesShopBodyPart;
		const lookAt = getClothesShopBoneLookAt(entity, bodyPart);
		clothesShopLookAt = lookAt;
		global.cameraPosition.poistionPoint = lookAt;
		const camera = global.cameraManager.getCamera('createCharacter', true);
		if (camera) camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
	} catch (e) {}
};

global.resetClothesShopCameraBone = () => {
	useBone = '';
	clothesShopLookAt = null;
	clothesShopViewHeading = null;
	clothesShopBodyPart = 11;
	if (clothesCamInterpId) {
		clearInterval(clothesCamInterpId);
		clothesCamInterpId = null;
	}
	global.clothesShopCameraLocked = false;
};

global.setClothesShopCameraPreset = (entity = null, bodyPart = 11, usePositionCamera = true) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		global.cameraInfo.overlayToggled = false;
		if (usePositionCamera !== false) {
			applyClothesShopBoneCamera(entity, Number(bodyPart));
			return;
		}
		global.resetClothesShopCameraBone();
		global.setFixedShopCamera(entity);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setClothesShopCameraPreset", e.toString());
	}
};


/** Камера смены/создания внешности: лицо — кость головы, полный рост — торс. */
global.setCharCreatorCamera = (entity = null, fullBody = false) => {
	try {
		if (!entity || !entity.handle) entity = global.localplayer;
		useBone = '';
		global.cameraInfo.overlayToggled = false;
		global.cameraInfo.activeMovementCamera = false;
		global.cameraInfo.toggled = true;

		if (fullBody) {
			global.setCameraToPlayer(1.8, new mp.Vector3(0, 0, 0.2), new mp.Vector3(0, 0, 0), 0, 0, 40);
			return;
		}

		const { headBase, lookAt, camPos } = getHeadFaceCameraCoords(entity, 0.72, 0.04, 0.06);
		const camera = global.cameraManager.getCamera('createCharacter', true);
		if (!camera) return;
		global.cameraPosition.poistionPoint = headBase;
		global.cameraManager.setActiveCamera(camera, true);
		camera.setCoord(camPos.x, camPos.y, camPos.z);
		camera.setFov(38);
		camera.pointAtCoord(lookAt.x, lookAt.y, lookAt.z);
		mp.game.cam.renderScriptCams(true, false, 0, true, false);
	} catch (e) {
		mp.events.callRemote("client_trycatch", "camera/other", "global.setCharCreatorCamera", e.toString());
	}
};

const calculateCameraParamsAndStartInterp = (entity, boneId, boneOffset, azimutMin, azimutMax, speed) => {
	try 
	{
		const camera = global.cameraManager.getCamera ('createCharacter');

		let coords = entity.getBoneCoords(boneId, boneOffset.x, boneOffset.y, boneOffset.z);

		const oldPoistionPoint = cameraPosition.poistionPoint;
		
		cameraPosition.poistionPoint = coords;

		coords = new mp.Vector3(
			coords.x,
			coords.y,
			coords.z + cameraInfo.lookZ
		);

		cameraInfo.azimutMin = azimutMin + fixRotation;

		cameraInfo.azimutMax = azimutMax + fixRotation;

		cameraInfo.azimuthAngleDeg = clamp(cameraInfo.azimuthAngleDeg, cameraInfo.azimutMin, cameraInfo.azimutMax);

		const polarAngleRad = cameraInfo.polarAngleDeg * Math.PI / 180.0;

		const azimuthAngleRad = cameraInfo.azimuthAngleDeg * Math.PI / 180.0;

		const nextCamLocation = new mp.Vector3(
			coords.x + cameraInfo.radius * (Math.sin(azimuthAngleRad) * Math.cos(polarAngleRad)),
			coords.y - cameraInfo.radius * (Math.sin(azimuthAngleRad) * Math.sin(polarAngleRad)),
			coords.z - cameraInfo.radius * Math.cos(azimuthAngleRad)

		);
		
		global.cameraManager.setActiveCameraWithInterp(camera, nextCamLocation, camera.getRot(2), speed, 0, 0);

		startInterpCameraPointing(oldPoistionPoint, coords, speed);

		mp.game.cam.renderScriptCams(true, false, Math.min(speed, 300), true, false);
		global.cameraInfo.toggled = true;
		cameraInfo.activeMovementCamera = false;
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "camera/other", "calculateCameraParamsAndStartInterp", e.toString());
	}
}


global.clamp = (value, min, max) => {
    return Math.max( min, Math.min( max, value ) );
}

global.roundNumber = (number, exponent = 2) => {
    const pow = Math.pow(10, exponent);
    return Math.round(number * pow) / pow;
}

global.midVector = (pos1, pos2) => new mp.Vector3((pos1.x + pos2.x) / 2, (pos1.y + pos2.y) / 2, (pos1.z + pos2.z) / 2);

global.cameraManager.on('stopInterp', (camera) => {
	try 
	{
		if (barbershopCameraLocked || global.tattooShopCameraLocked || global.clothesShopCameraLocked) return;
		if (camera === global.cameraManager.getCamera('createCharacter', true)) {
			cameraInfo.activeMovementCamera = true;
		}
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "camera/other", "global.cameraManager.on", e.toString());
	}
});


gm.events.add('client.camera.toggled', (toggled) => {
    global.cameraInfo.toggled = toggled;
});

gm.events.add("render", () => {
	if (!global.cameraManager.activeCamera()) return;
	else if (!global.cameraInfo.toggled) return;

	if (barbershopHeadFollow) {
		try {
			updateBarbershopHeadCamera(global.localplayer);
		} catch (e) {}
		return;
	}

	if (barbershopCameraLocked || global.tattooShopCameraLocked || global.clothesShopCameraLocked) return;

	if (cameraInfo.activeMovementCamera) {
		if (cameraInfo.overlayToggled && !global.__factionClothesCamOrbit) {
			mp.game.controls.enableControlAction(0, 241, true);

			if (mp.game.controls.isControlPressed(0, 241)) {
				cameraInfo.radius = cameraInfo.radius + 0.2;
				cameraInfo.radius = clamp(cameraInfo.radius, global.cameraInfo.radiusMin, global.cameraInfo.radiusMax);
			}

			mp.game.controls.enableControlAction(0, 242, true);

			if (mp.game.controls.isControlPressed(0, 242)) {
				cameraInfo.radius = cameraInfo.radius - 0.2;
				cameraInfo.radius = clamp(cameraInfo.radius, global.cameraInfo.radiusMin, global.cameraInfo.radiusMax);
			}
		}

		const coords = new mp.Vector3(
			cameraPosition.poistionPoint.x,
			cameraPosition.poistionPoint.y,
			cameraPosition.poistionPoint.z + cameraInfo.lookZ
		);

		mp.game.controls.enableControlAction(0, 238, true);
		if (cameraInfo.heightToggled && mp.game.controls.isControlPressed(0, 238)) {
			const yMagnitude = mp.game.controls.getDisabledControlNormal(0, 2);

			cameraInfo.lookZ = clamp(cameraInfo.lookZ + yMagnitude * 0.7, -0.35, 0.6);
		}

		mp.game.controls.enableControlAction(0, 237, true);
		if (mp.game.controls.isControlPressed(0, 237) || cameraInfo.init) {
			cameraInfo.init = false;
			const xMagnitude = mp.game.controls.getDisabledControlNormal(0, 1);

			const yMagnitude = mp.game.controls.getDisabledControlNormal(0, 2);

			cameraInfo.polarAngleDeg = cameraInfo.polarAngleDeg + xMagnitude * 10;

			if (cameraInfo.polarAngleDeg >= 360) {
				cameraInfo.polarAngleDeg = 0;
			}

			cameraInfo.azimuthAngleDeg = cameraInfo.azimuthAngleDeg + yMagnitude * 10;

			if (cameraInfo.azimuthAngleDeg >= cameraInfo.azimutMax) {
				cameraInfo.azimuthAngleDeg = cameraInfo.azimutMax;
			}

			if (cameraInfo.azimuthAngleDeg <= cameraInfo.azimutMin) {
				cameraInfo.azimuthAngleDeg = cameraInfo.azimutMin;
			}
		}

		const polarAngleRad = cameraInfo.polarAngleDeg * Math.PI / 180.0;
		const azimuthAngleRad = cameraInfo.azimuthAngleDeg * Math.PI / 180.0;

		const nextCamLocation = new mp.Vector3(
			coords.x + cameraInfo.radius * (Math.sin(azimuthAngleRad) * Math.cos(polarAngleRad)),
			coords.y - cameraInfo.radius * (Math.sin(azimuthAngleRad) * Math.sin(polarAngleRad)),
			coords.z - cameraInfo.radius * Math.cos(azimuthAngleRad)
		);
		const camera = global.cameraManager.activeCamera ();
		if (!camera) return;
		camera.setCoord(nextCamLocation.x, nextCamLocation.y, nextCamLocation.z);
		camera.pointAtCoord(coords.x, coords.y, coords.z);
	}
});


require('./bezier-easing.js');
const startInterpCameraPointing = (from, to, duration) => {

	try
	{
		const camera = global.cameraManager.getCamera ('createCharacter');
		if (!camera || !to) return;
		if (!duration || duration <= 0 || !from) {
			camera.pointAtCoord(to.x, to.y, to.z);
			return;
		}

		const _info = {
			percentage: 0
		};
		
		const startTime = Date.now();

		const bezier = global.BezierEasing(0.42, 0.13, 0.06, 0.89);
		
		let intervalId = null
		const eventHandler = () => {

			_info.percentage = (Date.now() - startTime) / duration;

			if (_info.percentage > 1) {
				clearInterval(intervalId)
				_info.percentage = 1;
			}
			
			const coords = lerpVector3(from, to, bezier(_info.percentage));
			
			camera.pointAtCoord(coords.x, coords.y, coords.z);
		};

		intervalId = setInterval(eventHandler, 0);
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "camera/other", "startInterpCameraPointing", e.toString());
	}
};

function lerpVector3 (v1, v2, alpha) {
    return new mp.Vector3(
        v1.x + ( v2.x - v1.x ) * alpha,
        v1.y + ( v2.y - v1.y ) * alpha,
        v1.z + ( v2.z - v1.z ) * alpha
    )
}

global.FadeScreen = (state, duration) => {
    mp.gui.emmit(`window.FadeScreen(${state}, ${duration})`);
}

global.updateBoneToPos = (isBone) => {
	switch (isBone) {
		case 'tops':
		case 'undershirts':
			global.updateCameraToBone ("top");
			break;
		case 'torso':
			global.updateCameraToBone ("top");
			break;
		case 'chesthair':
			if (typeof global.setShopCameraToPlayer === 'function') {
				const lp = global.localplayer;
				global.setShopCameraToPlayer(2.5, 11816, new mp.Vector3(-0.13, 0.13, 0.1), 0.1, lp, 42);
				if (typeof global.lockBarbershopStaticCamera === 'function')
					global.lockBarbershopStaticCamera();
				break;
			}
			global.updateCameraToBone ("top");
			break;
		case 'shoes':
			global.updateCameraToBone ("shoes");
			break;
		case 'legs':
		case 'leftleg':
			global.updateCameraToBone ("leftleg");
			break;
		case 'rightleg':
			global.updateCameraToBone ("rightleg");
			break;
		case 'hair':
		case 'beard':
		case 'eyebrows':
		case 'lenses':
		case 'lipstick':
		case 'blush':
		case 'makeup':
		case 'head':
		case 'glasses':
		case 'ears':
		case 'masks':
			global.updateCameraToBone ("hat");
			break;
		case 'watches':
		case 'leftarm':
			global.updateCameraToBone ("leftarm");
			break;
		case 'bracelets':
		case 'rightarm':
			global.updateCameraToBone ("rightarm");
			break;
	}
}
