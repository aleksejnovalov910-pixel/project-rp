const defaultData = () => {
    return {
        motherid: 0,
        fatherid: 0,
        shapemix: 0,
        skintone: 0,

        // characteristics
        hair: {
            variation: 0,
            color: 0
        },
        eyebrows: {
            variation: 0,
            color: 0,
            opacity: 0
        },
        facialhair: {
            variation: 0,
            color: 0,
            opacity: 0
        },
        blemishes: {
            variation: 0,
            opacity: 0
        },
        ageing: {
            variation: 0,
            opacity: 0
        },
        complexion: {
            variation: 0,
            opacity: 0
        },
        molesfreckles: {
            variation: 0,
            opacity: 0
        },
        sundamage: {
            variation: 0,
            opacity: 0
        },
        eyescolor: {
            variation: 0
        },
        lipstick: {
            variation: 0,
            color: 0,
            opacity: 0
        },
        head: {
            drawable: 0,
            texture: 0
        }, 
        tops: {
            drawable: 0,
            texture: 0
        }, 
        legs: {
            drawable: 0,
            texture: 0
        }, 
        shoes: {
            drawable: 0,
            texture: 0
        },
        Facesettings: new Array(20).fill(0.0)
    }
}

const maxSlots = 3;//Максимальное колличество чаров

let selectIndex = 0;//Выбранный чар

const defaultCustomizationData = {
    gender: false,
    false: defaultData (),
    true: defaultData ()
}

let initCustomization = false;

let CustomizationData = new Array (maxSlots).fill (defaultCustomizationData);

gm.events.add('client.characters.customization.updateIndex', (index) => {
    try {
        if (selectIndex === index)
            return;
        selectIndex = index;//Выбранный чар
        const ped = getSelectPed (index);
        if (initCustomization && ped && mp.peds.exists (ped)) {
            if (isVueAuthBrowser() && typeof global.showAuthPreviewPed === 'function') {
                global.showAuthPreviewPed(index);
            } else {
                global.createCamera ("char", ped);
                global.updateCameraToBone ("hat", ped, true, 750);
            }
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "updateIndex", e.toString());
    }
});

gm.events.add('client.characters.customization.updateCam', (type) => {
    try {

        const ped = getSelectPed (selectIndex);
        if (ped && mp.peds.exists (ped))
            global.updateCameraToBone (type, ped, true);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "updateIndex", e.toString());
    }
});

gm.events.add('client.characters.customization.UpdateGender', (gender) => {
    try {
        SetGender (gender);
        updateHeadBlendData (gender);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clUpdateGender", e.toString());
    }
});

gm.events.add('client.characters.customization.UpdateParents', (gender, motherId, fatherId) => {
    try {
        CustomizationData[selectIndex][gender].fatherid = motherId;
        CustomizationData[selectIndex][gender].motherid = fatherId;
        updateHeadBlendData (gender);
    } catch (e) {
		mp.events.callRemote("client_trycatch", "player/character", "clUpdateParents", e.toString());
	}
});

gm.events.add('client.characters.customization.UpdateShapeMix', (gender, shapemix) => {
    try {
        CustomizationData[selectIndex][gender].shapemix = shapemix;
        updateHeadBlendData (gender);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clUpdateShapeMix", e.toString());
    }
});

gm.events.add('client.characters.customization.UpdateSkinTone', (gender, skintone) => {
    try {
        CustomizationData[selectIndex][gender].skintone = skintone;
        updateHeadBlendData (gender);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clUpdateSkinTone", e.toString());
    }
});

gm.events.add('client.characters.customization.UpdateAppearance', (gender, key, id, color, opacity) => {
    try {
        SetAppearanceChange (gender, key, id, color, opacity);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clUpdateAppearance", e.toString());
    }
});

gm.events.add('client.characters.customization.UpdateCharacteristic', (gender, xindex, x, yindex, y) => {
    try {
        SetCharacteristicChange (gender, xindex, x, yindex, y);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clUpdateCharacteristic", e.toString());
    }
});

gm.events.add('client.characters.customization.UpdateClothes', (gender, key, drawable, texture) => {
    try {
        SetClothesChange (gender, key, drawable, texture);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clUpdateClothes", e.toString());
    }
});

let customizationCharsData = {
    face: {},
    clothes: {},
    accessory: {},
    charsSlot: [],
}

gm.events.add('initCustomizationCharsData', (customizationsData, clothes, accessory, charsSlot) => {
    try {
        global.cameraManager.deleteCamera ('authentication');
        customizationCharsData = {
            face: JSON.parse (customizationsData),
            clothes: JSON.parse (clothes),
            accessory: JSON.parse (accessory),
            charsSlot: JSON.parse (charsSlot),
        }
        if (isVueAuthBrowser()) {
            if (typeof global.transitionToAuthCharSelectCamera === 'function')
                global.transitionToAuthCharSelectCamera();
            else if (typeof global.setupAuthCharSelectCamera === 'function')
                global.setupAuthCharSelectCamera();
            pedData = [];
            destroyVueAuthPreviewPed();
            mp.events.call('client.authVueSlotsReady');
            return;
        }
        mp.events.call('CreatorCamera');
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "CreatorCamera", e.toString());
    }
});

gm.events.add('CreatorCamera', (isCreate = false) => {
    StartCharacterCustomization (isCreate);
});

// GTA5RP creator background: Style 1 stilt-house bathroom (3655 Wild Oats Drive).
const characterCreatorInteriorProbe = new mp.Vector3(-169.286, 486.4938, 137.4436);
const characterCreatorPosition = characterCreatorInteriorProbe;
const characterCreatorHeading = 0.0;
const characterCreatorBathtubHash = mp.game.joaat('apa_mp_h_bathtub_01');
const characterCreatePedPosition = [characterCreatorPosition.x, characterCreatorPosition.y, characterCreatorPosition.z, characterCreatorHeading];
let resolvedCharacterCreatorScene = null;

/** Pin + stream the stilt-house interior used by the original GTA5RP creator. */
const ensureCharacterCreatorInterior = async () => {
    try {
        const probe = characterCreatorInteriorProbe;
        const stand = characterCreatorPosition;
        mp.game.streaming.requestCollisionAtCoord(probe.x, probe.y, probe.z);
        mp.game.streaming.requestCollisionAtCoord(stand.x, stand.y, stand.z);
        mp.game.streaming.setFocusArea(probe.x, probe.y, probe.z, 0, 0, 0);

        let interiorId = mp.game.interior.getInteriorAtCoords(probe.x, probe.y, probe.z);
        if (interiorId && interiorId !== 0) {
            mp.game.interior.pinInMemory(interiorId);
            mp.game.interior.refreshInterior(interiorId);
        }

        for (let i = 0; i < 30; i++) {
            mp.game.streaming.requestCollisionAtCoord(stand.x, stand.y, stand.z);
            interiorId = mp.game.interior.getInteriorAtCoords(probe.x, probe.y, probe.z);
            if (interiorId && interiorId !== 0) {
                mp.game.interior.pinInMemory(interiorId);
                mp.game.interior.refreshInterior(interiorId);
                if (i >= 8) break;
            }
            await global.wait(50);
        }
        return interiorId || 0;
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "ensureCharacterCreatorInterior", e.toString());
        return 0;
    }
};

const resolveCharacterCreatorScene = async () => {
    if (resolvedCharacterCreatorScene) return resolvedCharacterCreatorScene;

    try {
        await ensureCharacterCreatorInterior();
        const probe = characterCreatorInteriorProbe;

        for (let i = 0; i < 40; i++) {
            const bathtubHandle = mp.game.object.getClosestObjectOfType(
                probe.x, probe.y, probe.z, 40,
                characterCreatorBathtubHash, false, false, false
            );

            if (bathtubHandle) {
                const bathtubPosition = mp.game.entity.getCoords(bathtubHandle, false);
                const bathtubHeading = mp.game.entity.getHeading(bathtubHandle);
                const dimensions = mp.game.gameplay.getModelDimensions(characterCreatorBathtubHash);
                const stand = mp.game.object.getObjectOffsetFromCoords(
                    bathtubPosition.x, bathtubPosition.y, bathtubPosition.z,
                    bathtubHeading,
                    dimensions.max.x + 0.65, 0.15, dimensions.min.z + 0.03
                );

                resolvedCharacterCreatorScene = {
                    position: new mp.Vector3(stand.x, stand.y, stand.z),
                    heading: bathtubHeading
                };
                characterCreatePedPosition[0] = stand.x;
                characterCreatePedPosition[1] = stand.y;
                characterCreatePedPosition[2] = stand.z;
                characterCreatePedPosition[3] = bathtubHeading;
                return resolvedCharacterCreatorScene;
            }

            await global.wait(50);
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "resolveCharacterCreatorScene", e.toString());
    }

    characterCreatePedPosition[0] = characterCreatorPosition.x;
    characterCreatePedPosition[1] = characterCreatorPosition.y;
    characterCreatePedPosition[2] = characterCreatorPosition.z;
    characterCreatePedPosition[3] = characterCreatorHeading;
    return { position: characterCreatorPosition, heading: characterCreatorHeading };
};

