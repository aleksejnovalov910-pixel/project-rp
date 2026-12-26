// Smartphone2 — камера с подсказками (дамп GTA5 RP)

const localPlayer = mp.players.local;

function smartphoneExecute(code) {
    if (typeof global.smartphoneBrowserExecute === 'function') {
        global.smartphoneBrowserExecute(code);
        return;
    }
    const browser = global.phoneBrowser || global.smartphoneBrowser;
    if (browser && mp.browsers.exists(browser)) {
        try { browser.execute(code); } catch (e) {}
    }
}

mp.events.add('__client_smartphone_camera', () => {
    try {
        if (typeof global.closePhoneBrowser === 'function') {
            global.closePhoneBrowser();
        }
        if (typeof global.stopLocalPhoneHoldAnim === 'function') {
            global.stopLocalPhoneHoldAnim();
        }
    } catch (e) {}

    let cellCamActive = true;
    let selfieMode = false;
    let switchingMode = false;
    let dofEnabled = false;
    let playerHealth = localPlayer.getHealth();
    let xOffset = 0;
    let yOffset = 1;
    let roll = 0;
    let headY = 0;
    let headRoll = 0;
    let headHeight = 0;
    let wantScreenshot = false;
    let savedShot = false;
    let showHelp = true;
    let frameCounter = 0;

    const timeCycles = ['', 'NG_filmic01', 'NG_filmic02', 'NG_filmic03', 'NG_filmic04', 'NG_filmic05'];
    let timeCycleIndex = 0;

    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

    const help = global.Scaleform ? new global.Scaleform('instructional_buttons') : null;

    const drawHelp = () => {
        if (!help) return;
        help.callFunction('CLEAR_ALL');
        help.callFunction('TOGGLE_MOUSE_BUTTONS', 0);
        help.callFunction('CREATE_CONTAINER');
        help.callFunction('SET_CLEAR_SPACE', 200);
        help.callFunction('SET_DATA_SLOT', 0, 'w_Enter', 'Фото');
        help.callFunction('SET_DATA_SLOT', 1, mp.game.controls.getControlActionName(0, 200, true), 'Выход');
        help.callFunction('SET_DATA_SLOT', 2, mp.game.controls.getControlActionName(3, 172, true), 'Режим');
        help.callFunction('SET_DATA_SLOT', 3, `${mp.game.controls.getControlActionName(0, 87, true)}%${mp.game.controls.getControlActionName(0, 88, true)}`, `Фильтр (${timeCycleIndex + 1})`);
        if (selfieMode) {
            help.callFunction('SET_DATA_SLOT', 4, mp.game.controls.getControlActionName(0, 69, true), 'Ракурс');
            help.callFunction('SET_DATA_SLOT', 5, mp.game.controls.getControlActionName(0, 68, true), 'Профиль');
        } else {
            help.callFunction('SET_DATA_SLOT', 4, `${mp.game.controls.getControlActionName(3, 180, true)}%${mp.game.controls.getControlActionName(3, 181, true)}`, 'Зум');
        }
        help.callFunction('DRAW_INSTRUCTIONAL_BUTTONS', -1);
    };

    const stopCamera = (saved) => {
        cellCamActive = false;
        global.phoneCameraOpen = false;

        smartphoneExecute(`typeof smartphone_cameraApp_end === 'function' && smartphone_cameraApp_end(${!!saved});`);

        try {
            mp.game.mobile.cellCamActivate(false, false);
            localPlayer.setConfigFlag(242, false);
            localPlayer.setConfigFlag(243, false);
            localPlayer.setConfigFlag(244, true);
            mp.game.graphics.clearTimecycleModifier();
        } catch (e) {}

        try {
            mp.events.callRemote('server_smartphone_sync_anim', 0);
        } catch (e) {}

        if (help) {
            try { help.destroy(); } catch (e) {}
        }

        mp.events.remove('render', onRender);
    };

    const onRender = async () => {
        mp.game.controls.disableControlAction(0, 44, true);
        mp.game.controls.disableControlAction(0, 156, true);
        mp.game.controls.disableControlAction(0, 199, true);
        mp.game.controls.disableControlAction(0, 200, true);

        const health = localPlayer.getHealth();
        if (
            health < playerHealth && playerHealth - health > 5 ||
            localPlayer.vehicle ||
            global.isDeath ||
            localPlayer.isFalling() ||
            localPlayer.isJumping() ||
            localPlayer.isSwimming() ||
            global.cuffed ||
            mp.game.controls.isDisabledControlPressed(0, 200)
        ) {
            stopCamera(savedShot);
            return;
        }
        playerHealth = health;

        if (mp.keys.isDown(13)) {
            wantScreenshot = true;
        }

        if (mp.keys.isDown(40) && global.actionAntiFlood && global.actionAntiFlood('__smartphoneScaleVisibleChange', 500)) {
            showHelp = !showHelp;
        }

        if (mp.game.controls.isControlJustPressed(3, 172) && !switchingMode) {
            switchingMode = true;
            selfieMode = !selfieMode;
            mp.game.cam.doScreenFadeOut(500);
            await mp.game.waitAsync(500);
            mp.game.invoke('0x015C49A93E3E086E', selfieMode);
            await mp.game.waitAsync(350);
            drawHelp();
            mp.game.cam.doScreenFadeIn(500);
            await mp.game.waitAsync(550);
            switchingMode = false;
        }

        if (selfieMode) {
            const mouseX = mp.game.controls.getDisabledControlNormal(0, 1) / 20;
            const mouseY = -mp.game.controls.getDisabledControlNormal(0, 2) / 20;
            if (mp.game.controls.isDisabledControlPressed(0, 69)) {
                xOffset = clamp(xOffset + mouseX, 0, 1);
                yOffset = clamp(yOffset + mouseY, 0, 2);
                roll = clamp(roll + mp.game.controls.getDisabledControlNormal(0, 30) / 12, -1, 1);
            } else if (mp.game.controls.isDisabledControlPressed(0, 68)) {
                headY = clamp(headY + mouseX, -1, 1);
                headRoll = clamp(headRoll + mp.game.controls.getDisabledControlNormal(0, 30) / 12, -1, 1);
                headHeight = clamp(headHeight + mouseY, -1, 1);
            }
            mp.game.invoke('0x1B0B4AEED5B9B41C', xOffset);
            mp.game.invoke('0x3117D84EFA60F77B', yOffset);
            mp.game.invoke('0x15E69E2802C24B8D', roll);
            mp.game.invoke('0xD6ADE981781FCA09', headY);
            mp.game.invoke('0xF1E22DC13F5EEBAD', headRoll);
            mp.game.invoke('0x466DA42C89865553', headHeight);
        }

        if (mp.game.controls.isControlJustPressed(0, 87) || mp.game.controls.isControlJustPressed(0, 88)) {
            const dir = mp.game.controls.isControlJustPressed(0, 87) ? 1 : -1;
            timeCycleIndex += dir;
            if (timeCycleIndex >= timeCycles.length) timeCycleIndex = 0;
            if (timeCycleIndex < 0) timeCycleIndex = timeCycles.length - 1;
            if (timeCycles[timeCycleIndex]) {
                mp.game.graphics.setTimecycleModifierStrength(1);
                mp.game.graphics.setTimecycleModifier(timeCycles[timeCycleIndex]);
            } else {
                mp.game.graphics.clearTimecycleModifier();
            }
            drawHelp();
        }

        if (wantScreenshot) {
            wantScreenshot = false;
            const fileName = `${Date.now()}.jpg`;
            mp.gui.takeScreenshot(fileName, 0, 100, 0);
            mp.game.audio.playSoundFrontend(-1, 'Camera_Shoot', 'Phone_SoundSet_Michael', true);
            savedShot = true;
            stopCamera(true);
            return;
        }

        if (showHelp && help) {
            help.render2D();
        }

        frameCounter++;
    };

    global.phoneCameraOpen = true;
    drawHelp();
    mp.game.mobile.cellCamActivate(true, true);
    mp.game.invoke('0x015C49A93E3E086E', selfieMode);
    mp.game.invoke('0xA2CCBE62CD4C91A4', mp.game.invoke('0x375A706A5C2FD084', dofEnabled));
    localPlayer.setConfigFlag(242, true);
    localPlayer.setConfigFlag(243, true);
    localPlayer.setConfigFlag(244, false);

    try {
        mp.events.callRemote('server_smartphone_sync_anim', 1);
    } catch (e) {}

    mp.events.add('render', onRender);
});
