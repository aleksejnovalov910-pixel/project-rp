const clientBlipMap = new Map();
let blipSyncRequested = false;
let blipSyncTimer = null;

const OFFICE_BLIP_NAMES = new Set([
    'Lom Bank',
    'Maze Bank West',
    'Rockford Hills BC',
    'Maze Bank Building',
    'Arcadius',
    'Total Bankers BC',
]);

const OFFICE_ENTRANCES = [
    { x: -1581.53, y: -557.96 },
    { x: -1380.96, y: -500.27 },
    { x: -1032.88, y: -420.97 },
    { x: -69.03, y: -801.81 },
    { x: -116.55, y: -604.05 },
    { x: -589.42, y: -707.57 },
];

const BLACK_MARKET_BLIP_CENTER = { x: 2453.8867, y: 4979.1436 };

const shouldSkipBlackMarketBagBlip = (spriteId, posX, posY) => {
    if (Number(spriteId) !== 586) return false;
    const dx = posX - BLACK_MARKET_BLIP_CENTER.x;
    const dy = posY - BLACK_MARKET_BLIP_CENTER.y;
    return Math.sqrt(dx * dx + dy * dy) <= 120;
};

const BLOCKED_OFFICE_SPRITES = new Set([
    475, 815, 884, 588, 113, 407, 414, 542, 26,
]);

const isNearOfficeEntrance = (posX, posY) => OFFICE_ENTRANCES.some((office) => {
    const dx = posX - office.x;
    const dy = posY - office.y;
    return Math.sqrt(dx * dx + dy * dy) <= 35;
});

const CONTRABAND_DELIVERY_BLIP_DISPLAY = 2; // minimap + full map, only when nearby (short range)

const applyContrabandDeliveryBlipStyle = (blip) => {
    if (!blip) return;
    try {
        if (typeof blip.setAsShortRange === 'function') blip.setAsShortRange(true);
        else blip.shortRange = true;
        if (typeof blip.setDisplay === 'function') blip.setDisplay(CONTRABAND_DELIVERY_BLIP_DISPLAY);
    } catch (e) {}
};

const shouldSkipOfficeBlip = (spriteId, name, posX, posY) => {
    const sprite = Number(spriteId);
    const isOfficeName = OFFICE_BLIP_NAMES.has(String(name || '').trim());
    const isOfficePlace = isNearOfficeEntrance(posX, posY);

    if (!isOfficeName && !isOfficePlace)
        return false;

    return BLOCKED_OFFICE_SPRITES.has(sprite) || sprite === 475;
};

const safeDestroyBlip = (blip) => {
    if (!blip) return;
    try {
        if (typeof blip.destroy === 'function')
            blip.destroy();
    } catch (e) {}
};

const createBlipFromEntry = (entry) => {
    if (!Array.isArray(entry) || entry.length < 8)
        return;

    const key = entry[0];
    const name = entry[1] || '';
    const spriteId = Number(entry[2]);
    const rawColor = Number(entry[3]);
    const color = !Number.isFinite(rawColor) || rawColor <= 0 ? 4 : rawColor;
    const posX = Number(entry[4]);
    const posY = Number(entry[5]);
    const posZ = Number(entry[6]);
    const dimension = Number(entry[7]) || 0;
    // entry[8] = longRange (from Main.CreateBlip: !shortRange)
    const longRange = entry.length > 8 ? !!entry[8] : false;
    const shortRange = !longRange;
    const scale = entry.length > 9 ? Number(entry[9]) : 1;
    const alpha = entry.length > 10 ? Number(entry[10]) : 255;

    if (!key || !spriteId || spriteId < 0)
        return;

    if (shouldSkipOfficeBlip(spriteId, name, posX, posY))
        return;

    if (shouldSkipBlackMarketBagBlip(spriteId, posX, posY))
        return;

    const existing = clientBlipMap.get(key);
    if (existing) {
        try {
            if (mp.blips.exists && mp.blips.exists(existing)) {
                // Static keys are reused after a resource restart. Recreate the
                // entity so changed sprite, position and scale are not left stale.
                safeDestroyBlip(existing);
                clientBlipMap.delete(key);
            }
        } catch (e) {}
        if (clientBlipMap.has(key)) {
            safeDestroyBlip(existing);
            clientBlipMap.delete(key);
        }
    }

    const blip = mp.blips.new(spriteId, new mp.Vector3(posX, posY, posZ), {
        name,
        color,
        alpha: Math.max(0, Math.min(255, alpha || 255)),
        shortRange,
        scale: Math.max(0.1, scale || 1),
        dimension,
    });

    // RAGE:MP may ignore shortRange in the constructor — set it explicitly.
    try {
        if (typeof blip.setAsShortRange === 'function') blip.setAsShortRange(shortRange);
        else blip.shortRange = shortRange;
    } catch (e) {}

    if (String(key).startsWith('contraband_delivery_'))
        applyContrabandDeliveryBlipStyle(blip);

    clientBlipMap.set(key, blip);
};

const processBlipBatch = (list, index = 0) => {
    if (!Array.isArray(list) || index >= list.length)
        return;

    const end = Math.min(index + 25, list.length);
    for (let i = index; i < end; i++)
        createBlipFromEntry(list[i]);

    if (end < list.length)
        setTimeout(() => processBlipBatch(list, end), 75);
};

mp.events.add('client_clientBlip_show', (key, name, sprite, color, posX, posY, posZ, dimension, longRange, scale) => {
    createBlipFromEntry([key, name, sprite, color, posX, posY, posZ, dimension, longRange, scale]);
});

mp.events.add('client_clientBlip_showl', (data) => {
    try {
        let list = data;
        if (typeof data === 'string')
            list = JSON.parse(data);
        if (!Array.isArray(list))
            return;
        processBlipBatch(list, 0);
    } catch (e) {}
});

mp.events.add('client_clientBlip_setColor', (key, color) => {
    const blip = clientBlipMap.get(key);
    if (!blip) return;
    const nextColor = Number(color);
    const safeColor = !Number.isFinite(nextColor) || nextColor <= 0 ? 4 : nextColor;
    try {
        if (typeof blip.setColour === 'function') blip.setColour(safeColor);
        else blip.color = safeColor;
    } catch (e) {}
});

mp.events.add('client_clientBlip_hide', (key) => {
    const blip = clientBlipMap.get(key);
    if (!blip) return;
    safeDestroyBlip(blip);
    clientBlipMap.delete(key);
});

mp.events.add('client_clientBlip_hidel', (data) => {
    try {
        let list = data;
        if (typeof data === 'string')
            list = JSON.parse(data);
        if (!Array.isArray(list)) return;
        list.forEach((key) => mp.events.call('client_clientBlip_hide', key));
    } catch (e) {}
});

const requestClientBlips = () => {
    if (blipSyncRequested)
        return;
    blipSyncRequested = true;
    mp.events.callRemote('server.clientBlips.request');
};

const scheduleClientBlipSync = (delayMs = 2000) => {
    if (blipSyncTimer)
        clearTimeout(blipSyncTimer);
    blipSyncTimer = setTimeout(() => {
        blipSyncTimer = null;
        requestClientBlips();
    }, delayMs);
};

mp.events.add('client.spawnMenu.afterReady', () => {
    scheduleClientBlipSync(2000);
});
