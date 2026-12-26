let canDoBets = true;
let closestChipSpot = null;
let rouletteTable = null;
let rouletteSeat = null;
let startRoullete = false;
var blockControls = false;
var setBet = false;

let RouletteTables = [];

let betRoulette = [
    [],
    [],
    [],
    []
];


// S_F_Y_Casino_01 — крупье-девушка у колеса каждого стола
const ROULETTE_DEALER_HASH = 0xBC92BED5;
var CasinoPeds = [
    {Hash: ROULETTE_DEALER_HASH, Pos: new mp.Vector3(948.60, 57.70, 75.99), Angle: 190.03, tableIndex: 0},
    {Hash: ROULETTE_DEALER_HASH, Pos: new mp.Vector3(941.58, 56.00, 75.99), Angle: 196.00, tableIndex: 1},
    {Hash: ROULETTE_DEALER_HASH, Pos: new mp.Vector3(943.99, 52.26, 75.99), Angle: 282.28, tableIndex: 2},
    {Hash: ROULETTE_DEALER_HASH, Pos: new mp.Vector3(943.09, 59.37, 75.99), Angle: 281.25, tableIndex: 3},
];

var PrizePed = [
    {Hash: 0x1422D45B, Pos: new mp.Vector3(1087.727, 221.20876, -49.220415), Angle: 178},
];


const RouletteTablesSeatsHeading = [
    [45,-45,-135,-135],
    [225,135,45,45],

    [110.5,65.5,20.5, 330.5],
    [216.5,161.5,116.5, 66.5],
];

const RouletteSeats = {
    0: "Chair_Base_04",
    1: "Chair_Base_03",
    2: "Chair_Base_02",
    3: "Chair_Base_01"
};


var CasinoPedsID = [];

var rouletteCamera = null;
var betCoords = null;

const RouletteCameraPos = [

    new mp.Vector3(944.7, 58.25, 78.35),
    new mp.Vector3(947.9, 57.75, 78.35),
    new mp.Vector3(944.1, 54.63, 78.35),
    new mp.Vector3(947.3, 54.13, 78.35),
];


const RouletteCameraRot = [
	-78.83858,
    -78.83858,
    -78.83858,
    -78.83858
];


const RouletteCameraRotStop = [
	[-140, -20, -78.83858],
	[-140, -20, -78.83858],
    [-140, -20, -78.83858],
    [-140, -20, -78.83858]
];



const RouletteTablesPos = [
    new mp.Vector3(948.86, 56.28, 74.99),   // 5 фишек
    new mp.Vector3(941.83, 54.89, 74.99),   // 5 фишек у стены
    new mp.Vector3(945.18, 52.54, 74.99),   // 100 фишек
    new mp.Vector3(944.20, 59.72, 74.99),   // 250 фишек
];


const RouletteTablesHeading = [
    190.03,
    190.93,
    282.28,
    283.72,
];


setTimeout(function () {
mp.game.streaming.requestModel(mp.game.joaat('vw_prop_chip_100dollar_x1'));
const rouletteTableHash = mp.game.joaat('vw_prop_casino_roulette_01');
mp.game.streaming.requestModel(rouletteTableHash);
for(let tbs = 0; tbs < RouletteTablesPos.length; tbs++){
    RouletteTables[tbs] = {};
    RouletteTables[tbs].table = mp.objects.new(rouletteTableHash, new mp.Vector3( RouletteTablesPos[tbs].x, RouletteTablesPos[tbs].y, RouletteTablesPos[tbs].z), {
        rotation: new mp.Vector3(0, 0, RouletteTablesHeading[tbs]),
        alpha: 255,
        dimension: 0
    });
    RouletteTables[tbs].ball = mp.objects.new(87196104, new mp.Vector3( RouletteTablesPos[tbs].x, RouletteTablesPos[tbs].y, RouletteTablesPos[tbs].z));
}
hideRouletteChairs();
}, 1000);
setTimeout(hideRouletteChairs, 2500);
setTimeout(hideRouletteChairs, 6000);
setTimeout(hideRouletteChairs, 15000);

let lastChairHideMs = 0;
gm.events.add('render', () => {
    const now = Date.now();
    if (now - lastChairHideMs < 400) return;
    lastChairHideMs = now;
    const lp = mp.players.local;
    if (!lp) return;
    const nearTable = RouletteTablesPos.some((table) => {
        const dx = lp.position.x - table.x;
        const dy = lp.position.y - table.y;
        return (dx * dx + dy * dy) <= 1600;
    });
    if (nearTable) hideRouletteChairs();
});


setTimeout(function () {
    mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@shared@dealer@");
    mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@roulette@dealer");
    let n = 0;
    CasinoPeds.forEach(pedCfg => {
        CasinoPedsID[n] = mp.peds.new(ROULETTE_DEALER_HASH, pedCfg.Pos, pedCfg.Angle, 0);
        CasinoPedsID[n].setComponentVariation(0, 2, 1, 0);
        CasinoPedsID[n].setComponentVariation(1, 1, 0, 0);
        CasinoPedsID[n].setComponentVariation(2, 2, 0, 0);
        CasinoPedsID[n].setComponentVariation(3, 0, n + 2, 0);
        CasinoPedsID[n].setComponentVariation(4, 0, 0, 0);
        CasinoPedsID[n].setComponentVariation(6, 1, 0, 0);
        CasinoPedsID[n].setComponentVariation(7, 2, 0, 0);
        CasinoPedsID[n].setComponentVariation(8, 1, 0, 0);
        CasinoPedsID[n].setComponentVariation(10, 1, 0, 0);
        CasinoPedsID[n].setComponentVariation(11, 1, 0, 0);
        CasinoPedsID[n].setConfigFlag(185, true);
        CasinoPedsID[n].setConfigFlag(108, true);
        CasinoPedsID[n].setConfigFlag(208, true);
        CasinoPedsID[n].setHeading(pedCfg.Angle);
        CasinoPedsID[n].taskPlayAnim("anim_casino_b@amb@casino@games@shared@dealer@", "idle", 1000.0, -2.0, -1, 2, 1148846080, false, false, false);
        n = n + 1;
    });
	n = 0;

	PrizePed.forEach(pedCfg => {
		var ped = mp.peds.new(ROULETTE_DEALER_HASH, pedCfg.Pos, pedCfg.Angle, 0);
        ped.setComponentVariation(0, 2, 1, 0);
        ped.setComponentVariation(1, 1, 0, 0);
		ped.setComponentVariation(2, 2, 0, 0);
        ped.setComponentVariation(3, 0, n + 2, 0);
        ped.setComponentVariation(4, 0, 0, 0);
        ped.setComponentVariation(6, 1, 0, 0);
        ped.setComponentVariation(7, 2, 0, 0);
        ped.setComponentVariation(8, 1, 0, 0);
        ped.setComponentVariation(10, 1, 0, 0);
        ped.setComponentVariation(11, 1, 0, 0);
        ped.setConfigFlag(185, true);
        ped.setConfigFlag(108, true);
        ped.setConfigFlag(208, true);
	})

}, 10000);

