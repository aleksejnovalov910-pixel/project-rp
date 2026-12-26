// Simple shooting training: hit markers in time

let shootActive = false;
let hits = 0;
let need = 5;
let deadline = 0;

gm.events.add('client.hobbyShoot.start', () => {
    shootActive = true;
    hits = 0;
    need = 5;
    deadline = Date.now() + 45000;
    mp.game.graphics.notify('~y~Тир:~w~ сделай 5 попаданий за 45 сек (цель — NPC/объекты)');
    try {
        mp.events.call('notify', 'info', 'Тир', 'Сделайте 5 попаданий за 45 секунд');
    } catch (e) {}
});

gm.events.add('playerWeaponShot', (targetPosition, targetEntity) => {
    if (!shootActive) return;
    if (Date.now() > deadline) {
        shootActive = false;
        mp.events.callRemote('server.hobbyShoot.result', false);
        return;
    }
    hits++;
    mp.game.graphics.notify(`~g~Попадание ${hits}/${need}`);
    if (hits >= need) {
        shootActive = false;
        mp.events.callRemote('server.hobbyShoot.result', true);
    }
});

// Fail if time runs out without enough hits
setInterval(() => {
    if (!shootActive) return;
    if (Date.now() > deadline) {
        shootActive = false;
        mp.events.callRemote('server.hobbyShoot.result', false);
    }
}, 1000);
