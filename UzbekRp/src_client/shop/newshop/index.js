global.clothesEmpty = {0: {1: 0, 3: 15, 4: 15, 5: 0, 6: 35, 7: 0, 8: 6, 9: 0, 10: 0, 11: 15},1: {1: 0, 3: 15, 4: 21, 5: 0, 6: 34, 7: 0, 8: 15, 9: 0, 10: 0, 11: 15}};

global.GetGender = (entity) => {   
    try { 
        if (entity) {
            if (entity.model == 1885233650)
                return true;
            else if (entity.model == 2627665880)
                return false;    
        }    
        return -1;
    }
    catch (e) 
    {
        return -1;
    }
}

const { barberPlacesData, clothesShopPlacesData, tattooShopPlacesData, findClothesShopPlaceByPosition, findClothesShopPlaceByPreview, findTattooShopPlaceByPosition, findTattooShopPlaceByPreview } = require('./data.js');

let shopData = {
    ped: null,
    type: "",
    priceType: 0,
    isOpen: false,
    priceList: [],
    tattoos: [],
    isDonate: false,
    useLocalPreview: false,
    clothesMatchPosition: null,
    barberPlace: null,
}

function shopPreview() {
    return shopData.useLocalPreview ? global.localplayer : shopData.ped;
}

function shopPreviewReady() {
    if (!shopData.isOpen) return false;
    if (shopData.useLocalPreview) return !!global.localplayer;
    return shopData.ped && mp.peds.exists(shopData.ped);
}

function setupShopCamera(type, tattoos, entity) {
    try {
        entity.setHeading(shopDefaultHeading);

        switch (type) {
            case "tattoo":
                shopData.tattoos = JSON.parse(tattoos);
                global.createCamera("tattooshop", entity);
                lastTattooZoneId = -1;
                if (typeof global.setTattooShopCameraPreset === 'function') {
                    lastTattooCameraMode = global.setTattooShopCameraPreset(0, entity);
                    lastTattooZoneId = 0;
                } else if (typeof global.setCameraToPlayer === 'function') {
                    global.setCameraToPlayer(0.7, new mp.Vector3(0, 0, 0.7), new mp.Vector3(0, 0, 0.7), 0, 320, 36);
                    lastTattooZoneId = 0;
                } else {
                    global.setShopCameraToPlayer(0.75, 12844, new mp.Vector3(0, 0, 0.05), 0, entity, 36);
                    lastTattooZoneId = 0;
                }
                gm.discord(translateText("Присматривает новое тату"));
                break;
            case "clothes":
                if (typeof global.resetClothesShopCameraBone === 'function') {
                    global.resetClothesShopCameraBone();
                }
                global.createCamera("tattooshop", entity);
                lastClothesBodyPart = -999;
                if (typeof global.setClothesShopCameraPreset === 'function') {
                    global.setClothesShopCameraPreset(entity, 11, true);
                }
                gm.discord(translateText("Выбирает одежду"));
                break;
            default:
                global.createCamera("char", entity);
                global.setShopCameraToPlayer(1.5, 11816, new mp.Vector3(-0.13, 0.13, 0.1), 0.1, entity);
                break;
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "setupShopCamera", e.toString());
    }
}

async function setupShopCameraDelayed(type, tattoos, entity) {
    setupShopCamera(type, tattoos, entity);
}

const barberInteriors = barberPlacesData.map((place) => place.interior);

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function findBarberPlaceByPosition(maxDistance = 120) {
    const pos = global.localplayer.position;
    let bestIndex = -1;
    let bestDist = maxDistance;

    for (let i = 0; i < barberPlacesData.length; i++) {
        const origin = barberPlacesData[i].interaction.origin;
        const dist = mp.game.system.vdist(pos.x, pos.y, pos.z, origin.x, origin.y, origin.z);
        if (dist < bestDist) {
            bestDist = dist;
            bestIndex = i;
        }
    }

    return bestIndex;
}

function resolveBarberPlaceIndexFast() {
    const interior = getCurrentInterior();
    if (interior !== 0) {
        const placeIndex = barberInteriors.indexOf(interior);
        if (placeIndex >= 0) return placeIndex;
    }
    return findBarberPlaceByPosition();
}

async function resolveBarberPlaceIndex(maxAttempts = 40, delayMs = 100) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const interior = getCurrentInterior();
        if (interior !== 0) {
            const placeIndex = barberInteriors.indexOf(interior);
            if (placeIndex >= 0) {
                return placeIndex;
            }
        }

        const placeByPos = findBarberPlaceByPosition();
        if (placeByPos >= 0) {
            return placeByPos;
        }

        await wait(delayMs);
    }

    return findBarberPlaceByPosition(150);
}

async function waitForBarberAnimFinish(lp, animDict, animName, timeoutMs = 3500) {
    const started = Date.now();

    while (Date.now() - started < timeoutMs) {
        try {
            if (lp.hasAnimFinished(animDict, animName, 3)) {
                return true;
            }
        } catch (e) {}

        await wait(50);
    }

    return false;
}

async function setupBarberShopPlayerAtChair(currentPlace) {
    if (shopData.ped && mp.peds.exists(shopData.ped)) {
        shopData.ped.destroy();
        shopData.ped = null;
    }

    shopData.useLocalPreview = true;
    shopData.barberPlace = currentPlace;

    const lp = global.localplayer;
    try { lp.clearTasksImmediately(); } catch (e) {}
    lp.setAlpha(255);
    lp.setVisible(true, true);
    lp.setCollision(true, true);
    lp.freezePosition(true);
    shopDefaultHeading = lp.getHeading();
}

