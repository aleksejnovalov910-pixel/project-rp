// GTA5RP gym — downtown ring QTE + approach session (progress to 100)

const localPlayer = mp.players.local;
let gymBrowser = null;
let isGymGameStarted = false;
let gymProgress = 0;
let gymFails = 0;
let gymFinished = false;
let gymWatch = null;
let gymStartHealth = 100;
let gymStartPos = null;
let gymTickTime = 2450;
let gymAnimDict = null;
let gymAnimBase = null;
let gymAnimIdle = null;
let gymAnimIdleDict = null;
let gymNoRest = false;

function ensureGymBrowser() {
    if (!gymBrowser) gymBrowser = mp.browsers.new('package://interface/hobby/gym.html');
    return gymBrowser;
}

function loadAnim(dict) {
    return new Promise((resolve) => {
        if (mp.game.streaming.hasAnimDictLoaded(dict)) return resolve();
        mp.game.streaming.requestAnimDict(dict);
        const t = setInterval(() => {
            if (mp.game.streaming.hasAnimDictLoaded(dict)) {
                clearInterval(t);
                resolve();
            }
        }, 50);
    });
}

async function playRepAnim() {
    if (!gymAnimDict) return;
    try {
        localPlayer.taskPlayAnim(gymAnimDict, gymAnimBase || 'base', 8, -8, gymTickTime - 150, 0, 0, false, false, false);
        await mp.game.waitAsync(gymTickTime - 150);
        if (!gymFinished && gymAnimIdle) {
            const d = gymAnimIdleDict || gymAnimDict;
            localPlayer.taskPlayAnim(d, gymAnimIdle, 8, -8, -1, 1, 0, false, false, false);
        }
    } catch (e) {}
}

function spawnRing() {
    const a = 0.8 + Math.random();
    const b = Math.floor(100 * Math.random()) + 350;
    const c = [0.25, 0.35, 0.45, 0.55][Math.floor(4 * Math.random())];
    try {
        ensureGymBrowser().execute(`startGymGame(${a}, ${b}, ${c}, 'client.hobbyGym.tick')`);
    } catch (e) {}
}

function onGymTick(score) {
    if (gymFinished || !isGymGameStarted) return;
    let delta = 0;
    const s = Number(score);
    if (s === 0) { delta = -5; gymFails++; }
    else if (s === 1) delta = 5;
    else if (s === 2) delta = 10;

    gymProgress += delta;
    if (gymProgress >= 100 || gymProgress <= 0) {
        endSession();
        return;
    }
    if (delta > 0) {
        playRepAnim();
        setTimeout(() => { if (!gymFinished) spawnRing(); }, gymTickTime);
    } else {
        setTimeout(() => { if (!gymFinished) spawnRing(); }, 1000);
    }
}

function endSession() {
    if (gymFinished) return;
    gymFinished = true;
    isGymGameStarted = false;
    if (gymWatch) { clearInterval(gymWatch); gymWatch = null; }
    try { ensureGymBrowser().execute('stopGymGame()'); } catch (e) {}
    try {
        localPlayer.clearTasksImmediately();
        localPlayer.freezePosition(false);
    } catch (e) {}

    const success = gymProgress >= 100;
    mp.game.graphics.notify(success ? '~g~Отличный подход, вы чувствуете прилив сил' : '~r~Неудачный подход, отдохните и попробуйте ещё раз');
    mp.events.callRemote('server.hobbyGym.end', success, gymFails, !!gymNoRest);
}

mp.events.add('client.hobbyGym.tick', onGymTick);

gm.events.add('client.hobbyGym.startMachine', async (machineType, heading) => {
    if (isGymGameStarted) return;
    isGymGameStarted = true;
    gymFinished = false;
    gymProgress = 25;
    gymFails = 0;
    gymNoRest = false;
    gymStartHealth = localPlayer.getHealth();
    gymStartPos = { x: localPlayer.position.x, y: localPlayer.position.y, z: localPlayer.position.z };

    const t = Number(machineType) || 0;
    const h = Number(heading) || 0;
    try {
        if (t === 0) {
            gymAnimDict = 'amb@prop_human_muscle_chin_ups@male@base';
            gymAnimBase = 'base';
            gymAnimIdle = 'idle_a';
            gymAnimIdleDict = 'amb@prop_human_muscle_chin_ups@male@idle_a';
            gymTickTime = 3150;
            await loadAnim('amb@prop_human_muscle_chin_ups@male@enter');
            await loadAnim(gymAnimDict);
            await loadAnim(gymAnimIdleDict);
            localPlayer.setHeading(h);
            localPlayer.taskPlayAnim('amb@prop_human_muscle_chin_ups@male@enter', 'enter', 8, -8, 1600, 0, 0, false, false, false);
            await mp.game.waitAsync(1625);
            if (!isGymGameStarted) return;
            localPlayer.taskPlayAnim(gymAnimIdleDict, 'idle_a', 8, -8, -1, 1, 0, false, false, false);
        } else if (t === 1) {
            gymAnimDict = 'amb@prop_human_seat_muscle_bench_press@idle_a';
            gymAnimBase = 'idle_a';
            gymAnimIdle = 'base';
            gymAnimIdleDict = 'amb@prop_human_seat_muscle_bench_press@base';
            gymTickTime = 2450;
            await loadAnim('amb@prop_human_seat_muscle_bench_press@base');
            await loadAnim('amb@prop_human_seat_muscle_bench_press@idle_a');
            localPlayer.freezePosition(true);
            localPlayer.setHeading(h);
            localPlayer.taskPlayAnim(gymAnimIdleDict, 'base', 8, -8, -1, 1, 0, false, false, false);
        } else {
            gymAnimDict = 'amb@world_human_muscle_free_weights@male@barbell@base';
            gymAnimBase = 'base';
            gymAnimIdle = 'idle_a';
            gymAnimIdleDict = 'amb@world_human_muscle_free_weights@male@barbell@idle_a';
            gymTickTime = 4650;
            await loadAnim(gymAnimDict);
            await loadAnim(gymAnimIdleDict);
            localPlayer.freezePosition(true);
            localPlayer.setHeading(h);
            localPlayer.taskPlayAnim(gymAnimIdleDict, 'idle_a', 8, -8, -1, 1, 0, false, false, false);
        }
    } catch (e) {}

    spawnRing();
    gymWatch = setInterval(() => {
        if (gymFinished) return;
        if (gymStartHealth - 5 > localPlayer.getHealth()) {
            mp.game.graphics.notify('~r~Нельзя тренироваться при сильном голоде или получении урона');
            gymProgress = 0;
            endSession();
            return;
        }
        if (gymStartPos) {
            const d = mp.game.system.vdist(
                localPlayer.position.x, localPlayer.position.y, localPlayer.position.z,
                gymStartPos.x, gymStartPos.y, gymStartPos.z
            );
            if (d > 15) { gymProgress = 0; endSession(); }
        }
    }, 100);
});

gm.events.add('client.hobbyGym.start', (scale) => {
    if (isGymGameStarted) return;
    isGymGameStarted = true;
    gymFinished = false;
    gymProgress = 25;
    gymFails = 0;
    gymNoRest = true;
    gymAnimDict = null;
    gymTickTime = Math.floor(2450 * (Number(scale) || 1.4));
    gymStartHealth = localPlayer.getHealth();
    gymStartPos = { x: localPlayer.position.x, y: localPlayer.position.y, z: localPlayer.position.z };
    spawnRing();
    gymWatch = setInterval(() => {
        if (gymFinished) return;
        if (gymProgress >= 100 || gymProgress <= 0) endSession();
    }, 200);
});
