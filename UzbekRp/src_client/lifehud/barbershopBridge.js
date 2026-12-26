let barbershopOpen = false;
let barberHudSavedVisible = null;
let barberHudKeepAlive = null;

function captureBarbershopHudVisibleState() {
    if (barberHudSavedVisible !== null) return;

    if (typeof global.barberShopHudWasVisible === 'boolean') {
        barberHudSavedVisible = global.barberShopHudWasVisible;
        return;
    }

    barberHudSavedVisible = global.showhud !== false;
}

function pushBarbershopHudHidden() {
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudForceHide=true;' +
        'window.__lifeHudForceShowNative=false;' +
        'document.body.classList.add("barbershop-open");' +
        'if(typeof window.hideNotifyHelpBlock==="function"){window.hideNotifyHelpBlock();}' +
        'else if(typeof window.__lifeHudEnterHint==="function"){window.__lifeHudEnterHint(-1);}' +
        'window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}' +
        'if(typeof UI_showUI==="function"){UI_showUI(false);}'
    );
}

function hideBarbershopHud() {
    captureBarbershopHudVisibleState();
    pushBarbershopHudHidden();

    if (barberHudKeepAlive) {
        clearInterval(barberHudKeepAlive);
    }

    barberHudKeepAlive = setInterval(() => {
        if (!barbershopOpen) return;
        pushBarbershopHudHidden();
    }, 250);
}

function restoreBarbershopHud() {
    if (barberHudKeepAlive) {
        clearInterval(barberHudKeepAlive);
        barberHudKeepAlive = null;
    }

    const showHud = barberHudSavedVisible !== null ? barberHudSavedVisible : true;
    barberHudSavedVisible = null;
    global.barberShopHudWasVisible = undefined;

    if (!showHud) {
        mp.events.call('showHUD', false);
        mp.gui.emmit(
            'window.__lifeHudForceHide=false;' +
            'window.hudStore.isHudVisible(false);' +
            'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}'
        );
        return;
    }

    if (typeof global.lifeHudRestoreGameHud === 'function') {
        global.lifeHudRestoreGameHud();
    }
}

function closeBarbershopMenu() {
    if (!barbershopOpen) return;
    barbershopOpen = false;
    if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('shop_barbershop');
    }
    mp.events.call('client.shop.close');
}

global.closeBarbershopMenu = closeBarbershopMenu;
global.hideBarbershopHud = hideBarbershopHud;
global.restoreBarbershopHud = restoreBarbershopHud;
global.markBarbershopOpen = () => {
    barbershopOpen = true;
    hideBarbershopHud();
};
global.resetBarbershopOpenState = () => {
    barbershopOpen = false;
};

function bindBarberTrigger(name, handler) {
    mp.events.add(name, handler);
    gm.events.add(name, handler);
}

let barberChestClothes = [];

bindBarberTrigger('__client_barbershop_setCamera', (tab) => {
    try {
        const t = Number(tab);
        const lp = global.localplayer;
        if (t === 2) {
            // Chest: pull camera back + strip torso so overlay is visible
            if (typeof global.clearBarbershopCameraFollow === 'function')
                global.clearBarbershopCameraFollow();
            if (!barberChestClothes.length && global.clothesEmpty) {
                const gender = global.GetGender(lp) === true ? 1 : 0;
                const empty = global.clothesEmpty[gender] || {};
                [3, 8, 11].forEach((comp) => {
                    barberChestClothes.push({
                        comp,
                        d: lp.getDrawableVariation(comp),
                        t: lp.getTextureVariation(comp),
                        p: lp.getPaletteVariation(comp),
                    });
                    lp.setComponentVariation(comp, empty[comp] || 0, 0, 0);
                });
            }
            if (typeof global.setShopCameraToPlayer === 'function')
                global.setShopCameraToPlayer(2.5, 11816, new mp.Vector3(-0.13, 0.13, 0.1), 0.1, lp, 42);
            if (typeof global.lockBarbershopStaticCamera === 'function')
                global.lockBarbershopStaticCamera();
            return;
        }
        if (barberChestClothes.length) {
            barberChestClothes.forEach((c) => lp.setComponentVariation(c.comp, c.d, c.t, c.p));
            barberChestClothes = [];
        }
        if (typeof global.setBarbershopCameraFollow === 'function')
            global.setBarbershopCameraFollow(lp);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/barbershopBridge', 'setCamera', e.toString());
    }
});