const releaseCharacterCreatorInterior = () => {
    try { mp.game.streaming.clearFocus(); } catch (e) {}
    resolvedCharacterCreatorScene = null;
};

const pedPosition = [
    [-1702.35, -1090.2, 13.15, 49],
    [-1702.35, -1090.2, 13.15, 49],
    [-1702.35, -1090.2, 13.15, 49],
    //[934.6931, 47.211075, 113.54961, -112],
    //[-2629.908, 1892.279, 160.64325, 74],
    //[-2627.1514, 1893.1362, 161.08452, 94],
    //[-2626.007, 1890.8905, 161.52815, 71],
    //[-2623.83, 1888.7576, 162.07239, 63],
   // [-2622.5635, 1891.7043, 162.66278, 63],
    //[-2619.404, 1892.1887, 163.1601, 71],
]

let pedData = [];
let authPreviewPed = null;
let authPreviewActiveSlot = -1;
let propLogo = null;
let _charBrowser = null;
let characterCustomizationCreateMode = false;

const getSelectPed = (index = -1) => {
    return pedData [index !== -1 ? index : selectIndex];
}

const getCustomizationPedPosition = (index = 0, isCreate = false) => {
    if (isCreate || characterCustomizationCreateMode || global.inCharCreator) return characterCreatePedPosition;
    return pedPosition[index] || pedPosition[0];
}

const isVueAuthBrowser = () => global.authBrowser && mp.browsers.exists(global.authBrowser);

const setAuthPreviewPedVisible = (ped, visible) => {
    if (!ped || !mp.peds.exists(ped)) return;
    try {
        if (visible) {
            ped.setAlpha(255);
            ped.setVisible(true, false);
            if (typeof ped.clearTasksImmediately === 'function')
                ped.clearTasksImmediately();
            else if (typeof ped.clearTasks === 'function')
                ped.clearTasks();
        } else {
            ped.setAlpha(0);
            ped.setVisible(false, false);
            if (typeof ped.clearTasksImmediately === 'function')
                ped.clearTasksImmediately();
            else if (typeof ped.clearTasks === 'function')
                ped.clearTasks();
        }
    } catch (e) {}
};

const destroyVueAuthPreviewPed = () => {
    if (authPreviewPed && mp.peds.exists(authPreviewPed)) {
        authPreviewPed.destroy();
    }
    authPreviewPed = null;
    authPreviewActiveSlot = -1;
};

const getSlotData = (store, slotIdx) => {
    if (!store) return null;
    return store[slotIdx] ?? store[String(slotIdx)] ?? null;
};

const getCompVariation = (item) => {
    if (!item) return null;
    const drawable = item.Drawable ?? item.drawable;
    const texture = item.Texture ?? item.texture;
    if (drawable === undefined || drawable === null) return null;
    return { drawable: Number(drawable), texture: Number(texture ?? 0) };
};

const applySlotCustomizationToPed = async (slotIdx, ped) => {
    const customData = getSlotData(customizationCharsData.face, slotIdx);
    if (!customData || !ped || !mp.peds.exists(ped)) return;

    let hair = JSON.parse(customData.Hair);
    ped.setComponentVariation(2, hair.Hair, 0, 0);
    ped.setHairColor(hair.Color, hair.HighlightColor);

    let tattoos = JSON.parse(customData.Tattoos);
    for (let keyIndex in tattoos) {
        if (tattoos[keyIndex]) {
            tattoos[keyIndex].forEach(tattoo => {
                ped.setDecoration(mp.game.joaat(tattoo.Dictionary), mp.game.joaat(tattoo.Hash));
            });
        }
    }

    let parents = JSON.parse(customData.Parents);
    ped.setHeadBlendData(
        parents.Mother, parents.Father, 0,
        parents.Mother, parents.Father, 0,
        parents.Similarity, parents.SkinSimilarity, 0.0,
        true
    );

    const features = JSON.parse(customData.Features);
    for (let i = 0; i < features.length; i++)
        ped.setFaceFeature(i, features[i]);

    ped.setEyeColor(Number(customData.Eyec));

    const appearance = JSON.parse(customData.Appearance);
    for (let i = 0; i < appearance.length; i++) {
        const headOverlay = appearance[i];
        ped.setHeadOverlay(i, Number(headOverlay.Value), Number(headOverlay.Opacity), 1, 1);
        if (headOverlay.Color !== undefined) {
            if ([1, 2, 10].includes(i)) ped.setHeadOverlayColor(i, 1, Number(headOverlay.Color), 0);
            else if ([5, 8].includes(i)) ped.setHeadOverlayColor(i, 2, Number(headOverlay.Color), 0);
            else if ([0].includes(i)) ped.setHeadOverlayColor(i, 0, Number(headOverlay.Color), 0);
        }
    }

    const clothesData = getSlotData(customizationCharsData.clothes, slotIdx);
    if (clothesData) {
        const slots = Object.keys(clothesData).map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
        for (const slot of slots) {
            const comp = getCompVariation(clothesData[slot] ?? clothesData[String(slot)]);
            if (comp)
                ped.setComponentVariation(slot, comp.drawable, comp.texture, 0);
        }
    }

    const accessoryData = getSlotData(customizationCharsData.accessory, slotIdx);
    if (accessoryData) {
        for (let propSlot in accessoryData) {
            const comp = getCompVariation(accessoryData[propSlot]);
            if (comp)
                ped.setPropIndex(Number(propSlot), comp.drawable, comp.texture, true);
        }
    }
};

const createVueAuthPreviewPed = async (slotIdx) => {
    const customData = getSlotData(customizationCharsData.face, slotIdx);
    if (!customData) return null;

    const gender = Number(customData.Gender);
    const playerDimension = global.localplayer.dimension;
    const pos = pedPosition[slotIdx] || pedPosition[0];
    const ped = mp.peds.new(
        gender ? mp.game.joaat('mp_m_freemode_01') : mp.game.joaat('mp_f_freemode_01'),
        new mp.Vector3(pos[0], pos[1], pos[2]),
        pos[3],
        playerDimension
    );
    await global.IsLoadEntity(ped);
    clearClothes(ped, gender);
    await applySlotCustomizationToPed(slotIdx, ped);
    return ped;
};

global.hideAllAuthPreviewPeds = () => {
    destroyVueAuthPreviewPed();
    for (let i = 0; i < pedData.length; i++) {
        const ped = pedData[i];
        if (ped && mp.peds.exists(ped)) {
            ped.destroy();
            pedData[i] = false;
        }
    }
};

global.showAuthPreviewPed = async (slotIndex) => {
    const idx = parseInt(slotIndex);
    if (isNaN(idx) || idx < 0 || !getSlotData(customizationCharsData.face, idx)) return;

    if (authPreviewActiveSlot === idx && authPreviewPed && mp.peds.exists(authPreviewPed)) {
        setAuthPreviewPedVisible(authPreviewPed, true);
        if (typeof global.focusAuthCharSelectOnSlot === 'function')
            global.focusAuthCharSelectOnSlot(idx);
        return;
    }

    destroyVueAuthPreviewPed();
    selectIndex = idx;
    authPreviewActiveSlot = idx;
    authPreviewPed = await createVueAuthPreviewPed(idx);
    if (authPreviewPed && mp.peds.exists(authPreviewPed)) {
        setAuthPreviewPedVisible(authPreviewPed, true);
        if (typeof global.focusAuthCharSelectOnSlot === 'function')
            global.focusAuthCharSelectOnSlot(idx);
    }
};

