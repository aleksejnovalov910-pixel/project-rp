let isOpenWar = false;
let isInterface = false;

gm.events.add("client.openWar", (title, owner) => {
    if (isOpenWar) return;

    let popupData = {
        title: title,
        owner: owner,
        minHour: 14
    }

    mp.gui.emmit(`window.router.setPopUp("PopupWar", \`${JSON.stringify (popupData)}\`)`);
    isOpenWar = true;
    mp.gui.cursor.visible = true;
    if (!global.menuOpened) {
        global.menuOpen(true);
        isInterface = true;
        global.isPopup = true;
    }


});

gm.events.add("client.war", (typeBattle, composition, weaponsCategory, day, hour, min) => {
    if (!global.antiFlood("server.war", 250))
        return;

    mp.events.callRemote("server.war", typeBattle, composition, weaponsCategory, day, hour, min);
});

gm.events.add("client.closeWar", () => {
    if (!isOpenWar)
        return;

    mp.gui.emmit('window.router.setPopUp()');

    if (isInterface)
        global.menuClose();

    isInterface = false;
    isOpenWar = false;
    global.isPopup = false;

});

//

let captureZone = {};
gm.events.add("createWarZone", (id, posX, posY, posZ, range) => {
    cleanupWarZoneVisuals(id);
    mp.events.call('createWaypoint', posX, posY);
    const position = new mp.Vector3(posX, posY, posZ);

    mp.events.call("createBlip", `captureZone_${id}`, "", 9, position, false, 1, 155, undefined, range);

    captureZone[id] = {
        type: 28,
        position: position,
        scale: range,
        color: [255, 0, 0, 90]
    }
});

gm.events.add("render", () => {
    if (!global.loggedin)
        return;

    if (!captureZone)
        return;

    const markers = Object.values(captureZone);

    if (!markers.length)
        return;

    markers.forEach((marker) => {

        mp.game.graphics.drawMarker(marker.type, marker.position.x, marker.position.y, marker.position.z,
            0, 0, 0,
            0, 0, 0,
            marker.scale, marker.scale, marker.scale,
            marker.color[0], marker.color[1], marker.color[2], marker.color[3],
            false, false, 2, false, null, null, false);
    })
});

const removeStoredWarZoneNotification = (notifyWarType) => {
    const typeId = Number(notifyWarType);
    if (typeId < 0 || !warZoneInfo.length)
        return;

    warZoneInfo = warZoneInfo.filter((item) => {
        const itemType = item.length > 6 ? item[6] : warType.OrgWarZone;
        return itemType !== typeId;
    });
}

const cleanupWarZoneVisuals = (id) => {
    mp.events.call('deleteBlip', `captureZone_${id}`);

    if (captureZone[id])
        delete captureZone[id];
}

gm.events.add("destroyWarZone", (id, notifyWarType = -1) => {
    cleanupWarZoneVisuals(id);

    const typeId = Number(notifyWarType);
    if (typeId >= 0) {
        pushLifeHudWarNotify(false, typeId);
        removeStoredWarZoneNotification(typeId);
    }

    closeLifeHudFamilyWarOverlay();
});

//

let warZone = {
    time: 0,
    intervalId : null
}

const warType =  {
    Gangs: 0,
    Mafia: 1,
    OrgWarZone: 2,
    OrgHouse: 3
}

global.weaponCategory = 0;

const escapeHudArg = (value) => JSON.stringify(String(value ?? ""));

let lifeHudFamilyWarNotifyTimer = null;
let lifeHudWarOverlayActive = false;
let lifeHudWarOverlayType = -1;
let lifeHudWarNotifyCache = { capt: '', family: '', biz: '', captTitle: 'ЗАХВАТ ТЕРРИТОРИИ', familyTitle: 'ВОЙНА СЕМЕЙ', bizTitle: 'ВОЙНА ЗА БИЗНЕС' };
let lifeHudWarNotifyTitles = { capt: 'ЗАХВАТ ТЕРРИТОРИИ', family: 'ВОЙНА СЕМЕЙ', biz: 'ВОЙНА ЗА БИЗНЕС' };
let lifeHudWarNotifyLocked = {};
let lifeHudWarOverlayState = {
    title: "ВОЙНА СЕМЕЙ",
    attackName: "",
    protectingName: "",
    time: "00:00",
    attackingPlayersInZone: 0,
    protectingPlayersInZone: 0,
    isPreparing: false,
};
let familyWarBizWarBrowser = null;
let familyWarBizWarLoaded = false;
let familyWarBizWarLoadTimeout = null;
let familyWarPrepareControlsLocked = false;