global.casinoOpened = false;
global.rouletteBettingActive = false;
global.count = 0;

global.casinoClose = function () {
    global.casinoOpened = false;
    global.rouletteBettingActive = false;
    global.menuOpened = false;
    mp.gui.cursor.visible = false;
}
global.casinoOpen = function () {
    mp.gui.cursor.visible = true;
    global.casinoOpened = true;
    global.menuOpened = true;
}
var casinoroullete = null;
mp.events.add('closecasino', () => {
	closeRouletteSession(false);
});
mp.events.add('client_casino_bet', (act, data) => {
    switch (act) {
        case 'open':
            if (global.menuCheck()) return;
            global.casinoOpen();
            mp.events.call('hud.cEnter');
			mp.events.call('showHUD', false);
            if (casinoroullete) {
                casinoroullete.destroy();
                casinoroullete = null;
            }
			casinoroullete = mp.browsers.new('http://package/cef/Casino/Roullete/index.html?v=roulette16');
            const betPayload = data;
            setTimeout(() => {
                if (casinoroullete) {
                    try { casinoroullete.execute(`casino.show('${betPayload}')`); } catch (e) {}
                }
            }, 80);
            try {
                const parsed = JSON.parse(data);
                enableRouletteBetting(parsed[0]);
            } catch (e) {
                enableRouletteBetting(null);
            }
            break;
        case 'close':
            global.casinoClose();
			mp.events.call('showHUD', true);
            if (casinoroullete) {
                casinoroullete.execute(`casino.hide()`);
                casinoroullete.active = false;
                casinoroullete.destroy();
                casinoroullete = null;
            }
            break;
    }
});

mp.events.add('updateCasinoTime', (data) => {
    if (casinoroullete) casinoroullete.execute(`casino.setTimeToStart('${data}')`);
});

mp.events.add('updateCasinoChips', (data) => {
    if (casinoroullete) casinoroullete.execute(`casino.setChips('${data}')`);
});

mp.events.add('updateCasinoRecentNumbers', (data) => {
    if (casinoroullete) casinoroullete.execute(`casino.setRecentNumbers(${data})`);
});

function destroyCasinoBrowser() {
    global.casinoClose();
    mp.events.call('showHUD', true);
    if (casinoroullete) {
        casinoroullete.execute(`casino.hide()`);
        casinoroullete.active = false;
        casinoroullete.destroy();
        casinoroullete = null;
    }
}

function resetRouletteCamera() {
    try {
        if (casinoroullete) {
            try { casinoroullete.execute('casino.hide()'); } catch (e) {}
        }
        if (rouletteCamera) {
            rouletteCamera.destroy(true);
            rouletteCamera = null;
        }
        mp.game.cam.renderScriptCams(false, true, 1000, true, false);
        localplayer.freezePosition(false);
    } catch (e) {}

    rouletteTable = null;
    rouletteSeat = null;
    blockControls = false;
    global.rouletteBettingActive = false;
    setBet = false;
    startRoullete = false;
    canDoBets = true;
    closestChipSpot = null;
    clearTableMarkers();
}

function closeRouletteSession(callServer = true) {
    destroyCasinoBrowser();
    resetRouletteCamera();
    if (callServer) mp.events.callRemote('ExitMenu_casino');
}

function createRouletteCamera(table) {
    if (rouletteCamera) rouletteCamera.destroy(true);
    const tablePos = RouletteTablesPos[table];
    const heading = RouletteTablesHeading[table];
    const cameraHeight = 2.85;
    const cameraPos = mp.game.object.getObjectOffsetFromCoords(tablePos.x, tablePos.y, tablePos.z, heading, 0.35, 0.0, cameraHeight);
    rouletteCamera = mp.cameras.new('default', new mp.Vector3(cameraPos.x, cameraPos.y, cameraPos.z), new mp.Vector3(0, 0, 0), 55);
    rouletteCamera.setRot(-90.0, 0.0, heading, 2);
    rouletteCamera.setActive(true);
    mp.game.cam.renderScriptCams(true, true, 1500, true, false);
}

function getTableSurfaceZ(table) {
    return RouletteTablesPos[table].z + 0.95;
}

function getCursorTablePosition() {
    if (!mp.gui.cursor.position || rouletteTable === null) return null;

    const res = mp.game.graphics.getScreenActiveResolution(1, 1);
    let cursorX = Number(mp.gui.cursor.position[0]) || 0;
    let cursorY = Number(mp.gui.cursor.position[1]) || 0;
    if (cursorX <= 1) cursorX *= res.x;
    if (cursorY <= 1) cursorY *= res.y;
    if (cursorY > res.y * 0.78) return null;

    const cameraToTable = 2.85 - 0.95;
    const halfHeight = Math.tan(55 * Math.PI / 360) * cameraToTable;
    const halfWidth = halfHeight * (res.x / res.y);
    const localX = 0.35 + ((cursorX / res.x) * 2 - 1) * halfWidth;
    const localY = (1 - (cursorY / res.y) * 2) * halfHeight;
    const position = mp.game.object.getObjectOffsetFromCoords(
        RouletteTablesPos[rouletteTable].x,
        RouletteTablesPos[rouletteTable].y,
        RouletteTablesPos[rouletteTable].z,
        RouletteTablesHeading[rouletteTable],
        localX,
        localY,
        0.95
    );

    return new mp.Vector3(position.x, position.y, position.z);
}

function enableRouletteBetting(defaultBet) {
    setBet = true;
    global.rouletteBettingActive = true;
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);
    if (defaultBet != null) {
        mp.events.callRemote('serverSetRouletteBet', defaultBet);
    }
}

const ROULETTE_CHAIR_MODELS = [
    "ch_prop_casino_chair_01a",
    "ch_prop_casino_chair_01b",
    "ch_prop_casino_chair_01c",
    "vw_prop_casino_chair_01a",
    "vw_prop_casino_chair_01b",
    "vw_prop_casino_chair_01c",
    "vw_prop_casino_chair_01d",
    "vw_prop_casino_chair_01e",
    "vw_prop_casino_chair_01f",
    "vw_prop_casino_chair_01g",
    "vw_prop_casino_track_chair_01",
    "vw_prop_casino_stool_02a",
    "vw_prop_rnd_chair_01",
    "vw_prop_vw_offchair_01",
    "vw_prop_vw_offchair_02",
    "ba_prop_battle_club_chair_01",
    "ba_prop_battle_club_chair_02",
    "ba_prop_battle_club_chair_03",
    "prop_chair_01a",
    "prop_chair_01b",
    "prop_chair_02",
    "prop_chair_03",
    "prop_chair_04",
    "prop_chair_05",
    "prop_chair_06",
    "prop_chair_07",
    "prop_chair_08",
    "prop_chair_09",
    "prop_off_chair_01",
    "v_ilev_m_dinechair",
    "v_res_tre_chair",
    "v_corp_offchair"
];
const ROULETTE_CHAIR_HASHES = ROULETTE_CHAIR_MODELS.map((model) => mp.game.joaat(model));
const ROULETTE_WORLD_TABLE_HIDE = ["vw_prop_casino_roulette_01b"];
const ROULETTE_WORLD_TABLE_HASHES = ROULETTE_WORLD_TABLE_HIDE.map((model) => mp.game.joaat(model));
const ROULETTE_PLAIN_TABLE_HASH = mp.game.joaat("vw_prop_casino_roulette_01");
const CASINO_HIDE_CENTER = { x: 945.5, y: 56.0, z: 75.0 };