const animStart = [
    {
        animDictionary: "anim@mp_player_intincarphotographylow@ds@",
        animationName: "idle_a",
        flag: 50
    },
    {
        animDictionary: "anim@mp_player_intincarrockbodhi@ds@",
        animationName: "idle_a",
        flag: 50
    },
    {
        animDictionary: "anim@mp_player_intincarsalutebodhi@ds@",
        animationName: "enter",
        flag: 50
    },
    {
        animDictionary: "anim@mp_player_intincarshushbodhi@ds@ ",
        animationName: "enter",
        flag: 50
    },
    {
        animDictionary: "clothingtie",
        animationName: "check_out_a",
        flag: 49
    },
    {
        animDictionary: "friends@frj@ig_1",
        animationName: "wave_d",
        flag: 49
    },
    {
        animDictionary: "gestures@f@standing@casual",
        animationName: "gesture_no_way",
        flag: 49
    },
    {
        animDictionary: "gestures@f@standing@casual",
        animationName: "gesture_nod_no_hard",
        flag: 49
    },
    {
        animDictionary: "gestures@f@standing@casual ",
        animationName: "gesture_shrug_hard",
        flag: 49
    },
    {
        animDictionary: "gestures@miss@fbi_5",
        animationName: "fbi5_gesture_sniff",
        flag: 49
    },
    {
        animDictionary: "friends@frj@ig_1",
        animationName: "wave_c",
        flag: 49
    },
    {
        animDictionary: "friends@frl@ig_1",
        animationName: "idle_a_lamar",
        flag: 49
    },
    {
        animDictionary: "friends@frl@ig_1",
        animationName: "waive_a_lamar",
        flag: 49
    },
    {
        animDictionary: "switch@franklin@bed",
        animationName: "stretch_short",
        flag: 49
    },
    {
        animDictionary: "amb@world_human_cheering@female_d",
        animationName: "base",
        flag: 50
    },
    {
        animDictionary: "mini@hookers_sp",
        animationName: "idle_reject_loop_a",
        flag: 1
    },
    {
        animDictionary: "mini@shop@",
        animationName: "base",
        flag: 1
    },
    {
        animDictionary: "mini@strip_club@idles@bouncer@base",
        animationName: "base",
        flag: 1
    },
    {
        animDictionary: "mini@strip_club@idles@bouncer@idle_a",
        animationName: "idle_a",
        flag: 1
    },
    {
        animDictionary: "friends@fra@ig_1",
        animationName: "impatient_idle_b",
        flag: 1
    },
    {
        animDictionary: "friends@frj@ig_1",
        animationName: "idle_d",
        flag: 1
    },
    {
        animDictionary: "friends@frl@ig_1",
        animationName: "idle_c_lamar",
        flag: 1
    },
    {
        animDictionary: "friends@frm@ig_1",
        animationName: "base_idle",
        flag: 1
    },
    {
        animDictionary: "friends@frt@ig_1",
        animationName: "trevor_base",
        flag: 1
    },
    {
        animDictionary: "amb@world_human_cop_idles@female@base",
        animationName: "base",
        flag: 1
    },
    {
        animDictionary: "amb@world_human_drug_dealer_hard@male@base",
        animationName: "base",
        flag: 1
    },
    {
        animDictionary: "amb@world_human_hang_out_street@female_arm_side@base",
        animationName: "base",
        flag: 1
    },
    {
        animDictionary: "amb@world_human_hang_out_street@female_arm_side@idle_a",
        animationName: "idle_a",
        flag: 1
    },
    {
        animDictionary: "amb@world_human_hang_out_street@female_arm_side@idle_a",
        animationName: "idle_b",
        flag: 1
    },
    {
        animDictionary: "mini@triathlon",
        animationName: "ig_2_gen_warmup_01",
        flag: 1
    },
    {
        animDictionary: "mini@triathlon",
        animationName: "ig_2_gen_warmup_04",
        flag: 1
    },
    {
        animDictionary: "missfam5_yoga",
        animationName: "c3_pose",
        flag: 1
    },
    {
        animDictionary: "anim@amb@business@cfm@cfm_drying_notes@",
        animationName: "stretch_worker",
        flag: 1
    },
    {
        animDictionary: "rcmepsilonism8",
        animationName: "security_greet",
        flag: 1
    },
    {
        animDictionary: "random@bicycle_thief@ask_help",
        animationName: "i_cant_catch_him_on_foot",
        flag: 1
    },
    {
        animDictionary: "random@bicycle_thief@ask_help",
        animationName: "my_dads_going_to_kill_me",
        flag: 1
    },
    {
        animDictionary: "random@bus_tour_guide@idle_a",
        animationName: "idle_b",
        flag: 1
    },
    {
        animDictionary: "random@car_thief@agitated@idle_a",
        animationName: "agitated_idle_b",
        flag: 1
    },
    {
        animDictionary: "random@shop_gunstore",
        animationName: "_positive_goodbye",
        flag: 1
    },
    {
        animDictionary: "anim@random@shop_clothes@watches",
        animationName: "base",
        flag: 1
    }      
]

let crushStartCharacterCustomization = 0;
const StartCharacterCustomization = async (isCreate) => {
    try {
        characterCustomizationCreateMode = !!isCreate;
        global.charCreatorBathroomCam = !!isCreate;
        crushStartCharacterCustomization = 1;
        await global.wait(100);
        global.localplayer.setVisible(false, false);
        global.localplayer.setAlpha(0);
        crushStartCharacterCustomization = 2;
        gm.discord(translateText("Выбирает персонажа"));

        const playerDimension = global.localplayer.dimension;
		//Создаем клона игрока
        if (isCreate) await resolveCharacterCreatorScene();
        const firstPedPosition = getCustomizationPedPosition(0, isCreate);
        global.localplayer.position = new mp.Vector3(firstPedPosition[0], firstPedPosition[1], firstPedPosition[2]);
        if (isCreate) global.localplayer.setHeading(firstPedPosition[3] || characterCreatorHeading);
        crushStartCharacterCustomization = 3;

        await global.wait(200);

        //global.createCamera ("char", global.localplayer);

        //propLogo removed

        crushStartCharacterCustomization = 4;
        await global.loadModel('mp_m_freemode_01');
        await global.loadModel('mp_f_freemode_01');

        if (!isCreate) {
            crushStartCharacterCustomization = 5;
            for (let i = 0; i < maxSlots; i++) {
                if (isVueAuthBrowser()) {
                    pedData.push(false);
                } else if (customizationCharsData.charsSlot [i] <= -1) {
                    const slotPosition = getCustomizationPedPosition(i, false);
                    const ped = mp.peds.new(mp.game.joaat('mp_m_freemode_01'), new mp.Vector3(slotPosition[0], slotPosition[1], slotPosition[2]), slotPosition[3], playerDimension);
                    await global.IsLoadEntity (ped);
                    pedData.push (ped);
                } else {
                    pedData.push (false);
               }
            }
            crushStartCharacterCustomization = 6;

            await global.wait(100);
        } else {
            crushStartCharacterCustomization = 7;
            const createPosition = getCustomizationPedPosition(0, true);
            const ped = mp.peds.new(mp.game.joaat('mp_m_freemode_01'), new mp.Vector3(createPosition[0], createPosition[1], createPosition[2]), createPosition[3], playerDimension);             
            await global.IsLoadEntity (ped);
            pedData.push (ped);
            await global.wait(100);
            crushStartCharacterCustomization = 8;
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "StartCharacterCustomization - " + crushStartCharacterCustomization, e.toString());
    }
    if (!isCreate) {
        mp.gui.emmit(`window.initCustomizations ();`);
    } else {
        initInterface (isCreate);
    }
}

const updatePedGender = async (index, gender) => {    
    const playerDimension = global.localplayer.dimension;

    let ped = getSelectPed (index);

    if (ped && mp.peds.exists(ped)) {
        ped.destroy();
    }
    const slotPosition = getCustomizationPedPosition(index, false);
    pedData[index] = mp.peds.new(gender ? mp.game.joaat('mp_m_freemode_01') : mp.game.joaat('mp_f_freemode_01'), new mp.Vector3(slotPosition[0], slotPosition[1], slotPosition[2]), slotPosition[3], playerDimension);
    await global.IsLoadEntity (pedData[index]);
    
    clearClothes (pedData[index], gender);

    if (isVueAuthBrowser())
        setAuthPreviewPedVisible(pedData[index], false);
    return true;
}


