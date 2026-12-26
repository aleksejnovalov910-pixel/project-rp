// Office markers use the requested GTA blip sprite ids.
const OFFICE_BLIP_SPRITE = {
    L: 77,
    M: 78,
    A: 269,
    R: 819,
};

const OFFICES = [
    { sprite: OFFICE_BLIP_SPRITE.L, name: 'Lom Bank', color: 74, x: -1581.53, y: -557.96, z: 34.95 },
    { sprite: OFFICE_BLIP_SPRITE.M, name: 'Maze Bank West', color: 1, x: -1380.96, y: -500.27, z: 33.16 },
    { sprite: OFFICE_BLIP_SPRITE.R, name: 'Rockford Hills BC', color: 1, x: -1032.88, y: -420.97, z: 39.62 },
    { sprite: OFFICE_BLIP_SPRITE.M, name: 'Maze Bank Building', color: 1, x: -69.03, y: -801.81, z: 44.23 },
    { sprite: OFFICE_BLIP_SPRITE.A, name: 'Arcadius', color: 3, x: -116.55, y: -604.05, z: 36.28 },
    // Total Bankers BC: server Main.CreateBlip (OfficeBuyRepository)
];

const MINIMAP_TEXTURE_DICT = 'minimap';

let officeBlips = [];
let initPromise = null;

const destroyOfficeBlips = () => {
    officeBlips.forEach((blip) => {
        try {
            if (blip && mp.blips.exists(blip))
                blip.destroy();
        } catch (e) {}
    });
    officeBlips.length = 0;
};

const ensureMinimapTextures = () => new Promise((resolve) => {
    const startedAt = Date.now();

    const tick = () => {
        if (!mp.game.graphics.hasStreamedTextureDictLoaded(MINIMAP_TEXTURE_DICT))
            mp.game.graphics.requestStreamedTextureDict(MINIMAP_TEXTURE_DICT, true);

        if (mp.game.graphics.hasStreamedTextureDictLoaded(MINIMAP_TEXTURE_DICT) || Date.now() - startedAt > 8000)
            return resolve();

        setTimeout(tick, 50);
    };

    tick();
});

const createOfficeBlips = () => {
    destroyOfficeBlips();

    officeBlips = OFFICES.map((office) => {
        const blip = mp.blips.new(office.sprite, new mp.Vector3(office.x, office.y, office.z), {
            name: office.name,
            color: office.color,
            scale: 1,
            alpha: 255,
            shortRange: true,
            drawDistance: 100,
            rotation: 0,
            dimension: 0,
        });

        try {
            if (typeof blip.setColour === 'function')
                blip.setColour(office.color);
        } catch (e) {}

        return blip;
    });
};

const ensureOfficeBlips = () => {
    if (!initPromise) {
        initPromise = ensureMinimapTextures()
            .then(() => new Promise((resolve) => setTimeout(resolve, 500)))
            .then(createOfficeBlips)
            .finally(() => {
                initPromise = null;
            });
    }

    return initPromise;
};

gm.events.add('ready', () => {
    ensureOfficeBlips();
});

gm.events.add('client.spawnMenu.afterReady', () => {
    ensureOfficeBlips();
    setTimeout(() => ensureOfficeBlips(), 3000);
});
