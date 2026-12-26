mp.nametags.enabled = false;
global.binderFunctions.showGamertags = () => {// Включить / Выключить.
    if (!global.loggedin || global.chatActive || global.editing || global.menuCheck()) return;
    global.Name = !global.Name;
};

const eventsData = [
	{name: "ALVL"},
	{name: "AGM"},
	{name: "DMGDisable"},
	{name: "VoiceZone"},
	{name: "leader"},
	{name: "INVISIBLE", updateNameTag: true},
	{name: "HideNick", updateNameTag: true},
	{name: "InDeath"},
	{name: "AFK_STATUS"},
	{name: "vmuted"},
	{name: "isWhisper"},
	{name: "isDeaf"},
	{name: "PlayerAirsoftTeam"},
	{name: "REDNAME", updateNameTag: true},
	{name: "IS_MEDIA", updateNameTag: true},
	{name: "fraction", updateNameTag: true, updateName: true},
	{name: "organization", updateNameTag: true, updateName: true},
	{name: "IS_MASK", updateNameTag: true, updateName: true},
	{name: "NewUser"},
	{name: "SZ"},//SafeZone
	{name: "warType"},
	{name: "Old1"},
	{name: "Old2"},
	{name: "Old3"},
	{name: "UUID"}
];

eventsData.forEach(data => {
	mp.events.addDataHandler(data.name, (entity, value, oldValue) => {
		if (entity && mp.players.exists(entity) && entity.type === 'player') {
			SetSharedData (entity, data.name, value);

			if (data.updateName) 
				SetName (entity);
	
			if (data.updateNameTag && entity.handle !== 0)
				SetNameTag (entity);
		}
	});
});

///
global.SetSharedData = (player, name, value) => {
	if (player && mp.players.exists(player) && player.type === 'player') {
		player [name] = value;
	}
}
//************************************************** */

gm.events.add('newPassport', async (entity, pass) => {
	if (entity && mp.players.exists(entity) && entity.type === 'player') {
		await global.wait (10);

		SetName (entity);

		if (entity.handle !== 0)
			SetNameTag (entity);
	}
});

gm.events.add('setFriendList', async () => {
	try {

		await global.wait (10);

		mp.players.forEach(player => {
			if (player && mp.players.exists(player)) {
				SetName (player);
	
				if (player.handle !== 0)
					SetNameTag (player);
			}
		});
	}
    catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/gametag", "setFriendList", e.toString());
	}
});

gm.events.add('setFriend', async () => {
	try {
		await global.wait (10);

		mp.players.forEach(player => {
			if (player && mp.players.exists(player)) {
				SetName (player);
				
				if (player.handle !== 0)
					SetNameTag (player);
			}
		});
	}
    catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/gametag", "setFriend", e.toString());
	}
});

gm.events.add("pPlayerStreamIn", (entity) => {
	eventsData.forEach(data => {
		SetSharedData (entity, data.name, entity.getVariable(data.name));
	});

	SetName (entity);
	SetNameTag (entity);
});

//************************************************** */

const SetName = (player) => {
	if (!player || !mp.players.exists(player))
		return;
	
	player.currentName = GetCurrentName (player, player.remoteId);
}

global.getName = (player) => {
	if (!player || !mp.players.exists(player))
		return;
	
	if (!player.currentName) 
		player.currentName = GetCurrentName (player, player.remoteId);

	return player.currentName;
}

const nameSettings = {
	scale: 0.4,
	font: 4
}