const getFamilyWarCompositionText = (value) => {
    const count = Number(value) || 0;
    return count > 0 ? `${count}х${count}` : "любой состав";
}

const WEAPON_CALIBER_LABELS = [
    "без ограничений",
    "5.56mm",
    "7.62mm",
    "11.43mm",
    "9mm",
    "12mm",
    "ближний бой",
];

const getWeaponCaliberText = (value, optionsText = "") => {
    const fromOptions = String(optionsText || "").match(/оружие:\s*(.+?)(?:,\s*(?:алкоголь|косяки|аптечки|броня|доп\.|$))/i);
    if (fromOptions && fromOptions[1]) {
        return fromOptions[1].trim();
    }

    const idx = Number(value) || 0;
    return WEAPON_CALIBER_LABELS[idx] || WEAPON_CALIBER_LABELS[0];
}

const extractWarExtrasText = (optionsText = "") => {
    if (!optionsText) return "доп. предметы запрещены";

    const rawTokens = String(optionsText)
        .split(',')
        .map((token) => token.trim())
        .filter((token) => token.length > 0);

    const extraTokens = rawTokens.filter((token) => {
        const lower = token.toLowerCase();
        if (lower.includes("последний выживший")) return false;
        if (/^\d+\s*[xх]\s*\d+$/i.test(token)) return false;
        if (lower.startsWith("оружие:")) return false;
        if (lower.includes("вход через")) return false;
        return true;
    });

    if (extraTokens.length > 0)
        return extraTokens.join(", ");

    const forbiddenMatch = optionsText.match(/([^,]+запрещены)/);
    if (forbiddenMatch)
        return forbiddenMatch[1].trim();

    return "доп. предметы запрещены";
}

const buildBizWarNotifyText = (isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = "") => {
    const compositionText = getFamilyWarCompositionText(selectComposition);
    const caliberText = getWeaponCaliberText(selectWeaponsCategory, optionsText);
    const extrasText = extractWarExtrasText(optionsText);

    if (isAttack)
        return `Вы забили войну на ${time}, ${compositionText} на ${caliberText}, ${extrasText}.`;

    return `Вам забили войну на ${time}, ${compositionText} на ${caliberText}, ${extrasText}.`;
}

const buildCaptureNotifyText = (isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = "") => {
    const compositionText = getFamilyWarCompositionText(selectComposition);
    const caliberText = getWeaponCaliberText(selectWeaponsCategory, optionsText);
    const extrasText = extractWarExtrasText(optionsText);

    if (isAttack)
        return `Вы забили войну на ${time}, ${compositionText} на ${caliberText}, ${extrasText}.`;

    return `Вам забили войну на ${time}, ${compositionText} на ${caliberText}, ${extrasText}.`;
}

const normalizeWarNotifyType = (rawType) => {
    const typeId = Number(rawType);
    if (typeId === warType.Mafia || typeId === warType.OrgWarZone || typeId === warType.Gangs || typeId === warType.OrgHouse)
        return typeId;

    return warType.OrgWarZone;
};

const resolveWarZoneNotifyArgs = (optionsText, notifyWarType) => {
    let resolvedOptions = String(optionsText ?? "");
    let resolvedType = Number(notifyWarType);

    if ((resolvedOptions === "0" || resolvedOptions === "")
        && typeof notifyWarType === "string"
        && notifyWarType.length > 1
        && Number.isNaN(resolvedType)) {
        resolvedOptions = String(notifyWarType);
        resolvedType = warType.OrgWarZone;
    } else {
        resolvedType = normalizeWarNotifyType(resolvedType);
    }

    return { optionsText: resolvedOptions, notifyWarType: resolvedType };
};