function hideModelAt(x, y, z, model, radius) {
    const hash = typeof model === "number" ? model : mp.game.joaat(model);
    try { mp.game.entity.createModelHide(x, y, z, radius, hash, true); } catch (e) {}
    try { mp.game.entity.createModelHideExcludingScriptObjects(x, y, z, radius, hash, true); } catch (e3) {}
}

function hideModelAroundTables(model, radius) {
    hideModelAt(CASINO_HIDE_CENTER.x, CASINO_HIDE_CENTER.y, CASINO_HIDE_CENTER.z, model, 80.0);
    RouletteTablesPos.forEach(table => {
        hideModelAt(table.x, table.y, table.z, model, radius);
        const hash = typeof model === "number" ? model : mp.game.joaat(model);
        const handle = mp.game.object.getClosestObjectOfType(table.x, table.y, table.z, radius, hash, false, false, false);
        if (!isOurScriptTableHandle(handle)) hideObjectHandle(handle);
    });
}

function isOurScriptTableHandle(handle) {
    if (!handle) return false;
    return RouletteTables.some((entry) => entry && entry.table && entry.table.handle === handle);
}

function hideRouletteChairs() {
    ROULETTE_WORLD_TABLE_HIDE.forEach((model) => hideModelAroundTables(model, 24.0));
    ROULETTE_CHAIR_MODELS.forEach((model) => hideModelAroundTables(model, 24.0));
    hideNearbyChairObjects();
}

function hideObjectHandle(handle) {
    if (!handle) return;
    try {
        const obj = mp.objects.atHandle(handle);
        if (obj) {
            obj.setVisible(false, false);
            obj.setCollision(false, false);
            obj.setAlpha(0);
        }
    } catch (e) {}
}

function hideNearbyChairObjects() {
    try {
        RouletteTablesPos.forEach(table => {
            ROULETTE_CHAIR_MODELS.concat(ROULETTE_WORLD_TABLE_HIDE).forEach(model => {
                const hash = mp.game.joaat(model);
                const handle = mp.game.object.getClosestObjectOfType(table.x, table.y, table.z, 16.0, hash, false, false, false);
                if (!isOurScriptTableHandle(handle)) hideObjectHandle(handle);
            });
        });
        try {
            mp.objects.forEachInStreamRange((obj) => {
                if (!obj || !obj.handle) return;
                if (isOurScriptTableHandle(obj.handle)) return;
                const isChair = ROULETTE_CHAIR_HASHES.indexOf(obj.model) !== -1;
                const isWorldTable = ROULETTE_WORLD_TABLE_HASHES.indexOf(obj.model) !== -1
                    || obj.model === ROULETTE_PLAIN_TABLE_HASH;
                if (!isChair && !isWorldTable) return;
                const pos = obj.position;
                if (!pos) return;
                const dx = pos.x - CASINO_HIDE_CENTER.x;
                const dy = pos.y - CASINO_HIDE_CENTER.y;
                if ((dx * dx + dy * dy) > 6400) return;
                hideObjectHandle(obj.handle);
            });
        } catch (e2) {}
        hideChairsOnSpawnedTables();
    } catch (e) {}
}

function hideChairsOnSpawnedTables() {
    RouletteTables.forEach(entry => {
        const tableObj = entry && entry.table;
        if (!tableObj) return;
        ["Chair_Base_01", "Chair_Base_02", "Chair_Base_03", "Chair_Base_04"].forEach(boneName => {
            try {
                const bone = tableObj.getBoneIndexByName(boneName);
                if (bone === -1 || bone == null) return;
                const pos = tableObj.getWorldPositionOfBone(bone);
                if (!pos) return;
                ROULETTE_CHAIR_MODELS.forEach(model => {
                    mp.game.entity.createModelHide(pos.x, pos.y, pos.z, 1.4, mp.game.joaat(model), true);
                    const handle = mp.game.object.getClosestObjectOfType(pos.x, pos.y, pos.z, 1.4, mp.game.joaat(model), false, false, false);
                    hideObjectHandle(handle);
                });
            } catch (e) {}
        });
    });
}

// casinoKeys.active = false; // скрываем нахой

mp.events.add('casinoKeys', (act, ...data) => {
    switch (act) {
        case 'setChips':
            global.casinoKeys.execute(`casinoKeys.setChips('${data[0]}', '${data[1]}')`);
            break;
        case 'setBet':
            global.casinoKeys.execute(`casinoKeys.setBet('${data[0]}', '${data[1]}')`);
            break;
        case 'setTime':
            global.casinoKeys.execute(`casinoKeys.setTime('${data[0]}', '${data[1]}')`);
            break;
        case 'toggleStart':
            global.casinoKeys.execute(`casinoKeys.toggleStart(${data[0]})`);
            break;
        case 'show':
			mp.events.call('showHUD', false);
			global.casinoKeys = mp.browsers.new('http://package/cef/Casino/UI/CasinoKeys/index.html');
			global.casinoKeys.active = true; // показываем
            global.casinoKeys.execute(`casinoKeys.show()`);
            break;
        case 'hide':
			mp.events.call('showHUD', true);
			// casinoKeys.active = false; // показываем
            global.casinoKeys.execute(`casinoKeys.hide()`);
			global.casinoKeys.active = false
			global.casinoKeys = null;
            break;
    }
});


mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@shared@dealer@");
mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@shared@player@");
mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@roulette@table");
mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@roulette@dealer");
mp.game.streaming.requestAnimDict("anim_casino_b@amb@casino@games@roulette@ped_male@seat_1@regular@01a@base");
mp.game.streaming.requestAnimDict("anim_casino_a@amb@casino@games@lucky7wheel@male");
mp.game.streaming.requestIpl("vw_casino_main");

