let hammerwarCenterBlip = null;
let hammerwarVehicleBlip = null;

function clearHammerWarVisuals() {
	if (hammerwarCenterBlip != null) {
		try { hammerwarCenterBlip.destroy(); } catch (e) {}
		hammerwarCenterBlip = null;
	}
	if (hammerwarVehicleBlip != null) {
		try { hammerwarVehicleBlip.destroy(); } catch (e) {}
		hammerwarVehicleBlip = null;
	}
}

function parseZoneCenter(a, b, c, d, e, f, g, h, minZ, maxZ) {
	// New API: 4 corners XY + minZ/maxZ → center of box
	if (typeof a === 'number' && typeof h === 'number') {
		const xs = [Number(a), Number(c), Number(e), Number(g)];
		const ys = [Number(b), Number(d), Number(f), Number(h)];
		const z = (Number(minZ) + Number(maxZ)) * 0.5;
		return new mp.Vector3(
			(xs[0] + xs[1] + xs[2] + xs[3]) * 0.25,
			(ys[0] + ys[1] + ys[2] + ys[3]) * 0.25,
			z
		);
	}
	// Legacy: position (+ optional radius ignored)
	if (a instanceof mp.Vector3) return a;
	return new mp.Vector3(Number(a.x || a[0]), Number(a.y || a[1]), Number(a.z || a[2]));
}

// Zone awareness: center blip on pause/big map only — NO world polygon, NO radar area square
gm.events.add('createHammerWarBlip', function (a, b, c, d, e, f, g, h, minZ, maxZ) {
	clearHammerWarVisuals();

	const center = parseZoneCenter(a, b, c, d, e, f, g, h, minZ, maxZ);

	hammerwarCenterBlip = mp.blips.new(757, center, {
		name: translateText('ВЗХ'),
		scale: 1.15,
		color: 1,
		alpha: 255,
		drawDistance: 100,
		shortRange: false,
		rotation: 0,
		dimension: -1,
	});
});

gm.events.add('createHammerWarVehicleBlip', function (x, y, z) {
	if (hammerwarVehicleBlip != null) {
		try { hammerwarVehicleBlip.destroy(); } catch (e) {}
		hammerwarVehicleBlip = null;
	}
	hammerwarVehicleBlip = mp.blips.new(225, new mp.Vector3(Number(x), Number(y), Number(z)), {
		name: translateText('Хаммер ВЗХ'),
		scale: 1.0,
		color: 1,
		alpha: 255,
		shortRange: false,
		dimension: -1,
	});
});

gm.events.add('deleteHammerWarVehicleBlip', function () {
	if (hammerwarVehicleBlip != null) {
		try { hammerwarVehicleBlip.destroy(); } catch (e) {}
		hammerwarVehicleBlip = null;
	}
});

gm.events.add('deleteHammerWarBlip', function () {
	clearHammerWarVisuals();
});

function applyVzxVehicleProofs(vehicle) {
	if (!vehicle || !mp.vehicles.exists(vehicle)) return;
	if (!vehicle.getVariable || !vehicle.getVariable('vzx')) return;
	try {
		vehicle.setTyresCanBurst(false);
	} catch (e) {}
	try {
		const body = Number(vehicle.getVariable('vzx_bodyHealth') || 4000);
		const engine = Number(vehicle.getVariable('vzx_engineHealth') || 4000);
		if (vehicle.setBodyHealth) vehicle.setBodyHealth(body);
		if (vehicle.setEngineHealth) vehicle.setEngineHealth(engine);
		if (vehicle.setHealth) vehicle.setHealth(Math.min(1000, body));
	} catch (e) {}
}

mp.events.add('entityStreamIn', (entity) => {
	if (entity && entity.type === 'vehicle') applyVzxVehicleProofs(entity);
});

setInterval(() => {
	try {
		const veh = mp.players.local.vehicle;
		if (veh) applyVzxVehicleProofs(veh);
	} catch (e) {}
}, 2000);