function applyBarbershopCamera() {
    if (!shopData.barberPlace) return;

    global.createCamera('barbershop');

    const lp = global.localplayer;
    try {
        lp.setHeading(shopDefaultHeading);
    } catch (e) {}

    if (typeof global.setBarbershopCameraFollow === 'function') {
        global.setBarbershopCameraFollow(lp);
        return;
    }

    if (typeof global.setBarbershopCamera === 'function') {
        global.setBarbershopCamera(lp);
    }
}

function openBarbershopMenu(gender, menuList, priceList) {
    if (typeof global.clearLifeHudEnterHint === 'function') {
        global.clearLifeHudEnterHint();
    }
    if (typeof global.cefPrepareForMenu === 'function')
        global.cefPrepareForMenu();
    global.menuOpen();
    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('shop_barbershop', {
            gender: gender,
            menuList: menuList,
            priceList: priceList,
        });
    }
    if (typeof global.markBarbershopOpen === 'function') {
        global.markBarbershopOpen();
    }
}

function openClothesShopMenu(gender, menuList, priceList, priceType) {
    shopSavedEnterHint = global.isEnter || shopSavedEnterHint;
    if (typeof global.clearLifeHudEnterHint === 'function') {
        global.clearLifeHudEnterHint();
    }
    if (typeof global.cefPrepareForMenu === 'function')
        global.cefPrepareForMenu();
    global.menuOpen();
    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('shop_clothes', {
            gender: gender,
            menuList: menuList,
            priceList: priceList,
            priceType: priceType,
        });
    }
    if (typeof global.markClothesShopOpen === 'function') {
        global.markClothesShopOpen();
    }
}

function openTattooShopMenu(gender, menuList, priceList) {
    if (typeof global.clearLifeHudEnterHint === 'function') {
        global.clearLifeHudEnterHint();
    }
    if (typeof global.cefPrepareForMenu === 'function')
        global.cefPrepareForMenu();
    global.menuOpen();
    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('shop_tatto', {
            gender: gender,
            menuList: menuList,
            priceList: priceList,
        });
    }
    if (typeof global.markTattooShopOpen === 'function') {
        global.markTattooShopOpen();
    }
}

let shopHudWasVisible = true;
let shopDefaultHeading = 0;
let shopOpening = false;
let shopOpeningSince = 0;
let shopSavedEnterHint = null;
let lastTattooCameraMode = -1;
let lastTattooZoneId = -1;
let lastClothesBodyPart = -999;
let clothesShopFocusActive = false;
let tattooShopFocusActive = false;

function prepareTattooShopPreviewClothes() {
    const lp = global.localplayer;
    const isMale = lp.model === mp.game.joaat('mp_m_freemode_01');
    try { lp.clearAllProps(); } catch (e) {}
    if (isMale) {
        lp.setComponentVariation(1, 0, 0, 2);
        lp.setComponentVariation(3, 15, 0, 2);
        lp.setComponentVariation(4, 14, 0, 2);
        lp.setComponentVariation(5, 0, 0, 2);
        lp.setComponentVariation(6, 34, 0, 2);
        lp.setComponentVariation(7, 0, 0, 2);
        lp.setComponentVariation(8, 15, 0, 2);
        lp.setComponentVariation(9, 0, 0, 2);
        lp.setComponentVariation(10, 0, 0, 2);
        lp.setComponentVariation(11, 91, 0, 2);
    } else {
        lp.setComponentVariation(1, 0, 0, 2);
        lp.setComponentVariation(3, 15, 0, 2);
        lp.setComponentVariation(4, 15, 0, 2);
        lp.setComponentVariation(5, 0, 0, 2);
        lp.setComponentVariation(6, 35, 0, 2);
        lp.setComponentVariation(7, 0, 0, 2);
        lp.setComponentVariation(8, 2, 0, 2);
        lp.setComponentVariation(9, 0, 0, 2);
        lp.setComponentVariation(10, 0, 0, 2);
        lp.setComponentVariation(11, 15, 0, 2);
    }
}

function clearTattooShopStreamingFocus() {
    if (!tattooShopFocusActive && !clothesShopFocusActive) return;
    tattooShopFocusActive = false;
    clothesShopFocusActive = false;
    try { mp.game.streaming.clearFocus(); } catch (e) {}
}

function setupShopPlayerAtPreview(position, heading, options = {}) {
    const lp = global.localplayer;
    const pos = position || lp.position;
    const resolvedHeading = heading != null ? heading : lp.getHeading();

    mp.game.streaming.requestCollisionAtCoord(pos.x, pos.y, pos.z);
    lp.setCoordsNoOffset(pos.x, pos.y, pos.z, false, false, false);
    lp.setHeading(resolvedHeading);

    if (options.prepareTattooClothes) {
        prepareTattooShopPreviewClothes();
    }

    shopDefaultHeading = resolvedHeading;
    freezeLocalPlayerForShop(true);
}

function setupShopPlayerAtEntryPosition(options = {}) {
    const lp = global.localplayer;
    setupShopPlayerAtPreview(lp.position, lp.getHeading(), options);
}

function resolveTattooShopPreview(previewX, previewY, previewZ, previewHeading) {
    // Prefer exact server coords (from preview JSON). Fall back to nearest table row.
    const x = Number(previewX);
    const y = Number(previewY);
    const z = Number(previewZ);
    const h = Number(previewHeading);
    if (!Number.isNaN(x) && !Number.isNaN(y) && !Number.isNaN(z)) {
        const serverPreview = new mp.Vector3(x, y, z);
        const place = findTattooShopPlaceByPreview(serverPreview);
        return {
            preview: serverPreview,
            reference: place.reference,
            heading: !Number.isNaN(h) ? h : place.heading,
        };
    }
    const place = findTattooShopPlaceByPosition(global.localplayer.position);
    return { preview: place.preview, reference: place.reference, heading: place.heading };
}