var ballSoundID = []
mp.events.add('spin_wheel', function(tb, needSpins, endTable, endBall){
    try {
        RouletteTables[tb].table.forceAiAndAnimationUpdate();
    } catch (e) {}
    const ballPos = RouletteTables[tb].table.getWorldPositionOfBone(RouletteTables[tb].table.getBoneIndexByName("Roulette_Wheel"));
    RouletteTables[tb].ball.position = ballPos;

    RouletteTables[tb].ball.setCoordsNoOffset(ballPos.x, ballPos.y, ballPos.z, !1, !1, !1);
    const ballRot = RouletteTables[tb].table.getRotation(2);
    RouletteTables[tb].ball.setRotation(ballRot.x, ballRot.y, ballRot.z + 90, 2, !1)
	//RouletteTables[tb].ball.rotation = new mp.Vector3(0.0, 0.0, 0);
	
	RouletteTables[tb].ball.playAnim("intro_ball", "anim_casino_b@amb@casino@games@roulette@table", 1000.0, false, true, false, 0, 136704); // loop, freezeLastFrame, ?
    RouletteTables[tb].ball.forceAiAndAnimationUpdate();

    RouletteTables[tb].spins = 0;
	RouletteTables[tb].lastSpinTime = Date.now();
	RouletteTables[tb].spinStartedAt = Date.now();
	RouletteTables[tb].needSpins = needSpins;
	RouletteTables[tb].endTable = endTable;
    RouletteTables[tb].endBall = endBall;
    RouletteTables[tb].ended = false;
    
    if (CasinoPedsID[tb]) CasinoPedsID[tb].taskPlayAnim("anim_casino_b@amb@casino@games@roulette@dealer", "spin_wheel", 8.0, 1, -1, 2, 0.0, false, false, false);
	setTimeout(function () {
		ballSoundID[tb] = mp.game.invoke("0x430386FE9BF80B45");
		mp.game.audio.releaseSoundId(ballSoundID[tb]);
        mp.game.audio.playSoundFromEntity(ballSoundID[tb], "DLC_VW_ROULETTE_BALL_LOOP", RouletteTables[tb].ball.handle, "dlc_vw_table_games_sounds", true, 0);
    }, 8000);
    setTimeout(
		function()
		{
            if (CasinoPedsID[tb]) CasinoPedsID[tb].taskPlayAnim("anim_casino_b@amb@casino@games@roulette@dealer", "idle", 8.0, 1, -1, 1, 0.0, false, false, false);

		}, 8000
	);
});

mp.events.add('render', () => {
    if( blockControls){
        mp.game.controls.disableControlAction(0, 257, true); // стрельба
		mp.game.controls.disableControlAction(0, 22, true);
		mp.game.controls.disableControlAction(2, 25, true);
		mp.game.controls.disableControlAction(0, 23, true); // INPUT_ENTER
		
		mp.game.controls.disableControlAction(2, 24, true);
		mp.game.controls.disableControlAction(2, 69, true);
		mp.game.controls.disableControlAction(2, 70, true);
		mp.game.controls.disableControlAction(2, 92, true);

		mp.game.controls.disableControlAction(2, 140, true);
		mp.game.controls.disableControlAction(2, 141, true);
		mp.game.controls.disableControlAction(2, 263, true);
		mp.game.controls.disableControlAction(2, 264, true);

		mp.game.controls.disableControlAction(0, 21, true);
		mp.game.controls.disableControlAction(0, 23, true);
		mp.game.controls.disableControlAction(0, 32, true);
		mp.game.controls.disableControlAction(0, 33, true);
		mp.game.controls.disableControlAction(0, 34, true);
		mp.game.controls.disableControlAction(0, 35, true);
		
    }

});

mp.events.add('click', (x, y, upOrDown, leftOrRight) => {
    if (!setBet || !canDoBets || startRoullete || rouletteTable === null) return;
    if (upOrDown !== 'up' || leftOrRight !== 'left') return;

    const screenSpot = findClosestSpotOnScreen(x, y);
    if (screenSpot !== null) {
        applyChipSpot(screenSpot);
    } else {
        const tablePosition = getCursorTablePosition();
        if (!tablePosition) return;
        getClosestChipSpot(tablePosition);
    }
    if (closestChipSpot === null) return;

    mp.events.callRemote("server_make_roulette_bet", closestChipSpot);
});

mp.events.add('render', rouletteRender);
function rouletteRender() 
{

    
	for(var i=0; i < RouletteTables.length; i++)
	{
		const table = RouletteTables[i];
		if (!table || !table.ball) continue;

		if(table.ball.isPlayingAnim("anim_casino_b@amb@casino@games@roulette@table", "intro_ball", 3))
		{
			if(table.ball.getAnimCurrentTime("anim_casino_b@amb@casino@games@roulette@table", "intro_ball") > 0.99)
			{
                const ballPos = table.table.getWorldPositionOfBone(table.table.getBoneIndexByName("Roulette_Wheel"));
                const ballRot = table.table.getRotation(2);
				table.ball.position = new mp.Vector3(ballPos.x, ballPos.y, ballPos.z);
				table.ball.rotation = new mp.Vector3(ballRot.x,ballRot.y,ballRot.z + 90);
				table.ball.playAnim("loop_ball", "anim_casino_b@amb@casino@games@roulette@table", 1000.0, true, true, false, 0, 136704);
			}
		}

		if (!table.ended && table.spinStartedAt && table.needSpins)
		{
			const spinsDone = Math.floor((Date.now() - table.spinStartedAt) / 1100);
			if (spinsDone >= table.needSpins - 1)
			{
				try { table.ball.setAnimSpeed("anim_casino_b@amb@casino@games@roulette@table", "loop_ball", 0.70); } catch (e) {}
			}
			if (spinsDone >= table.needSpins)
			{
				table.ended = true;
                const ballPos = table.table.getWorldPositionOfBone(table.table.getBoneIndexByName("Roulette_Wheel"));
                const ballRot = table.table.getRotation(2);
				table.ball.position = new mp.Vector3(ballPos.x, ballPos.y, ballPos.z);
				table.ball.rotation = new mp.Vector3(ballRot.x,ballRot.y,ballRot.z + 90);
				table.ball.playAnim(table.endBall, "anim_casino_b@amb@casino@games@roulette@table", 1000.0, false, true, true, 0, 136704);
			}
		}
	}
}

mp.events.add('casinoBet', (val) => {
	enableRouletteBetting(val);
});

mp.events.add('casinoBetSync', (val) => {
    if (rouletteTable === null) return;
    mp.events.callRemote('serverSetRouletteBet', val);
});

mp.events.add('ExitMenu_casino', () => {
    closeRouletteSession(true);
});


mp.events.add('clean_chips', function( table){

    if (CasinoPedsID[table]) CasinoPedsID[table].taskPlayAnim("anim_casino_b@amb@casino@games@roulette@dealer", "clear_chips_intro", 3.0, 1.0, -1, 2, 0, false, false, false);

    for(let i = 0; i < betRoulette[table].length; i++)
    {
        if(betRoulette[table][i] != null)
        betRoulette[table][i].destroy();
    }

    betRoulette[table] = [];

    setTimeout(() => {
        if (CasinoPedsID[table]) CasinoPedsID[table].taskPlayAnim("anim_casino_b@amb@casino@games@roulette@dealer", "clear_chips_outro", 3.0, 1.0, -1, 2, 0, false, false, false);
    }, 1000);
});

mp.keys.bind(Keys.VK_ESCAPE, false, function () {
    if (rouletteTable !== null || casinoroullete) {
        closeRouletteSession(true);
    }
});

