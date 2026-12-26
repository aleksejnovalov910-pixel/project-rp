const MAX_VOLUME = .5;
const MEGAPHONE_HEAR_RANGE = 75;

const localPlayer = mp.players.local;

var FractionMegaphone = {
    pool: {},
    browser: mp.browsers.new(`http://package/interface/modules/Megaphone/index.html`),

    initialize() {
        mp.events.add("client.megaphone.add", FractionMegaphone.add);
        mp.events.add("client.megaphone.stop", FractionMegaphone.stop);

        setInterval(() => FractionMegaphone.interval(), 100);
    },

    add(vehicleId, type) {
        FractionMegaphone.stop(vehicleId);  

        FractionMegaphone.pool[vehicleId] = type;
        FractionMegaphone.browser.execute(`SoundManager.play(${vehicleId}, '${type}', 0)`);
    },

    stop(vehicleId) {
        delete FractionMegaphone.pool[vehicleId];
        FractionMegaphone.browser.execute(`SoundManager.stop(${vehicleId})`);
    },

    getVolume() {
        return MAX_VOLUME;
    },

    interval() {
        mp.vehicles.forEachInStreamRange(veh => {
            if (typeof(FractionMegaphone.pool[veh.remoteId]) !== 'undefined') {
                var position = veh.getCoords(true);
                var distance = mp.game.gameplay.getDistanceBetweenCoords(position.x, position.y, position.z, localPlayer.position.x, localPlayer.position.y, localPlayer.position.z, true);

                var volume = 0;
                if (distance < MEGAPHONE_HEAR_RANGE)
                    volume = FractionMegaphone.getVolume() * (1 - (distance / MEGAPHONE_HEAR_RANGE));

                FractionMegaphone.browser.execute(`SoundManager.setVolume(${veh.remoteId}, ${volume})`);
            }
        });
    }
};

FractionMegaphone.initialize();