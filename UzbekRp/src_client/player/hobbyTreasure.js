// Dig with metal detector in hand (E while holding / key)

let digBusy = false;

gm.events.add('client.hobbyTreasure.use', () => {
    if (digBusy) return;
    digBusy = true;
    mp.events.callRemote('server.hobbyTreasure.dig');
    setTimeout(() => { digBusy = false; }, 2000);
});

// Bind E when player presses — server validates detector
mp.keys.bind(0x45, false, () => { // E
    try {
        // Only fire dig attempt if local flag set by inventory use
        if (global._hobbyTreasureArmed) {
            global._hobbyTreasureArmed = false;
            mp.events.call('client.hobbyTreasure.use');
        }
    } catch (e) {}
});

gm.events.add('client.hobbyTreasure.arm', () => {
    global._hobbyTreasureArmed = true;
    mp.game.graphics.notify('~y~Металлоискатель:~w~ найдите место и нажмите E');
});