// mp.keys.bind(global.Keys.VK_OEM_3, false, function () { // ` key
//     if (chatActive || (global.menuOpened && mp.gui.cursor.visible)) return;
//     mp.gui.cursor.visible = !mp.gui.cursor.visible;
// });

mp.events.add('start_roulette', function(){
    startRoullete = true;
    canDoBets = false;
	closestChipSpot = null;
	clearTableMarkers();
	if (casinoroullete) casinoroullete.execute(`casino.setSpinning(true)`);
});

mp.events.add('stop_roulette', function(){
    startRoullete = false;
    canDoBets = true;
	if (casinoroullete) casinoroullete.execute(`casino.setSpinning(false);casino.rest()`);
    setBet = true;
    global.rouletteBettingActive = true;
    mp.gui.cursor.visible = true;
});

mp.events.add('bet_roulette', function(table, spot, chips){
    let tablePos = RouletteTablesPos[table];
    let betOffset = tableChipsOffsets[spot];
    if (!betOffset) return;
    let newCardPos = mp.game.object.getObjectOffsetFromCoords(tablePos.x, tablePos.y, tablePos.z, RouletteTablesHeading[table], betOffset[0], betOffset[1], betOffset[2]);
    const chipHash = mp.game.joaat('vw_prop_chip_100dollar_x1');
    if (!mp.game.streaming.hasModelLoaded(chipHash)) {
        mp.game.streaming.requestModel(chipHash);
    }
    const chip = mp.objects.new(chipHash, new mp.Vector3(newCardPos.x, newCardPos.y, newCardPos.z),
        {
            rotation: new mp.Vector3(0, 0, RouletteTablesHeading[table]),
            alpha: 255,
            dimension: 0,
        });
    if (chip) {
        try { chip.setCollision(false, false); } catch (e) {}
        betRoulette[table].push(chip);
    }
    closestChipSpot = null;
    clearTableMarkers();
    if (casinoroullete && Number(chips) > 0) casinoroullete.execute(`casino.showBet(${Number(chips)})`);
});

mp.events.add('bet_roulette_remove', function(table){
    const idx = (typeof table === 'number') ? table : rouletteTable;
    const clearOne = (t) => {
        if (!betRoulette[t]) return;
        for (let i = 0; i < betRoulette[t].length; i++) {
            if (betRoulette[t][i] != null) betRoulette[t][i].destroy();
        }
        betRoulette[t] = [];
    };
    if (idx == null) {
        for (let t = 0; t < betRoulette.length; t++) clearOne(t);
        return;
    }
    clearOne(idx);
});

mp.events.add('seat_to_roulette_table', function(table){
		localplayer.freezePosition(true);
		rouletteTable = table;
		setBet = false;
		createRouletteCamera(table);
		hideRouletteChairs();
		blockControls = true;
});

mp.events.add('exit_roulette', function(){
    resetRouletteCamera();
});

function getCameraHitCoord()
{
	let position = rouletteCamera.getCoord();
	let direction = rouletteCamera.getDirection();
	let farAway = new mp.Vector3((direction.x * 3) + position.x, (direction.y * 3) + position.y, (direction.z * 3) + position.z);
	
    let hitData = mp.raycasting.testPointToPoint(position, farAway);
   // mp.game.graphics.drawLine(position.x, position.y, position.z, farAway.x, farAway.y, farAway.z, 255, 0, 0, 255);
	if(hitData != undefined)
	{
		return hitData;
	}
	return null;
}

function getNormalizedVector(vector)
{
	let mag = Math.sqrt(vector.x * vector.x + vector.y * vector.y + vector.z * vector.z);
	vector.x = vector.x / mag;
	vector.y = vector.y / mag;
	vector.z = vector.z / mag;
	return vector;
}

function getCrossProduct(v1, v2)
{
	let vector = new mp.Vector3(0, 0, 0);
	vector.x = v1.y * v2.z - v1.z * v2.y;
	vector.y = v1.z * v2.x - v1.x * v2.z;
	vector.z = v1.x * v2.y - v1.y * v2.x;
	return vector;
}

let tableMarkers = [];
const tableMarkersOffsets =
{
	"0": [-0.137451171875, -0.146942138671875, 0.9449996948242188],
	"00": [-0.1387939453125, 0.10546875, 0.9449996948242188],
	"1": [-0.0560302734375, -0.1898193359375, 0.9449996948242188],
	"2": [-0.0567626953125, -0.024017333984375, 0.9449996948242188],
	"3": [-0.056884765625, 0.141632080078125, 0.9449996948242188],
	"4": [0.02392578125, -0.187347412109375, 0.9449996948242188],
	"5": [0.0240478515625, -0.02471923828125, 0.9449996948242188],
	"6": [0.02392578125, 0.1422119140625, 0.9449996948242188],
	"7": [0.1038818359375, -0.18902587890625, 0.9449996948242188],
	"8": [0.1044921875, -0.023834228515625, 0.9449996948242188],
	"9": [0.10546875, 0.1419677734375, 0.9449996948242188],
	"10": [0.18701171875, -0.188385009765625, 0.9449996948242188],
	"11": [0.18603515625, -0.0238037109375, 0.9449996948242188],
	"12": [0.1851806640625, 0.143157958984375, 0.9449996948242188],
	"13": [0.2677001953125, -0.18780517578125, 0.9449996948242188],
	"14": [0.26806640625, -0.02301025390625, 0.9449996948242188],
	"15": [0.26611328125, 0.143310546875, 0.9449996948242188],
	"16": [0.3497314453125, -0.18829345703125, 0.9449996948242188],
	"17": [0.349609375, -0.023101806640625, 0.9449996948242188],
	"18": [0.3497314453125, 0.142242431640625, 0.9449996948242188],
	"19": [0.4307861328125, -0.18829345703125, 0.9449996948242188],
	"20": [0.4312744140625, -0.02392578125, 0.9449996948242188],
	"21": [0.431884765625, 0.1416015625, 0.9449996948242188],
	"22": [0.51220703125, -0.188873291015625, 0.9449996948242188],
	"23": [0.5123291015625, -0.023773193359375, 0.9449996948242188],
	"24": [0.511962890625, 0.14215087890625, 0.9449996948242188],
	"25": [0.5931396484375, -0.18890380859375, 0.9449996948242188],
	"26": [0.59375, -0.023651123046875, 0.9449996948242188],
	"27": [0.59375, 0.14080810546875, 0.9449996948242188],
	"28": [0.67529296875, -0.189849853515625, 0.9449996948242188],
	"29": [0.6751708984375, -0.02337646484375, 0.9449996948242188],
	"30": [0.674560546875, 0.141845703125, 0.9449996948242188],
	"31": [0.756591796875, -0.18798828125, 0.9449996948242188],
	"32": [0.7547607421875, -0.0234375, 0.9449996948242188],
	"33": [0.7554931640625, 0.14263916015625, 0.9449996948242188],
	"34": [0.836669921875, -0.188323974609375, 0.9449996948242188],
	"35": [0.8365478515625, -0.0244140625, 0.9449996948242188],
	"36": [0.8359375, 0.14276123046875, 0.9449996948242188]
};