function snapLocalPlayerToTattooPreview(preview, heading) {
    const lp = global.localplayer;
    lp.freezePosition(false);
    lp.setCoordsNoOffset(preview.x, preview.y, preview.z, false, false, false);
    lp.setHeading(heading);
    try { lp.setRotation(0.0, 0.0, heading, 2, true); } catch (e) {}
}

async function waitForTattooShopArea(preview, maxAttempts = 24) {
    const lp = global.localplayer;
    try {
        mp.game.streaming.setFocusArea(preview.x, preview.y, preview.z, 0, 0, 0);
        tattooShopFocusActive = true;
        clothesShopFocusActive = true;
    } catch (e) {}

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        mp.game.streaming.requestCollisionAtCoord(preview.x, preview.y, preview.z);
        try { refreshClothesShopInteriorAt(preview); } catch (e) {}
        // Do NOT yank ped to E-marker — that was leaving players on the wrong spot
        if (attempt === 0 || attempt === 8 || attempt === 16) {
            snapLocalPlayerToTattooPreview(preview, shopDefaultHeading || lp.getHeading());
        }
        await global.wait(50);
    }
    try { mp.game.invoke('0x198F77705FA0931D', lp.handle); } catch (e) {}
}

async function setupTattooShopPlayerPreviewAsync(previewX, previewY, previewZ, previewHeading) {
    const lp = global.localplayer;
    shopDefaultHeading = lp.getHeading();
    shopData.tattooPreview = lp.position;
    shopData.tattooHeading = shopDefaultHeading;
    try { lp.clearTasksImmediately(); } catch (e) {}
    prepareTattooShopPreviewClothes();
    freezeLocalPlayerForShop(true);
}

async function setupClothesShopPlayerPreview(previewX, previewY, previewZ, previewHeading) {
    const lp = global.localplayer;
    const entry = shopData.clothesMatchPosition || lp.position;
    const place = findClothesShopPlaceByPosition(entry);
    shopDefaultHeading = place.heading || 180;
    lp.setCoordsNoOffset(entry.x, entry.y, entry.z, false, false, false);
    lp.setHeading(shopDefaultHeading);
    freezeLocalPlayerForShop(true);
}

function freezeLocalPlayerForShop(keepCollision = false) {
    const lp = global.localplayer;
    const keepHeading = shopDefaultHeading;
    try { lp.clearTasksImmediately(); } catch (e) {}
    lp.freezePosition(true);
    lp.setAlpha(255);
    lp.setVisible(true, false);
    lp.setCollision(!!keepCollision, !!keepCollision);
    if (shopData.type !== 'tattoo') playShopIdleAnimation(lp);
    if (keepHeading != null && !Number.isNaN(Number(keepHeading))) {
        lp.setHeading(keepHeading);
        shopDefaultHeading = keepHeading;
    } else {
        shopDefaultHeading = lp.getHeading();
    }
}

async function playShopIdleAnimation(lp) {
    if (!lp) return;
    // tattoo: still pose (wander idle turns the head and dragged bone cameras)
    const isTattoo = shopData.type === 'tattoo';
    const dict = isTattoo ? 'anim@heists@heist_corona@team_idles@male_a' : 'amb@code_human_wander_idles@male@static';
    const anim = isTattoo ? 'idle' : 'static';
    try {
        await global.requestAnimDict(dict);
        lp.setBlockingOfNonTemporaryEvents(true);
        try { lp.clearLookAt(); } catch (e) {}
        lp.taskPlayAnim(dict, anim, 8.0, -8.0, -1, 5641, 0, false, false, false);
    } catch (e) {}
}

function getClothesEmptyGenderIndex() {
    const gender = global.GetGender(global.localplayer);
    return gender === true ? 1 : 0;
}

