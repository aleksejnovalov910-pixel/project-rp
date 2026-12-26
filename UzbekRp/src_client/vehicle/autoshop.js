// AUTO SHOP //
let autoColors = [translateText("Белый"), translateText("Черный"), translateText("Красный"), translateText("Оранжевый"), translateText("Желтый"), translateText("Зеленый"), translateText("Голубой"), "Синий", translateText("Фиолетовый")];
let autoModels = null;

let buyMetodName = "";

let colors = {};
colors[translateText("Белый")] = [225, 225, 225];
colors[translateText("Черный")] = [0, 0, 0];
colors[translateText("Красный")] = [230, 0, 0];
colors[translateText("Оранжевый")] = [255, 115, 0];
colors[translateText("Желтый")] = [240, 240, 0];
colors[translateText("Зеленый")] = [0, 230, 0];
colors[translateText("Голубой")] = [0, 205, 255];
colors["Синий"] = [0, 0, 230];
colors[translateText("Фиолетовый")] = [190, 60, 165];

let auto = {
    model: null,
    color: null,
    entity: null,
}

let selectSpawn = 0;
/** Active preview pad: [x, y, z, heading]. Set by openAuto from server. */
let spawnPad = [-973.6858, -3005.5195, 14.035086, 60.0];

const spawnCar = [
	[-973.6858, -3005.5195, 14.035086, 60.0],
];

const pad = () => (spawnPad && spawnPad.length >= 4 ? spawnPad : spawnCar[selectSpawn] || spawnCar[0]);

const placePreviewVehicle = (entity, p) => {
	if (!entity || !mp.vehicles.exists(entity) || !p) return;
	let posZ = mp.game.gameplay.getGroundZFor3dCoord(p[0], p[1], p[2] + 5.0, 0.0, false);
	const indoor = !posZ || Math.abs(posZ - p[2]) > 3;
	if (indoor) posZ = p[2];
	entity.setCoordsNoOffset(p[0], p[1], posZ + 0.05, false, false, false);
	entity.setRotation(0, 0, p[3], 2, true);
	if (!indoor) entity.setOnGroundProperly();
	entity.setForwardSpeed(0);
	entity.freezePosition(true);
	entity.setInvincible(true);
	entity.setDirtLevel(0.0);
};

const spawnPreviewVehicle = async (modelName) => {
	const p = pad();
	await global.loadModel(modelName);
	if (auto.entity != null && mp.vehicles.exists(auto.entity)) {
		try { auto.entity.destroy(); } catch (e) {}
		auto.entity = null;
	}
	auto.entity = mp.vehicles.new(mp.game.joaat(modelName), new mp.Vector3(p[0], p[1], p[2]), {
		heading: p[3],
		numberPlate: 'AUTOROOM',
		alpha: 255,
		color: [[0, 0, 0], [0, 0, 0]],
		locked: false,
		engine: false,
		dimension: localplayer.dimension
	});
	await global.IsLoadEntity(auto.entity);
	placePreviewVehicle(auto.entity, p);
	if (auto.color && colors[auto.color]) {
		auto.entity.setCustomPrimaryColour(colors[auto.color][0], colors[auto.color][1], colors[auto.color][2]);
		auto.entity.setCustomSecondaryColour(colors[auto.color][0], colors[auto.color][1], colors[auto.color][2]);
	}
	if (global.cameraInfo && global.cameraInfo.init)
		global.cameraPosition.poistionPoint = auto.entity.position;
	return auto.entity;
};

global.AirCarList = [
	mp.game.joaat("akula"),
	mp.game.joaat("annihilator"),
	mp.game.joaat("annihilator2"),
	mp.game.joaat("buzzard"),
	mp.game.joaat("buzzard2"),
	mp.game.joaat("cargobob"),
	mp.game.joaat("cargobob2"),
	mp.game.joaat("cargobob3"),
	mp.game.joaat("cargobob4"),
	mp.game.joaat("frogger"),
	mp.game.joaat("frogger"),
	mp.game.joaat("havok"),
	mp.game.joaat("hunter"),
	mp.game.joaat("maverick"),
	mp.game.joaat("savage"),
	mp.game.joaat("seasparrow"),
	mp.game.joaat("seasparrow2"),
	mp.game.joaat("seasparrow3"),
	mp.game.joaat("skylift"),
	mp.game.joaat("supervolito"),
	mp.game.joaat("supervolito2"),
	mp.game.joaat("swift"),
	mp.game.joaat("swift2"),
	mp.game.joaat("valkyrie"),
	mp.game.joaat("valkyrie2"),
	mp.game.joaat("volatus"),
]


const getSpawn = (hashModel) => {

	let isAir = global.AirCarList.includes(hashModel);
	/*AirCarList.forEach((model) => {
		if (hashModel === mp.game.joaat(model))
			isAir = true;
	})*/

	if (!isAir) {
		isAir = selectSpawn !== 0;
		selectSpawn = 0;
	} else {
		isAir = selectSpawn !== 1;
		selectSpawn = 1;
	}

	return isAir;
}