const tableChipsOffsets =
[
	[-0.154541015625, -0.150604248046875, 0.9449996948242188, ["0"]],
	[-0.1561279296875, 0.11505126953125, 0.9449996948242188, ["00"]],
	[-0.059326171875, -0.18701171875, 0.9449996948242188, ["1"]],
	[-0.058349609375, -0.019378662109375, 0.9449996948242188, ["2"]],
	[-0.0587158203125, 0.142059326171875, 0.9449996948242188, ["3"]],
	[0.02294921875, -0.1920166015625, 0.9449996948242188, ["4"]],
	[0.023193359375, -0.01947021484375, 0.9449996948242188, ["5"]],
	[0.024658203125, 0.147369384765625, 0.9449996948242188, ["6"]],
	[0.105224609375, -0.1876220703125, 0.9449996948242188, ["7"]],
	[0.1055908203125, -0.028472900390625, 0.9449996948242188, ["8"]],
	[0.10400390625, 0.147430419921875, 0.9449996948242188, ["9"]],
	[0.187744140625, -0.191802978515625, 0.9449996948242188, ["10"]],
	[0.1866455078125, -0.02667236328125, 0.9449996948242188, ["11"]],
	[0.1842041015625, 0.145965576171875, 0.9449996948242188, ["12"]],
	[0.2696533203125, -0.182464599609375, 0.9449996948242188, ["13"]],
	[0.265869140625, -0.027862548828125, 0.9449996948242188, ["14"]],
	[0.2667236328125, 0.138946533203125, 0.9449996948242188, ["15"]],
	[0.35009765625, -0.186126708984375, 0.9449996948242188, ["16"]],
	[0.348876953125, -0.027740478515625, 0.9449996948242188, ["17"]],
	[0.3497314453125, 0.14715576171875, 0.9449996948242188, ["18"]],
	[0.43212890625, -0.17864990234375, 0.9449996948242188, ["19"]],
	[0.4337158203125, -0.02508544921875, 0.9449996948242188, ["20"]],
	[0.430419921875, 0.138336181640625, 0.9449996948242188, ["21"]],
	[0.51416015625, -0.18603515625, 0.9449996948242188, ["22"]],
	[0.5135498046875, -0.02301025390625, 0.9449996948242188, ["23"]],
	[0.5146484375, 0.14239501953125, 0.9449996948242188, ["24"]],
	[0.59130859375, -0.192413330078125, 0.9449996948242188, ["25"]],
	[0.596923828125, -0.022216796875, 0.9449996948242188, ["26"]],
	[0.5924072265625, 0.14385986328125, 0.9449996948242188, ["27"]],
	[0.6749267578125, -0.187286376953125, 0.9449996948242188, ["28"]],
	[0.67431640625, -0.0262451171875, 0.9449996948242188, ["29"]],
	[0.6756591796875, 0.140594482421875, 0.9449996948242188, ["30"]],
	[0.7542724609375, -0.19415283203125, 0.9449996948242188, ["31"]],
	[0.7542724609375, -0.01898193359375, 0.9449996948242188, ["32"]],
	[0.75439453125, 0.1448974609375, 0.9449996948242188, ["33"]],
	[0.8392333984375, -0.18951416015625, 0.9449996948242188, ["34"]],
	[0.837646484375, -0.023468017578125, 0.9449996948242188, ["35"]],
	[0.8380126953125, 0.14227294921875, 0.9449996948242188, ["36"]],
	[-0.1368408203125, -0.02099609375, 0.9449996948242188, ["0","00"]],
	[-0.055419921875, -0.105804443359375, 0.9449996948242188, ["1","2"]],
	[-0.0567626953125, 0.058624267578125, 0.9449996948242188, ["2","3"]],
	[0.02587890625, -0.10498046875, 0.9449996948242188, ["4","5"]],
	[0.0244140625, 0.058837890625, 0.9449996948242188, ["5","6"]],
	[0.100341796875, -0.10382080078125, 0.9449996948242188, ["7","8"]],
	[0.1064453125, 0.06011962890625, 0.9449996948242188, ["8","9"]],
	[0.19189453125, -0.1060791015625, 0.9449996948242188, ["10","11"]],
	[0.1856689453125, 0.05438232421875, 0.9449996948242188, ["11","12"]],
	[0.27099609375, -0.10870361328125, 0.9449996948242188, ["13","14"]],
	[0.2667236328125, 0.058502197265625, 0.9449996948242188, ["14","15"]],
	[0.3463134765625, -0.107696533203125, 0.9449996948242188, ["16","17"]],
	[0.34814453125, 0.0556640625, 0.9449996948242188, ["17","18"]],
	[0.42822265625, -0.109130859375, 0.9449996948242188, ["19","20"]],
	[0.4302978515625, 0.0550537109375, 0.9449996948242188, ["20","21"]],
	[0.511474609375, -0.107421875, 0.9449996948242188, ["22","23"]],
	[0.512451171875, 0.0614013671875, 0.9449996948242188, ["23","24"]],
	[0.5980224609375, -0.107147216796875, 0.9449996948242188, ["25","26"]],
	[0.596435546875, 0.0574951171875, 0.9449996948242188, ["26","27"]],
	[0.673828125, -0.106903076171875, 0.9449996948242188, ["28","29"]],
	[0.6751708984375, 0.058685302734375, 0.9449996948242188, ["29","30"]],
	[0.7532958984375, -0.1102294921875, 0.9449996948242188, ["31","32"]],
	[0.750244140625, 0.06103515625, 0.9449996948242188, ["32","33"]],
	[0.834716796875, -0.108978271484375, 0.9449996948242188, ["34","35"]],
	[0.836181640625, 0.05828857421875, 0.9449996948242188, ["35","36"]],
	[-0.0167236328125, -0.187042236328125, 0.9449996948242188, ["1","4"]],
	[-0.0167236328125, -0.02154541015625, 0.9449996948242188, ["2","5"]],
	[-0.0164794921875, 0.140350341796875, 0.9449996948242188, ["3","6"]],
	[0.064453125, -0.1865234375, 0.9449996948242188, ["4","7"]],
	[0.06494140625, -0.01727294921875, 0.9449996948242188, ["5","8"]],
	[0.068603515625, 0.13873291015625, 0.9449996948242188, ["6","9"]],
	[0.144287109375, -0.184173583984375, 0.9449996948242188, ["7","10"]],
	[0.14501953125, -0.024139404296875, 0.9449996948242188, ["8","11"]],
	[0.14501953125, 0.136993408203125, 0.9449996948242188, ["9","12"]],
	[0.2291259765625, -0.18670654296875, 0.9449996948242188, ["10","13"]],
	[0.227783203125, -0.0242919921875, 0.9449996948242188, ["11","14"]],
	[0.2286376953125, 0.14398193359375, 0.9449996948242188, ["12","15"]],
	[0.308349609375, -0.18792724609375, 0.9449996948242188, ["13","16"]],
	[0.308837890625, -0.02374267578125, 0.9449996948242188, ["14","17"]],
	[0.3099365234375, 0.14410400390625, 0.9449996948242188, ["15","18"]],
	[0.39111328125, -0.192230224609375, 0.9449996948242188, ["16","19"]],
	[0.390869140625, -0.0189208984375, 0.9449996948242188, ["17","20"]],
	[0.39111328125, 0.146514892578125, 0.9449996948242188, ["18","21"]],
	[0.470947265625, -0.188690185546875, 0.9449996948242188, ["19","22"]],
	[0.4705810546875, -0.0205078125, 0.9449996948242188, ["20","23"]],
	[0.4725341796875, 0.140167236328125, 0.9449996948242188, ["21","24"]],
	[0.5491943359375, -0.189666748046875, 0.9449996948242188, ["22","25"]],
	[0.548095703125, -0.022552490234375, 0.9449996948242188, ["23","26"]],
	[0.553955078125, 0.1446533203125, 0.9449996948242188, ["24","27"]],
	[0.6324462890625, -0.191131591796875, 0.9449996948242188, ["25","28"]],
	[0.635498046875, -0.0224609375, 0.9449996948242188, ["26","29"]],
	[0.6392822265625, 0.139190673828125, 0.9449996948242188, ["27","30"]],
	[0.71533203125, -0.187042236328125, 0.9449996948242188, ["28","31"]],
	[0.7181396484375, -0.02447509765625, 0.9449996948242188, ["29","32"]],
	[0.7152099609375, 0.138153076171875, 0.9449996948242188, ["30","33"]],
	[0.7969970703125, -0.1904296875, 0.9449996948242188, ["31","34"]],
	[0.7955322265625, -0.024871826171875, 0.9449996948242188, ["32","35"]],
	[0.7960205078125, 0.137664794921875, 0.9449996948242188, ["33","36"]],
	[-0.0560302734375, -0.271240234375, 0.9449996948242188, ["1","2","3"]],
	[0.024658203125, -0.271392822265625, 0.9449996948242188, ["4","5","6"]],
	[0.1051025390625, -0.272125244140625, 0.9449996948242188, ["7","8","9"]],
	[0.1898193359375, -0.27001953125, 0.9449996948242188, ["10","11","12"]],
	[0.2696533203125, -0.271697998046875, 0.9449996948242188, ["13","14","15"]],
	[0.351318359375, -0.268096923828125, 0.9449996948242188, ["16","17","18"]],
	[0.4287109375, -0.269561767578125, 0.9449996948242188, ["19","20","21"]],
	[0.5098876953125, -0.2716064453125, 0.9449996948242188, ["22","23","24"]],
	[0.5960693359375, -0.271148681640625, 0.9449996948242188, ["25","26","27"]],
	[0.67724609375, -0.268524169921875, 0.9449996948242188, ["28","29","30"]],
	[0.7523193359375, -0.27227783203125, 0.9449996948242188, ["31","32","33"]],
	[0.8382568359375, -0.272125244140625, 0.9449996948242188, ["34","35","36"]],
	[-0.017333984375, -0.106170654296875, 0.9449996948242188, ["1","2","4","5"]],
	[-0.0162353515625, 0.060882568359375, 0.9449996948242188, ["2","3","5","6"]],
	[0.06591796875, -0.110107421875, 0.9449996948242188, ["4","5","7","8"]],
	[0.0653076171875, 0.060028076171875, 0.9449996948242188, ["5","6","8","9"]],
	[0.146484375, -0.10888671875, 0.9449996948242188, ["7","8","10","11"]],
	[0.1451416015625, 0.057159423828125, 0.9449996948242188, ["8","9","11","12"]],
	[0.22705078125, -0.1092529296875, 0.9449996948242188, ["10","11","13","14"]],
	[0.22802734375, 0.059356689453125, 0.9449996948242188, ["11","12","14","15"]],
	[0.307373046875, -0.1043701171875, 0.9449996948242188, ["13","14","16","17"]],
	[0.309814453125, 0.05584716796875, 0.9449996948242188, ["14","15","17","18"]],
	[0.3919677734375, -0.111083984375, 0.9449996948242188, ["16","17","19","20"]],
	[0.3924560546875, 0.0596923828125, 0.9449996948242188, ["17","18","20","21"]],
	[0.471923828125, -0.1044921875, 0.9449996948242188, ["19","20","22","23"]],
	[0.4698486328125, 0.060028076171875, 0.9449996948242188, ["20","21","23","24"]],
	[0.5531005859375, -0.106170654296875, 0.9449996948242188, ["22","23","25","26"]],
	[0.5546875, 0.059417724609375, 0.9449996948242188, ["23","24","26","27"]],
	[0.633544921875, -0.101531982421875, 0.9449996948242188, ["25","26","28","29"]],
	[0.6337890625, 0.0579833984375, 0.9449996948242188, ["26","27","29","30"]],
	[0.7156982421875, -0.106292724609375, 0.9449996948242188, ["28","29","31","32"]],
	[0.7158203125, 0.0604248046875, 0.9449996948242188, ["29","30","32","33"]],
	[0.7947998046875, -0.108642578125, 0.9449996948242188, ["31","32","34","35"]],
	[0.7952880859375, 0.059051513671875, 0.9449996948242188, ["32","33","35","36"]],
	[-0.099609375, -0.2711181640625, 0.9449996948242188, ["0","00","1","2","3"]],
	[-0.0147705078125, -0.27154541015625, 0.9449996948242188, ["1","2","3","4","5","6"]],
	[0.064697265625, -0.270263671875, 0.9449996948242188, ["4","5","6","7","8","9"]],
	[0.144775390625, -0.271209716796875, 0.9449996948242188, ["7","8","9","10","11","12"]],
	[0.226806640625, -0.27142333984375, 0.9449996948242188, ["10","11","12","13","14","15"]],
	[0.306396484375, -0.27142333984375, 0.9449996948242188, ["13","14","15","16","17","18"]],
	[0.3895263671875, -0.27099609375, 0.9449996948242188, ["16","17","18","19","20","21"]],
	[0.468017578125, -0.275238037109375, 0.9449996948242188, ["19","20","21","22","23","24"]],
	[0.5509033203125, -0.2738037109375, 0.9449996948242188, ["22","23","24","25","26","27"]],
	[0.6336669921875, -0.27386474609375, 0.9449996948242188, ["25","26","27","28","29","30"]],
	[0.7144775390625, -0.272186279296875, 0.9449996948242188, ["28","29","30","31","32","33"]],
	[0.7935791015625, -0.272918701171875, 0.9449996948242188, ["31","32","33","34","35","36"]],
	[0.0643310546875, -0.304718017578125, 0.9449996948242188, ["1","2","3","4","5","6","7","8","9","10","11","12"]], 
	[0.392822265625, -0.304779052734375, 0.9449996948242188, ["13","14","15","16","17","18","19","20","21","22","23","24"]],
	[0.712158203125, -0.30303955078125, 0.9449996948242188, ["25","26","27","28","29","30","31","32","33","34","35","36"]],
	[0.9222412109375, -0.185882568359375, 0.9449996948242188, ["1","4","7","10","13","16","19","22","25","28","31","34"]],
	[0.9229736328125, -0.0181884765625, 0.9449996948242188, ["2","5","8","11","14","17","20","23","26","29","32","35"]],
	[0.9248046875, 0.14849853515625, 0.9449996948242188, ["3","6","9","12","15","18","21","24","27","30","33","36"]],
	[-0.011474609375, -0.378875732421875, 0.9449996948242188, ["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17","18"]],
	[0.142822265625, -0.375732421875, 0.9449996948242188, ["2","4","6","8","10","12","14","16","18","20","22","24","26","28","30","32","34","36"]],
	[0.308349609375, -0.37542724609375, 0.9449996948242188, ["1","3","5","7","9","12","14","16","18","19","21","23","25","27","30","32","34","36"]],
	[0.4713134765625, -0.376861572265625, 0.9449996948242188, ["2","4","6","8","10","11","13","15","17","20","22","24","26","28","29","31","33","35"]],
	[0.6341552734375, -0.376495361328125, 0.9449996948242188, ["1","3","5","7","9","11","13","15","17","19","21","23","25","27","29","31","33","35"]],
	[0.7926025390625, -0.382232666015625, 0.9449996948242188, ["19","20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35","36"]]
];



