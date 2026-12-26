const CHARACTER_HEAD_BONE = 12844;
let characterEditorCamera = null;
let characterEditorCameraHeading = 0;
let characterEditorCameraFullBody = false;
let characterEditorCameraStarted = false;
// Фиксированная точка камеры: камера стоит на месте, крутится только персонаж
let characterEditorCameraAnchor = null;   // {x, y, headZ, heading}
let characterEditorCameraCached = null;   // {pos, lookAt, fov}

const destroyLooseCamera = (name) => {
    const camera = global[name];
    if (camera && mp.cameras.exists(camera)) {
        try { camera.setActive(false); } catch (e) {}
        try { camera.destroy(); } catch (e) {}
    }
    global[name] = null;
};

const startCharacterEditorCamera = () => {
    if (characterEditorCamera && mp.cameras.exists(characterEditorCamera)) return;
    destroyLooseCamera('authCharSelectCam');
    destroyLooseCamera('authFallbackCam');
    try {
        if (global.cameraManager && typeof global.cameraManager.stopCamera === 'function')
            global.cameraManager.stopCamera(false, 0);
    } catch (e) {}
    characterEditorCamera = mp.cameras.new('default', new mp.Vector3(0, 0, 0), new mp.Vector3(0, 0, 0), 40);
    characterEditorCameraHeading = global.localplayer.getHeading();
    characterEditorCameraStarted = true;
};

const stopCharacterEditorCamera = () => {
    characterEditorCameraStarted = false;
    characterEditorCameraAnchor = null;
    characterEditorCameraCached = null;
    if (characterEditorCamera && mp.cameras.exists(characterEditorCamera)) {
        try { characterEditorCamera.setActive(false); } catch (e) {}
        try { characterEditorCamera.destroy(); } catch (e) {}
    }
    characterEditorCamera = null;
    if (!global.inCharCreator && !global.inCharacterCustomization)
        mp.game.cam.renderScriptCams(false, false, 0, false, false);
};

// Якорь фиксируется один раз в точке стояния персонажа.
// При повороте на месте якорь не двигается — камера статична, дёрганий нет.
const captureCameraAnchor = (player) => {
    const pos = player.position;
    const head = player.getBoneCoords(CHARACTER_HEAD_BONE, 0, 0, 0);
    const headZ = (head && (head.x || head.y || head.z)) ? head.z : pos.z + 0.85;
    characterEditorCameraAnchor = { x: pos.x, y: pos.y, headZ, heading: player.getHeading() };
    characterEditorCameraCached = null;
};

const updateCharacterEditorCamera = () => {
    const player = global.localplayer;
    if (!player || !player.handle) return;
    startCharacterEditorCamera();
    if (!characterEditorCamera || !mp.cameras.exists(characterEditorCamera)) return;

    const pos = player.position;
    if (!pos || (!pos.x && !pos.y && !pos.z)) return;

    // Переякоряемся только если педа телепортировало (сетап сцены), не при повороте
    if (!characterEditorCameraAnchor)
        captureCameraAnchor(player);
    else {
        const dx = pos.x - characterEditorCameraAnchor.x;
        const dy = pos.y - characterEditorCameraAnchor.y;
        const dz = pos.z - characterEditorCameraAnchor.headZ + 0.85;
        if (dx * dx + dy * dy + dz * dz > 1.0)
            captureCameraAnchor(player);
    }
    if (!characterEditorCameraAnchor) return;

    if (typeof global.charCreatorCameraFullBody === 'boolean' &&
        characterEditorCameraFullBody !== global.charCreatorCameraFullBody) {
        characterEditorCameraFullBody = global.charCreatorCameraFullBody;
        characterEditorCameraCached = null;
    }
    const fullBody = characterEditorCameraFullBody;

    // Позицию камеры считаем один раз на якорь/режим — статичный кадр
    if (!characterEditorCameraCached) {
        const anchor = characterEditorCameraAnchor;
        const distance = fullBody ? 2.2 : 1.15;
        const heading = anchor.heading * Math.PI / 180;
        const lookAt = new mp.Vector3(anchor.x, anchor.y, anchor.headZ + (fullBody ? -0.55 : -0.12));
        const desiredPosition = new mp.Vector3(
            anchor.x - Math.sin(heading) * distance,
            anchor.y + Math.cos(heading) * distance,
            anchor.headZ + (fullBody ? -0.35 : 0.02)
        );
        let cameraPosition = desiredPosition;

        try {
            const obstacle = mp.raycasting.testPointToPoint(lookAt, desiredPosition, player.handle, 17);
            if (obstacle && obstacle.position) {
                const dx = desiredPosition.x - lookAt.x;
                const dy = desiredPosition.y - lookAt.y;
                const dz = desiredPosition.z - lookAt.z;
                const desiredLength = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
                const hitDx = obstacle.position.x - lookAt.x;
                const hitDy = obstacle.position.y - lookAt.y;
                const hitDz = obstacle.position.z - lookAt.z;
                const safeLength = Math.max(0.55, Math.sqrt(hitDx * hitDx + hitDy * hitDy + hitDz * hitDz) - 0.15);
                const scale = Math.min(1, safeLength / desiredLength);
                cameraPosition = new mp.Vector3(
                    lookAt.x + dx * scale,
                    lookAt.y + dy * scale,
                    lookAt.z + dz * scale
                );
            }
        } catch (e) {}

        characterEditorCameraCached = { pos: cameraPosition, lookAt, fov: fullBody ? 48 : 38 };
    }

    const c = characterEditorCameraCached;
    characterEditorCamera.setCoord(c.pos.x, c.pos.y, c.pos.z);
    characterEditorCamera.setFov(c.fov);
    characterEditorCamera.pointAtCoord(c.lookAt.x, c.lookAt.y, c.lookAt.z);
    characterEditorCamera.setActive(true);
    mp.game.cam.renderScriptCams(true, false, 0, true, false);
    mp.game.ui.displayHud(false);
    mp.game.ui.displayRadar(false);
    try { mp.game.invoke('0x719FF505F097FD20'); } catch (e) {}
};

global.rpc.on('__client_character_forceCamera', (fullBody) => {
    if (!global.inCharCreator && !global.inCharacterCustomization) return;
    characterEditorCameraFullBody = !!fullBody;
    global.charCreatorCameraFullBody = characterEditorCameraFullBody;
});

// Sole creator camera while inCharCreator — no 500ms expiry that kills script cams.
// Авто-вращение персонажа отключено: камера статично смотрит в лицо.
mp.events.add('render', () => {
    if (global.inCharCreator || global.inCharacterCustomization) {
        if (global.inCharCreator) {
            const ped = global.localplayer;
            if (ped && ped.handle)
                ped.freezePosition(true);
        }
        updateCharacterEditorCamera();
    } else if (characterEditorCameraStarted || characterEditorCamera)
        stopCharacterEditorCamera();
});

mp.events.add('client.charcreate.close', () => {
    stopCharacterEditorCamera();
});