const buildFamilyWarNotifyText = (isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = "") => {
    const compositionText = getFamilyWarCompositionText(selectComposition);
    const caliberText = getWeaponCaliberText(selectWeaponsCategory, optionsText);
    const extrasText = extractWarExtrasText(optionsText);
    const safeMapName = String(mapName || "").trim();

    if (isAttack)
        return `Ваша организация забила войну за ${safeMapName} на ${time}, ${compositionText}, ${caliberText}, ${extrasText}.`;

    return `Противник забил вашей организации войну за ${safeMapName} на ${time}, ${compositionText}, ${caliberText}, ${extrasText}.`;
}

const WAR_NOTIFY_TITLE_BY_TYPE = {
    [warType.Gangs]: 'ВОЙНА ЗА ТЕРРИТОРИЮ',
    [warType.Mafia]: 'ВОЙНА ЗА БИЗНЕС',
    [warType.OrgWarZone]: 'ВОЙНА СЕМЕЙ',
    [warType.OrgHouse]: 'ВОЙНА СЕМЕЙ',
};

const getWarNotifySlot = (typeId) => {
    if (typeId === warType.Mafia) return 'biz';
    if (typeId === warType.Gangs) return 'capt';
    return 'family';
};

const getWarNotifyTitle = (typeId) => WAR_NOTIFY_TITLE_BY_TYPE[typeId] || 'ВОЙНА СЕМЕЙ';

const applyLockedWarNotifyToCache = (typeId, text, title, meta = null) => {
    const slot = getWarNotifySlot(typeId);
    const safeTitle = String(title || getWarNotifyTitle(typeId)).trim() || getWarNotifyTitle(typeId);
    const safeText = String(text || "").trim();
    lifeHudWarNotifyLocked[typeId] = {
        text: safeText,
        title: safeTitle,
        ...(meta || {}),
    };
    lifeHudWarNotifyCache[slot] = safeText;
    lifeHudWarNotifyCache[`${slot}Title`] = safeTitle;
    lifeHudWarNotifyTitles[slot] = safeTitle;
};

const buildWarNotifyPanelMeta = (typeId, isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = "") => ({
    typeId,
    isAttack: !!isAttack,
    mapName: String(mapName || ""),
    time: String(time || ""),
    composition: getFamilyWarCompositionText(selectComposition),
    caliber: getWeaponCaliberText(selectWeaponsCategory, optionsText),
    extras: extractWarExtrasText(optionsText),
});

const buildWarNotifyPanel = (typeId, text, title, meta = null) => ({
    id: getWarNotifySlot(typeId),
    typeId,
    title: title || getWarNotifyTitle(typeId),
    text: String(text || "").trim(),
    isAttack: !!meta?.isAttack,
    mapName: meta?.mapName || "",
    time: meta?.time || "",
    composition: meta?.composition || "",
    caliber: meta?.caliber || "",
    extras: meta?.extras || "",
});

const clearLockedWarNotify = (typeId) => {
    delete lifeHudWarNotifyLocked[typeId];
    const slot = getWarNotifySlot(typeId);
    lifeHudWarNotifyCache[slot] = '';
    lifeHudWarNotifyCache[`${slot}Title`] = '';
};

const upsertStoredWarZoneNotification = (notifyWarType, isAttack, mapName, selectTypeBattle, time, selectComposition, selectWeaponsCategory, optionsText = "", hudTitle = "", hudText = "") => {
    const typeId = Number(notifyWarType);
    warZoneInfo = warZoneInfo.filter((item) => {
        const itemType = item.length > 6 ? item[6] : warType.OrgWarZone;
        return itemType !== typeId;
    });
    warZoneInfo.push([
        isAttack,
        mapName,
        selectTypeBattle,
        time,
        selectComposition,
        selectWeaponsCategory,
        typeId,
        optionsText || "",
        hudTitle || "",
        hudText || "",
    ]);
}

const buildWarNotifyPanels = (cache = lifeHudWarNotifyCache) => {
    const panels = [];
    const gangTypeId = [warType.Gangs, warType.OrgWarZone, warType.OrgHouse].find((typeId) => !!lifeHudWarNotifyLocked[typeId]);

    if (gangTypeId !== undefined) {
        const locked = lifeHudWarNotifyLocked[gangTypeId];
        const text = locked?.text || cache.gang || '';
        if (text) {
            panels.push(buildWarNotifyPanel(
                gangTypeId,
                text,
                getWarNotifyTitle(gangTypeId),
                locked
            ));
        }
    }

    if (lifeHudWarNotifyLocked[warType.Mafia]) {
        const locked = lifeHudWarNotifyLocked[warType.Mafia];
        const text = locked?.text || cache.biz || '';
        if (text) {
            panels.push(buildWarNotifyPanel(
                warType.Mafia,
                text,
                getWarNotifyTitle(warType.Mafia),
                locked
            ));
        }
    }

    return panels;
};