function clearTableMarkers()
{
	for(var i=0; i < tableMarkers.length; i++)
	{
		tableMarkers[i].destroy();
	}
	tableMarkers = [];
}

function getSpotWorldPosition(spot)
{
    if (rouletteTable === null || !tableChipsOffsets[spot]) return null;
    return mp.game.object.getObjectOffsetFromCoords(
        RouletteTablesPos[rouletteTable].x,
        RouletteTablesPos[rouletteTable].y,
        RouletteTablesPos[rouletteTable].z,
        RouletteTablesHeading[rouletteTable],
        tableChipsOffsets[spot][0],
        tableChipsOffsets[spot][1],
        tableChipsOffsets[spot][2]
    );
}

function worldToScreen(x, y, z)
{
    try {
        const screen = mp.game.graphics.world3dToScreen2d(x, y, z);
        if (screen && typeof screen.x === 'number' && typeof screen.y === 'number') return screen;
    } catch (e) {}
    return null;
}

function normalizeCursor(screenX, screenY)
{
    const res = mp.game.graphics.getScreenActiveResolution(1, 1);
    let cursorX = Number(screenX);
    let cursorY = Number(screenY);
    if (!isFinite(cursorX) || !isFinite(cursorY)) return null;
    if (cursorX <= 1 && cursorY <= 1) {
        cursorX *= res.x;
        cursorY *= res.y;
    }
    if (cursorY > res.y * 0.78) return null;
    return { x: cursorX, y: cursorY, res };
}

