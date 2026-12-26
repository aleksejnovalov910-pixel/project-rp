const localPlayer = mp.players.local;
let speedLimitActive = false;
let shootSlowUntil = 0;
let shootMaxKmh = 200;
let lastTruckHp = null;

const isSupplyTruck = (veh) =>
	veh && (veh.getVariable('IS_SUPPLY_TRUCK') || veh.getVariable('IS_ANALGESIC_TRUCK'));

const truckHasDriver = (truck) => {
	try {
		const driver = truck.getPedInSeat(-1);
		return !!driver && driver !== 0;
	} catch (e) {
		return false;
	}
};

const applyShootSlow = (veh) => {
	shootMaxKmh = Math.max(10, (shootMaxKmh || 200) - 15);
	shootSlowUntil = Date.now() + 8000;
	try {
		veh.setMaxSpeed(shootMaxKmh / 3.6);
	} catch (e) {}
};

mp.events.add('render', () => {
	if (!global.loggedin) return;

	let nearest = null;
	let nearestDist = 9999;
	mp.vehicles.forEachInStreamRange((veh) => {
		if (!isSupplyTruck(veh)) return;
		const d = global.getDistance(localPlayer.position, veh.position);
		if (d < nearestDist) {
			nearestDist = d;
			nearest = veh;
		}
	});

	const now = Date.now();

	if (nearest) {
		const dist = nearestDist;
		const hasDriver = truckHasDriver(nearest);
		let maxKmh = 1000;

		if (dist < 100) {
			maxKmh = Math.min(maxKmh, 60);

			if (localPlayer.vehicle === nearest) {
				let vehiclesInFront = 0;
				const truckPos = nearest.position;
				const truckForward = nearest.getForwardVector();
				mp.vehicles.forEachInStreamRange((v) => {
					if (v === nearest) return;
					const vPos = v.position;
					const distToV = global.getDistance(truckPos, vPos);
					if (distToV >= 15) return;
					const rel = { x: vPos.x - truckPos.x, y: vPos.y - truckPos.y };
					const dot = rel.x * truckForward.x + rel.y * truckForward.y;
					if (dot > 0) vehiclesInFront++;
				});

				if (vehiclesInFront >= 4) {
					maxKmh = 0;
					if (!nearest.getVariable('ROADBLOCK_ACTIVE')) {
						mp.events.callRemote('server.supply.roadblock', true);
					}
				} else if (nearest.getVariable('ROADBLOCK_ACTIVE')) {
					mp.events.callRemote('server.supply.roadblock', false);
				}
			}
		}

		if (dist < 30 && !hasDriver && localPlayer.vehicle) {
			const ratio = dist / 30;
			maxKmh = Math.min(maxKmh, 60 * ratio);
		}

		if (localPlayer.vehicle === nearest) {
			let hp = null;
			try {
				hp = nearest.getHealth();
			} catch (e) {}
			if (hp != null && lastTruckHp != null && hp < lastTruckHp - 1) {
				applyShootSlow(nearest);
			}
			lastTruckHp = hp;
		} else {
			lastTruckHp = null;
		}

		if (localPlayer.vehicle === nearest && now < shootSlowUntil) {
			maxKmh = Math.min(maxKmh, shootMaxKmh);
		}

		if (localPlayer.vehicle && maxKmh < 1000) {
			localPlayer.vehicle.setMaxSpeed(Math.max(0, maxKmh) / 3.6);
			speedLimitActive = true;
		}
	} else {
		lastTruckHp = null;
		if (speedLimitActive) {
			if (localPlayer.vehicle) localPlayer.vehicle.setMaxSpeed(1000);
			speedLimitActive = false;
		}
	}

	if (now >= shootSlowUntil && shootMaxKmh < 200) {
		shootMaxKmh = Math.min(200, shootMaxKmh + 5);
	}
});