const applyLifeHudWarNotifyToHud = () => {
    const captLocked = lifeHudWarNotifyLocked[warType.Gangs] || null;
    const familyTypeId = [warType.OrgWarZone, warType.OrgHouse].find((typeId) => !!lifeHudWarNotifyLocked[typeId]);
    const familyLocked = familyTypeId !== undefined ? lifeHudWarNotifyLocked[familyTypeId] : null;
    const bizLocked = lifeHudWarNotifyLocked[warType.Mafia] || null;
    const cache = {
        capt: captLocked?.text || lifeHudWarNotifyCache.capt || '',
        family: familyLocked?.text || lifeHudWarNotifyCache.family || '',
        biz: bizLocked?.text || lifeHudWarNotifyCache.biz || '',
        captTitle: captLocked?.title || lifeHudWarNotifyCache.captTitle || '',
        familyTitle: familyLocked?.title || lifeHudWarNotifyCache.familyTitle || '',
        bizTitle: bizLocked?.title || lifeHudWarNotifyCache.bizTitle || '',
    };
    const cacheJson = JSON.stringify(cache);
    const captText = JSON.stringify(cache.capt);
    const familyText = JSON.stringify(cache.family);
    const bizText = JSON.stringify(cache.biz);
    const captTitle = JSON.stringify(cache.captTitle || '');
    const familyTitle = JSON.stringify(cache.familyTitle || '');
    const bizTitle = JSON.stringify(cache.bizTitle || '');
    mp.gui.emmit(`(function(){try{window.__lifeHudWarNotifyCache=${cacheJson};var hud=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!hud){if(typeof window.__lifeHudForceBoot==='function')window.__lifeHudForceBoot();return;}var capt=${captText};var family=${familyText};var biz=${bizText};var captTitle=${captTitle};var familyTitle=${familyTitle};var bizTitle=${bizTitle};if(typeof hud.$set==='function'){hud.$set(hud,'gangCaptureNotify',capt);hud.$set(hud,'familyWarNotify',family);hud.$set(hud,'bizWarNotify',biz);hud.$set(hud,'gangCaptureTitle',captTitle);hud.$set(hud,'familyWarTitle',familyTitle);hud.$set(hud,'bizWarTitle',bizTitle);}else{hud.gangCaptureNotify=capt;hud.familyWarNotify=family;hud.bizWarNotify=biz;hud.gangCaptureTitle=captTitle;hud.familyWarTitle=familyTitle;hud.bizWarTitle=bizTitle;}}catch(e){console.error('[warHudNotify]',e);}})();`);
}

const scheduleLifeHudWarNotifyApply = () => {
    // don't lifeHudForceBoot here — resetDemoHudState() wipes familyWarNotify
    const resyncCef = () => {
        try {
            mp.gui.emmit('window.resyncLifeHudWarNotifications && window.resyncLifeHudWarNotifications()');
        } catch (e) {}
    };

    applyLifeHudWarNotifyToHud();
    resyncCef();
    [50, 150, 300, 600, 1200, 2500].forEach((ms) => {
        setTimeout(applyLifeHudWarNotifyToHud, ms);
        setTimeout(resyncCef, ms);
    });
}