const SetNameTag = (player) => {
    try {

        if (!player || !mp.players.exists(player))
            return;

        if (player['INVISIBLE'] || player['HideNick']) {
            player.nameTag = false;
        } else {

        player.nameTag = global.getName (player);

            player.nameWidth = ((text, font, scale) => (
                mp.game.ui.setTextEntryForWidth("STRING"),
                mp.game.ui.addTextComponentSubstringPlayerName(text),
                mp.game.ui.setTextFont(font),
                mp.game.ui.setTextScale(scale, scale),
                mp.game.ui.getTextScreenWidth(true)
            ))(player.nameTag, nameSettings.font, nameSettings.scale);

            player.nameHeight = mp.game.ui.getTextScaleHeight(nameSettings.scale, nameSettings.font);

        }
    }
    catch (e)
    {
        mp.events.callRemote("client_trycatch", "player/gametag", "SetNameTag", e.toString());
    }
}

global.loadTextureDict = dict => new Promise(async (resolve, reject) => {
	try {
		if (mp.game.graphics.hasStreamedTextureDictLoaded(dict))
			return resolve(true);
        mp.game.graphics.requestStreamedTextureDict(dict, false)
        let d = 0;
		while (!mp.game.graphics.hasStreamedTextureDictLoaded(dict)) {
            if (d > 5000) return resolve(translateText("Ошибка loadTextureDict. Model: ") + dict);
            //mp.game.streaming.requestModel(mp.game.joaat(requiredModel));
            d++;
            await global.wait (0);
        }
        return resolve(true);
    } 
    catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/gametag", "loadTextureDict", e.toString());
		resolve();
	}
});

const TextureDictLoadedData = [
	"redage_textures_001",
	"mpinventory"
]

global.wait(5000).then(() => {
	TextureDictLoadedData.forEach((textureDict) => {
		if (!mp.game.graphics.hasStreamedTextureDictLoaded(textureDict))
			global.loadTextureDict (textureDict);
	});
});

// Hide nametag beyond 10m. Draw just above the head (not floating high).
const MaxStreeamDist = 10;
const NametagLosDist = 10;
const NametagHpDist = 10;
let nametagScreenResY = 1080;
try {
	const res = mp.game.graphics.getScreenActiveResolution(0, 0);
	if (res && res.y) nametagScreenResY = res.y;
} catch (e) {
	try {
		const res2 = mp.game.graphics.getScreenResolution(0, 0);
		if (res2 && res2.y) nametagScreenResY = res2.y;
	} catch (e2) {}
}

const refreshAllNameTags = () => {
	try {
		mp.players.forEachInStreamRange((player) => {
			if (!player || !mp.players.exists(player) || player === global.localplayer)
				return;

			SetName(player);
			if (player.handle !== 0)
				SetNameTag(player);
		});
	}
	catch (e)
	{
		mp.events.callRemote("client_trycatch", "player/gametag", "refreshAllNameTags", e.toString());
	}
}

gm.events.add('client.gamertag.refreshAll', refreshAllNameTags);

gm.events.add(global.renderName ["1s"], () => {
	try {
		const localPos = global.localplayer.position;

		mp.players.forEachInStreamRange(player => {
			if (player === global.localplayer)
				return;

			const pos = player.position;
			const dist = mp.game.system.vdist(pos.x, pos.y, pos.z, localPos.x, localPos.y, localPos.z);

			if (dist > NametagLosDist) {
				player.hasLosTo = false;
				return;
			}

			if (global.localplayer.hasClearLosTo(player.handle, 17))
				player.hasLosTo = true;
			else 
				player.hasLosTo = false;
		});
	}
    catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/gametag", global.renderName ["1s"], e.toString());
	}
});

const defaultColor = [
	255,
	255,
	255,
	255
]