function clearClothes(ped, gender) {
    try {
        ped.clearProp(0);
        ped.clearProp(1);
        ped.clearProp(2);
        ped.clearProp(6);
        ped.clearProp(7);
        
        ped.setComponentVariation(1, global.clothesEmpty[gender][1], 0, 0);
        ped.setComponentVariation(3, global.clothesEmpty[gender][3], 0, 0);
        ped.setComponentVariation(4, global.clothesEmpty[gender][4], 0, 0);
        ped.setComponentVariation(5, global.clothesEmpty[gender][5], 0, 0);
        ped.setComponentVariation(6, global.clothesEmpty[gender][6], 0, 0);
        ped.setComponentVariation(7, global.clothesEmpty[gender][7], 0, 0);
        ped.setComponentVariation(8, global.clothesEmpty[gender][8], 0, 0);
        ped.setComponentVariation(9, global.clothesEmpty[gender][9], 0, 0);
        ped.setComponentVariation(10, global.clothesEmpty[gender][10], 0, 0);
        ped.setComponentVariation(11, global.clothesEmpty[gender][11], 0, 0);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "clearClothes", e.toString());
    }
}

let InitPlayerCharDeb = 0;
gm.events.add('client.characters.initChars', async () => {
    try {
        InitPlayerCharDeb = 0;

        if (isVueAuthBrowser())
            return;

        for (let key in customizationCharsData.face) {
            if (customizationCharsData.face [key]) {

                const customData = customizationCharsData.face [key];

                await updatePedGender (key, Number (customData.Gender));
            }
        }
        
        for (let key in customizationCharsData.face) {
            if (customizationCharsData.face [key]) {
                InitPlayerCharDeb = 1;
                
                const customData = customizationCharsData.face [key];

                const ped = getSelectPed (key);   
                if (ped && mp.peds.exists (ped)) {
                        
                    InitPlayerCharDeb = 2;
                    let hair = JSON.parse (customData.Hair);
                    ped.setComponentVariation(2, hair.Hair, 0, 0);
                    ped.setHairColor(hair.Color, hair.HighlightColor);
                    InitPlayerCharDeb = 3;
        
                    let tattoos = JSON.parse (customData.Tattoos);
                    for (let keyIndex in tattoos) {
                        if (tattoos [keyIndex]) {
                            tattoos [keyIndex].forEach(tattoo => {
                                ped.setDecoration(mp.game.joaat(tattoo.Dictionary), mp.game.joaat(tattoo.Hash));
                            });
                        }
                    }
                    InitPlayerCharDeb = 4;
        
                    let parents = JSON.parse (customData.Parents);
        
                    ped.setHeadBlendData(
                        parents.Mother,
                        parents.Father,
                        0,
            
                        parents.Mother,
                        parents.Father,
                        0,
            
                        parents.Similarity,
                        parents.SkinSimilarity,
                        0.0,
            
                        true
                    );
                    InitPlayerCharDeb = 5;
        
                    const features = JSON.parse (customData.Features);
                    for (let i = 0; i < features.length; i++)
                        ped.setFaceFeature(i, features [i]);
        
                    InitPlayerCharDeb = 6;
        
                    ped.setEyeColor(Number (customData.Eyec));
                    InitPlayerCharDeb = 7;

                    const appearance = JSON.parse (customData.Appearance);
                    for (let i = 0; i < appearance.length; i++) {
                        const headOverlay = appearance [i];
        
                        ped.setHeadOverlay(i, Number (headOverlay.Value), Number (headOverlay.Opacity), 1, 1);
                        if (headOverlay.Color !== undefined) {
                            if ([1, 2, 10].includes (i)) ped.setHeadOverlayColor(i, 1, Number (headOverlay.Color), 0);
                            else if ([5, 8].includes (i)) ped.setHeadOverlayColor(i, 2, Number (headOverlay.Color), 0);
                            else if ([0].includes (i)) ped.setHeadOverlayColor(i, 0, Number (headOverlay.Color), 0);
                        } else {
                            if ([1, 2, 10].includes (i)) ped.setHeadOverlayColor(i, 1, 0, 0);
                            else if ([5, 8].includes (i)) ped.setHeadOverlayColor(i, 2, 0, 0);
                            else if ([0].includes (i)) ped.setHeadOverlayColor(i, 0, 0, 0);
                        }
                    }
                    InitPlayerCharDeb = 7;
                    InitPlayerCharDeb = 8;            
                }    
            }
        }

        for (let key in customizationCharsData.clothes) {
            if (customizationCharsData.clothes [key]) {

                const ped = getSelectPed (key);

                const clothesData = customizationCharsData.clothes [key];
                for (let slot in clothesData) {
                    if (ped && mp.peds.exists (ped)) 
                        ped.setComponentVariation(Number (slot), Number (clothesData [slot].Drawable), Number (clothesData [slot].Texture), 0);
                }
            }
        }

        for (let key in customizationCharsData.accessory) {
            if (customizationCharsData.accessory [key]) {

                const ped = getSelectPed (key);

                const accessoryData = customizationCharsData.accessory [key];
                for (let slot in accessoryData) {
                    if (ped && mp.peds.exists (ped)) 
                        ped.setPropIndex(Number (slot), Number (accessoryData [slot].Drawable), Number (accessoryData [slot].Texture), true);
                }
            }
        }
        await global.wait(100);

        const vueAuthInit = global.authBrowser && mp.browsers.exists(global.authBrowser);
        if (!vueAuthInit) {
            global.createCamera ("char", pedData [0]);
            global.updateCameraToBone ("hat", pedData [0], true, 0);
        }

        if (!vueAuthInit) {
            animStart.forEach(async (anim) => {
                await global.requestAnimDict(anim.animDictionary);
            });

            for (let key in customizationCharsData.clothes) {

                const i = global.getRandomInt (0, animStart.length)
                if (animStart [i]) {
                    global.requestAnimDict(animStart [i].animDictionary).then(() => {
                        const ped = getSelectPed (key);
                        if (ped && mp.peds.exists (ped)) 
                            ped.taskPlayAnim(animStart [i].animDictionary, animStart [i].animationName, 1, 1, -1, 1, 0.0, false, false, false);  
                    }); 
                }
            }
        } else if (typeof global.hideAllAuthPreviewPeds === 'function') {
            global.hideAllAuthPreviewPeds();
        }

        await global.wait(200);

        initInterface ();

    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "InitPlayerChar - " + InitPlayerCharDeb, e.toString());
    }
});

gm.events.add('client.authVueSlotsReady', () => {
    initInterface(false);
});

const initInterface = async (isCreate) => {

    if (global.inCharCreator) return;

    const vueAuth = global.authBrowser && mp.browsers.exists(global.authBrowser);
    if (vueAuth && !isCreate) {
        initCustomization = true;
        try {
            global.cameraManager.deleteCamera('char');
            if (typeof global.hideAllAuthPreviewPeds === 'function')
                global.hideAllAuthPreviewPeds();
            if (typeof global.setupAuthCharSelectCamera === 'function')
                global.setupAuthCharSelectCamera();
        } catch (e) {
            mp.events.callRemote("client_trycatch", "player/character", "initInterface.vueAuth", e.toString());
        }
        await global.wait(200);
        global.FadeScreen(false, 500);
        return;
    }

    if (!isCreate) {
        mp.gui.emmit(`window.router.close()`);
        global.menuOpen();
        initCustomization = true;
        if (pedData[0] && mp.peds.exists(pedData[0])) {
            global.createCamera ("char", pedData [0]);
            global.updateCameraToBone ("hat", pedData [0], true, 0);
        }
        await global.wait(500);
        global.FadeScreen (false, 1500);
        initCustomization = true;
    } else {
        initCustomization = true;
        global.menuOpen();
        mp.gui.cursor.show(true, true);
        if (pedData[0] && mp.peds.exists(pedData[0])) {
            global.createCamera ("char", pedData [0]);
            global.updateCameraToBone ("hat", pedData [0], true, 0);
        }
        await global.wait(500);
        global.FadeScreen (false, 1500);
        mp.gui.emmit(`window.router.setView('PlayerCustomization')`);
        mp.gui.emmit(`window.showCreateView()`);
    }
}

const UpdateGender = async (gender) => {
    try {
        await updatePedGender (selectIndex, Number (gender));
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "UpdateGender", e.toString());
    }
}

const SetGender = (gender) => {
    CustomizationData[selectIndex].gender = gender;
    UpdateGender (gender);
    //global.localplayer.setComponentVariation(8, 15, 0, 0);
    UpdateAll (gender);
}