function restoreLocalPreviewAppearance() {
    const lp = global.localplayer;
    if (!lp) return;

    try { lp.clearDecorations(); } catch (e) {}
    try { lp.clearAllProps(); } catch (e) {}

    const empty = global.clothesEmpty[getClothesEmptyGenderIndex()];
    if (!empty) return;

    try {
        for (const componentId of [1, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
            if (empty[componentId] !== undefined) {
                lp.setComponentVariation(componentId, empty[componentId], 0, 0);
            }
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "restoreLocalPreviewAppearance", e.toString());
    }
}

function applyTattooPreview(preview, zoneId, slots, collection, overlay) {
    let slotsArr = [];
    try {
        slotsArr = typeof slots === 'string' ? JSON.parse(slots) : (slots || []);
    } catch (e) {
        slotsArr = [];
    }

    zoneId = Number(zoneId);
    preview.clearDecorations();

    const playerTattoos = shopData.tattoos || {};
    for (const key in playerTattoos) {
        const zoneKey = Number(key);
        const zoneTattoos = playerTattoos[key];
        if (!Array.isArray(zoneTattoos)) continue;

        for (const tattoo of zoneTattoos) {
            if (!tattoo) continue;

            if (zoneKey === zoneId && Array.isArray(tattoo.Slots)) {
                const conflicts = tattoo.Slots.some((slot) => slotsArr.indexOf(Number(slot)) !== -1);
                if (conflicts) continue;
            }

            preview.setDecoration(
                mp.game.joaat(tattoo.Dictionary),
                mp.game.joaat(tattoo.Hash),
            );
        }
    }

    preview.setDecoration(mp.game.joaat(collection), mp.game.joaat(overlay));
}

function clearClothesShopStreamingFocus() {
    if (!clothesShopFocusActive) return;
    clothesShopFocusActive = false;
    try { mp.game.streaming.clearFocus(); } catch (e) {}
}

function refreshClothesShopInteriorAt(position) {
    try {
        const pos = position || clothesShopPlacesData[0].preview;
        const interiorId = mp.game.interior.getInteriorAtCoords(pos.x, pos.y, pos.z);
        if (interiorId && interiorId !== 0) {
            mp.game.interior.refreshInterior(interiorId);
            mp.game.interior.pinInMemory(interiorId);
            return interiorId;
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "refreshClothesShopInteriorAt", e.toString());
    }
    return 0;
}

function resolveClothesShopPreview(previewX, previewY, previewZ, previewHeading) {
    // Client table is source of truth for try-on stand (server preview can be stale DLL).
    // Match shop by entrance position; optional server preview only helps disambiguate.
    const entrance = shopData.clothesMatchPosition || global.localplayer.position;
    let place = findClothesShopPlaceByPosition(entrance);

    if (previewX != null && previewY != null && previewZ != null) {
        const serverPreview = new mp.Vector3(Number(previewX), Number(previewY), Number(previewZ));
        const byPreview = findClothesShopPlaceByPreview(serverPreview);
        // If server point is near a known stand, trust that shop match — still use client preview/heading.
        const dist = mp.game.system.vdist(
            serverPreview.x, serverPreview.y, serverPreview.z,
            byPreview.preview.x, byPreview.preview.y, byPreview.preview.z
        );
        if (dist < 8) place = byPreview;
    }

    return {
        preview: place.preview,
        reference: place.reference,
        heading: place.heading || 180,
    };
}

/** GTA5RP: focus + collision + pin interior before teleport to try-on spot. */
async function waitForClothesShopInterior(reference, preview, maxAttempts = 60) {
    const lp = global.localplayer;

    try {
        mp.game.streaming.setFocusArea(preview.x, preview.y, preview.z, 0, 0, 0);
        clothesShopFocusActive = true;
    } catch (e) {}

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        mp.game.streaming.requestCollisionAtCoord(reference.x, reference.y, reference.z);
        mp.game.streaming.requestCollisionAtCoord(preview.x, preview.y, preview.z);

        let interiorId = refreshClothesShopInteriorAt(preview);
        if (!interiorId) interiorId = refreshClothesShopInteriorAt(reference);

        if (interiorId) {
            try { mp.game.invoke('0x198F77705FA0931D', lp.handle); } catch (e) {}
            return true;
        }

        if (attempt === 3 || attempt === 12 || attempt === 24) {
            lp.setCoordsNoOffset(reference.x, reference.y, reference.z, false, false, false);
        }

        await global.wait(50);
    }

    try { mp.game.invoke('0x198F77705FA0931D', lp.handle); } catch (e) {}
    return false;
}

async function loadClothesShopAreaAt(position, attempts = 10, delayMs = 40) {
    mp.game.streaming.requestCollisionAtCoord(position.x, position.y, position.z);
    refreshClothesShopInteriorAt(position);

    for (let attempt = 0; attempt < attempts; attempt++) {
        mp.game.streaming.requestCollisionAtCoord(position.x, position.y, position.z);
        await global.wait(delayMs);
    }
}

// bodyPart ids must match lifehud shop_clothes buttons (GTA5RP)
const clothesDictionaryToBodyPart = {
    Tops: 11,
    Undershort: 8,
    Legs: 4,
    Shoes: 6,
    Hat: 0,
    Accessories: 7,
    Glasses: -1,
    Ears: -2,
    Masks: 1,
    Watches: -6,
    Bracelets: -7,
    Torsos: 3,
    BodyArmors: 7,
    Bugs: 5,
    Bug: 5,
};

global.isShopSessionActive = () => {
    if (shopData.isOpen) return true;
    if (!shopOpening) return false;
    if (shopOpeningSince && Date.now() - shopOpeningSince > 8000) {
        shopOpening = false;
        shopOpeningSince = 0;
        return false;
    }
    return true;
};