function findClosestSpotOnScreen(screenX, screenY)
{
    if (rouletteTable === null) return null;
    const cursor = normalizeCursor(screenX, screenY);
    if (!cursor) return null;

    let bestSpot = null;
    let bestDist = 78;

    for (let i = 0; i < tableChipsOffsets.length; i++) {
        if (i > 37 && i < 142) continue;
        const world = getSpotWorldPosition(i);
        if (!world) continue;
        const screen = worldToScreen(world.x, world.y, world.z);
        if (!screen) continue;
        const dx = screen.x * cursor.res.x - cursor.x;
        const dy = screen.y * cursor.res.y - cursor.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < bestDist) {
            bestDist = dist;
            bestSpot = i;
        }
    }
    return bestSpot;
}

function applyChipSpot(spot)
{
    if (spot == closestChipSpot) return;
    closestChipSpot = spot;
    clearTableMarkers();
    if (spot == null || rouletteTable === null) return;

    let newBetPos = getSpotWorldPosition(spot);
    if (newBetPos) betCoords = newBetPos;

    for (let i = 0; i < tableChipsOffsets[spot][3].length; i++) {
        const key = tableChipsOffsets[spot][3][i];
        if (!tableMarkersOffsets[key]) continue;
        const newCardPos = mp.game.object.getObjectOffsetFromCoords(
            RouletteTablesPos[rouletteTable].x,
            RouletteTablesPos[rouletteTable].y,
            RouletteTablesPos[rouletteTable].z,
            RouletteTablesHeading[rouletteTable],
            tableMarkersOffsets[key][0],
            tableMarkersOffsets[key][1],
            tableMarkersOffsets[key][2]
        );
        if (key == "00" || key == "0") {
            const obj = mp.objects.new(269022546, new mp.Vector3(newCardPos.x, newCardPos.y, newCardPos.z), {rotation: new mp.Vector3(0, 0, RouletteTablesHeading[rouletteTable])});
            obj.setCollision(false, false);
            tableMarkers.push(obj);
        } else {
            tableMarkers.push(mp.objects.new(3267450776, new mp.Vector3(newCardPos.x, newCardPos.y, newCardPos.z), {rotation: new mp.Vector3(0, 0, RouletteTablesHeading[rouletteTable])}));
        }
    }
}

function getClosestChipSpot(vector)
{
	var spot = null;
	var prevDistance = 0.08;
	var dist = null;

	for(var i=0; i < tableChipsOffsets.length; i++)
	{
        if (i > 37 && i < 142) continue;
        let newCordPos = mp.game.object.getObjectOffsetFromCoords(RouletteTablesPos[rouletteTable].x, RouletteTablesPos[rouletteTable].y, RouletteTablesPos[rouletteTable].z, RouletteTablesHeading[rouletteTable], tableChipsOffsets[i][0], tableChipsOffsets[i][1], tableChipsOffsets[i][2]);
        dist = mp.game.gameplay.getDistanceBetweenCoords(vector.x, vector.y, vector.z, newCordPos.x, newCordPos.y,newCordPos.z, false);

        if(dist <= prevDistance)
		{
			spot = i;
            prevDistance = dist;
		}
	}

    applyChipSpot(spot);
}

mp.events.add('render', function updateRouletteHoverSpot() {
    if (!setBet || !canDoBets || startRoullete || rouletteTable === null || !mp.gui.cursor.visible) return;
    const cursor = mp.gui.cursor.position;
    const x = cursor && (cursor[0] !== undefined ? cursor[0] : cursor.x);
    const y = cursor && (cursor[1] !== undefined ? cursor[1] : cursor.y);
    applyChipSpot(findClosestSpotOnScreen(x, y));
});
/*

mp.keys.bind(0x09, false, function () { // change bet
    if (!loggedin || chatActive || global.menuCheck() || cuffed || localplayer.getVariable('InDeath') == true) return;

    mp.events.callRemote('serverChangeRouletteBet');
    
    lastCheck = new Date().getTime();
});*/
