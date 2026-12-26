const inventoryItemsMeta = require('./inventoryItemsMeta.json');
const { parseWeaponSlotFields } = require('./weaponItemUtils.js');

const GROUND_PICKUP_MAX_DIST = 2.0;
const GROUND_PICKUP_FOCUS_DIST = 1.6;
const GROUND_PICKUP_RAY_DIST = 1.4;
let groundTakePopupOpen = false;
let groundTakePopupGuard = 0;
let nearestDropHint = null;

const dropHintStyle = {
    // 0 = Chalet London (readable world label, same family as GTA interaction text)
    font: 0,
    color: [255, 255, 255, 255],
    scale: [0.38, 0.38],
    outline: true,
    centre: true,
};

const dropKeyStyle = {
    ...dropHintStyle,
    font: 0,
    color: [80, 200, 100, 255],
    scale: [0.42, 0.42],
};

function isDropTakeBlocked() {
    return (
        !global.loggedin ||
        global.chatActive ||
        global.editing ||
        global.cuffed ||
        global.isDeath === true ||
        global.isDemorgan === true ||
        global.attachedtotrunk ||
        global.localplayer.vehicle
    );
}

function isTakeableDropObject(object) {
    if (!object || !mp.objects.exists(object) || !object.dropData) return false;
    const drop = object.dropData;
    if (drop.ItemId == null || drop.ItemId === undefined) return false;
    if (Number(drop.ItemId) === 249) return false;
    return true;
}

function shouldShowTakePopup(drop) {
    return Math.max(1, global.pInt(drop && drop.Count ? drop.Count : 1)) > 1;
}

function getObjectPlayerDistance(object) {
    const playerPos = global.localplayer.position;
    const coords = object.getCoords(true);
    return mp.game.gameplay.getDistanceBetweenCoords(
        playerPos.x,
        playerPos.y,
        playerPos.z,
        coords.x,
        coords.y,
        coords.z,
        true
    );
}

function resolveDropItemName(itemId, data) {
    const id = Number(itemId);
    const meta = inventoryItemsMeta[String(id)];
    let name = meta && meta.name ? meta.name : 'Предмет';
    const dataStr = data != null ? String(data) : '';
    const functionType = meta && meta.functionType != null ? Number(meta.functionType) : 0;

    if (functionType === 1 && id !== -5 && id !== -9 && id !== -1 && dataStr.split('_').length >= 2) {
        name += dataStr.split('_')[2].toLowerCase() === 'true' ? ' (М)' : ' (Ж)';
    } else if (id === -9 && dataStr) {
        name += ` (x${dataStr})`;
    } else if (id === 19 && dataStr.split('_').length > 0) {
        name += ` (${dataStr.split('_')[0]})`;
    }
    // functionType 2 = weapon: no serial on floor label

    return name;
}

function isValidPickupTarget(object) {
    if (!isTakeableDropObject(object)) return false;
    return getObjectPlayerDistance(object) <= GROUND_PICKUP_MAX_DIST;
}

function resolveTargetDropObject() {
    try {
        if (
            global.entity &&
            global.entity.type === 'object' &&
            isValidPickupTarget(global.entity)
        ) {
            nearestDropHint = global.entity;
            return global.entity;
        }
    } catch (e) {}
    return global.getNearestDropObject();
}

function buildGroundDropLabel(drop) {
    if (!drop) return null;
    const itemId = Number(drop.ItemId);
    const meta = inventoryItemsMeta[String(itemId)];
    const ft = meta ? Number(meta.functionType) || 0 : 0;
    const name = resolveDropItemName(itemId, drop.Data);
    const count = Math.max(1, global.pInt(drop.Count ? drop.Count : 1));

    // Weapons / magazines: name + wear + count (no serial)
    if (ft === 2 || ft === 3) {
        const wearPercent = parseWeaponSlotFields(drop.Data, itemId).wearPercent;
        return `${name}${wearPercent == null ? '' : ` (${wearPercent}%)`} ( ${count} )`;
    }

    // Ammo and stacks
    if (ft === 4 || count > 1) {
        return `${name} ( ${count} )`;
    }

    return name;
}