const Open = async (type, gender, menuList, priceList, priceType, arg6, arg7, arg8, arg9, arg10) => {
    try
    {
        // clothes: ..., priceType, previewX/Y/Z, heading (no tattoos).
        // tattoo:   ..., priceType, tattoosJson, previewJson{"x","y","z","h"}
        //           (preview as JSON — float args after huge price JSON get dropped by RAGE)
        let tattoos = arg6;
        let previewX = arg7;
        let previewY = arg8;
        let previewZ = arg9;
        let previewHeading = arg10;
        if (type === 'clothes' && arg6 != null && arg7 != null && arg8 != null && arg9 != null && arg10 == null) {
            previewX = arg6;
            previewY = arg7;
            previewZ = arg8;
            previewHeading = arg9;
            tattoos = null;
        }
        if (type === 'tattoo' && typeof arg7 === 'string' && arg7.indexOf('{') !== -1) {
            try {
                const packed = JSON.parse(arg7);
                previewX = packed.x;
                previewY = packed.y;
                previewZ = packed.z;
                previewHeading = packed.h;
            } catch (e) {}
        }

        if (shopData.isOpen) {
            if (shopData.type === type) return;
            Close();
            await global.wait(50);
        }
        if (shopOpening) return;

        if (global.menuCheck()) {
            global.menuClose();
            await global.wait(50);
        }
        if (global.menuCheck()) return;

        shopOpening = true;
        shopOpeningSince = Date.now();
        shopSavedEnterHint = global.isEnter || shopSavedEnterHint;

        if (typeof global.clearLifeHudEnterHint === 'function') {
            global.clearLifeHudEnterHint();
        }

        if (typeof global.cefPrepareForMenu === 'function')
            global.cefPrepareForMenu();

        shopHudWasVisible = global.showhud !== false;
        global.shopHudWasVisible = shopHudWasVisible;
        global.barberShopHudWasVisible = shopHudWasVisible;
        mp.events.call('showHUD', false);
        shopData.type = type;
        shopData.priceType = priceType;
        shopData.priceList = JSON.parse(priceList);
        shopData.isDonate = priceType === 1;
        shopData.useLocalPreview = false;
        shopData.clothesMatchPosition = null;
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);

        lastTattooCameraMode = -1;
        lastTattooZoneId = -1;
        lastClothesBodyPart = -999;
        selectCamera = -1;

        if (type === 'clothes') {
            shopData.clothesMatchPosition = new mp.Vector3(
                global.localplayer.position.x,
                global.localplayer.position.y,
                global.localplayer.position.z
            );
            shopData.useLocalPreview = true;
            shopData.ped = null;
            await setupClothesShopPlayerPreview(previewX, previewY, previewZ, previewHeading);
        }

        if (type === 'tattoo') {
            shopData.useLocalPreview = true;
            shopData.ped = null;
            await setupTattooShopPlayerPreviewAsync(previewX, previewY, previewZ, previewHeading);
        }

        if (type === 'barber') {
            const placeIndex = resolveBarberPlaceIndexFast();
            if (placeIndex < 0) {
                if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
                global.barberShopHudWasVisible = undefined;
                mp.events.call('showHUD', shopHudWasVisible);
                shopOpening = false;
                mp.events.call('notify', 4, 9, translateText('Не удалось загрузить интерьер барбершопа'), 5000);
                return;
            }

            const currentPlace = barberPlacesData[placeIndex];
            shopData.barberPlace = currentPlace;
            shopData.isOpen = true;
            mp.game.interior.refreshInterior(currentPlace.interior);

            await setupBarberShopPlayerAtChair(currentPlace);
            applyBarbershopCamera();
            openBarbershopMenu(gender, menuList, priceList);
            gm.discord(translateText("Выбирает прическу"));
            mp.gui.cursor.show(true, true);
            shopOpening = false;
            return;
        }

        shopData.isOpen = true;

        if (type === 'clothes') {
            openClothesShopMenu(gender, menuList, priceList, priceType);
            mp.gui.cursor.show(true, true);
            gm.discord(translateText("Выбирает одежду в магазине"));
            setupShopCamera(type, tattoos, global.localplayer);
            shopOpening = false;
            return;
        }

        if (type === 'tattoo') {
            openTattooShopMenu(gender, menuList, priceList);
            mp.gui.cursor.show(true, true);
            gm.discord(translateText("Выбирает тату"));
            setupShopCamera(type, tattoos, global.localplayer);
            shopOpening = false;
            return;
        }

        const viewPayload = {
            type: type,
            menuList: menuList,
            priceType: priceType,
            priceList: priceList,
            gender: gender,
        };

        if (global.cefOpenView) {
            global.cefOpenView('BusinessClothes', viewPayload);
        } else {
            global.menuOpen();
            mp.gui.emmit(`window.router.setView("BusinessClothes", ${JSON.stringify(viewPayload)});`);
        }
        mp.gui.cursor.show(true, true);

        shopData.useLocalPreview = true;
        shopData.ped = null;
        freezeLocalPlayerForShop();
        setupShopCamera(type, tattoos, global.localplayer);
        shopOpening = false;
        return;
    }
    catch (e) 
    {
        shopOpening = false;
        Close();
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "client.shop.open", e.toString());
    }
}

gm.events.add('client.shop.open', Open);

function getCurrentInterior() {
	return mp.game.invoke("0x2107BA504071A6BB", global.localplayer.handle);
}


const UpdateTattoos = (tattoos) => {
    shopData.tattoos = JSON.parse (tattoos);
}

gm.events.add('client.shop.tattoos', UpdateTattoos);

