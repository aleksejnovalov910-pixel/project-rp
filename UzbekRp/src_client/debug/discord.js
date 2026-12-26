function isLocalDriving() {
    try {
        if (!global.loggedin) return false;
        const vehicle = global.localplayer.vehicle;
        if (!vehicle || !mp.vehicles.exists(vehicle)) return false;
        if (!global.localplayer.isInAnyVehicle(false)) return false;
        return vehicle.getPedInSeat(-1) === global.localplayer.handle;
    } catch (e) {
        return false;
    }
}

function getDefaultDiscordStatus() {
    if (isLocalDriving())
        return translateText('Ведет машину');
    return translateText('Проводит время');
}

function getDiscordState() {
    return 'на uzbekrp.com Rancho';
}

gm.discord = (detailedStatus) => {
    const status = detailedStatus || getDefaultDiscordStatus();
    mp.discord.update(status, getDiscordState());
};

global.discordDefault = () => {
    gm.discord(getDefaultDiscordStatus());
};

global.discordDefault();
