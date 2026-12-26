// PETROL //

const VEHICLE_TANK_BY_CLASS = {
	[-1]: 100,
	0: 120,
	1: 150,
	2: 200,
	3: 100,
	4: 130,
	5: 150,
	6: 100,
	7: 150,
	8: 100,
	9: 200,
	10: 150,
	11: 150,
	12: 150,
	13: 1,
	14: 300,
	15: 400,
	16: 500,
	17: 130,
	18: 200,
	19: 150,
	20: 150,
};

let petrolHudWasVisible = true;
let petrolOpenGen = 0;
global.petrolMenuOpen = false;

const getVehicleMaxFuel = (vehicle) => {
	if (!vehicle || !mp.vehicles.exists(vehicle)) return 100;
	const vehicleClass = vehicle.getClass();
	return VEHICLE_TANK_BY_CLASS[vehicleClass] !== undefined
		? VEHICLE_TANK_BY_CLASS[vehicleClass]
		: 100;
};

const hideGameHud = () => {
	petrolHudWasVisible = global.showhud !== false;
	mp.events.call('showHUD', false);
};

const restoreGameHud = () => {
	mp.events.call('showHUD', petrolHudWasVisible);
};

const buildPetrolViewData = (pricePerLiter, maxLiters) => {
	let litersToFill = Number(maxLiters);
	if (!litersToFill || isNaN(litersToFill)) {
		const vehicle = global.localplayer.vehicle;
		const currentFuel = Number(global.Petrol) || 0;
		const tank = getVehicleMaxFuel(vehicle);
		litersToFill = Math.max(0, tank - currentFuel);
	}

	return {
		pricePerLiter: Number(pricePerLiter) || 5,
		liters: 0,
		maxLiters: Math.max(0, litersToFill),
		openId: Date.now(),
	};
};

const resetPetrolCef = () => {
	mp.gui.emmit('window.petrol && window.petrol.reset && window.petrol.reset();');
};

const closePetrolMenu = () => {
	petrolOpenGen++;
	global.petrolMenuOpen = false;
	if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
	resetPetrolCef();
	global.menuClose();
	mp.gui.emmit('window.router.setHud();');
	mp.gui.emmit('document.body.classList.remove("lifehud-embedded-menu-front");');
	restoreGameHud();
};

const openPetrolMenu = async (pricePerLiter, maxLiters, gen) => {
	const viewData = buildPetrolViewData(pricePerLiter, maxLiters);

	mp.gui.emmit('document.body.classList.remove("lifehud-embedded-menu-front");');
	mp.gui.emmit(`window.router.setHud();`);
	await global.wait(50);
	if (gen !== petrolOpenGen) return;

	global.menuOpen();
	if (typeof global.ensureCefMouseInput === 'function')
		global.ensureCefMouseInput();

	mp.gui.emmit(`window.router.setView("PlayerGasStation", ${JSON.stringify(viewData)});`);

	await global.wait(80);
	if (gen !== petrolOpenGen) return;

	mp.gui.emmit(`window.router.setViewData(${JSON.stringify(viewData)});`);
	mp.gui.emmit(`window.petrol && window.petrol.setData && window.petrol.setData(${JSON.stringify(viewData)});`);

	if (typeof global.ensureCefMouseInput === 'function')
		global.ensureCefMouseInput();
};

gm.events.add('openPetrol', async (pricePerLiter, maxLiters) => {
	try
	{
		if (global.petrolMenuOpen) {
			closePetrolMenu();
			await global.wait(80);
		}

		petrolOpenGen++;
		const gen = petrolOpenGen;

		if (global.menuCheck && global.menuCheck()) {
			global.menuClose();
			await global.wait(50);
			if (gen !== petrolOpenGen) return;
		}

		global.petrolMenuOpen = true;
		hideGameHud();
		if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);

		await openPetrolMenu(pricePerLiter, maxLiters, gen);
		if (gen !== petrolOpenGen) return;

		gm.discord(translateText("Заправляется"));
	}
	catch (e) 
	{
		global.petrolMenuOpen = false;
		mp.events.callRemote("client_trycatch", "vehicle/petrol", "openPetrol", e.toString());
	}
});

gm.events.add('petrol', (data, payType) => {
	try
	{
		mp.events.callRemote('petrol', data, Number(payType) || 0);
		closePetrolMenu();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/petrol", "petrol", e.toString());
	}
});

gm.events.add('petrol.full', () => {
	try
	{
		mp.events.callRemote('petrol', 9999);
		closePetrolMenu();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/petrol", "petrol", e.toString());
	}
});

gm.events.add('petrol.gov', () => {
	try
	{
		mp.events.callRemote('petrol', 99999);
		closePetrolMenu();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/petrol", "petrol.gov", e.toString());
	}
});

gm.events.add('closePetrol', () => {
	try
	{
		closePetrolMenu();
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "vehicle/petrol", "closePetrol", e.toString());
	}
});