const pushLifeHudWarNotify = (visible, notifyWarType, isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = "", selectTypeBattle = 0, hudTitle = "", hudText = "") => {
    const resolved = resolveWarZoneNotifyArgs(optionsText, notifyWarType);
    optionsText = resolved.optionsText;
    const typeId = resolved.notifyWarType;

    if (!visible) {
        if (lifeHudFamilyWarNotifyTimer !== null) {
            clearTimeout(lifeHudFamilyWarNotifyTimer);
            lifeHudFamilyWarNotifyTimer = null;
        }

        clearLockedWarNotify(typeId);
        if (typeId < 0) {
            [warType.Gangs, warType.OrgWarZone, warType.OrgHouse, warType.Mafia].forEach(clearLockedWarNotify);
        }

        applyLifeHudWarNotifyToHud();
        return;
    }

    const locked = lifeHudWarNotifyLocked[typeId];
    const text = String(hudText || locked?.text || "").trim();
    const title = String(hudTitle || locked?.title || getWarNotifyTitle(typeId)).trim();

    if (locked && text && locked.text === text) {
        scheduleLifeHudWarNotifyApply();
        return;
    }

    if (locked && !text) {
        scheduleLifeHudWarNotifyApply();
        return;
    }

    const builtText = text || (typeId === warType.Mafia
        ? buildBizWarNotifyText(isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText)
        : typeId === warType.Gangs
            ? buildCaptureNotifyText(isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText)
            : buildFamilyWarNotifyText(isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText));

    const meta = buildWarNotifyPanelMeta(typeId, isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText);
    applyLockedWarNotifyToCache(typeId, builtText, title, meta);
    upsertStoredWarZoneNotification(typeId, isAttack, mapName, selectTypeBattle, time, selectComposition, selectWeaponsCategory, optionsText, getWarNotifyTitle(typeId), builtText);
    scheduleLifeHudWarNotifyApply();
}

const pushLifeHudFamilyWarNotify = (visible, isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = "", notifyWarType = warType.OrgWarZone) => {
    pushLifeHudWarNotify(visible, notifyWarType, isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText);
}

const restoreLifeHudWarNotifications = () => {
    if (!global.loggedin)
        return;

    applyStoredWarZoneNotifications();

    try {
        mp.events.callRemote("server.war.requestHudRestore");
    }
    catch (e) {}
}

global.restoreLifeHudWarNotifications = restoreLifeHudWarNotifications;

const isFamilyWarBizWarBrowserExists = () => {
    return familyWarBizWarBrowser !== null && mp.browsers.exists(familyWarBizWarBrowser);
}

const emitLifeHudFamilyWarOverlay = (payload) => {
    if (!payload.visible) {
        if (familyWarBizWarLoadTimeout !== null) {
            clearTimeout(familyWarBizWarLoadTimeout);
            familyWarBizWarLoadTimeout = null;
        }

        if (isFamilyWarBizWarBrowserExists())
            familyWarBizWarBrowser.destroy();

        familyWarBizWarBrowser = null;
        familyWarBizWarLoaded = false;
        return;
    }

    if (!isFamilyWarBizWarBrowserExists()) {
        familyWarBizWarBrowser = mp.browsers.new("package://Events/BizWar/ui.html");
        familyWarBizWarLoaded = false;
    }

    const data = {
        status: true,
        attacker: payload.attackName || "-",
        defender: payload.protectingName || "-",
        time: Math.max(0, Number(payload.seconds) || 0),
        attackerCount: payload.attackingPlayersInZone || 0,
        defenderCount: payload.protectingPlayersInZone || 0,
        centerCounter: payload.centerCounter || 0,
    };

    if (familyWarBizWarLoaded) {
        global.rpc.triggerBrowser(familyWarBizWarBrowser, "update_data", data);
        return;
    }

    if (familyWarBizWarLoadTimeout !== null)
        clearTimeout(familyWarBizWarLoadTimeout);

    familyWarBizWarLoadTimeout = setTimeout(() => {
        familyWarBizWarLoadTimeout = null;
        if (isFamilyWarBizWarBrowserExists()) {
            global.rpc.triggerBrowser(familyWarBizWarBrowser, "load_data", data);
            familyWarBizWarLoaded = true;
        }
    }, 100);
}

const updateLifeHudFamilyWarOverlay = (payload = {}) => {
    if (!lifeHudWarOverlayActive || (lifeHudWarOverlayType !== warType.OrgWarZone && lifeHudWarOverlayType !== warType.Mafia && lifeHudWarOverlayType !== warType.Gangs))
        return;

    const defaultTitle = lifeHudWarOverlayType === warType.Mafia
        ? "Война за бизнес"
        : lifeHudWarOverlayType === warType.Gangs
            ? "Война за территорию"
                : "ВОЙНА СЕМЕЙ";
    lifeHudWarOverlayState = {
        ...lifeHudWarOverlayState,
        ...payload,
    };

    emitLifeHudFamilyWarOverlay({
        visible: true,
        title: lifeHudWarOverlayState.title || defaultTitle,
        attackName: lifeHudWarOverlayState.attackName || "",
        protectingName: lifeHudWarOverlayState.protectingName || "",
        seconds: warZone.time,
        attackingPlayersInZone: lifeHudWarOverlayState.attackingPlayersInZone ?? 0,
        protectingPlayersInZone: lifeHudWarOverlayState.protectingPlayersInZone ?? 0,
        centerCounter: lifeHudWarOverlayState.isPreparing && warZone.time > 0 ? warZone.time : 0,
    });
}