const Close = () => {    
    shopOpening = false;
    if (!shopData.isOpen) return;

    const wasBarber = shopData.type === 'barber';
    const wasClothes = shopData.type === 'clothes';
    const wasTattoo = shopData.type === 'tattoo';

    if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);

    if (wasBarber) {
        if (typeof global.clearBarbershopCameraFollow === 'function') {
            global.clearBarbershopCameraFollow();
        }
        if (typeof global.lifeHudCloseMenu === 'function') {
            global.lifeHudCloseMenu('shop_barbershop');
        }
        if (typeof global.resetBarbershopOpenState === 'function') {
            global.resetBarbershopOpenState();
        }
        if (typeof global.clearLifeHudEnterHint === 'function') {
            global.clearLifeHudEnterHint();
        }
        try { global.localplayer.clearTasksImmediately(); } catch (e) {}
    }

    if (wasClothes) {
        if (typeof global.resetClothesShopCameraBone === 'function') {
            global.resetClothesShopCameraBone();
        }
        global.clothesShopCameraLocked = false;
        if (typeof global.lifeHudCloseMenu === 'function') {
            global.lifeHudCloseMenu('shop_clothes');
        }
        if (typeof global.resetClothesShopOpenState === 'function') {
            global.resetClothesShopOpenState();
        }
    }

    if (wasTattoo) {
        global.tattooShopCameraLocked = false;
        if (typeof global.lifeHudCloseMenu === 'function') {
            global.lifeHudCloseMenu('shop_tatto');
        }
        if (typeof global.resetTattooShopOpenState === 'function') {
            global.resetTattooShopOpenState();
        }
    }

    if (shopData.ped && mp.peds.exists(shopData.ped))
        shopData.ped.destroy();
    shopData.ped = null;

    if (shopData.useLocalPreview && (wasClothes || wasTattoo || wasBarber)) {
        try { global.localplayer.setBlockingOfNonTemporaryEvents(false); } catch (e) {}
        restoreLocalPreviewAppearance();
    }

    shopData.useLocalPreview = false;

    global.menuClose();
    mp.events.callRemote('server.shop.close');
    mp.gui.emmit('window.router.setHud();');
	global.cameraManager.stopCamera ();
    global.localplayer.freezePosition(false);
    global.localplayer.setAlpha(255);
    global.localplayer.setVisible(true, true);
    global.localplayer.setCollision(true, true);

    if (wasBarber && typeof global.restoreBarbershopHud === 'function') {
        global.restoreBarbershopHud();
    } else if (wasClothes && typeof global.restoreClothesShopHud === 'function') {
        global.restoreClothesShopHud();
    } else if (wasTattoo && typeof global.restoreTattooShopHud === 'function') {
        global.restoreTattooShopHud();
    } else {
        mp.events.call('showHUD', shopHudWasVisible);
        mp.gui.emmit('window.syncLifeHudVisibility && window.syncLifeHudVisibility(' + (shopHudWasVisible ? 'true' : 'false') + ')');
        mp.gui.emmit('window.resyncLifeHudState && window.resyncLifeHudState()');
    }

    if (wasClothes) {
        clearClothesShopStreamingFocus();
    }

    mp.events.call('hud.cEnter');
    mp.gui.emmit('window.__lifeHudEnterHint && window.__lifeHudEnterHint(-1); window.hudEnter(-1);');
    shopSavedEnterHint = null;

    if (wasTattoo) {
        clearTattooShopStreamingFocus();
    }

    shopData = {
        ped: null,
        type: "",
        priceType: 0,
        isOpen: false,
        priceList: [],
        tattoos: [],
        isDonate: false,
        useLocalPreview: false,
        clothesMatchPosition: null,
        barberPlace: null,
        tattooPreview: null,
        tattooHeading: 0,
    };
}

gm.events.add('client.shop.close', Close);

gm.events.add('client.shop.syncBarberPed', () => {
    try {
        if (!shopData.isOpen || shopData.type !== 'barber') return;
        const lp = global.localplayer;
        lp.setAlpha(255);
        lp.setVisible(true, true);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'shop/newshop/index', 'client.shop.syncBarberPed', e.toString());
    }
});


const getIndexToTextureName = (Name, TName, Index, Id) => {
    try {
        if (TName && TName.length > 1) {
            const name = mp.game.ui.getLabelText(`${TName}${Index}`);
            if (name && name.toLowerCase() !== "null" && name.length > 3)
                return global.escapeHtml (name) + `[${Id}]`
        }
        if (Name && Name.length > 1)
            return global.escapeHtml (Name) + `[${Id}]`;
        return Id;
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "shop/clothes/index", "getIndexToTextureName", e.toString());
        return Id;
    }
}

const ClothesGetDictionary = (data) => {

    data = JSON.parse (data);
    data = Object.values (data);

    let returnData = [];
    let newData;
    let index;

    data.forEach((item, _) => {
        newData = item;

        if (newData.Textures && newData.Textures [0])
            index = newData.Textures [0];
        else
            index = 0;

        newData.descName = getIndexToTextureName (newData.Name, newData.TName, index, newData.Id);

        if (newData.Name && newData.Name.length > 1)
            newData.Name = global.escapeHtml (newData.Name)

        returnData.push (newData);
    });
    
    mp.gui.emmit(`window.events.callEvent("cef.clothes.updateDictionary", '${JSON.stringify (returnData)}')`);
}

gm.events.add('client.clothes.getDictionary', ClothesGetDictionary);

//

const getComponentName = (Name, TName, Index, Id) => {
    const name = getIndexToTextureName (Name, TName, Index, Id);

    mp.gui.emmit(`window.events.callEvent("cef.clothes.setName", '${name}')`);
}

gm.events.add('client.shop.getIndexToTextureName', getComponentName);

//

const setComponentVariation = (componentId, Variation, Texture, isClone = true) => {
    const preview = shopPreview();
    if (!preview) return;

    if (isClone && !shopData.useLocalPreview && shopData.ped && mp.peds.exists(shopData.ped))
        global.localplayer.cloneToTarget(shopData.ped.handle);

    preview.setComponentVariation(Number (componentId), Number (Variation), Number (Texture), 0);
}

gm.events.add('client.clothes.setComponentVariation', setComponentVariation);

//

const setPropIndex = (componentId, Variation, Texture, isClone = true) => {
    const preview = shopPreview();
    if (!preview) return;

    if (isClone && !shopData.useLocalPreview && shopData.ped && mp.peds.exists(shopData.ped))
        global.localplayer.cloneToTarget(shopData.ped.handle);

    if (Number (Variation) !== -1)
        preview.setPropIndex(Number (componentId), Number (Variation), Number (Texture), true);
    else 
        clearProp (Number (componentId));
}

