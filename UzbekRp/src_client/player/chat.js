function setChatActive(toggled) {
    global.chatActive = !!toggled;
    global.isChatOpen = !!toggled;
}

function resetChatActive() {
    setChatActive(false);
    try {
        mp.gui.emmit('window.lifeHudChatRebind && window.lifeHudChatRebind()');
    } catch (e) {}
}

global.binderFunctions.o_chat = () => {
    if (global.loggedin !== true || global.chatActive !== false || !global.showhud) return;
    if (!global.isDeathPopup && global.menuCheck()) return;

    mp.gui.cursor.show(true, true);
    mp.gui.emmit(`(function(){try{if(typeof window.lifeHudChatRebind==='function')window.lifeHudChatRebind();if(window.chat&&window.chat.toggleInput){window.chat.toggleInput(true);return;}if(typeof enableChatInput==='function'){enableChatInput(true,typeof CHAT_MODE!=='undefined'?CHAT_MODE.SAY:0);}if(typeof mp!=='undefined'&&mp.invoke)mp.invoke('focus',true);}catch(e){}})()`);
    setChatActive(true);
    global.menuOpen();
};

global.binderFunctions.c_chat = () => {
    if(global.loggedin === true/* && global.menuCheck ()*/ && global.chatActive === true)
    {
        mp.gui.emmit(`window.chat.toggleInput(false, false, false, false)`);
        setChatActive(false);
        if (global.isDeathPopup) {
            global.menuOpened = false;
            global.isPopup = true;
            mp.gui.cursor.visible = true;
            mp.gui.cursor.show(true, true);
            mp.gui.emmit('window.router.ensureDeathPopup && window.router.ensureDeathPopup()');
        } else {
            global.menuClose();
        }
    }
};

gm.events.add('client:OnChatInputChanged', (toggled) => {
    setChatActive(toggled);
    if(toggled) {
        global.menuOpen();
    } else if (global.isDeathPopup) {
        global.menuOpened = false;
        global.isPopup = true;
        mp.gui.cursor.visible = true;
        mp.gui.cursor.show(true, true);
        mp.gui.emmit('window.router.ensureDeathPopup && window.router.ensureDeathPopup()');
    } else {
        global.menuClose();
    }
});

gm.events.add('client:OnSelectCharacterv2', resetChatActive);
gm.events.add('client:AuthInit', resetChatActive);
gm.events.add('ready', () => {
    try { mp.gui.emmit('window.lifeHudChatRebind && window.lifeHudChatRebind()'); } catch (e) {}
});

/*gm.events.add('client:toggleInput', (toggled) => {
    mp.events.callRemote("toggleInput", toggled);
});*/


gm.events.add('loadChatConfig', (params) => {
    UpdateSettingsData (params);
});

gm.events.add('chatconfig', function (params) {
    UpdateSettingsData (params);
	mp.events.callRemote("chatConfigSave", params);
});

gm.events.add('updateRadioVolume', function (volume = 15) {
    mp.gui.emmit(`window.events.callEvent("cef.walkietalkie.updatePhoneRadioVolume", ${volume})`);
});

let isMap = true;
global.isTagsHead = true;
global.FirstLVLMute = false;
global.HudCompass = true;
global.MaxVoiceVolume = 100;
global.MaxVolumeRadio = 70;
global.MaxVolumeBoombox = 70;
global.DistancePlayer = 100;
global.DistanceVehicle = 100;