const closeLifeHudFamilyWarOverlay = () => {
    setFamilyWarPrepareControlsLocked(false);
    lifeHudWarOverlayActive = false;
    lifeHudWarOverlayType = -1;
    lifeHudWarOverlayState = {
        title: "ВОЙНА СЕМЕЙ",
        attackName: "",
        protectingName: "",
        time: "00:00",
        attackingPlayersInZone: 0,
        protectingPlayersInZone: 0,
        isPreparing: false,
    };
    emitLifeHudFamilyWarOverlay({ visible: false, centerCounter: 0 });
}

const setFamilyWarPrepareControlsLocked = (locked) => {
    locked = !!locked;
    if (familyWarPrepareControlsLocked === locked)
        return;

    familyWarPrepareControlsLocked = locked;
    mp.players.local.freezePosition(locked);
    if (locked)
        mp.players.local.clearTasksImmediately();
}

const disableFamilyWarPrepareControls = () => {
    const controls = mp.game.controls;
    [21, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 36, 37, 44, 45, 68, 69, 70, 91, 92, 140, 141, 142, 257, 263, 264].forEach((control) => {
        controls.disableControlAction(0, control, true);
    });
}

gm.events.add("render", () => {
    if (!familyWarPrepareControlsLocked)
        return;

    disableFamilyWarPrepareControls();
    mp.players.local.freezePosition(true);
});

gm.events.add("inWarZone", (type, gripType, attackName, protectingName, time, attackingCount, protectingCount, weaponsCategory, attackingPlayersInZone, protectingPlayersInZone, isPreparing = false, isAttacking = true) => {

    const warTypeId = Number(type);
    const isPrepareState = isPreparing === true || isPreparing === 1 || isPreparing === "true";
    const isAttackSide = !(isAttacking === false || isAttacking === 0 || isAttacking === "false");
    global.isFamilyWarZone = warTypeId === warType.OrgWarZone;
    global.weaponCategory = weaponsCategory;

    let title = ""

    switch (warTypeId) {
        case warType.Gangs:
            title = "Война за территорию"
            break;
        case warType.Mafia:
            title = "Война за бизнес"
            break;
        case warType.OrgWarZone:
            title = "Война за зону влияния"
            break;
        case warType.OrgHouse:
            title = "Захват дома"
            break;
    }

    lifeHudWarOverlayActive = warTypeId === warType.OrgWarZone || warTypeId === warType.Mafia || warTypeId === warType.Gangs;
    lifeHudWarOverlayType = warTypeId;
    warZone.time = time;
    timeWarZone ();
    const overlayTitle = warTypeId === warType.Mafia
        ? "Война за бизнес"
        : warTypeId === warType.Gangs
            ? "Война за территорию"
            : "ВОЙНА СЕМЕЙ";
    updateLifeHudFamilyWarOverlay({
        title: overlayTitle,
        attackName,
        protectingName,
        attackingPlayersInZone,
        protectingPlayersInZone,
        isPreparing: isPrepareState,
    });
    // Только атака стоит во время подготовки; дефф может бегать в зоне.
    setFamilyWarPrepareControlsLocked(lifeHudWarOverlayActive && isPrepareState && isAttackSide);
    setTimeout(() => updateLifeHudFamilyWarOverlay(), 300);

    if (warZone.intervalId !== null)
        clearInterval(warZone.intervalId);

    warZone.intervalId = setInterval(() => {
        warZone.time = Math.max(0, warZone.time - 1);
        if (lifeHudWarOverlayState.isPreparing && warZone.time <= 0)
            setFamilyWarPrepareControlsLocked(false);
        timeWarZone ();
    }, 1000);

    mp.gui.emmit(`window.listernEvent ('hud.war.open', ${warTypeId}, ${gripType}, ${weaponsCategory}, ${escapeHudArg(title)}, ${escapeHudArg(attackName)}, ${escapeHudArg(protectingName)}, ${time});`);

    // Киллист на каптах / бизварах / войне семей.
    mp.gui.emmit(`window.__arenaKillLogSetLeader && window.__arenaKillLogSetLeader('')`);
    mp.gui.emmit(`window.__arenaKillLogVisible && window.__arenaKillLogVisible(true)`);

    mp.events.call('countWarZone', attackingCount, protectingCount);
    mp.events.call('playersWarZone', attackingPlayersInZone, protectingPlayersInZone);
});

