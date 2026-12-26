gm.events.add('startApartmentEditing', (model) => {
    try {
        global.binderFunctions.GameMenuClose();
        gm.discord(translateText('Расставляет мебель в квартире'));
        global.OnObjectEditor(mp.game.joaat(model), null, (pos, rot, _) => {
            mp.events.callRemote('acceptEditApartment', pos.x, pos.y, pos.z, rot.x, rot.y, rot.z);
        }, () => {
            mp.events.callRemote('cancelEditApartment');
            global.discordDefault();
        }, true);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/furniture', 'startApartmentEditing', e.toString());
    }
});

gm.events.add('client.apartments.syncObjects', (furnitureJson) => {
    // Server-side objects are spawned in apartment dimension; client sync reserved for future streaming tweaks.
    try {
        if (typeof furnitureJson === 'string' && furnitureJson.length > 2) {
            JSON.parse(furnitureJson);
        }
    } catch (e) {}
});