gm.events.add('render', (nametags) => {
	try {
		if (!global.loggedin) return;

		// Player gamertags
		if (global.isTagsHead) {
			const localPos = global.localplayer.position;
			nametags.forEach(nametag => {
				try {
					let [player, x, y, distance] = nametag;
					if (!player || !player.nameTag) return;
					if (!player.isOnScreen()) return;

					// World meters — nametag API distance is unreliable across builds
					let worldDist = Number(distance) || 99;
					try {
						const p = player.position;
						worldDist = mp.game.system.vdist(p.x, p.y, p.z, localPos.x, localPos.y, localPos.z);
					} catch (e) {}

					if (worldDist > MaxStreeamDist) return;

					// Draw just above head bone (not nametag API Y which floats high)
					let drawX = x;
					let drawY = y;
					try {
						const head = player.getBoneCoords(12844, 0, 0, 0);
						// Slightly above head bone (not floating high)
						const scr = mp.game.graphics.world3dToScreen2d(head.x, head.y, head.z + 0.55);
						if (scr && typeof scr.x === 'number') {
							drawX = scr.x;
							drawY = scr.y;
						}
					} catch (e) {}

					DrawPlayerName(player, drawX, drawY, worldDist);

					if (worldDist <= NametagHpDist)
						DrawHealthAndArmor(player, drawX, drawY + 0.022, 0.035, 0.003);
				}
				catch (e) 
				{
					if(new Date().getTime() - global.trycatchtime["player/gamertag1"] < 5000) return;
					global.trycatchtime["player/gamertag1"] = new Date().getTime();
					mp.events.callRemote("client_trycatch", "player/gamertag", "render 1", e.toString());
				}
			})
		} /*else if(isAdmin) {
			const localPos = global.localplayer.position;
			nametags.forEach(nametag => {
				try {
					let [player, x, y, distance] = nametag;
					const position = player.position;
					const dist = mp.game.system.vdist(position.x, position.y, position.z, localPos.x, localPos.y, localPos.z);
					DrawHealthAndArmor(player, dist);
				}
				catch (e) 
				{
					if(new Date().getTime() - global.trycatchtime["player/gamertag2"] < 5000) return;
					global.trycatchtime["player/gamertag2"] = new Date().getTime();
					mp.events.callRemote("client_trycatch", "player/gamertag", "render 2", e.toString());
				}
			})
		}*/
	}
	catch (e)
	{
		if(new Date().getTime() - global.trycatchtime["player/gamertag"] < 60000) return;
		global.trycatchtime["player/gamertag"] = new Date().getTime();
		mp.events.callRemote("client_trycatch", "player/gamertag", "render", e.toString());
	}
});


const drawSprites = [
	["redage_textures_001", "newUser"],
	["redage_textures_001", "telefon"],
	["redage_textures_001", "racia"],
	["redage_textures_001", "micro_on"],
	["redage_textures_001", "micro_off"],
	["redage_textures_001", "microphone"],
	["redage_textures_001", "quest_perform", -45],
	["redage_textures_001", "quest_take", -45],
	["redage_textures_001", "door_open", -45],
	["redage_textures_001", "door_close", -45],
	["redage_textures_001", "zamok"],
	["redage_textures_001", "death"],
	["redage_textures_001", "afk"],
	["redage_textures_001", "shepot"],
	["redage_textures_001", "mutedinamik"],
	["redage_textures_001", "chat"],
	["redage_textures_001", "friends"],
	["redage_textures_001", "admin"],
	["redage_textures_001", "ticket", -45],
	["redage_textures_001", "attack"],
	["redage_textures_001", "shield"],
	["redage_textures_001", "verify_1"],
	["redage_textures_001", "verify_2"],
	["redage_textures_001", "verify_3"],
]

const defaultSpriteSize = 0.55;
const defaultSpritesSize = {
	"door_open": 1.0,
	"door_close": 1.0,
	"zamok": 0.9,
	"ticket": 1.0,
	"quest_perform": 1.0,
	"quest_take": 1.0,
};


let drawSpritesSize = {};

gm.events.add(global.renderName ["2s"], () => {

	const activeResolution = mp.game.graphics.getScreenActiveResolution(0, 0);

	drawSprites.forEach((drawSprite) => {
		const size = defaultSpritesSize [ drawSprite [1] ] ? defaultSpritesSize [ drawSprite [1] ] : defaultSpriteSize;

		const drawSpritesResolution = mp.game.graphics.getTextureResolution(drawSprite [0], drawSprite [1]);
		drawSpritesSize [ drawSprite [1] ] = { 
			width: (size * drawSpritesResolution.x) / activeResolution.x,
			height: (size * drawSpritesResolution.y) / activeResolution.y,
			heading: drawSprite [2] ? drawSprite [2] : 0
		}
	});
});

