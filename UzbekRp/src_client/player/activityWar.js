const localPlayer = mp.players.local;

const activityWar = {
    isCaptured: false,
    blips: [],

    TIME_TO_WAR: 240,

    init() {
        mp.events.add({
            "playerWeaponShot": activityWar.onShoot, 
            "client.activityWar.open": activityWar.openUi,
            "client.activityWar.close": activityWar.closeUi,
            "client.activityWar.start": activityWar.startActivity,
            "client.activityWar.setCaptured": activityWar.setCaptured,
            "playerQuit": activityWar.onQuit,
            "render": activityWar.render,
            "client.activityWar.stop": activityWar.stopActivity
        });

        global.binderFunctions.activityWar = () => activityWar.keyBind();
        // mp.keys.bind(global.Keys.VK_P, false, () => activityWar.keyBind());
        setInterval(() => activityWar.interval(), 1000);
    },

    keyBind() {
        if (global.menuCheck() || global.chatActive || mp.players.local.getVariable('InDeath') == true) return;
        mp.events.callRemote("server.activityWar.open");
    },

    onShoot(targetPosition, targetEntity) {
        if (targetEntity != null && targetEntity.type == 'player' && targetEntity.getVariable("IS_PLAYER_AW_CAPTURED") != null) {
            mp.events.callRemote("server.activityWar.shootEvent", targetEntity.remoteId);
        }
    },

    openUi(price, count, data) {
        global.menuOpen();

        mp.gui.emmit(`window.router.setView('ActivityWar');`);
        mp.gui.emmit(`window.setActivityWarData(${count}, ${price}, ${data})`);
    },

    closeUi() {
        global.menuClose();
        mp.gui.emmit(`window.router.setHud();`);
    },

    setCaptured(toggle) {
        activityWar.isCaptured = toggle;
        localPlayer.freezePosition(toggle);
    },

    startActivity(id, x, y, z, radius, time, name, isDeff) {
        let prevBlip = activityWar.getActivityBlip(id);
        if (prevBlip != null) {
            try { mp.game.ui.removeBlip(prevBlip.Blip); } catch (e) {}
            activityWar.blips.splice(activityWar.blips.indexOf(prevBlip), 1);
        }

        const position = new mp.Vector3(Number(x), Number(y), Number(z));
        const r = Math.max(20, Number(radius) || 50);
        // Radius blip on map (sprite 9 = radius, color 1 = red, always on big map)
        const blip = mp.game.ui.addBlipForRadius(position.x, position.y, position.z, r);
        mp.game.invoke("0xDF735600A4696DAF", blip, 9); // SET_BLIP_SPRITE
        mp.game.invoke("0x03D7FB09E75D6B7E", blip, 1); // SET_BLIP_COLOUR
        mp.game.invoke("0x45FF974EEE1C8734", blip, 160); // SET_BLIP_ALPHA
        mp.game.invoke("0xBE8BE4FE60E27B72", blip, false); // SET_BLIP_AS_SHORT_RANGE
        mp.game.invoke("0x9029B2F3DA924928", blip, 8); // SET_BLIP_DISPLAY (both map + minimap)
        activityWar.blips.push({ ID: id, Blip: blip, Time: time });

        mp.gui.emmit(`window.hudStore.addActivityFamily(${id}, '${name}', ${!isDeff});`);
    },

    stopActivity(id) {
        let blip = activityWar.getActivityBlip(id);
        if (blip != null) {
            mp.game.ui.removeBlip(blip.Blip);
        }

        activityWar.blips.splice(activityWar.blips.indexOf(blip), 1);
        mp.gui.emmit(`window.hudStore.deleteActivity(${id})`);
    },

    interval() {
        activityWar.blips.forEach(element => {
            if (element.Time >= 0) {
                var minutes = Math.floor(element.Time / 60);
                var seconds = (element.Time % 60).toFixed();

                element.Time--;
        
                let text = minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
                mp.gui.emmit(`window.hudStore.updateActivityTime(${element.ID}, '${text}');`);
            }
        });
    },
    
    onQuit(player) {
        if (player == localPlayer) {
            activityWar.blips.forEach(element => {
                if (element.Blip != null)
                    mp.game.ui.removeBlip(element.Blip);
            });
        }
    },

    getActivityBlip(id) {
        return activityWar.blips.find(x => x.ID == id);
    },

    render() {
        if (activityWar.isCaptured) {
            localPlayer.freezePosition(true);

            mp.game.controls.disableAllControlActions(2);

            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_LR, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_UD, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_UP_ONLY, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_DOWN_ONLY, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_LEFT_ONLY, true);
            mp.game.controls.enableControlAction(2, global.Inputs.LOOK_RIGHT_ONLY, true);
        }
    }
};

activityWar.init();