gm.events.add("outWarZone", (id, isDestroy) => {

    if (isDestroy)
        cleanupWarZoneVisuals(id);

    mp.events.call('client.mafiaBizWar.zone', 0, 0, 0, 0, false, false);

    mp.gui.emmit(`window.listernEvent ('hud.war.close');`);
    closeLifeHudFamilyWarOverlay();
    mp.gui.emmit(`window.__arenaKillLogVisible && window.__arenaKillLogVisible(false)`);

    if (warZone.intervalId !== null)
        clearInterval(warZone.intervalId);

    warZone.intervalId = null;
    warZone.time = 0;
    global.weaponCategory = 0;
    global.isFamilyWarZone = false;
});

const timeWarZone = () => {
    const minutes = Math.trunc(warZone.time / 60);
    const seconds = warZone.time % 60;

    const timeText = `${global.formatIntZero(minutes, 2)}:${global.formatIntZero(seconds, 2)}`

    mp.gui.emmit(`window.listernEvent ('hud.war.update', 'time', '${timeText}');`);
    updateLifeHudFamilyWarOverlay({ time: timeText });

}

gm.events.add("playersWarZone", (attackingPlayersInZone, protectingPlayersInZone) => {

    mp.gui.emmit(`window.listernEvent ('hud.war.update', 'playersCount', ${attackingPlayersInZone}, ${protectingPlayersInZone});`);
    updateLifeHudFamilyWarOverlay({ attackingPlayersInZone, protectingPlayersInZone });

});

const emitWarKillLog = (killerId, victimId, weapon, killerColor, victimColor) => {
    if (killerId == null || victimId == null) return;
    if (killerId < 0 || victimId < 0 || killerId === victimId) return;

    let killerName = '';
    let victimName = '';

    const killer = mp.players.atRemoteId(killerId);
    if (killer && mp.players.exists(killer)) killerName = killer.name;

    const victim = mp.players.atRemoteId(victimId);
    if (victim && mp.players.exists(victim)) victimName = victim.name;

    if (!killerName || !victimName) return;

    const red = (c) => {
        const s = String(c || '').toLowerCase();
        if (!s || s === '#ffffff' || s === 'ffffff' || s === '#fff') return '#ffffff';
        return '#e7072e'; // GTA5RP killLog red
    };

    const payload = {
        killerName,
        killerColor: red(killerColor),
        victimName,
        victimColor: red(victimColor),
        weapon: Number(weapon) || 0,
        leaderName: '',
    };

    if (typeof mp.gui.json === 'function') {
        mp.gui.json('window.__arenaKillLog', payload);
        return;
    }

    const json = JSON.stringify(payload).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`window.__arenaKillLog && window.__arenaKillLog('${json}')`);
};

gm.events.add("countWarZone", (attackingCount, protectingCount, killerId, victimId, weapon, killerColor, victimColor) => {

    mp.gui.emmit(`window.listernEvent ('hud.war.update', 'count', ${attackingCount}, ${protectingCount});`);

    if (killerId !== undefined && victimId !== undefined)
        emitWarKillLog(killerId, victimId, weapon, killerColor, victimColor);
});

let warZoneInfo = []