const UpdateAll = (gender) => {
    try {
        const ped = getSelectPed ();
        if (ped && mp.peds.exists (ped)) {
            UpdateClothesChange (gender, "head");
            UpdateClothesChange (gender, "tops");
            UpdateClothesChange (gender, "legs");
            UpdateClothesChange (gender, "shoes");
            UpdateAppearance (gender, "hair");    
            UpdateAppearance (gender, "eyebrows");
            UpdateAppearance (gender, "blemishes");
            UpdateAppearance (gender, "ageing");
            UpdateAppearance (gender, "complexion");
            UpdateAppearance (gender, "molesfreckles");
            UpdateAppearance (gender, "sundamage");
            UpdateAppearance (gender, "eyescolor");
            if (gender) UpdateAppearance (gender, "facialhair");
            else UpdateAppearance (gender, "lipstick");
            for (let i = 0; i < 20; i++) ped.setFaceFeature(i, CustomizationData[selectIndex][gender].Facesettings[i]);
            updateHeadBlendData (gender);   
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "UpdateAll", e.toString());
    } 
}


const updateHeadBlendData = (gender) => {
    try {
        const ped = getSelectPed ();
        if (ped && mp.peds.exists (ped)) {
            const customData = CustomizationData[selectIndex][gender];
            ped.setHeadBlendData(
                customData.motherid,
                customData.fatherid,
                0,

                customData.motherid,
                customData.fatherid,
                0,

                customData.shapemix,
                customData.skintone,
                0.0,

                true
            );
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "updateHeadBlendData", e.toString());
    }
}
const SetAppearanceChange = (gender, key, id, color, opacity) => {   
    try {
        if(key == "hair") {
            CustomizationData[selectIndex][gender].hair.variation = id;
            CustomizationData[selectIndex][gender].hair.color = color;
        } else if(key == "eyebrows") {
            CustomizationData[selectIndex][gender].eyebrows.variation = id;
            CustomizationData[selectIndex][gender].eyebrows.color = color;
            CustomizationData[selectIndex][gender].eyebrows.opacity = opacity;
        } else if(key == "facialhair") {
            CustomizationData[selectIndex][gender].facialhair.variation = id;
            CustomizationData[selectIndex][gender].facialhair.color = color;
            CustomizationData[selectIndex][gender].facialhair.opacity = opacity;
        } else if(key == "blemishes") {
            CustomizationData[selectIndex][gender].blemishes.variation = id;
            CustomizationData[selectIndex][gender].blemishes.opacity = opacity;
        } else if(key == "ageing") {
            CustomizationData[selectIndex][gender].ageing.variation = id;
            CustomizationData[selectIndex][gender].ageing.opacity = opacity;
        } else if(key == "complexion") {
            CustomizationData[selectIndex][gender].complexion.variation = id;
            CustomizationData[selectIndex][gender].complexion.opacity = opacity;
        } else if (key == "molesfreckles") {
            CustomizationData[selectIndex][gender].molesfreckles.variation = id;
            CustomizationData[selectIndex][gender].molesfreckles.opacity = opacity;
        } else if (key == "sundamage") {
            CustomizationData[selectIndex][gender].sundamage.variation = id;
            CustomizationData[selectIndex][gender].sundamage.opacity = opacity;
        } else if(key == "eyescolor") {
            CustomizationData[selectIndex][gender].eyescolor.variation = id;
        } else if(key == "lipstick") {
            CustomizationData[selectIndex][gender].lipstick.variation = id;
            CustomizationData[selectIndex][gender].lipstick.color = color;
            CustomizationData[selectIndex][gender].lipstick.opacity = opacity;
        }
        UpdateAppearance (gender, key);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "SetAppearanceChange", e.toString());
    }
}

const UpdateAppearance = (gender, appearance) => {
    try {
        const ped = getSelectPed ();
        if (ped && mp.peds.exists (ped)) {
            const customData = CustomizationData[selectIndex][gender];
            if(appearance == "hair") {//+
                ped.setComponentVariation(2, customData.hair.variation, 0, 0);
                ped.setHairColor(customData.hair.color, customData.hair.color);
            } else if(appearance == "eyebrows") {//+
                ped.setHeadOverlay(2, customData.eyebrows.variation, customData.eyebrows.opacity, 1, 1);
                ped.setHeadOverlayColor(2, 1, customData.eyebrows.color, 0);
            } else if(appearance == "facialhair") {//+
                ped.setHeadOverlay(1, customData.facialhair.variation, customData.facialhair.opacity, 1, 1);
                ped.setHeadOverlayColor(1, 1, customData.facialhair.color, 0);
            } else if(appearance == "blemishes") {
                ped.setHeadOverlay(0, customData.blemishes.variation, customData.blemishes.opacity, 1, 1);
            } else if(appearance == "ageing") {
                ped.setHeadOverlay(3, customData.ageing.variation, customData.ageing.opacity, 1, 1);
            } else if(appearance == "complexion") {
                ped.setHeadOverlay(6, customData.complexion.variation, customData.complexion.opacity, 1, 1);
            } else if (appearance == "molesfreckles") {
                ped.setHeadOverlay(9, customData.molesfreckles.variation, customData.molesfreckles.opacity, 1, 1);
            } else if (appearance == "sundamage") {
                ped.setHeadOverlay(7, customData.sundamage.variation, customData.sundamage.opacity, 1, 1);
            } else if(appearance == "eyescolor") {//+
                ped.setEyeColor(customData.eyescolor.variation);
            } else if(appearance == "lipstick") {
                ped.setHeadOverlay(8, customData.lipstick.variation, customData.lipstick.opacity, 1, 1);
                ped.setHeadOverlayColor(8, 2, customData.lipstick.color, 0);
            }
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "UpdateAppearance", e.toString());
    }
}

const SetCharacteristicChange = (gender, xindex, x, yindex, y) => {
    try {
        const ped = getSelectPed ();
        if (ped && mp.peds.exists (ped)) {
            if (xindex != -1)
            {
                if (
                    xindex == 2 || // translateText("Мост")? носа тоже видимо наоборот.
                    xindex == 10 || // Щёки тоже разворачиваем
                    xindex == 11 || // Глаза у R* идут наоборот, -1.0 - открытые - узкие - 1.0, по этому разворачиваем
                    xindex == 12 || // Толстота губ тоже попадает под разворот
                    xindex == 17 // Заострённость подбородка
                ) x *= -1.0;

                if (xindex == 16)
                {
                    // У 16: Chin position (0 inward, 1.0 outward), от нуля до 1.0
                    x = (x + 1.0) / 2.0;
                }

                CustomizationData[selectIndex][gender].Facesettings[xindex] = x;
                ped.setFaceFeature(xindex, x);
            }
            if (yindex != -1)
            {
                CustomizationData[selectIndex][gender].Facesettings[yindex] = y;
                ped.setFaceFeature(yindex, y);
            }
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "SetCharacteristicChange", e.toString());
    }
}

const SetClothesChange = (gender, key, drawable, texture) => {
    try {
        CustomizationData[selectIndex][gender][key] = {
            drawable: drawable,
            texture: texture
        };
        UpdateClothesChange (gender, key);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "SetClothesChange", e.toString());
    }
}

const UpdateClothesChange = (gender, key) => {
    try {
        const ped = getSelectPed ();
        if (ped && mp.peds.exists (ped)) {
            const customData = CustomizationData[selectIndex][gender];        
            if (key === "head") {
                if (customData.head.drawable == -1)
                    ped.clearProp(0);
                else 
                    ped.setPropIndex(0, customData.head.drawable, customData.head.texture, true);
            }
            else if (key === "tops") {
                ped.setComponentVariation(8, global.clothesEmpty[Number (gender)][8], 0, 0);
                ped.setComponentVariation(11, customData.tops.drawable, customData.tops.texture, 0);
            } else if (key === "legs") ped.setComponentVariation(4, customData.legs.drawable, customData.legs.texture, 0);
            else if (key === "shoes") ped.setComponentVariation(6, customData.shoes.drawable, customData.shoes.texture, 0);
        }
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "UpdateClothesChange", e.toString());
    }
}

