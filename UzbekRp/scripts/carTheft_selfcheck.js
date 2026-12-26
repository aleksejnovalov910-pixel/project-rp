/**
 * Runnable check: CarTheft cleanup + ProstituteMission spawn rules.
 * node scripts/carTheft_selfcheck.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const carTheftCs = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Fractions/CarTheft.cs'), 'utf8');
const carTheftJs = fs.readFileSync(path.join(root, 'src_client/fractions/carTheft.js'), 'utf8');
const prostCs = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Fractions/ProstituteMission.cs'), 'utf8');
const prostJs = fs.readFileSync(path.join(root, 'src_client/fractions/prostituteMission.js'), 'utf8');
const gmenu = fs.readFileSync(path.join(root, 'client_packages/interface/lifehud/GMenu/js/gMenuConfig.js'), 'utf8');
const doorHack = fs.readFileSync(path.join(root, 'src_cef/src/views/player/doorHack/index.svelte'), 'utf8');

function must(cond, msg) {
    if (!cond) throw new Error(msg);
}

must(/PlayerCooldownSeconds = 5400/.test(carTheftCs), 'player CD 90m');
must(/SpawnCooldownSeconds = 1800/.test(carTheftCs), 'spawn CD 30m');
must(/MissionDurationSeconds = 3600/.test(carTheftCs), 'mission 1h');
must(/CriminalReward = 7500/.test(carTheftCs), 'criminal 7500');
must(/PolicePersonalReward = 2500/.test(carTheftCs), 'police personal 2500');
must(/PoliceFractionReward = 2500/.test(carTheftCs), 'police frac 2500');
must(/server_carTheft_hackEnd/.test(carTheftCs), 'hackEnd remote');
must(/client_carTheft_hackStart/.test(carTheftCs), 'hackStart client');
must(!/ApplyWantedIfNoMask|setPlayerWantedLevel/.test(carTheftCs), 'no wanted in car theft');
must(/clearWaypoint/.test(carTheftCs), 'cleanup clears waypoint');
must(/deleteWorkBlip/.test(carTheftCs), 'cleanup clears work blip');
must(!/createWorkBlip", deliveryPos\.X/.test(carTheftCs), 'no broken createWorkBlip args');
must(/clearWaypoint/.test(carTheftJs), 'client clears waypoint on delivery hide');
must(/createWorkBlip', pos, 1, 1/.test(carTheftJs), 'client createWorkBlip uses Vector3');
must(/destroySearchZone/.test(carTheftJs) && /deliveryBlip/.test(carTheftJs), 'delivery clears search zone');
must(/server_carTheft_crack/.test(gmenu), 'gmenu action');
must(!/server_vehicleTheft_crack/.test(gmenu), 'old gmenu action gone');
must(/server_carTheft_hackEnd/.test(doorHack), 'cef carTheft end');
must(/50000/.test(doorHack), '50s timeout');

must(/Vespucci|SpawnRegion\.LosSantos/.test(prostCs) && /Paleto/.test(prostCs), 'butterfly regions');
must(/La Puerta|SpawnRegion\.LosSantos/.test(prostCs), 'La Puerta spawn');
must(/PickOppositeApartment/.test(prostCs), 'opposite-side apartments');
must(/IsBlockedGreenZone/.test(prostCs), 'green zone filter');
must(/RemoteApplyPedGround\(ExtPlayer player, int pedValue, float x, float y, float z\)/.test(prostCs), 'server ground sync');
must(/applyPedGround', ped\.remoteId, px, py, groundZ/.test(prostJs), 'client sends ground Z');
must(/clearWaypoint/.test(prostJs), 'prostitute clears waypoint');

console.log('carTheft selfcheck OK');