const applyStoredWarZoneNotifications = () => {
    if (!warZoneInfo.length) {
        applyLifeHudWarNotifyToHud();
        return;
    }

    for (const item of warZoneInfo) {
        const warTypeId = item.length > 6 ? item[6] : warType.OrgWarZone;
        const hudTitle = item.length > 8 ? String(item[8] || "") : "";
        const hudText = item.length > 9 ? String(item[9] || "") : "";

        if (hudText) {
            const meta = buildWarNotifyPanelMeta(
                warTypeId,
                item[0],
                item[1],
                item[3],
                item[4],
                item[5],
                item.length > 7 ? item[7] : ""
            );
            applyLockedWarNotifyToCache(
                warTypeId,
                hudText,
                hudTitle || getWarNotifyTitle(warTypeId),
                meta
            );
            continue;
        }

        if (lifeHudWarNotifyLocked[warTypeId])
            continue;

        const optionsText = item.length > 7 ? item[7] : "";
        pushLifeHudWarNotify(true, warTypeId, item[0], item[1], item[3], item[4], item[5], optionsText, item[2], hudTitle, hudText);
    }

    scheduleLifeHudWarNotifyApply();
}

gm.events.add("initWarZone", (json, isSend = false) => {
    // auth awards used to call initWarZone(null, true) — wiping cache here turned the card into a stub after reconnect
    if ((json === null || json === undefined) && isSend) {
        applyStoredWarZoneNotifications();
        try { mp.events.callRemote("server.war.requestHudRestore"); } catch (e) {}
        return;
    }

    lifeHudWarNotifyLocked = {};
    lifeHudWarNotifyCache.capt = '';
    lifeHudWarNotifyCache.family = '';
    lifeHudWarNotifyCache.biz = '';
    lifeHudWarNotifyCache.captTitle = '';
    lifeHudWarNotifyCache.familyTitle = '';
    lifeHudWarNotifyCache.bizTitle = '';

    try {
        if (json)
            warZoneInfo = JSON.parse(json);
        else
            warZoneInfo = [];
    } catch (e) {
        warZoneInfo = [];
    }

    applyStoredWarZoneNotifications();
});

const playWarZoneNotifyEffects = (posX, posY) => {
    try {
        if (posX || posY)
            mp.events.call('createWaypoint', posX, posY);
        else
            nativeInvoke ("_START_SCREEN_EFFECT", 'MP_SmugglerCheckpoint', 2000, true);
        mp.game.audio.playSoundFrontend(-1, "Zone_Team_Capture", "DLC_Apartments_Drop_Zone_Sounds", true);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'table/war', 'infoWarZone.effects', e.toString());
    }
};

gm.events.add("infoWarZone", async (visible, isAttack, mapName, selectTypeBattle, time, selectComposition, selectWeaponsCategory, posX, posY, optionsText = "", notifyWarType = warType.OrgWarZone, hudTitle = "", hudText = "") => {
    const resolved = resolveWarZoneNotifyArgs(optionsText, notifyWarType);
    const typeId = resolved.notifyWarType;
    const safeOptionsText = resolved.optionsText;
    const safeMapName = String(mapName ?? "");
    const safeTime = String(time ?? "");
    const safeHudTitle = String(hudTitle ?? "");
    const safeHudText = String(hudText ?? "");

    if (visible === -1) {
        if (lifeHudWarNotifyLocked[typeId]) {
            playWarZoneNotifyEffects(posX, posY);
            scheduleLifeHudWarNotifyApply();
            return;
        }

        pushLifeHudWarNotify(true, typeId, isAttack, safeMapName, safeTime, selectComposition, selectWeaponsCategory, safeOptionsText, selectTypeBattle, safeHudTitle, safeHudText);
        playWarZoneNotifyEffects(posX, posY);
        return;
    }

    if (visible) {
        if (lifeHudWarNotifyLocked[typeId]) {
            scheduleLifeHudWarNotifyApply();
            return;
        }

        pushLifeHudWarNotify(true, typeId, isAttack, safeMapName, safeTime, selectComposition, selectWeaponsCategory, safeOptionsText, selectTypeBattle, safeHudTitle, safeHudText);
    }
});

gm.events.add('client.mafiaBizWar.hudNotify', (isAttack, mapName, time, selectComposition, selectWeaponsCategory, optionsText = '') => {
    pushLifeHudWarNotify(
        true,
        warType.Mafia,
        isAttack === true || isAttack === 1 || isAttack === 'true',
        String(mapName ?? ''),
        String(time ?? ''),
        selectComposition,
        selectWeaponsCategory,
        String(optionsText ?? '')
    );
});

gm.events.add('client.lifeHud.revealed', () => {
    restoreLifeHudWarNotifications();
});