const UpdateSettingsData = (params) => {
    try
    {
        mp.gui.emmit(`window.chat.updateConfig('${params}')`)
        mp.gui.emmit(`window.settingsStore.init ('${params}')`);
        params = JSON.parse (params);
        if (params.HudToggled !== undefined) {
            mp.gui.emmit(`window.hudStore.isHudVisible (${params.HudToggled})`);
            global.showhud = params.HudToggled;
        }
        
        if (params.HudStats !== undefined)
            mp.gui.emmit(`window.hudStore.isPlayer (${params.HudStats})`);
    
        if (params.TagsHead !== undefined)
            global.isTagsHead = params.TagsHead;
    
        if (params.HudSpeed !== undefined)
            mp.gui.emmit(`window.vehicleState.isToggledVehicleHud (${params.HudSpeed})`);
    
        if (params.HudOnline !== undefined)
            mp.gui.emmit(`window.hudStore.isWaterMark (${params.HudOnline})`);
    
        if (params.HudLocation !== undefined)
            mp.gui.emmit(`window.hudStore.isWorld (${params.HudLocation})`);
    
        if (params.HudKey !== undefined) {
            mp.gui.emmit(`window.hudStore.isHelp (${params.HudKey})`);
            global.showHint = params.HudKey;
        }
    
        if (params.HudMap !== undefined && isMap !== params.HudMap) {
            isMap = params.HudMap;
            global.bigMapStatus = !isMap ? 3 : 0;
        }
       if (params.HudCompass !== undefined) {// Compass
            mp.gui.emmit(`window.hudStore.isCompass (${params.HudCompass})`);
           }

        if (params.EnableCenterInventory !== undefined) {
            global.enableCenterInventory = params.EnableCenterInventory === true;
            mp.gui.emmit(`window.inventoryState.setCenter (${global.enableCenterInventory})`);
            mp.gui.emmit(`window.applyInventoryLayoutMode && window.applyInventoryLayoutMode(${global.enableCenterInventory})`);
            if (typeof global.syncPlayerMenuSettingFromChat === 'function') {
                global.syncPlayerMenuSettingFromChat('enableCenterInventory', global.enableCenterInventory);
            }
        }

        if (params.MenuChatHeight !== undefined || params.MenuChatFontSize !== undefined || params.MenuChatLineHeight !== undefined || params.MenuChatWidth !== undefined) {
            if (typeof global.applyMenuStorageFromPayload === 'function') {
                global.applyMenuStorageFromPayload(JSON.stringify({
                    chat: {
                        width: params.MenuChatWidth,
                        height: params.MenuChatHeight,
                        lineHeight: params.MenuChatLineHeight,
                        fontSize: params.MenuChatFontSize,
                        shadow: params.ChatShadow,
                        timestamp: params.Timestamp,
                        replicas: params.MenuChatReplicas,
                    }
                }));
            } else if (typeof global.applyPlayerMenuChatSettings === 'function') {
                global.applyPlayerMenuChatSettings({
                    width: params.MenuChatWidth,
                    height: params.MenuChatHeight,
                    lineHeight: params.MenuChatLineHeight,
                    fontSize: params.MenuChatFontSize,
                    shadow: params.ChatShadow,
                    timestamp: params.Timestamp,
                    replicas: params.MenuChatReplicas,
                });
            }
        }
    
        if (params.VolumeInterface !== undefined)
            global.VolumeInterface = params.VolumeInterface;

        if (params.VolumeQuest !== undefined)
            global.VolumeQuest = params.VolumeQuest;

        if (params.VolumeAmbient !== undefined)
            global.VolumeAmbient = params.VolumeAmbient;

        if (params.VolumePhoneRadio !== undefined)
            global.VolumePhoneRadio = params.VolumePhoneRadio;
    
        if (params.VolumeVoice !== undefined) {
            global.MaxVoiceVolume = params.VolumeVoice;
        }
    
        if (params.VolumeRadio !== undefined) {
            global.MaxVolumeRadio = params.VolumeRadio;
            mp.events.call('UpdateVoiceRadio');
        }
    
        if (params.VolumeBoombox !== undefined) {
            global.MaxVolumeBoombox = params.VolumeBoombox;
        }
        
        if (params.FirstMute !== undefined)
            global.FirstLVLMute = params.FirstMute;
        
        if (params.DistancePlayer !== undefined && params.DistancePlayer !== global.DistancePlayer) {
            global.DistancePlayer = params.DistancePlayer;
            const getDist = global.getLodDist (global.DistancePlayer);
            mp.players.forEachInStreamRange(player => {
                if (player && player.handle !== 0) {
                    player.setLodDist(getDist);
                }
            });
        }
    
        if (params.DistanceVehicle !== undefined && params.DistanceVehicle !== global.DistanceVehicle) {
            global.DistanceVehicle = params.DistanceVehicle;
            const getDist = global.getLodDist (global.DistanceVehicle);
            mp.vehicles.forEachInStreamRange(vehicle => {
                if (vehicle && vehicle.handle !== 0) {
                    vehicle.setLodDist(getDist);
                }
            })
        }
    
        if (params.cPToggled !== undefined)
            global.crosshairParameters.toggled = params.cPToggled;
    
        if (params.cPWidth !== undefined)
            global.crosshairParameters.width = params.cPWidth;
    
        if (params.cPGap !== undefined)
            global.crosshairParameters.gap = params.cPGap;
    
        if (params.cPDot !== undefined)
            global.crosshairParameters.dot = params.cPDot;
    
        if (params.cPThickness !== undefined)
            global.crosshairParameters.thickness = params.cPThickness;
    
        if (params.cPColorR !== undefined)
            global.crosshairParameters.color[0] = params.cPColorR;
    
        if (params.cPColorG !== undefined)
            global.crosshairParameters.color[1] = params.cPColorG;
    
        if (params.cPColorB !== undefined)
            global.crosshairParameters.color[2] = params.cPColorB;
    
        if (params.cPOpacity !== undefined)
            global.crosshairParameters.opacity = params.cPOpacity;
    
        if (params.cPCheck !== undefined)
            global.crosshairParameters.checkp = params.cPCheck;
            
        if (params.cEfValue !== undefined)
            mp.game.graphics.bloodVfxMode = params.cEfValue;

        if (params.notifCount !== undefined)
            global.notifyCount = params.notifCount;

        if (params.hitPoint !== undefined) {
            global.hitPoint = params.hitPoint;
        }

        if (params.MenuStorage && typeof global.applyMenuStorageFromPayload === 'function') {
            global.applyMenuStorageFromPayload(params.MenuStorage);
        } else {
            const chatPatch = {};
            const settingsPatch = {};
            if (params.MenuChatWidth !== undefined) chatPatch.width = params.MenuChatWidth;
            if (params.MenuChatHeight !== undefined) chatPatch.height = params.MenuChatHeight;
            if (params.MenuChatLineHeight !== undefined) chatPatch.lineHeight = params.MenuChatLineHeight;
            if (params.MenuChatFontSize !== undefined) chatPatch.fontSize = params.MenuChatFontSize;
            if (params.MenuChatReplicas !== undefined) chatPatch.replicas = params.MenuChatReplicas;
            if (params.MenuRadioEffect !== undefined) chatPatch.radioEffect = params.MenuRadioEffect;
            if (params.MenuNoiseSuppression !== undefined) chatPatch.noiseSuppression = params.MenuNoiseSuppression;
            if (params.ChatShadow !== undefined) chatPatch.shadow = params.ChatShadow;
            if (params.Timestamp !== undefined) chatPatch.timestamp = params.Timestamp;
            if (params.EnableCenterInventory !== undefined) {
                settingsPatch.enableCenterInventory = params.EnableCenterInventory === true;
            }
            if (Object.keys(chatPatch).length || Object.keys(settingsPatch).length) {
                global.applyMenuStorageFromPayload({ chat: chatPatch, settings: settingsPatch });
            }
        }
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/chat", "UpdateSettingsData", e.toString());
    }    
}

global.getLodDist = (dist) => {
    return Math.round (getLerp (65, 400, dist / 100));
}

global.getLerp = (min, max, coef) => {
    return min * (1 - coef) + max * coef;
}