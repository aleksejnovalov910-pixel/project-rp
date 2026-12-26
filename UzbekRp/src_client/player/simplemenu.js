let stType = 0;

gm.events.add('client.sm.open', async (title, titleIcon, json) => {
    try
    {
        if (global.menuCheck()) return;
        mp.gui.emmit(`window.router.setView("BusinessMenu")`);
        global.menuOpen()
        stType = 0;
        await global.wait(50); 
        mp.gui.emmit(`window.smOpen('${title}', '${titleIcon}', 'blue', '${json}', 1);`);
        gm.discord(translateText("Закупается"));
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/simplemenu", "client.sm.open", e.toString());
    }
});

gm.events.add('client.sm.openBlack', async (json) => {
    try
    {
        if (global.menuCheck()) return;
        mp.gui.emmit(`window.router.setView("BusinessMenu")`);
        global.menuOpen()
        stType = 1;
        await global.wait(50); 
        mp.gui.emmit(`window.smOpen('${translateText("Черный рынок")}', 'sm-icon-logo-gang', 'green', '${json}');`);
        gm.discord('Изучает черный рынок');
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/simplemenu", "client.sm.openBlack", e.toString());
    }
});

let shopHudWasVisible = true;
let shop247Open = false;
let shop247Closing = false;

function restoreShop247Hud() {
    mp.events.call('showHUD', true);
    mp.gui.emmit('window.syncLifeHudVisibility && window.syncLifeHudVisibility(true)');
    mp.gui.emmit('window.resyncLifeHudState && window.resyncLifeHudState()');
}

gm.events.add('client.sm.openShop', async (json) => {
    try
    {
        if (global.menuCheck()) return;
        stType = 2;
        shop247Open = true;
        shopHudWasVisible = global.showhud !== false;
        mp.events.call('showHUD', false);
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);

        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('shop_247', json);
            gm.discord('Закупается в 24/7');
            return;
        }

        if (global.cefOpenView) global.cefOpenView('BusinessShopProduct');
        else {
            global.menuOpen();
            mp.gui.emmit(`window.router.setView("BusinessShopProduct")`);
        }
        await global.wait(50);
        mp.gui.emmit(`window.smOpen(${JSON.stringify(translateText("Магазин"))}, 'sm-icon-logo-shop', 'green', ${JSON.stringify(json)});`);
        gm.discord('Закупается в 24/7');
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/simplemenu", "client.sm.openShop", e.toString());
    }
});

gm.events.add('client.sm.openSaluteShop', async (json) => {
    try
    {
        if (global.menuCheck()) return;
        mp.gui.emmit(`window.router.setView("BusinessMenu")`);
        global.menuOpen()
        stType = 3;
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);
        await global.wait(50);
        mp.gui.emmit(`window.smOpen('${translateText("Магазин фейерверков")}', 'inv-item-Firework4', 'green', '${json}');`);
        gm.discord('Покупает салюты');
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/simplemenu", "client.sm.openSaluteShop", e.toString());
    }
});

gm.events.add('client.sm.openHuntingShop', async (json) => {
    try
    {
        if (global.menuCheck()) return;
        mp.gui.emmit(`window.router.setView("BusinessMenu")`);
        global.menuOpen()
        stType = 4;
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);
        await global.wait(50);
        mp.gui.emmit(`window.smOpen('${translateText("Охотничий магазин")}', 'inv-item-pickaxe1', 'green', '${json}');`);
        gm.discord(translateText("В магазине охотника"));
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/simplemenu", "client.sm.openHuntingShop", e.toString());
    }
});

gm.events.add('client.sm.click', (id) => {
    try
    {
        switch (stType) {
            case 0: //Фракционный обработчик
                mp.events.callRemote('server.sm.fraction', id);
                break;
            case 1: //Черный рынок
                mp.events.callRemote('server.sm.black', id);
                break;
            case 2: //Магазин
                mp.events.callRemote('server.sm.shop', id);
                break;
            case 3: //Магазин
                mp.events.callRemote('server.sm.saluteShop', id);
                break;
            case 4: //Охотничий магазин
                mp.events.callRemote('server.sm.huntingShop', id);
                break;
        }
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/simplemenu", "client.sm.click", e.toString());
    }
});


gm.events.add('client.sm.exit', () => {
    global.closeSM();
});

global.closeSM = () => {
    if (shop247Closing) return;

    const isLifeHudShop = shop247Open || stType === 2;
    const isBusinessShop = isLifeHudShop || stType === 3 || stType === 4;

    if (isLifeHudShop && typeof global.lifeHudCloseMenu === 'function') {
        shop247Closing = true;
        try {
            shop247Open = false;
            global.lifeHudCloseMenu('shop_247');
            global.menuClose();
            restoreShop247Hud();
            stType = 0;
        } finally {
            shop247Closing = false;
            if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
        }
        return;
    }

    global.mp.gui.emmit(`window.router.setHud();`);
    global.menuClose();
    mp.events.call('showHUD', shopHudWasVisible);
    if (isBusinessShop && typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
    stType = 0;
}