gm.events.add('client.clothes.setPropIndex', setPropIndex);
//

const clearProp = (propId) => {
    const preview = shopPreview();
    if (!preview) return;
    preview.clearProp(Number (propId));
}

gm.events.add('client.clothes.clearProp', clearProp);

//

const clearMask = () => {
    const preview = shopPreview();
    if (!preview) return;
    preview.setFaceFeature(0, -1.5);
    preview.setFaceFeature(2, 1.5);
    preview.setFaceFeature(9, -1.5);
    preview.setFaceFeature(10, -1.5);
    preview.setFaceFeature(13, -1.5);
    preview.setFaceFeature(14, -1.5);
    preview.setFaceFeature(15, -1.5);
    preview.setFaceFeature(16, -1.5);
    preview.setFaceFeature(17, -1.5);
    preview.setFaceFeature(18, 1.5);
}

gm.events.add('client.clothes.clearMask', clearMask);

//
const setHairColor = (firstColor, secondColor) => {
    const preview = shopPreview();
    if (!preview) return;
    preview.setHairColor(Number (firstColor), Number (secondColor));
}

gm.events.add('client.clothes.setHairColor', setHairColor);

//

const normalizeHeadOverlayOpacity = (opacity) => {
    const value = Number(opacity);
    if (!Number.isFinite(value)) return 1;
    if (value > 1) return Math.min(value / 100, 1);
    return Math.max(0, value);
};

const setHeadOverlay = (overlayID, index, opacity) => {
    const preview = shopPreview();
    if (!preview) return;

    if (!shopData.useLocalPreview && shopData.ped && mp.peds.exists(shopData.ped))
        global.localplayer.cloneToTarget(shopData.ped.handle);

    preview.setHeadOverlay(
        Number(overlayID),
        Number(index),
        normalizeHeadOverlayOpacity(opacity),
        1,
        1,
    );
}

gm.events.add('client.clothes.setHeadOverlay', setHeadOverlay);
//

const setHeadOverlayColor = (overlayID, colorType, colorID) => {
    const preview = shopPreview();
    if (!preview) return;
    preview.setHeadOverlayColor(Number (overlayID), Number (colorType), Number (colorID), 0);
}

gm.events.add('client.clothes.setHeadOverlayColor', setHeadOverlayColor);

//
const setEyeColor = (index) => {
    const preview = shopPreview();
    if (!preview) return;

    if (!shopData.useLocalPreview && shopData.ped && mp.peds.exists(shopData.ped))
        global.localplayer.cloneToTarget(shopData.ped.handle);

    preview.setEyeColor(Number (index));
}

gm.events.add('client.clothes.setEyeColor', setEyeColor);

let selectCamera = -1;

const clothesCameraToBodyPart = {
    tops: 11,
    undershirts: 8,
    torso: 3,
    shoes: 6,
    legs: 4,
    leftleg: 4,
    rightleg: 4,
    hair: 0,
    beard: 0,
    eyebrows: 0,
    lenses: 1,
    lipstick: 1,
    blush: 1,
    makeup: 1,
    head: 0,
    glasses: 1,
    ears: -2,
    masks: 1,
    watches: -6,
    leftarm: -6,
    bracelets: -7,
    rightarm: -7,
};

const updateCameraToBone = (camera) => {
    if (selectCamera == camera)
        return;

    selectCamera = camera;

    if (shopData.isOpen && shopData.type === 'clothes' && shopPreviewReady()) {
        const key = String(camera || '').toLowerCase();
        const bodyPart = clothesCameraToBodyPart[key];
        if (bodyPart !== undefined) {
            setClothesShopCamera(bodyPart);
            return;
        }
    }

    const entity = shopPreviewReady() ? shopPreview() : global.localplayer;
    global.updateCameraToBone (camera, entity);
}

gm.events.add('client.clothes.updateCameraToBone', updateCameraToBone);

/** Зоны: 0 голова, 1 торс, 2 лев. рука, 3 прав. рука, 4 лев. нога, 5 прав. нога. */
const setTattooShopCamera = (zoneId) => {
    try {
        if (!shopData.isOpen || shopData.type !== "tattoo" || !shopPreviewReady()) return;
        zoneId = Number(zoneId);
        if (lastTattooZoneId === zoneId) return;
        lastTattooZoneId = zoneId;
        selectCamera = -1;
        if (typeof global.setTattooShopCameraPreset === 'function') {
            lastTattooCameraMode = global.setTattooShopCameraPreset(zoneId, shopPreview());
        } else {
            lastTattooCameraMode = 0;
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "setTattooShopCamera", e.toString());
    }
};
gm.events.add('client.shop.tattooCamera', setTattooShopCamera);

const setClothesShopCamera = (bodyPart) => {
    try {
        if (!shopData.isOpen || shopData.type !== "clothes") return;
        const entity = shopPreviewReady() ? shopPreview() : global.localplayer;
        if (!entity) return;
        bodyPart = Number(bodyPart);
        if (!Number.isFinite(bodyPart)) return;
        if (lastClothesBodyPart === bodyPart) return;
        lastClothesBodyPart = bodyPart;
        selectCamera = -1;
        if (typeof global.setClothesShopCameraPreset === 'function') {
            global.setClothesShopCameraPreset(entity, bodyPart, true);
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "setClothesShopCamera", e.toString());
    }
};
gm.events.add('client.shop.clothesCamera', setClothesShopCamera);
mp.events.add('client.shop.clothesCamera', setClothesShopCamera);
global.setClothesShopCameraFromUi = setClothesShopCamera;

