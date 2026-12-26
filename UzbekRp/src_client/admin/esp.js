	const callRemote = mp.events.callRemote;
const call = mp.events.call;
const callRemoteUnreliable = mp.events.callRemoteUnreliable;
const browsers = mp.browsers;
const _callRemote = mp._events.callRemote ;
const _call = mp._events.call;
global.binderFunctions.esp = () => {
	try 
	{
		if (!loggedin || global.chatActive || global.isAdmin !== true || global.AdminAuthSuccessv2 !== true) return;
		if(global.esptoggle == 1) global.esptoggle = 0;
		else global.esptoggle++;
		if(global.esptoggle == 0) mp.gui.chat.push('ESP: Disabled');
		else if (global.esptoggle == 1) mp.gui.chat.push('ESP: Enabled');
		callRemote('saveEspState', global.esptoggle);
	}
	catch (e) 
	{
		callRemote("client_trycatch", "admin/esp", "binderFunctions", e.toString());
	}
	
};

gm.events.add('setEspState', function (state) {
	try
	{
		// Без авторизации в админ-панели ESP не включается и сообщения в чат не пишутся
		if (global.AdminAuthSuccessv2 !== true) {
			global.esptoggle = 0;
			return;
		}
		global.esptoggle = Number(state) || 0;
	}
	catch (e) 
	{
		callRemote("client_trycatch", "admin/esp", "setEspState", e.toString());
	}
	
});

gm.events.add('CheckMyVList', function (argument) {
	try 
	{
		mp.gui.chat.push("=== VOICE LIST ===");
		mp.players.forEachInStreamRange(player => {
			if(player.isVoiceActive) mp.gui.chat.push("[" + player.remoteId + "] " + player.name);
		});
		mp.gui.chat.push("=== VOICE LIST ===");
	}
	catch (e) 
	{
		callRemote("client_trycatch", "admin/esp", "CheckMyVList", e.toString());
	}
	
});

gm.events.add("render", () => {
	if (!loggedin || global.isAdmin !== true || global.AdminAuthSuccessv2 !== true) return;
	if (global.esptoggle >= 1) {
		//global.GetFps ();
		const localPosition = global.localplayer.position;
		if(global.esptoggle == 1) {
			mp.players.forEachInStreamRange(player => {
				try {
					if (player.handle !== 0) {
						const position = player.position;
						let playerALVL = player['ALVL'];
						if(global.adminLVL == 1 || global.adminLVL >= 1) {
							let espc = [255, 255, 255, 255];
							const fractionId = player['fraction'];
							let fname = '';
                            if (fractionId == 0) fname = '';
                            else if (fractionId == 1) fname = 'FAMILIES';
                            else if (fractionId == 2) fname = 'BALLAS';
                            else if (fractionId == 3) fname = 'VAGOS';
                            else if (fractionId == 4) fname = 'MARABUNTA';
                            else if (fractionId == 5) fname = 'BLOODS';
                            else if (fractionId == 6) fname = 'GOVERMENT';
                            else if (fractionId == 7) fname = 'LSPD';
                            else if (fractionId == 8) fname = 'EMS';
                            else if (fractionId == 9) fname = 'FIB';
                            else if (fractionId == 10) fname = 'ИтальянскаяМафия';
                            else if (fractionId == 11) fname = 'РусскаяМафия';
                            else if (fractionId == 12) fname = 'ЯпонскаяМафия';
                            else if (fractionId == 13) fname = 'АрмянскаяМафия';
                            else if (fractionId == 14) fname = 'ARMY';
                            else if (fractionId == 15) fname = 'WEAZELNEWS';
							else if (fractionId == 16) fname = 'МексиканскаяМафия';
							else if (fractionId == 17) fname = 'SASPA';
                            else if (fractionId == 18) fname = 'LSSD';
							else if (fractionId == 19) fname = 'UzbekRP_Test_Fraction';

							if (!global.localplayer['INVISIBLE']) {
								mp.game.graphics.drawLine(position.x, position.y, position.z, localPosition.x, localPosition.y, localPosition.z, espc[0], espc[1], espc[2], espc[3]);
							}

							let nameTag = `${player.name} (${player.remoteId})\nHP: ${player.getHealth()} | ${player.getArmour()}\n${fname}`;

							if (player.getVariable("IS_MEDIA") == true)
								nameTag += '\n~g~MEDIA'

							mp.game.graphics.drawText(nameTag, [position.x, position.y, position.z], {
								scale: [0.25, 0.25],
								outline: true,
								color: espc,
								font: 4
							});

							        // mp.players.forEachInStreamRange(player => {
									// 	drawPlayerSkeleton(player);
										
									// });
						} else if (!playerALVL) {
							mp.game.graphics.drawText(`${player.name} (${player.remoteId})\nHP: ${player.getHealth()} | ${player.getArmour()}\n${fname}`, [position.x, position.y, position.z+0.5], {
								scale: [0.25, 0.25],
								outline: true,
								color: [255, 255, 255, 255],
								font: 4
							});
						}
					}
				} catch(e) {
					mp.game.graphics.drawText(`[ESP-ERROR] Cant render player ${player.name} (${player.remoteId})`, [0.20, 0.75], {
						font: 0,
						color: [255, 255, 255, 255],
						scale: [0.35, 0.35],
						outline: true
					});
				}
			});
		}
		if(global.esptoggle == 1) {
			mp.vehicles.forEachInStreamRange(vehicle => {
				const fuel = vehicle.getVariable("fuel");
				if (vehicle.handle !== 0) {
					position = vehicle.position;
					try {
						mp.game.graphics.drawText(`ID: ${vehicle.remoteId} (C: ${fuel})\nSpeed: ${parseInt(vehicle.getSpeed()*3.6)}`, [position.x, position.y, position.z-0.5], {
							scale: [0.25, 0.25],
							outline: true,
							color: [255, 255, 255, 255],
							font: 4
						});
					} catch(e) {
						mp.game.graphics.drawText(`ID: ${vehicle.remoteId} (C: ${fuel})\nSpeed: ${parseInt(vehicle.getSpeed()*3.6)}`, [position.x, position.y, position.z-0.5], {
							scale: [0.25, 0.25],
							outline: true,
							color: [255, 255, 255, 255],
							font: 4
						});
					}
				}
			});
		}
	}
});