function collectNearbyDropObjects() {
    const list = [];

    mp.objects.forEachInStreamRangeItems((object) => {
        if (!isTakeableDropObject(object)) return;
        const playerDist = getObjectPlayerDistance(object);
        if (playerDist > GROUND_PICKUP_MAX_DIST) return;
        list.push({ object, playerDist });
    });

    return list;
}

global.getNearestDropObject = () => {
    try {
        if (isDropTakeBlocked()) {
            nearestDropHint = null;
            return null;
        }

        const playerPos = global.localplayer.position;
        const activeResolution = mp.game.graphics.getScreenActiveResolution(1, 1);
        const screen2dToWorld3d = mp.game.graphics.screen2dToWorld3d([
            activeResolution.x / 2,
            activeResolution.y / 2,
            2 | 4 | 8,
        ]);

        let lookPoint = null;
        if (screen2dToWorld3d) {
            lookPoint = new mp.Vector3(screen2dToWorld3d.x, screen2dToWorld3d.y, screen2dToWorld3d.z);
        }

        const nearby = collectNearbyDropObjects();

        let best = null;
        let bestScore = Number.MAX_VALUE;

        nearby.forEach(({ object, playerDist }) => {
            const coords = object.getCoords(true);
            let score = playerDist;

            if (lookPoint) {
                const lookDist = mp.game.gameplay.getDistanceBetweenCoords(
                    lookPoint.x,
                    lookPoint.y,
                    lookPoint.z,
                    coords.x,
                    coords.y,
                    coords.z,
                    true
                );
                if (lookDist <= GROUND_PICKUP_RAY_DIST) {
                    score -= 1.0;
                } else if (lookDist > GROUND_PICKUP_FOCUS_DIST) {
                    score += 0.35;
                }
            }

            const dx = coords.x - playerPos.x;
            const dy = coords.y - playerPos.y;
            const flatDist = Math.sqrt(dx * dx + dy * dy) || 0.001;
            const heading = (global.localplayer.getHeading() * Math.PI) / 180;
            const lookX = -Math.sin(heading);
            const lookY = Math.cos(heading);
            const dot = (dx / flatDist) * lookX + (dy / flatDist) * lookY;
            if (dot < 0.1) score += 0.75;
            else score -= dot * 0.25;

            if (score < bestScore) {
                bestScore = score;
                best = object;
            }
        });

        nearestDropHint = best;
        return best;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/groundPickup', 'getNearestDropObject', e.toString());
        nearestDropHint = null;
        return null;
    }
};

function closeGroundTakePopup() {
    if (!groundTakePopupOpen) return;
    groundTakePopupOpen = false;
    mp.gui.emmit('window.lifeHudInvPopups && window.lifeHudInvPopups.close && window.lifeHudInvPopups.close()');
    try {
        mp.gui.cursor.show(false, false);
    } catch (e) {}
    if (global.menuClose) global.menuClose();
}

function pickupDropObject(object, count) {
    if (!object || !isTakeableDropObject(object)) return false;
    const dropCount = Math.max(1, global.pInt(object.dropData && object.dropData.Count ? object.dropData.Count : 1));
    const takeCount = Math.max(1, global.pInt(count));
    const sendCount = takeCount >= dropCount ? 0 : takeCount;
    const remoteId = global.pInt(object.remoteId);
    if (remoteId < 0) return false;
    mp.events.callRemote('server.raisePartial', remoteId, sendCount);
    return true;
}

