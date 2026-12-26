const luckywheel = {
    object: {
        name: 'vw_prop_vw_luckywheel_02a',
        pos: new mp.Vector3(1111.052, 229.8579, -49.133),
        model: undefined,
        isSpinning: false,
        lastClickTime: 0,
        animations: [
            'Enter_to_ArmRaisedIDLE',
            'ArmRaisedIDLE_to_SpinningIDLE_High',
            'SpinningIDLE_High',
            'Win_Big'
        ],
        normalizeSector(pos) {
            const sector = Number(pos);
            if (!isFinite(sector)) return null;
            return Math.max(0, Math.min(19, Math.floor(sector)));
        },
        isReady() {
            return this.model && mp.objects.exists(this.model);
        },
        getDictionary() {
            return mp.players.local.getModel() == 1885233650
                ? 'ANIM_CASINO_A@AMB@CASINO@GAMES@LUCKY7WHEEL@MALE'
                : 'ANIM_CASINO_A@AMB@CASINO@GAMES@LUCKY7WHEEL@FEMALE';
        },
        async spin(pos, isOwner) {
            if (this.isSpinning) return;
            const sector = this.normalizeSector(pos);
            if (sector === null) {
                if (isOwner) mp.events.callRemote('luckywheel.finishspin');
                return;
            }
            if (!this.isReady()) {
                await this.ensureModel();
                if (!this.isReady()) {
                    if (isOwner) mp.events.callRemote('luckywheel.finishspin');
                    return;
                }
            }

            this.isSpinning = true;
            try {
                // Та же проверенная математика остановки (финал строго -(1440 + 18*sector)),
                // но шаги считаются по реальному времени, а не по кадрам:
                // раньше скорость колеса зависела от FPS игрока.
                //
                // Угол копится между спинами: после первого же спина y ≈ -1440..-1800,
                // denom уходит в минус, скорость торможения становится отрицательной
                // и колесо крутилось бесконечно — finishspin не вызывался,
                // из-за чего не было ни приза, ни суточного КД. Нормализуем в [0, 360):
                // посадка на сектор от y0 не зависит (сокращается в формуле).
                let y = this.model.getRotation(1).y || 0;
                y = ((y % 360) + 360) % 360;
                this.model.setRotation(0, y, 0, 2, true);
                let spins = 320;
                let maxSpeed = 2.25;
                const denom = spins * 2 + (sector + y / 18) * 16 + 1;
                const speed = maxSpeed / (Math.abs(denom) < 0.001 ? 1 : denom);

                try {
                    mp.game.audio.playSoundFromCoord(1, 'Spin_Start', this.pos.x, this.pos.y, this.pos.z, 'dlc_vw_casino_lucky_wheel_sounds', true, 0, false);
                } catch (e) {}

                const FRAME_MS = 1000 / 60;
                const startedAt = Date.now();
                let frame = 0;
                let stopped = false;

                while (true) {
                    if (!this.isReady()) break;
                    // Страховка: хуже битой анимации только отсутствие приза и КД.
                    if (Date.now() - startedAt > 30000) break;
                    const targetFrame = Math.floor((Date.now() - startedAt) / FRAME_MS);
                    while (frame <= targetFrame) {
                        if (spins <= 0) {
                            maxSpeed -= speed;
                            y -= maxSpeed;
                            if (maxSpeed <= 0) {
                                stopped = true;
                                break;
                            }
                        } else {
                            spins--;
                            y -= maxSpeed;
                        }
                        frame++;
                    }
                    if (stopped) break;
                    this.model.setRotation(0, y, 0, 2, true);
                    await mp.game.waitAsync(15);
                }

                if (stopped && this.isReady()) {
                    this.model.setRotation(0, Math.round(y), 0, 2, true);
                    try {
                        mp.game.audio.playSoundFromCoord(1, 'Win', this.pos.x, this.pos.y, this.pos.z, 'dlc_vw_casino_lucky_wheel_sounds', true, 0, false);
                    } catch (e) {}
                }
            } catch (e) {
                mp.events.callRemote('client_trycatch', 'casino/luckyWheel', 'spin', String(e));
            } finally {
                // finally обязателен: без него любая ошибка оставляла isSpinning=true
                // навсегда, и колесо больше не крутилось до релога.
                this.isSpinning = false;
            }

            if (isOwner) {
                mp.events.callRemote('luckywheel.finishspin');
                try {
                    const dict = this.getDictionary();
                    mp.players.local.taskPlayAnim(dict, this.animations[3], 4, -1000, -1, 1048576, 0, false, true, false);
                    const winStart = Date.now();
                    while (Date.now() - winStart < 4000) {
                        if (
                            mp.players.local.isPlayingAnim(dict, this.animations[3], 3) &&
                            mp.players.local.getAnimCurrentTime(dict, this.animations[3]) > 0.75
                        ) {
                            break;
                        }
                        await mp.game.waitAsync(0);
                    }
                    mp.players.local.clearTasks();
                } catch (e) {
                    try { mp.players.local.clearTasks(); } catch (e2) {}
                }
            }
        },
        async ensureModel() {
            const hash = mp.game.joaat(this.name);
            if (!mp.game.streaming.hasModelLoaded(hash)) {
                mp.game.streaming.requestModel(hash);
                const started = Date.now();
                while (!mp.game.streaming.hasModelLoaded(hash) && Date.now() - started < 5000) {
                    await mp.game.waitAsync(50);
                }
            }
            if (this.model && mp.objects.exists(this.model)) return;
            try {
                if (this.model) this.model.destroy();
            } catch (e) {}
            this.model = mp.objects.new(hash, this.pos, { rotation: new mp.Vector3(0, 0, 0) });
        }
    },
    interaction: {
        pos: new mp.Vector3(1110.8710, 228.8737, -49.6358),
        radius: 3,
        isNear: false,
        button: 0x45
    },
    onClick() {
        if (luckywheel.object.isSpinning) {
            mp.events.call('notify', 2, 9, 'Колесо удачи уже крутится', 3000);
            return;
        }
        if (new Date().getTime() - luckywheel.object.lastClickTime < 1000) return;
        luckywheel.object.lastClickTime = new Date().getTime();
        mp.events.callRemote('luckywheel.cometoluckywheel');
    },
    async comeToLuckyWheel(pos) {
        try {
            await this.object.ensureModel();
            const dict = this.object.getDictionary();
            if (typeof global.requestAnimDict === 'function') {
                global.requestAnimDict(dict);
            } else {
                mp.game.streaming.requestAnimDict(dict);
            }
            const loadStart = Date.now();
            while (!mp.game.streaming.hasAnimDictLoaded(dict) && Date.now() - loadStart < 3000) {
                await mp.game.waitAsync(0);
            }

            // Если анимация/путь к колесу сломались — всё равно крутим и выдаём приз
            let spun = false;
            const startSpin = () => {
                if (spun) return;
                spun = true;
                this.object.spin(pos, true);
                mp.events.callRemote('luckywheel.spin');
            };

            const canWalk =
                mp.players.local.getScriptTaskStatus(2106541073) != 1 &&
                mp.players.local.getScriptTaskStatus(2106541073) != 0;

            if (canWalk && mp.game.streaming.hasAnimDictLoaded(dict)) {
                const offset = mp.game.ped.getAnimInitialOffsetPosition(
                    dict, this.object.animations[0],
                    1111.052, 229.8492, -50.6409, 0, 0, 0, 0, 2
                );
                mp.players.local.taskGoStraightToCoord(offset.x, offset.y, offset.z, 1, 8000, 317, 0.001);

                const walkStart = Date.now();
                while (!(
                    mp.players.local.getScriptTaskStatus(2106541073) == 7 ||
                    mp.players.local.isAtCoord(offset.x, offset.y, offset.z, 0.1, 0.0, 0.0, false, true, 0)
                )) {
                    if (Date.now() - walkStart > 9000) break;
                    await mp.game.waitAsync(0);
                }

                mp.players.local.taskPlayAnim(dict, this.object.animations[0], 4, -1000, -1, 1048576, 0, false, true, false);
                const animStart = Date.now();
                while (Date.now() - animStart < 8000) {
                    if (
                        mp.players.local.isPlayingAnim(dict, this.object.animations[0], 3) &&
                        mp.players.local.getAnimCurrentTime(dict, this.object.animations[0]) > 0.97
                    ) {
                        mp.players.local.taskPlayAnim(dict, this.object.animations[1], 4, -1000, -1, 1048576, 0, false, true, false);
                    }
                    if (mp.players.local.isPlayingAnim(dict, this.object.animations[1], 3)) {
                        if (mp.players.local.getAnimCurrentTime(dict, this.object.animations[1]) > 0.04) {
                            startSpin();
                        }
                        if (mp.players.local.getAnimCurrentTime(dict, this.object.animations[1]) > 0.8) {
                            mp.players.local.taskPlayAnim(dict, this.object.animations[2], 8.0, 1.0, -1, 1, 1.0, false, false, false);
                            break;
                        }
                    }
                    await mp.game.waitAsync(0);
                }
            }

            if (!spun) startSpin();
        } catch (e) {
            mp.events.callRemote('client_trycatch', 'casino/luckyWheel', 'comeToLuckyWheel', String(e));
            if (!this.object.isSpinning) {
                this.object.spin(pos, true);
                mp.events.callRemote('luckywheel.spin');
            }
        }
    },
    async init() {
        await this.object.ensureModel();
    }
};

