// IPL entity-sets for GTA5RP commercial interiors (bob74 / Rockstar biker + F&F warehouses).
// Interior props are global per interiorId (not per dimension) — last sync wins.

const WEED_POS = new mp.Vector3(1051.491, -3196.536, -39.14842);
const METH_POS = new mp.Vector3(1009.5, -3196.6, -38.99682);

const WEED_LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];

function setProp(intId, name, enabled) {
    if (!intId || !name) return;
    if (enabled) {
        mp.game.interior.enableInteriorProp(intId, name);
        mp.game.invoke("0xC1F1920BAF281317", intId, name, 1);
    } else if (mp.game.interior.isInteriorPropEnabled(intId, name)) {
        mp.game.interior.disableInteriorProp(intId, name);
    }
}

function setProps(intId, names, enabled) {
    for (const name of names) setProp(intId, name, enabled);
}

function weedInteriorId() {
    return mp.game.interior.getInteriorAtCoords(WEED_POS.x, WEED_POS.y, WEED_POS.z);
}

function methInteriorId() {
    return mp.game.interior.getInteriorAtCoords(METH_POS.x, METH_POS.y, METH_POS.z);
}

function applyWeed(state) {
    const intId = weedInteriorId();
    if (!intId) return;

    const equipment = state && state.equipment;
    const security = state && state.security;
    const beds = (state && state.beds) || [];

    setProps(intId, ["weed_standard_equip", "weed_upgrade_equip"], false);
    setProp(intId, equipment ? "weed_upgrade_equip" : "weed_standard_equip", true);

    setProps(intId, ["weed_low_security", "weed_security_upgrade"], false);
    setProp(intId, security ? "weed_security_upgrade" : "weed_low_security", true);

    setProps(intId, ["weed_production", "weed_set_up", "weed_drying", "weed_chairs"], true);

    for (let i = 0; i < WEED_LETTERS.length; i++) {
        const letter = WEED_LETTERS[i];
        setProps(intId, [
            `weed_growth${letter}_stage1`,
            `weed_growth${letter}_stage2`,
            `weed_growth${letter}_stage3`,
            `light_growth${letter}_stage23_standard`,
            `light_growth${letter}_stage23_upgrade`,
            `weed_hose${letter}`
        ], false);

        const stage = Number(beds[i] || 0);
        if (stage <= 0) continue;
        const stageName = stage >= 3
            ? `weed_growth${letter}_stage3`
            : stage === 2
                ? `weed_growth${letter}_stage2`
                : `weed_growth${letter}_stage1`;
        setProp(intId, stageName, true);
        setProp(intId, `weed_hose${letter}`, true);
        if (stage >= 2) {
            setProp(intId, equipment
                ? `light_growth${letter}_stage23_upgrade`
                : `light_growth${letter}_stage23_standard`, true);
        }
    }

    mp.game.interior.refreshInterior(intId);
}

function applyMeth(state) {
    const intId = methInteriorId();
    if (!intId) return;

    const equipment = state && state.equipment;
    const security = state && state.security;
    const production = !!(state && state.production);

    setProps(intId, [
        "meth_lab_empty",
        "meth_lab_basic",
        "meth_lab_upgrade",
        "meth_lab_setup",
        "meth_lab_security_high",
        "meth_lab_production"
    ], false);

    if (equipment) setProps(intId, ["meth_lab_upgrade", "meth_lab_setup"], true);
    else setProps(intId, ["meth_lab_basic", "meth_lab_setup"], true);
    if (security) setProp(intId, "meth_lab_security_high", true);
    if (production) setProp(intId, "meth_lab_production", true);

    mp.game.interior.refreshInterior(intId);
}

function loadDefaults() {
    applyWeed({
        equipment: false,
        security: false,
        beds: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]
    });
    applyMeth({
        equipment: false,
        security: false,
        production: false
    });
}

mp.events.add("commercial:interior", (type, payloadJson) => {
    try {
        const state = typeof payloadJson === "string" ? JSON.parse(payloadJson || "{}") : (payloadJson || {});
        if (type === "greenhouse") applyWeed(state);
        else if (type === "laboratory") applyMeth(state);
    } catch (e) {
        mp.events.callRemote("client_trycatch", "commercialRent/interiors", "commercial:interior", String(e));
    }
});

setTimeout(loadDefaults, 2000);