function openGroundTakePopup(object) {
    if (!object || !isTakeableDropObject(object)) return false;

    const drop = object.dropData;
    const remoteId = object.remoteId;
    const count = Math.max(1, global.pInt(drop.Count || 1));
    const payload = {
        remoteId,
        itemId: drop.ItemId,
        count,
        data: drop.Data != null ? String(drop.Data) : '',
    };

    groundTakePopupOpen = true;
    if (global.menuOpen) global.menuOpen(true);
    try {
        mp.gui.cursor.show(true, true);
    } catch (e) {}

    const payloadJson = JSON.stringify(payload).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`
        (function () {
            var payload = JSON.parse('${payloadJson}');
            var open = function () {
                if (!window.lifeHudInvPopups || typeof window.lifeHudInvPopups.openTake !== 'function') return;
                window.lifeHudInvPopups.openTake(payload, function (value) {
                    var takeCount = Math.max(1, parseInt(value, 10) || 1);
                    if (typeof window.lifeHudInvTrigger === "function") {
                        window.lifeHudInvTrigger("client.lifehud.inventory.takeGround", payload.remoteId, takeCount);
                    } else if (typeof window !== "undefined" && window.mp && typeof window.mp.trigger === "function") {
                        window.mp.trigger("client.lifehud.inventory.takeGround", payload.remoteId, takeCount);
                    } else if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                        mp.trigger("client.lifehud.inventory.takeGround", payload.remoteId, takeCount);
                    }
                });
            };
            if (window.lifeHudEnsureInvPopups) {
                window.lifeHudEnsureInvPopups().then(open);
                return;
            }
            if (window.lifeHudInvPopups && window.lifeHudInvPopups.openTake) {
                open();
                return;
            }
            var script = document.createElement('script');
            script.src = 'package://interface/lifehud/Inventory/inventoryPopups.js?v=lifehud112';
            script.onload = open;
            script.onerror = open;
            document.head.appendChild(script);
        })();
    `);
    return true;
}

global.tryOpenGroundTakePopup = () => {
    if (isDropTakeBlocked()) return false;
    if (global.menuCheck && global.menuCheck() && !groundTakePopupOpen) return false;

    const now = Date.now();
    if (now - groundTakePopupGuard < 350) return groundTakePopupOpen;
    groundTakePopupGuard = now;

    const object = resolveTargetDropObject();
    if (!object) return false;

    if (shouldShowTakePopup(object.dropData)) {
        return openGroundTakePopup(object);
    }

    pickupDropObject(object, 1);
    return true;
};

global.closeGroundTakePopup = closeGroundTakePopup;

gm.events.add('client.lifehud.inventory.takeGround', (remoteId, count) => {
    try {
        closeGroundTakePopup();
        const object = mp.objects.atRemoteId(global.pInt(remoteId));
        if (!object || !object.doesExist() || !isTakeableDropObject(object)) return;
        pickupDropObject(object, count);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/groundPickup', 'takeGround', e.toString());
    }
});

gm.events.add('client.lifehud.inventory.takePopupClosed', () => {
    closeGroundTakePopup();
});

gm.events.add(global.renderName['250ms'], () => {
    if (!global.loggedin || isDropTakeBlocked()) {
        nearestDropHint = null;
        return;
    }
    try {
        if (global.entity && global.entity.type === 'object' && isValidPickupTarget(global.entity)) {
            nearestDropHint = global.entity;
            return;
        }
    } catch (e) {}
    global.getNearestDropObject();
});

gm.events.add('render', () => {
    if (!global.loggedin || !global.showhud || isDropTakeBlocked()) return;

    const object = nearestDropHint;
    if (!object || !mp.objects.exists(object) || !isTakeableDropObject(object)) return;

    const coords = object.getCoords(true);
    const label = buildGroundDropLabel(object.dropData) || 'Предмет';
    mp.game.graphics.drawText(label, [coords.x, coords.y, coords.z + 0.28], dropHintStyle);
    mp.game.graphics.drawText('E', [coords.x, coords.y, coords.z + 0.18], dropKeyStyle);
});