const DrawPlayerName = (player, x, y, distance = 0) => {
	try {
		const dist = Number(distance) || 0;
		const distFactor = Math.max(0.1, 1 - dist / MaxStreeamDist);
		const nameScale = 0.35 + 0.1 * distFactor;
		const adminScale = 0.28 + 0.08 * distFactor;
		const drawY = y;

		const textData = {
			font: 4,
			color: defaultColor,
			scale: [nameScale, nameScale],
			outline: true,
		};

		let displayName = player.nameTag;

		if (player['REDNAME']) {
            mp.game.graphics.drawText(
                "Администратор сервера",
                [x, drawY - 0.03 * distFactor],
                {
                  font: 4,
                  color: [255, 0, 0, 255],
                  scale: [adminScale, adminScale],
                  outline: !0,
                }
              )
        }

		mp.game.graphics.drawText(displayName, [
			x,
			drawY
		], textData);

		let voiceIcon = false;
		if (player['AFK_STATUS'])
			voiceIcon = {textureDict: "redage_textures_001", textureName: "afk"};
		else if (player.isTypingInTextChat)
			voiceIcon = {textureDict: "redage_textures_001", textureName: "chat"};
		else if (!player["InDeath"]) {
			if (player.isVoiceActive && player.isListening == 2)
				voiceIcon = {textureDict: "redage_textures_001", textureName: "telefon"};
			else if (player.isVoiceActive && player.isListening == 3)
				voiceIcon = {textureDict: "redage_textures_001", textureName: "racia"};
			else if (player.isVoiceActive) {
				if (global.startedMafiaGame && global.mafiaGameProcess == 1) {
					voiceIcon = false;
				} else {
					let voiceDist = "redage_textures_001";
					let voiceName = "micro_on";
					let color = defaultColor;
			
					if (global.pplMuted[player.name] === true) {
						color = [255, 0, 0, 255];
						voiceName = "mutedinamik";
					} else if(global.pplMutedMe[player.name] === true) {			
						color = [255, 0, 0, 255];
						voiceName = "micro_off";
					} else if (player.voiceDist) {
						voiceName = "microphone";
					}
					voiceIcon = {textureDict: voiceDist, textureName: voiceName, color: color};
				}
			}
		}

		if (voiceIcon) {
			const spriteSize = drawSpritesSize[voiceIcon.textureName];
			if (!spriteSize)
				return;

			global.DrawSprite (
				voiceIcon.textureDict, 
				voiceIcon.textureName, 
				voiceIcon.color ? voiceIcon.color : defaultColor, 
				x + player.nameWidth / 2 + spriteSize.width / 2,
				y + player.nameHeight / 2 + spriteSize.height * 0.25);
		}

	}
    catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/gametag", "DrawPlayerName", e.toString());
	}
}