gm.events.add('auto', async (act, index) => {
	try
	{
		if (auto.entity == null || !mp.vehicles.exists(auto.entity)) return;
		switch (act) {
			case "model":
				auto.model = autoModels[index].modelName;
				await spawnPreviewVehicle(auto.model);
				break;
			case "color":
				auto.color = autoColors[index];
				auto.entity.setCustomPrimaryColour(colors[autoColors[index]][0], colors[autoColors[index]][1], colors[autoColors[index]][2]);
				auto.entity.setCustomSecondaryColour(colors[autoColors[index]][0], colors[autoColors[index]][1], colors[autoColors[index]][2]);
				break;
			case "rotate": {
				// Orbit camera around the car (car stays fixed)
				const delta = Number(index) || 0;
				if (!delta || !global.cameraInfo) break;
				global.cameraInfo.polarAngleDeg = (global.cameraInfo.polarAngleDeg || 0) + delta * 0.35;
				if (global.cameraInfo.polarAngleDeg >= 360) global.cameraInfo.polarAngleDeg = 0;
				if (global.cameraInfo.polarAngleDeg < 0) global.cameraInfo.polarAngleDeg = 360;
				break;
			}
		}
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "auto", e.toString());
	}
});

gm.events.add('buyAuto', (id) => {
	try
	{
		if(new Date().getTime() - global.lastCheck < 50) return; 
		global.lastCheck = new Date().getTime();
		const payId = parseInt(id, 10) || 0;
		if (payId < 1 || payId > 3 || !auto.model) return;
		const colorName = typeof auto.color === 'number' ? autoColors[auto.color] : (auto.color || autoColors[0]);
		mp.events.callRemote(buyMetodName, auto.model, colorName, payId);
		destroyAutoShop ();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "buyAuto", e.toString());
	}
});

gm.events.add('client.carroom.exit', () => {
	try
	{
		if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
		global.isAutoShopOpen = false;
		global.menuClose();
		mp.gui.emmit(`window.router.setHud();`);
		mp.events.call('showHUD', autoShopHudWasVisible);
		global.cameraManager.stopCamera();
		spectateInfo = false;
		if (auto.entity != null && mp.vehicles.exists(auto.entity)) {
			auto.entity.destroy();
			auto.entity = null;
		}
	}
	catch (e)
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "client.carroom.exit", e.toString());
	}
});

gm.events.add('closeAuto', () => {
	try
	{
		if(new Date().getTime() - global.lastCheck < 50) return; 
		global.lastCheck = new Date().getTime();    
		mp.events.callRemote('carroomCancel');
		destroyAutoShop ();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "closeAuto", e.toString());
	}
});

gm.events.add('testDrive', (type) => {
	try
	{
		if(new Date().getTime() - global.lastCheck < 50) return; 
		global.lastCheck = new Date().getTime(); 
		mp.events.callRemote('testDrive', auto.model, auto.color, type);
		destroyAutoShop ();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "testDrive", e.toString());
	}
});

gm.events.add('startTestDrive', async (vehicle) => {
	try
	{
		if (!vehicle) return;
		await global.IsLoadEntity (vehicle);//TODO
		mp.events.call('notify', 1, 9, translateText("Вы получили транспортное средство на тест-драйв. Тест-драйв будет окончен через 2 минуты или при выходе из транспортного средства."), 10000);
		if (vehicle && vehicle.handle !== 0)
			global.localplayer.setIntoVehicle(vehicle.handle, -1);
		//global.FadeScreen (false, 1500);
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "startTestDrive", e.toString());
	}
});

gm.events.add('setIntoVehicle', async (vehicle, seat, callRemote = false) => {
	try
	{
		await global.IsLoadEntity (vehicle);
		if (vehicle && vehicle.handle !== 0) {
			global.localplayer.setIntoVehicle(vehicle.handle, seat);
			if (callRemote && typeof callRemote === "string")
				mp.events.callRemote(callRemote);
		}
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "setIntoVehicle", e.toString());
	}
});

const destroyAutoShop = () => {
	try
	{
		if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
		global.isAutoShopOpen = false;
		global.menuClose();
		mp.gui.emmit(`window.router.setHud();`);
		mp.events.call('showHUD', autoShopHudWasVisible);
		global.cameraManager.stopCamera ();
		spectateInfo = false;
		try {
			global.localplayer.setAlpha(255);
			global.localplayer.freezePosition(false);
		} catch (e) {}
		if (auto.entity == null) return;
		auto.entity.destroy();
		auto.entity = null;
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "destroyAutoShop", e.toString());
	}
};

let spectateInfo = false;
let autoShopHudWasVisible = true;

const VEHICLE_TANK_BY_CLASS = {
	[-1]: 100, 0: 120, 1: 150, 2: 200, 3: 100, 4: 130, 5: 150, 6: 100, 7: 150, 8: 100,
	9: 200, 10: 150, 11: 150, 12: 150, 13: 1, 14: 300, 15: 400, 16: 500, 17: 130, 18: 200, 19: 150, 20: 150,
};