bindBarberTrigger('__client_barbershop_setHair', (hairId, style, color1, color2) => {
    const drawable = Number(hairId);
    const texture = Number(style) || 0;
    const lp = global.localplayer;
    if (lp && lp.handle) lp.setComponentVariation(2, drawable, texture, 0);
    mp.events.call('client.clothes.setComponentVariation', 2, drawable, texture);
    mp.events.call('client.clothes.setHairColor', Number(color1) || 0, Number(color2) || 0);
});

bindBarberTrigger('__client_barbershop_setHeadOverlayWithColor', (slot, index, opacity, colorIndex, colorId) => {
    mp.events.call('client.clothes.setHeadOverlay', Number(slot), Number(index), Number(opacity) / 100);
    mp.events.call('client.clothes.setHeadOverlayColor', Number(slot), 1, Number(colorId) || 0);
});

bindBarberTrigger('__client_barbershop_setHeadOverlay', (slot, index, opacity, color) => {
    mp.events.call('client.clothes.setHeadOverlay', Number(slot), Number(index), Number(opacity) / 100);
    if (color != null) {
        const colorType = [5, 8].includes(Number(slot)) ? 2 : 1;
        mp.events.call('client.clothes.setHeadOverlayColor', Number(slot), colorType, Number(color) || 0);
    }
});

bindBarberTrigger('__client_barbershop_setEyeColor', (colorId) => {
    mp.events.call('client.clothes.setEyeColor', Number(colorId) || 0);
});

bindBarberTrigger('__client_barbershop_setCustomBeard', () => {});
bindBarberTrigger('__client_barbershop_saveCustomBeard', () => {});
bindBarberTrigger('__client_barbershop_setHairTatto', () => {});
bindBarberTrigger('__client_barbershop_addHairTatto', () => {});
bindBarberTrigger('__client_barbershop_clearHairTatto', () => {});

bindBarberTrigger('__shopClotehs_rotatePlayer', (delta) => {
    mp.events.call('client.shop.rotatePed', Number(delta) || 0);
});

const BARBER_KIND_MAP = {
    hair: 'Hair',
    beard: 'Beard',
    chest: 'Body',
    eye: 'Eyes',
    lips: 'Lips',
    eyeb: 'Eyebrows',
    makeup: 'Makeup',
    blush: 'Palette',
};

function handleBarberBuy(...args) {
    let buyArgs = args;
    if (args.length === 1) {
        if (Array.isArray(args[0])) {
            buyArgs = args[0];
        } else if (typeof args[0] === 'string') {
            try {
                const parsed = JSON.parse(args[0]);
                buyArgs = Array.isArray(parsed) ? parsed : args;
            } catch (e) {
                buyArgs = args;
            }
        }
    }
    const kind = String(buyArgs[0] || '');
    const dictionary = BARBER_KIND_MAP[kind];
    if (!dictionary) return;
    const payType = Number(buyArgs[1]) || 0;
    const id = Number(buyArgs[2]) || 0;
    const color = Number(buyArgs[3]) || 0;
    const colorHighlight = Number(buyArgs[4]) || 0;
    const opacityRaw = Number(buyArgs[5]);
    const opacity = Number.isFinite(opacityRaw) ? opacityRaw : 100;
    gm.events.call('client.barber.buy', dictionary, id, color, colorHighlight, opacity, payType);
}

gm.events.add('client.lifehud.barber.buy', handleBarberBuy);

gm.events.add('client.barber.apply', () => {
    mp.events.call('client.shop.syncBarberPed');
});

gm.events.add('client.lifehud.barbershop.open', (gender, menuList, priceList) => {
    try {
        barbershopOpen = true;
        hideBarbershopHud();
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('shop_barbershop', {
                gender: gender,
                menuList: menuList,
                priceList: priceList,
            });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/barbershopBridge', 'open', e.toString());
    }
});

gm.events.add('client.lifehud.barbershop.close', () => {
    closeBarbershopMenu();
});