const setClothesShopCameraByDictionary = (dictionary) => {
    if (!dictionary || clothesDictionaryToBodyPart[dictionary] === undefined) return;
    setClothesShopCamera(clothesDictionaryToBodyPart[dictionary]);
};

gm.events.add('client.shop.clothesCameraByDictionary', setClothesShopCameraByDictionary);
mp.events.add('client.shop.clothesCameraByDictionary', setClothesShopCameraByDictionary);

const rotateShopPed = (delta) => {
    try {
        if (!shopPreviewReady()) return;
        const preview = shopPreview();
        let d = delta;
        if (Array.isArray(d)) d = d[0];
        d = Number(d) || 0;
        if (!d) return;

        // Ped spins under a fixed camera. Do NOT rebuild tattoo camera here —
        // rebuild follows ped facing and cancels visible rotation.
        const step = 0.85;
        const nextHeading = preview.getHeading() + d * step;
        preview.freezePosition(false);
        preview.setHeading(nextHeading);
        try { preview.setRotation(0.0, 0.0, nextHeading, 2, true); } catch (e) {}
        preview.freezePosition(true);
        shopDefaultHeading = nextHeading;

        if (shopData.type === 'clothes' && typeof global.nudgeClothesShopCameraLookAt === 'function') {
            global.nudgeClothesShopCameraLookAt(preview, lastClothesBodyPart);
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "shop/newshop/index", "rotateShopPed", e.toString());
    }
};
gm.events.add('client.shop.rotatePed', rotateShopPed);
mp.events.add('client.shop.rotatePed', rotateShopPed);
global.rotateShopPedFromUi = rotateShopPed;

const setDecoration = (tId, slots, collection, overlay) => {
    const preview = shopPreview();
    if (!preview) return;

    if (!shopData.useLocalPreview && shopData.ped && mp.peds.exists(shopData.ped))
        global.localplayer.cloneToTarget(shopData.ped.handle);

    applyTattooPreview(preview, tId, slots, collection, overlay);
}

gm.events.add('client.clothes.setDecoration', setDecoration);

///

const GetTorso = () => {
    const drawable = global.localplayer.getDrawableVariation(3);
    const texture = global.localplayer.getTextureVariation(3);

    mp.gui.emmit(`window.events.callEvent("cef.clothes.getTorso", ${drawable}, ${texture})`);
}

gm.events.add('client.clothes.getTorso', GetTorso);

//

const GetTop = () => {
    const drawable = global.localplayer.getDrawableVariation(11);

    mp.gui.emmit(`window.events.callEvent("cef.clothes.getTop", ${drawable})`);
}

gm.events.add('client.clothes.getTop', GetTop);



///
const getPedMakeUpRgbColor = (colorIndex) => {
	const color = { r: [0], g: [0], b: [0] };

	Natives._GET_PED_MAKEUP_RGB_COLOR (colorIndex, color.r, color.g, color.b);
	
	return { r: color.r[0], g: color.g[0], b: color.b[0], a: 1 };
}

const getPedHairRgbColor = (colorIndex) => {
	const color = { r: [0], g: [0], b: [0] };

	Natives._GET_PED_HAIR_RGB_COLOR (colorIndex, color.r, color.g, color.b);
	
	return { r: color.r[0], g: color.g[0], b: color.b[0], a: 1 };
}

const GetColor = (isHair = false) => {
    let returnRgb = [];

    if (isHair) {
        for (let index = 0; index < Natives._GET_NUM_HAIR_COLORS (); index++) {		
            let color = getPedHairRgbColor(index);
            color.gtaid = index;
            returnRgb.push (color);
        }
    } else {
        returnRgb.push ({ r: 0, g: 0, b: 0, a: 0, gtaid: 0 });

        let i = 0;
        for (let index = 0; index < Natives._GET_NUM_MAKEUP_COLORS (); index++) {
            if (index == 55)//Багнаный цвет
                continue;

            i = index;
            if (index > 55)
                i = index - 1;

            let color = getPedMakeUpRgbColor(index);
            color.gtaid = i + 1;
            returnRgb.push (color);
        }
    }

    mp.gui.emmit(`window.events.callEvent("cef.clothes.getColor", '${JSON.stringify (returnRgb)}')`);
}

gm.events.add('client.clothes.getColor', GetColor);



/////////////

const OnClothesBuy = (dictionary, id, texture, arg4, arg5) => {
    let isDonate;
    let payType;
    if (arg5 !== undefined) {
        isDonate = arg4 === true || arg4 === 1;
        payType = Number(arg5) || 0;
    } else {
        isDonate = shopData.isDonate;
        payType = Number(arg4) || 0;
    }
    mp.events.callRemote('server.clothes.buy', dictionary, id, texture, isDonate, payType);
}

gm.events.add('client.clothes.buy', OnClothesBuy);

/////////////

let lastBarberBuyAt = 0;

const OnBarberBuy = (dictionary, id, color, colorHighlight, opacity, payType) => {
    const now = Date.now();
    if (now - lastBarberBuyAt < 750) return;
    lastBarberBuyAt = now;
    mp.events.callRemote('server.barber.buy', dictionary, id, color, colorHighlight, opacity, shopData.isDonate, Number(payType) || 0);
}

gm.events.add('client.barber.buy', OnBarberBuy);

/////////////

const OnTattooBuy = (dictionary, id, payType) => {
    mp.events.callRemote('server.tattoo.buy', dictionary, id, shopData.isDonate, Number(payType) || 0);
}

gm.events.add('client.tattoo.buy', OnTattooBuy);