const VEHICLE_CLASS_LABEL = {
	0: 'Компакт', 1: 'Седан', 2: 'Внедорожник', 3: 'Купе', 4: 'Маслкар', 5: 'Спорт',
	6: 'Классика', 7: 'Суперкар', 8: 'Мото', 9: 'Оффроуд', 10: 'Пром', 11: 'Служебный',
	12: 'Фургон', 14: 'Лодка', 15: 'Вертолёт', 16: 'Самолёт', 17: 'Сервис', 18: 'Экстренный', 19: 'Военный', 20: 'Коммерческий',
};

const getModelShopStats = (modelName) => {
	const hash = mp.game.joaat(modelName);
	let vehicleClass = 1;
	try {
		if (typeof mp.game.vehicle.getVehicleClassFromName === 'function')
			vehicleClass = mp.game.vehicle.getVehicleClassFromName(hash);
	} catch (e) {}

	const speed = Number((mp.game.vehicle.getVehicleModelMaxSpeed(hash) * 3.6).toFixed(1));
	const boost = Number((mp.game.vehicle.getVehicleModelAcceleration(hash)).toFixed(2));

	return {
		speed,
		boost,
		traction: Number(Math.min(boost * 2.5, 2.8).toFixed(2)),
		braking: Number(Math.min(boost * 1.8, 1.5).toFixed(2)),
		fuelTank: VEHICLE_TANK_BY_CLASS[vehicleClass] || 100,
		className: VEHICLE_CLASS_LABEL[vehicleClass] || 'Эконом',
	};
};

gm.events.add('openAuto', async (models, prices, gosPrices, bagageSlots, _buyMetodName, isDonate = false, bagageWeights = '[]', sx = null, sy = null, sz = null, sh = null) => {
	try
	{
		if (global.menuCheck()) return;
		if (typeof global.cefPrepareForMenu === 'function')
			global.cefPrepareForMenu();
		buyMetodName = _buyMetodName;
		if (sx != null && sy != null && sz != null)
			spawnPad = [Number(sx), Number(sy), Number(sz), Number(sh != null ? sh : 0)];
		else
			spawnPad = spawnCar[0].slice();
		autoShopHudWasVisible = global.showhud !== false;
		mp.events.call('showHUD', false);
		if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);
		global.isAutoShopOpen = true;
		global.menuOpen(true);
		mp.gui.cursor.visible = true;
		mp.gui.cursor.show(true, true);
		mp.gui.emmit(`window.router.setView("BusinessAutoShop")`);
		gm.discord(translateText("В автосалоне"));
		models = JSON.parse(models);
		prices = JSON.parse(prices);
		gosPrices = JSON.parse(gosPrices);
		bagageSlots = JSON.parse(bagageSlots);
		try { bagageWeights = JSON.parse(bagageWeights); } catch (e) { bagageWeights = []; }
		autoModels = [];
		models.forEach((value, index) => {
			const stats = getModelShopStats(value);
			const slots = bagageSlots[index];
			const trunkWeight = bagageWeights[index] != null ? bagageWeights[index] : (Number(slots) > 0 ? Number(slots) * 10 : 250);
			autoModels = [
				...autoModels, {
					index: index,
					modelName: value,
					price: prices[index],
					gosPrice: gosPrices[index],
					speed: stats.speed,
					boost: stats.boost,
					traction: stats.traction,
					braking: stats.braking,
					fuelTank: stats.fuelTank,
					className: stats.className,
					seat: Math.round(mp.game.vehicle.getVehicleModelMaxNumberOfPassengers(mp.game.joaat(value))),
					invslots: slots,
					invweight: trunkWeight
				}
			];
		});
		const p0 = pad();
		global.localplayer.position = new mp.Vector3(p0[0], p0[1], p0[2]);
		await global.wait(50);
		let hasOrganization = global.organizationId > 0;
		if (!hasOrganization) {
			try {
				const orgVar = parseInt(global.localplayer.getVariable('organization'), 10) || 0;
				if (orgVar > 0) hasOrganization = true;
			} catch (e) {}
		}
		mp.gui.emmit(`window.authShop.data(${JSON.stringify(JSON.stringify(autoModels))}, ${isDonate ? 'true' : 'false'}, ${hasOrganization ? 'true' : 'false'});`);

		// Preview only the model — ped stays away from the vehicle.
		try {
			global.localplayer.setCoordsNoOffset(
				p0[0] + 8.0,
				p0[1],
				p0[2] + 1.0,
				false, false, false
			);
			global.localplayer.setAlpha(0);
			global.localplayer.freezePosition(true);
		} catch (e) {}

		auto.color = autoColors[0];
		auto.model = autoModels[0].modelName;
		await spawnPreviewVehicle(auto.model);
		global.createCamera ("autoshop", auto.entity);
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/autoshop", "openAuto", e.toString());
	}
});