const GetDrawPlayerIcon = (player) => {
	try {
		let returnIcon = [];

		if (!global.localplayer["NewUser"] && player["NewUser"])
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "newUser", color: [255, 255, 255, 255]});

		if (player["InDeath"]) {
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "death", color: [255, 0, 0, 255]});
		} else if (player['vmuted']) {
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "mutedinamik", color: [255, 0, 0, 255]});
		} else if (player['isWhisper']) {
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "shepot"});
		} else if (player['isDeaf']) {
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "mutedinamik"});
		}

	if (player['Old1']) {
		returnIcon.push ({textureDict: "redage_textures_001", textureName: "verify_1"});
	} else if (player['Old2']) {
		returnIcon.push ({textureDict: "redage_textures_001", textureName: "verify_2"});
	} else if (player['Old3']) {
		returnIcon.push ({textureDict: "redage_textures_001", textureName: "verify_3"});
	}

		if (player["warType"] === 2)
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "attack", color: [255, 0, 0, 255]});
		else if (player["warType"] === 1)
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "shield", color: [0, 204, 102, 255]});

		if (global.localplayer['PlayerAirsoftTeam'] && global.localplayer['PlayerAirsoftTeam'] >= 0 && global.localplayer['PlayerAirsoftTeam'] == player['PlayerAirsoftTeam']) {
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "friends"});
		}
	
		/*if (player.isVoiceActive && player.isListening == 2)
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "telefon"});
		else if (player.isVoiceActive && player.isListening == 3)
			returnIcon.push ({textureDict: "redage_textures_001", textureName: "racia"});
		else if (player.isVoiceActive) {
			let voiceDist = "redage_textures_001";
			let voiceName = "micro_on";
			let color = false;
	
			if (global.pplMuted[player.name] === true) {
				color = [255, 0, 0, 255];
				voiceName = "mutedinamik";
			} else if(global.pplMutedMe[player.name] === true) {			
				color = [255, 0, 0, 255];
				voiceName = "micro_off";
			} else if (player.voiceDist) {
				voiceName = "microphone";
			}
			returnIcon.push ({textureDict: voiceDist, textureName: voiceName, color: color});
		}*/
	
	
		return returnIcon;
	}
	catch (e) 
	{
		if(new Date().getTime() - global.trycatchtime["player/gamertag5"] < 5000) return;
		global.trycatchtime["player/gamertag5"] = new Date().getTime();
		mp.events.callRemote("client_trycatch", "player/gamertag", "GetDrawPlayerIcon", e.toString());
	}
	return [];
}

const DrawPlayerIcon = (player, x, y, color) => {
	try {
		const returnIcon = GetDrawPlayerIcon (player);
		let count = 0
		if (returnIcon && (count = returnIcon.length)) {
			if (count >= 3)
				x -= 0.015;
			else if (count >= 2)
				x -= 0.01;

			returnIcon.forEach((data) => {
				global.DrawSprite (data.textureDict, data.textureName, data.color ? data.color : color, x, y - 0.02);
				x += 0.01;
			});
		}
	}
	catch (e) 
	{
		if(new Date().getTime() - global.trycatchtime["player/gamertag5"] < 5000) return;
		global.trycatchtime["player/gamertag5"] = new Date().getTime();
		mp.events.callRemote("client_trycatch", "player/gamertag", "DrawPlayerIcon", e.toString());
	}
}

global.DrawSprite = (textureDict, textureName, colour, x, y) => {
	const drawData = drawSpritesSize [textureName];
	if (drawData)
		mp.game.graphics.drawSprite(textureDict, textureName, x, y, drawData.width, drawData.height, drawData.heading, colour[0], colour[1], colour[2], colour[3]);
}

const isLocalPlayerAiming = () => {
	try {
		return mp.game.player.isFreeAiming()
			|| mp.keys.isDown(global.Keys.VK_RBUTTON)
			|| mp.game.controls.isControlPressed(0, 25)
			|| mp.game.controls.isControlPressed(2, 25);
	}
	catch (e) {
		return mp.game.player.isFreeAiming();
	}
}

const isAimingAtPlayer = (player) => {
	try {
		if (!player || !mp.players.exists(player) || !player.handle)
			return false;

		const handle = player.handle;

		if (mp.game.player.isFreeAimingAtEntity(handle))
			return true;

		if (mp.game.player.isTargettingEntity(handle))
			return true;

		const aimedEntity = mp.game.player.getEntityIsFreeAimingAt();
		if (aimedEntity && aimedEntity.type === 'player') {
			if (aimedEntity.remoteId === player.remoteId)
				return true;
			if (aimedEntity.handle === handle)
				return true;
		}

		if (!isLocalPlayerAiming())
			return false;

		if (global.entity === player)
			return true;

		return false;
	}
	catch (e) {
		return false;
	}
}