gm.events.add('client.characters.customization.create', async (slot, firstName, lastName, gender) => {
    try {
        console.log('[CREATE] slot=' + slot + ' name=' + firstName + ' ' + lastName);
        if (global.authNewCharData) {
            slot = global.authNewCharData.slot;
            firstName = global.authNewCharData.firstName;
            lastName = global.authNewCharData.lastName;
            global.authNewCharData = null;
        }
        gender = gender === true || gender === "true" || gender === 1;
        const customData = CustomizationData[selectIndex][gender];
        
        //mp.gui.emmit(`window.router.close()`);
        global.FadeScreen (true, 0);
        await global.wait(50);
        let appearance_values = [];
        customData.blemishes ? appearance_values.push({ Value: customData.blemishes.variation, Opacity: customData.blemishes.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        customData.facialhair ? appearance_values.push({ Value: customData.facialhair.variation, Opacity: customData.facialhair.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        customData.eyebrows ? appearance_values.push({ Value: customData.eyebrows.variation, Opacity: customData.eyebrows.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        customData.ageing ? appearance_values.push({ Value: customData.ageing.variation, Opacity: customData.ageing.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        appearance_values.push({ Value: 255, Opacity: 100 });
        appearance_values.push({ Value: 255, Opacity: 100 });
        customData.complexion ? appearance_values.push({ Value: customData.complexion.variation, Opacity: customData.complexion.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        customData.sundamage ? appearance_values.push({ Value: customData.sundamage.variation, Opacity: customData.sundamage.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        customData.lipstick ? appearance_values.push({ Value: customData.lipstick.variation, Opacity: customData.lipstick.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        customData.molesfreckles ? appearance_values.push({ Value: customData.molesfreckles.variation, Opacity: customData.molesfreckles.opacity }) : appearance_values.push({ Value: 255, Opacity: 100 });
        appearance_values.push({ Value: 255, Opacity: 100 });

        let hair_or_colors = [];
        hair_or_colors.push(customData.hair ? customData.hair.variation : 0);
        hair_or_colors.push(customData.hair ? customData.hair.color : 0);
        hair_or_colors.push(customData.hair ? customData.hair.color : 0);
        hair_or_colors.push(customData.eyebrows ? customData.eyebrows.color : 0);
        hair_or_colors.push(customData.facialhair ? customData.facialhair.color : 0);
        hair_or_colors.push(customData.eyescolor ? customData.eyescolor.variation : 0);
        hair_or_colors.push(0);
        hair_or_colors.push(customData.lipstick ? customData.lipstick.color : 0);
        hair_or_colors.push(0);
        let clothes = [];
        
        clothes.push({ Drawable: customData.head.drawable, Texture: customData.head.texture });//head
        clothes.push({ Drawable: customData.tops.drawable, Texture: customData.tops.texture });//tops
        clothes.push({ Drawable: customData.legs.drawable, Texture: customData.legs.texture });//legs
        clothes.push({ Drawable: customData.shoes.drawable, Texture: customData.shoes.texture });//shoes

        mp.events.callRemote("CreateCharacter",
            slot,
            firstName,
            lastName,
            gender,
            customData.fatherid,
            customData.motherid,
            customData.shapemix,
            customData.skintone,
            JSON.stringify(customData.Facesettings),
            JSON.stringify(appearance_values),
            JSON.stringify(hair_or_colors),
            JSON.stringify(clothes));

        // Close editor immediately after sending — server will spawn the player
        mp.events.call('client.charcreate.close', true);
        if (global.authBrowser && mp.browsers.exists(global.authBrowser)) { global.authBrowser.destroy(); global.authBrowser = null; }
        if (mp.browsers.exists(_charCreatorBrowser)) { _charCreatorBrowser.destroy(); _charCreatorBrowser = null; }
        mp.gui.cursor.show(false, false);
    } catch (e) {
		mp.events.callRemote("client_trycatch", "player/character", "create", e.toString());
	}
});

const _charCreatorCameraNames = ['charCreatorStatic', 'authCharSelect', 'authentication', 'char', 'createCharacter', 'peds'];
let _charCreatorSurgeonMode = false;
let _charCreatorStandPos = null;

const forceCleanupCharCreatorCameras = () => {
    try {
        _charCreatorCameraNames.forEach((name) => {
            if (global.cameraManager.hasCamera(name))
                global.cameraManager.deleteCamera(name, false, 0);
        });
        global.cameraManager.stopCamera(false, 0);
        mp.game.cam.renderScriptCams(false, false, 0, false, false);
        if (global.cameraInfo)
            global.cameraInfo.toggled = false;
    } catch (e) {}
};

const applyCharCreatorCamera = (fullBody = false) => {
    try {
        global.localplayer.setVisible(true, false);
        global.setEntityAlpha(global.localplayer, 255);
        _charCreatorFullBody = !!fullBody;
        // characterCameraFix.js owns the creator cam (shared flag); no createCharacter fight.
        global.charCreatorCameraFullBody = _charCreatorFullBody;
    } catch (e) {
        mp.events.callRemote("client_trycatch", "player/character", "applyCharCreatorCamera", e.toString());
    }
};

/** ESC / exit: surgeon must restore world via server; plain creator just closes client. */
global.exitCharCreator = () => {
    if (!global.inCharCreator) return;
    if (_charCreatorSurgeonMode) {
        mp.events.callRemote('server.surgeon.appearance.pay', 'exit');
        return;
    }
    mp.events.call('client.charcreate.close', true);
    gm.events.call('client.surgeon.payment.close');
};

gm.events.add('client.charcreate.close', async (isNoEnd = false) => {
    if (!isNoEnd)
        mp.events.call('resumeTime');

    global.inCharCreator = false;
    _charCreatorSurgeonMode = false;
    global.charCreatorBathroomCam = false;
    _charCreatorStandPos = null;
    global.disableAllAction = false;
    stopCharCreatorLoadPoll();
    // Страховка: если редактор закрыли на затемнённом экране — возвращаем картинку
    try { mp.game.cam.doScreenFadeIn(500); } catch (e) {}
    forceCleanupCharCreatorCameras();
    releaseCharacterCreatorInterior();
    initCustomization = false;
    characterCustomizationCreateMode = false;
    global.menuClose();

    if (mp.browsers.exists(_charBrowser)) { _charBrowser.destroy(); _charBrowser = null; }
    if (mp.browsers.exists(_charCreatorBrowser)) { _charCreatorBrowser.destroy(); _charCreatorBrowser = null; }
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) { global.authBrowser.destroy(); global.authBrowser = null; }
    mp.gui.cursor.show(false, false);
    if (typeof global.hideAllAuthPreviewPeds === 'function')
        global.hideAllAuthPreviewPeds();
    try {
        if (global.cameraManager.hasCamera('authCharSelect'))
            global.cameraManager.deleteCamera('authCharSelect', false, 0);
    } catch (e) {}
    if (global.loggedin) {
        mp.gui.emmit('window.__lifeHudForceHide=false;');
        mp.events.call('showHUD', true);
        mp.gui.emmit(`window.router.setHud()`);
        mp.gui.emmit(`document.body.style.display = '';`);
        mp.gui.emmit('window.syncLifeHudVisibility&&window.syncLifeHudVisibility(true);');
        global.localplayer.setVisible(true, false);
        global.localplayer.setAlpha(255);
    } else {
        global.localplayer.setAlpha(0);
        global.localplayer.setVisible(false, false);
    }
    global.localplayer.freezePosition(false);
    if (global.loggedin)
        global.setPlayerToGround();

    customizationCharsData = {
        face: {},
        clothes: {},
        accessory: {},
        charsSlot: [],
    }

    if (propLogo && mp.objects.exists(propLogo)) {
        propLogo.destroy();
    }
    propLogo = null;
    
    pedData.forEach(ped => {
        if (ped && mp.peds.exists(ped)) {
            ped.destroy();
        }
    });
    pedData = []

    selectIndex = 0;
});

// 5RP-style character creator browser
let _charCreatorBrowser = null;
let _charCreatorLoadPoll = null;
let _charCreatorDefaultHair = [-1, -1, -1];
let _charCreateSubmitting = false;
let _charCreateTimeout = null;
let _charCreatorFullBody = false;
const CHAR_CREATOR_SURRENDER = {
    dict: 'anim@mp_player_intcelebrationfemale@surrender',
    name: 'surrender',
};

const playCharCreatorSurrender = async () => {
    try {
        const { dict, name } = CHAR_CREATOR_SURRENDER;
        if (!mp.game.streaming.hasAnimDictLoaded(dict)) {
            mp.game.streaming.requestAnimDict(dict);
            for (let i = 0; i < 50 && !mp.game.streaming.hasAnimDictLoaded(dict); i++)
                await global.wait(20);
        }
        if (!mp.game.streaming.hasAnimDictLoaded(dict)) return;
        // flag 2 = hold last frame (руки вверх, как на ГТА5РП у хирурга)
        mp.players.local.taskPlayAnim(dict, name, 1, 1, -1, 2, 1, false, false, false);
    } catch (e) {}
};

const stopCharCreatorLoadPoll = () => {
    if (_charCreatorLoadPoll != null) {
        try { clearInterval(_charCreatorLoadPoll); } catch (e) {}
        _charCreatorLoadPoll = null;
    }
};

// Страж позы: если анимация слетела (T-поза при повороте) — возвращаем руки вверх
setInterval(() => {
    if (!global.inCharCreator) return;
    const ped = mp.players.local;
    if (!ped || !ped.handle) return;
    try {
        const { dict, name } = CHAR_CREATOR_SURRENDER;
        if (!ped.isPlayingAnim(dict, name, 3))
            playCharCreatorSurrender();
    } catch (e) {}
}, 400);

gm.events.add('client_character_startEdit', async (...args) => {
    const dataStr = args[0];
    if (!dataStr) return;
    global.inCharCreator = true;
    const a = JSON.parse(dataStr);
    _charCreatorSurgeonMode = a.surgeon === true;
    // Pause auth AutoDC + mark CreatorData.Inside (auth create never called SendToCreator).
    try {
        mp.events.callRemote('server.character.creatorEnter', !!(a.surgeon || a.changeSex === false));
    } catch (e) {}
    global.charCreatorBathroomCam = !_charCreatorSurgeonMode;
    mp.gui.emmit(`window.router.close()`);
    if (global.authBrowser && mp.browsers.exists(global.authBrowser)) { global.authBrowser.destroy(); global.authBrowser = null; }
    mp.gui.cursor.show(true, true);
    global.localplayer.setVisible(true, false);
    global.setEntityAlpha(global.localplayer, 255);
    // Экран остаётся затемнённым (doScreenFadeOut в auth) — fade-in после постановки камеры
    if (mp.browsers.exists(_charBrowser)) { _charBrowser.destroy(); _charBrowser = null; }
    if (mp.browsers.exists(_charCreatorBrowser)) _charCreatorBrowser.destroy();
    _charCreatorBrowser = null;
    _charCreatorBrowser = mp.browsers.new('package://Character/index.html?v=' + Date.now());
    try {
        _charCreatorBrowser.markAsChat = false;
        _charCreatorBrowser.active = true;
        _charCreatorBrowser.execute('document.body.style.display="block";document.body.style.height="100%";');
    } catch (e) {}
    global.disableAllAction = true;
    mp.events.call('showHUD', false);
    mp.gui.emmit('window.hudStore.isHudVisible(false);window.__lifeHudForceHide=true;');
    // false = block walk/combat (true re-enables movement in menus render)
    global.menuOpen(false);
    _charCreatorDefaultHair = a.defaultHair || [-1, -1, -1];
    mp.players.local.clearTasksImmediately();
    if (_charCreatorDefaultHair[0] === -1) {
        mp.players.local.clearAllProps();
        mp.players.local.setComponentVariation(7, 0, 0, 2);
        mp.players.local.clearDecorations();
    } else {
        mp.players.local.setComponentVariation(2, _charCreatorDefaultHair[0], 0, 2);
        mp.players.local.setHairColor(_charCreatorDefaultHair[1], _charCreatorDefaultHair[2]);
    }
    _charCreatorFullBody = false;
    // Хирург: стоим у врача; создание/прочее — Modern apartment living room
    const useSurgeonPlace = _charCreatorSurgeonMode && Array.isArray(a.editPos) && a.editPos.length >= 3;
    const creatorScene = useSurgeonPlace ? null : await resolveCharacterCreatorScene();
    const editX = useSurgeonPlace ? Number(a.editPos[0]) : creatorScene.position.x;
    const editY = useSurgeonPlace ? Number(a.editPos[1]) : creatorScene.position.y;
    const editZ = useSurgeonPlace ? Number(a.editPos[2]) : creatorScene.position.z;
    const editH = useSurgeonPlace ? Number(a.editHeading) : creatorScene.heading;
    if (useSurgeonPlace) {
        mp.game.streaming.requestCollisionAtCoord(editX, editY, editZ);
        mp.game.streaming.setFocusArea(editX, editY, editZ, 0, 0, 0);
    }
    mp.players.local.setCoordsNoOffset(editX, editY, editZ, false, false, false);
    mp.players.local.setHeading(editH);
    mp.players.local.freezePosition(true);
    _charCreatorStandPos = { x: editX, y: editY, z: editZ };
    if (!useSurgeonPlace) {
        await ensureCharacterCreatorInterior();
        mp.players.local.setCoordsNoOffset(editX, editY, editZ, false, false, false);
        mp.players.local.setHeading(editH);
    } else {
        // Wait for hospital collision so bone/camera coords are valid
        for (let i = 0; i < 20; i++) {
            mp.game.streaming.requestCollisionAtCoord(editX, editY, editZ);
            await global.wait(50);
        }
        mp.players.local.setCoordsNoOffset(editX, editY, editZ, false, false, false);
        mp.players.local.setHeading(editH);
        _charCreatorStandPos = { x: editX, y: editY, z: editZ };
    }
    await playCharCreatorSurrender();
    // Anim can nudge facing — pin pose + heading again before camera
    mp.players.local.setCoordsNoOffset(editX, editY, editZ, false, false, false);
    mp.players.local.setHeading(editH);
    mp.players.local.freezePosition(true);
    await global.wait(200);
    forceCleanupCharCreatorCameras();
    applyCharCreatorCamera(false);
    // pedTalk isEnd arrives after startEdit — re-assert camera/HUD once dialog closes
    // (пед стоит на месте — авто-вращение отключено)
    setTimeout(() => {
        if (!global.inCharCreator) return;
        if (_charCreatorStandPos)
            mp.players.local.setCoordsNoOffset(_charCreatorStandPos.x, _charCreatorStandPos.y, _charCreatorStandPos.z, false, false, false);
        mp.events.call('showHUD', false);
        mp.gui.emmit('window.hudStore.isHudVisible(false);window.__lifeHudForceHide=true;');
        applyCharCreatorCamera(_charCreatorFullBody);
        // Камера выставлена — плавно проявляем картинку редактора
        try { mp.game.cam.doScreenFadeIn(500); } catch (e) {}
    }, 400);
    const _cefPayload = JSON.stringify(a);
    stopCharCreatorLoadPoll();
    _charCreatorLoadPoll = setInterval(() => {
        if (!mp.browsers.exists(_charCreatorBrowser)) { stopCharCreatorLoadPoll(); return; }
        _charCreatorBrowser.execute(`if(!window.__charLoaded&&typeof mainVue!=="undefined"&&mainVue.load){window.__charLoaded=true;mainVue.load(${_cefPayload});}`);
    }, 300);
    setTimeout(() => stopCharCreatorLoadPoll(), 15000);
});

gm.events.add('client_character_endEdit', () => {
    if (_charCreateTimeout) {
        clearTimeout(_charCreateTimeout);
        _charCreateTimeout = null;
    }
    _charCreateSubmitting = false;
    stopCharCreatorLoadPoll();
    global.FadeScreen(false, 500);
    mp.events.call('client.charcreate.close', true);
    gm.events.call('client.surgeon.payment.close');
});

gm.events.add('client.surgeon.charCreator.unblockSave', () => {
    resetCharCreatorSaveState('');
});

const resetCharCreatorSaveState = (showError) => {
    _charCreateSubmitting = false;
    if (_charCreateTimeout) {
        clearTimeout(_charCreateTimeout);
        _charCreateTimeout = null;
    }
    global.FadeScreen(false, 500);
    const msg = String(showError || '');
    const errJson = JSON.stringify(msg);
    if (msg) mp.events.call('notify', 1, 9, msg, 5000);
    if (mp.browsers.exists(_charCreatorBrowser)) {
        _charCreatorBrowser.execute(`if(typeof mainVue!=='undefined'){mainVue.blockEnd=false;}var b=document.getElementById("saveButton"),x=document.getElementById("debugInfo"),m=${errJson};if(b){b.disabled=false;b.textContent="Продолжить";}if(x){x.textContent=m;}`);
    } else if (global.authBrowser && mp.browsers.exists(global.authBrowser)) {
        global.authBrowser.execute(`vueApp.onCreateError(${errJson}); vueApp.createCharacterMode=1;`);
    }
};

gm.events.add('client.characters.create.error', async (text) => {
    const msg = String(text || 'Ошибка создания персонажа');
    const safeText = msg.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    if (!global.inCharCreator) {
        mp.events.call('notify', 1, 9, msg, 5000);
    }
    resetCharCreatorSaveState(msg);
    mp.gui.emmit(`window.events.callEvent("cef.customization.error", '${safeText}')`);
});

const buildCreatePayload = (...args) => {
    if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
        return JSON.stringify(args[0]);
    }
    if (args.length === 1 && typeof args[0] === 'string') {
        let dataStr = args[0];
        if (dataStr.includes('%')) {
            try { dataStr = decodeURIComponent(dataStr); } catch (e) {}
        }
        return dataStr;
    }
    if (args.length >= 12) {
        return JSON.stringify({
            slot: parseInt(args[0]),
            firstName: String(args[1] || ''),
            lastName: String(args[2] || ''),
            gender: args[3] === true || args[3] === 'true',
            father: parseInt(args[4]),
            mother: parseInt(args[5]),
            similarity: parseFloat(args[6]),
            skin: parseFloat(args[7]),
            features: JSON.parse(args[8]),
            appearance: JSON.parse(args[9]),
            hair: JSON.parse(args[10]),
            clothes: JSON.parse(args[11]),
        });
    }
    return null;
};

const sendCreateCharacter = (...args) => {
    try {
        if (_charCreateSubmitting) return;
        const dataStr = buildCreatePayload(...args);
        if (!dataStr) {
            resetCharCreatorSaveState('Ошибка данных персонажа');
            return;
        }
        const d = parseCreatePayload(dataStr);
        if (!global.loggedin && (!d.firstName || !d.lastName)) {
            resetCharCreatorSaveState('Имя или фамилия не заданы');
            return;
        }
        _charCreateSubmitting = true;
        if (mp.browsers.exists(_charCreatorBrowser)) {
            _charCreatorBrowser.execute(`if(typeof mainVue!=='undefined'){mainVue.blockEnd=true;}var b=document.getElementById("saveButton"),x=document.getElementById("debugInfo");if(b){b.disabled=true;b.textContent="Сохранение...";}if(x){x.textContent="";}`);
        }
        mp.events.callRemote('CreateCharacter', parseInt(d.slot), String(d.firstName), String(d.lastName),
            d.gender === true || d.gender === 'true', parseInt(d.father), parseInt(d.mother),
            parseFloat(d.similarity), parseFloat(d.skin),
            JSON.stringify(d.features), JSON.stringify(d.appearance),
            JSON.stringify(d.hair), JSON.stringify(d.clothes));
        if (_charCreateTimeout) clearTimeout(_charCreateTimeout);
        // ponytail: 12s client watchdog if server DLL stale / silent fail
        _charCreateTimeout = setTimeout(() => {
            if (_charCreateSubmitting) resetCharCreatorSaveState('Таймаут создания персонажа. Перезайдите или перезапустите сервер.');
        }, 12000);
    } catch (e) {
        resetCharCreatorSaveState('Ошибка сохранения');
        mp.events.callRemote("client_trycatch", "player/character", "sendCreateCharacter", e.toString());
    }
};

gm.events.add('client_character_saveCreator', (...args) => {
    sendCreateCharacter(...args);
});

global.rpc.register('__client_character_save', (dataStr) => {
    sendCreateCharacter(dataStr);
    return true;
});

global.rpc.on('__client_character_camera', (fullBody) => {
    try {
        if (!global.inCharCreator) return;
        applyCharCreatorCamera(!!fullBody);
    } catch (e) {}
});

global.rpc.on('__client_character_rotate', a => {
    if (!global.inCharCreator || mp.players.local.handle === 0) return;
    const mouseDelta = Number(a);
    if (!Number.isFinite(mouseDelta)) return;
    const ped = mp.players.local;
    // Spin heading only; pin coords so ped stays planted (no slide / turn-walk)
    ped.freezePosition(true);
    const nextH = ped.getHeading() + Math.max(-20, Math.min(20, mouseDelta)) * 0.35;
    ped.setHeading(nextH);
    const stand = _charCreatorStandPos;
    if (stand)
        ped.setCoordsNoOffset(stand.x, stand.y, stand.z, false, false, false);
});

global.rpc.register('__client_character_isPlayerLoad', () => mp.players.local.handle !== 0);

const parseCreatePayload = (dataStr) => {
    if (typeof dataStr === 'string') return JSON.parse(dataStr);
    return dataStr;
};

global.rpc.register('__client_character_setSex', a => {
    const b = mp.players.local;
    if (a && b.model !== mp.game.joaat('mp_m_freemode_01')) b.model = mp.game.joaat('mp_m_freemode_01');
    if (!a && b.model !== mp.game.joaat('mp_f_freemode_01')) b.model = mp.game.joaat('mp_f_freemode_01');
    const c = setInterval(() => {
        if (mp.players.local.handle !== 0) {
            playCharCreatorSurrender();
            if (_charCreatorDefaultHair[0] !== -1) {
                mp.players.local.setComponentVariation(2, _charCreatorDefaultHair[0], 0, 2);
                mp.players.local.setHairColor(_charCreatorDefaultHair[1], _charCreatorDefaultHair[2]);
            }
            clearInterval(c);
        }
    }, 1000);
});

global.rpc.register('__client_character_resetClothes', a => {
    if (a) {
        mp.players.local.setComponentVariation(11, 91, 0, 2);
        mp.players.local.setComponentVariation(8, 15, 0, 2);
        mp.players.local.setComponentVariation(3, 15, 0, 2);
        mp.players.local.setComponentVariation(4, 21, 0, 2);
        mp.players.local.setComponentVariation(6, 34, 0, 2);
    } else {
        mp.players.local.setComponentVariation(11, 15, 0, 2);
        mp.players.local.setComponentVariation(8, 2, 0, 2);
        mp.players.local.setComponentVariation(3, 15, 0, 2);
        mp.players.local.setComponentVariation(4, 15, 0, 2);
        mp.players.local.setComponentVariation(6, 35, 0, 2);
    }
});

global.rpc.register('__client_character_updateParents', a => {
    mp.players.local.setHeadBlendData(a[0], a[1], 0, a[0], a[1], 0, a[2], a[3], 0, true);
});

global.rpc.register('__client_character_updateFace', a => {
    for (let i = 0; i < 20; i++) mp.players.local.setFaceFeature(i, a[0][i]);
    mp.players.local.setEyeColor(a[1]);
});

global.rpc.register('__client_character_updateSkin', a => {
    mp.players.local.setHeadOverlay(0, a[0], 100, 0, 0);
    mp.players.local.setHeadOverlay(3, a[3], 100, 0, 0);
    mp.players.local.setHeadOverlay(7, a[7], 100, 0, 0);
    mp.players.local.setHeadOverlay(9, a[9], 100, 0, 0);
});

global.rpc.register('__client_character_updateHair', a => {
    mp.players.local.setComponentVariation(2, a[0], 0, 2);
    mp.players.local.setHairColor(a[1], 0);
    mp.players.local.setHeadOverlay(1, a[2], 100, 0, 0);
    mp.players.local.setHeadOverlay(2, a[3], 100, 0, 0);
    mp.players.local.setHeadOverlayColor(2, 1, a[4], 100);
    mp.players.local.setHeadOverlayColor(1, 1, a[1], 100);
    mp.players.local.setHeadOverlayColor(10, 1, a[1], 100);
    mp.players.local.setEyeColor(a[4]);
});

global.rpc.register('__client_character_updateClothes', a => {
    const b = a[0], c = a[1];
    if (b === 0) { mp.players.local.setComponentVariation(11, c[3][0], c[3][2], 2); mp.players.local.setComponentVariation(3, c[3][1], 0, 2); }
    else if (b === 1) mp.players.local.setComponentVariation(4, c[3][0], c[3][1], 2);
    else if (b === 2) mp.players.local.setComponentVariation(6, c[3][0], c[3][1], 2);
});