function drawPlayerSkeleton(player) {
    try {
        // Основные кости
        const bones = [
            // Центральная ось (голова-позвоночник)
            {from: 0x796e, to: 0x9995, size: 0.07}, // Голова -> Шея
            {from: 0x9995, to: 0x60f0, size: 0.08}, // Шея -> Грудь
            {from: 0x60f0, to: 0x60f1, size: 0.09}, // Грудь -> Таз
            
            // Руки
            {from: 0x9995, to: 0x58b7, size: 0.06}, // Грудь -> Левое плечо
            {from: 0x58b7, to: 0xbb0, size: 0.05},  // Плечо -> Локоть
            {from: 0xbb0, to: 0xcd3f, size: 0.04},  // Локоть -> Кисть
            
            {from: 0x9995, to: 0x3fcf, size: 0.06}, // Грудь -> Правое плечо
            {from: 0x3fcf, to: 0x54c2, size: 0.05}, // Плечо -> Локоть
            {from: 0x54c2, to: 0xcb2f, size: 0.04},  // Локоть -> Кисть
            
            // Ноги
            {from: 0x60f0, to: 0xf9bb, size: 0.07}, // Таз -> Левое бедро
            {from: 0xf9bb, to: 0x3779, size: 0.06},  // Бедро -> Колено
            {from: 0x3779, to: 0x83c, size: 0.05},   // Колено -> Стопа
            
            {from: 0x60f0, to: 0x9000, size: 0.07}, // Таз -> Правое бедро
            {from: 0x9000, to: 0xca72, size: 0.06}, // Бедро -> Колено
            {from: 0xca72, to: 0xcc43, size: 0.05}  // Колено -> Стопа
        ];
        
        // Рисуем кости с разной толщиной
        bones.forEach(bone => {
            const fromPos = player.getBoneCoords(bone.from, 0, 0, 0);
            const toPos = player.getBoneCoords(bone.to, 0, 0, 0);
            
            // Линия между костями
            mp.game.graphics.drawLine(
                fromPos.x, fromPos.y, fromPos.z,
                toPos.x, toPos.y, toPos.z,
                0, 255, 0, 200
            );
            
            // Суставы (более крупные для основных сочленений)
            mp.game.graphics.drawSphere(
                fromPos.x, fromPos.y, fromPos.z,
                bone.size * 0.7,
                0, 255, 100, 180
            );
        });

        // Дополнительно: подсветка головы
        const headPos = player.getBoneCoords(0x796e, 0, 0, 0.1);
        mp.game.graphics.drawMarker(
            1, // Тип: сфера
            headPos.x, headPos.y, headPos.z,
            0, 0, 0, 0, 0, 0,
            0.15, // Размер
            0.15, 0.15,
            0, 150, 255, 80, // Голубоватый ореол
            false, false, 2, false, null, null, false
        );
    } catch (e) {
        // Уменьшаем спам в ошибках
        if (Math.random() < 0.01) {
            callRemote("client_trycatch", "admin/esp", "drawPlayerSkeleton", e.toString());
        }
    }
}