const DrawHealthAndArmor = (player, x, y, width, height) => {
	try {
		if (!isAimingAtPlayer(player))
			return;

		y += 0.028;
		let health = player.getHealth();
		if (health < 0)
			health = 0;

		health = health <= 100 ? health / 100 : (health - 100) / 100;
		if (health > 1)
			health = 1;

		let armour = player.getArmour() / 100;
		if (armour > 1)
			armour = 1;
		if (armour < 0)
			armour = 0;

						const outlinePadW = 0.001;
		const outlinePadH = 0.0015;
		const barColor = [255, 255, 255]; // always white (not HP-tinted)

		mp.game.graphics.drawRect(x, y, width + outlinePadW * 2, height + outlinePadH * 2, 0, 0, 0, 255);
		mp.game.graphics.drawRect(x, y, width, height, 0, 0, 0, 145);
		mp.game.graphics.drawRect(x - width / 2 * (1 - health), y, width * health, height, barColor[0], barColor[1], barColor[2], 220);

		if (armour > 0) {
			y += 0.007;
			mp.game.graphics.drawRect(x, y, width + outlinePadW * 2, height + outlinePadH * 2, 0, 0, 0, 255);
			mp.game.graphics.drawRect(x, y, width, height, 41, 66, 78, 255);
			mp.game.graphics.drawRect(x - width / 2 * (1 - armour), y, width * armour, height, 48, 108, 135, 200)
		}
	}
	catch (e) 
	{
		if(new Date().getTime() - global.trycatchtime["player/gamertag3"] < 5000) return;
		global.trycatchtime["player/gamertag3"] = new Date().getTime();
		mp.events.callRemote("client_trycatch", "player/gamertag", "DrawHealthAndArmor", e.toString());
	}
}


global.GetScale = (realDist, maxDist) => {
	return Math.max(0.1, 1 - realDist / maxDist);
};

// RP-текст в LifeHud идёт с сервера через lifehud.chat.push (Trigger.LifeHudChatPush).
gm.events.add('sendRPMessage', () => {});

const IsNameToPlayer = (player) => {
	try
	{
		if (global.isAdmin) return 1;
		else if (player === global.localplayer) return 1;
		const playerFraction = player['fraction'];
		if (global.fractionId != 0 && playerFraction != 0 && global.fractionId === playerFraction) return 1;
		const playerOrganization = player['organization'];
		if (global.organizationId != 0 && playerOrganization != 0 && global.organizationId === playerOrganization) return 1;
		else if (!player['IS_MASK'] && global.passports[player.name] != undefined) return 2;
		else if (!player['IS_MASK'] && global.friends[player.name] != undefined) return 3;
		return 0;
	}
	catch (e) 
	{
		if(new Date().getTime() - global.trycatchtime["player/gamertag6"] < 5000) return 0;
		global.trycatchtime["player/gamertag6"] = new Date().getTime();
		mp.events.callRemote("client_trycatch", "player/gamertag", "IsNameToPlayer", e.toString());
		return 0;
	}
}

const GetCurrentName = (player, id) => {
	try {

		let name = "";
		if (!player || !mp.players.exists(player))
			return name;
		
		const IdNameToPlayer = IsNameToPlayer (player);
		if (IdNameToPlayer !== 0) {
			name = (IdNameToPlayer === 3 && global.friends[player.name] === false) ? player.name.split("_")[0] : player.name.replace('_', ' ');
			if (IdNameToPlayer === 2) name += ` (${id} | ${global.passports[player.name]})`;
			else name += ` (${id})`;
		} else {
			let gender = global.GetGender (player);
			name = (gender ? translateText("Гражданин") : translateText("Гражданка")) + ` (${id})`;
		}
		return name;
	}
    catch (e) 
	{
		mp.events.callRemote("client_trycatch", "player/gametag", "GetCurrentName", e.toString());
		return "";
	}
}