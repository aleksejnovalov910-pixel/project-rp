const HOSPITAL_POSITION = new mp.Vector3(275.446, -1361.535, 24.537); // болька

let knockDamage = {};

mp.events.add("playerDamage", (player, healthLoss, armourLoss) => {
    if (!player || !player.dimension || !player.loggedIn) return;

    if (player.isKnocked) {
        if (!knockDamage[player.id]) knockDamage[player.id] = 0;
        knockDamage[player.id] += healthLoss;
        
        if (knockDamage[player.id] >= 100) {
            knockDamage[player.id] = 0; // сбрасываем счётчик
            player.health = 100;
            player.position = HOSPITAL_POSITION;
            player.dimension = 0;
            player.call("knockOutEnd");
        }
    } else {
        knockDamage[player.id] = 0;
    }
});

mp.events.add("playerQuit", (player) => {
    delete knockDamage[player.id];
});