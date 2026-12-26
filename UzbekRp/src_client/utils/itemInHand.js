const localPlayer = mp.players.local;
const controls = mp.game.controls;
const handItemOnSet = new Map();
const handItemOnRemove = new Map();

global.itemInHand_FLAG = { NONE: 0, PLAYER: 1, VEHICLE: 2 };
global.itemInHand = null;

let isEventActive = false;

const removeItemHand = () => {
    if (!global.itemInHand) return;
    const cb = handItemOnRemove.get(global.itemInHand.itemId);
    if (cb) cb();
};

const setHasItemInHandHud = (on) => {
    try {
        if (global.mainBrowser && typeof global.mainBrowser.execute === 'function') {
            global.mainBrowser.execute(`try{if(typeof mainHud!=='undefined'&&mainHud)mainHud.isHasItemInHand=${on ? 'true' : 'false'};}catch(e){}`);
        }
        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(h)h.isHasItemInHand=${on ? 'true' : 'false'};}catch(e){}})();`);
    } catch (e) {}
};

mp.events.add('client_itemInHand_set', (itemId, useFlag, canFall) => {
    try {
        if (mp.game.invoke('0x0A6DB4965674D243', localPlayer.handle) !== -1569615261) {
            mp.game.invoke('0xADF692B254977C0C', localPlayer.handle, -1569615261, true);
        }
        removeItemHand();
        global.itemInHand = {
            itemId,
            useFlag: useFlag || 0,
            canFall: !!canFall,
        };
        const onSet = handItemOnSet.get(itemId);
        if (onSet) onSet();
        setHasItemInHandHud(true);
        if (!isEventActive) {
            mp.events.add('render', renderEvent);
            isEventActive = true;
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'utils/itemInHand', 'set', e.toString());
    }
});

mp.events.add('client_itemInHand_remove', () => {
    try {
        removeItemHand();
        global.itemInHand = null;
        setHasItemInHandHud(false);
        if (isEventActive) {
            mp.events.remove('render', renderEvent);
            isEventActive = false;
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'utils/itemInHand', 'remove', e.toString());
    }
});

const taskFallItemHand = () => {
    mp.events.callRemote('server_playerHandItem_fall');
    mp.events.call('client_itemInHand_remove');
};

const renderEvent = () => {
    if (!global.itemInHand || !global.itemInHand.canFall) return;
    // Allow sprint (21). Block jump/enter/attack so carry stays stable.
    controls.disableControlAction(0, 22, true);
    controls.disableControlAction(0, 23, true);
    controls.disableControlAction(0, 24, true);
    controls.disableControlAction(0, 25, true);
    if (
        localPlayer.vehicle != null ||
        global.isPlayerDeath ||
        global.isDeath ||
        localPlayer.isRagdoll() ||
        localPlayer.isFalling() ||
        localPlayer.isSwimming() ||
        mp.game.invoke('0x0A6DB4965674D243', localPlayer.handle) !== -1569615261
    ) {
        taskFallItemHand();
    }
};

mp.keys.bind(40, true, () => {
    if (mp.gui.cursor.visible || global.isChatOpen || global.chatActive || global.disableKeys) return;
    if (!global.itemInHand) return;
    mp.events.callRemote('server_playerHandItem_put');
    mp.events.call('client_itemInHand_remove');
});

global.handItemEventOnSet = (id, cb) => { handItemOnSet.set(id, cb); };
global.handItemEventOnRemove = (id, cb) => { handItemOnRemove.set(id, cb); };
global.handItemIsInHand = (id) => !!(global.itemInHand && global.itemInHand.itemId === id);