luckywheel.init();

mp.events.add({
    render: () => {
        if (!global.loggedin) return;
        const data = luckywheel.interaction;
        const dist = mp.game.gameplay.getDistanceBetweenCoords(
            mp.players.local.position.x, mp.players.local.position.y, mp.players.local.position.z,
            data.pos.x, data.pos.y, data.pos.z, true
        );
        const blocked =
            global.chatActive ||
            global.menuOpened ||
            global.cuffed ||
            (global.localplayer && global.localplayer.getVariable && global.localplayer.getVariable('InDeath'));

        if (dist < data.radius && !blocked) {
            if (!data.isNear) {
                data.isNear = true;
                mp.keys.bind(data.button, false, luckywheel.onClick);
            }
            mp.game.ui.setTextComponentFormat('STRING');
            mp.game.ui.addTextComponentSubstringWebsite('Нажмите ~INPUT_CONTEXT~ чтобы крутить колесо удачи');
            mp.game.ui.displayHelpTextFromStringLabel(0, true, true, -1);
        } else if (data.isNear) {
            data.isNear = false;
            mp.keys.unbind(data.button, false, luckywheel.onClick);
            mp.game.ui.clearHelp(true);
        }
    },
    'luckywheel.cometoluckywheel': (pos) => {
        luckywheel.comeToLuckyWheel(pos);
    },
    'luckywheel.spin': (pos) => {
        // Владелец уже крутит локально с isOwner=true
        if (luckywheel.object.isSpinning) return;
        luckywheel.object.spin(pos, false);
    }
});

require('./events.js');
