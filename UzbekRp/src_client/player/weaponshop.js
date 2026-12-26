// WEAPON SHOP //
let weaponShopOpened = false;

gm.events.add('wshop', async (act, value, sub) => {
    try
    {
        if(new Date().getTime() - global.lastCheck < 50) return;
        global.lastCheck = new Date().getTime();
        
        switch (act) {
            case "cat":
                if (value == 3 || value == 4) return;
                wshop.tab = value;
                weaponShopOpened = true;
                if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);
                mp.gui.emmit(`window.router.setView("BusinessWeaponShop")`);
                await global.wait(50);
                mp.gui.emmit(`window.weaponshop.setData(${value},'${JSON.stringify(wshop.data[value])}')`);
                break;
            case "buy":
                mp.events.callRemote('wshop', wshop.tab, value);
                break;
            case "rangebuy":
                mp.events.callRemote('wshopammo', value, sub);
                break;
        }
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weaponshop", "wshop", e.toString());
    }
});

function registerWeaponShopEvent(name, handler) {
    gm.events.add(name, handler);
    mp.events.add(name, handler);
}

registerWeaponShopEvent('client.weaponshop.buy', (category, activeItemID) => {  
    try
    {
        if(new Date().getTime() - global.lastCheck < 50) return;
        global.lastCheck = new Date().getTime();  
        mp.events.callRemote('server.weaponshop.buy', category, activeItemID);
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weaponshop", "client.weaponshop.buy", e.toString());
    }
});

registerWeaponShopEvent('client.weaponshop.buyAmmo', (category, value) => {
    try
    {
        if(new Date().getTime() - global.lastCheck < 50) return;
        global.lastCheck = new Date().getTime();    
        mp.events.callRemote('server.weaponshop.buyAmmo', category, value);
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/weaponshop", "client.weaponshop.buyAmmo", e.toString());
    }
});

global.weaponComponentPrice = 0;
gm.events.add('client.gunshop.open', async (weaponJson, ammoJson, price) => {
    await global.awaitMenuCheck();

    global.weaponComponentPrice = price;
    weaponShopOpened = true;
    if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu('shop_weapon', { weapons: weaponJson, ammo: ammoJson });
        return;
    }

    global.menuOpen();
    mp.gui.emmit(`window.router.setView("BusinessWeaponShop")`);
    await global.wait(50);
    mp.gui.emmit(`window.weaponshop('${weaponJson}','${ammoJson}')`);
});

// Server-owned civilian catalog. Prices already include the current business
// markup; the client never recalculates or sends a price back to the server.
gm.events.add('client:gunshop:openUI', async (catalogJson) => {
    try {
        await global.awaitMenuCheck();
        const catalog = typeof catalogJson === 'string' ? JSON.parse(catalogJson) : catalogJson;
        if (!Array.isArray(catalog)) return;

        const imageBase = 'package://interface/lifehud/Menu/UI/ShopWeaponImage/';
        const invBase = 'package://interface/lifehud/Inventory/UI/Items/';
        const images = {
            w_pistol_mk2: imageBase + 'pistol-mk2-txt.png',
            w_combat_pistol: imageBase + 'pistol-com-txt.png',
            w_heavy_pistol: imageBase + 'pistol-hev-txt.png',
            w_sns_pistol: imageBase + 'pistol-com-txt.png',
            w_pump_shotgun: imageBase + 'shotgun-bullp-txt.png',
            ammo_9x19: invBase + 'ammo.png',
            ammo_12cal: invBase + 'ammo.png',
            w_flashlight: invBase + 'torch.svg',
            w_knife: invBase + 'prisonKnife.png',
            w_knuckle: invBase + 'prisonKnife.png',
            w_nightstick: invBase + 'prisonKnife.png',
            w_armor: invBase + 'clothes-armor.png',
            parachute: invBase + 'parachute_shop.png',
        };
        const products = catalog.map((item) => {
            let categoryId = null;
            if (item.category === 'Патроны' || item.id.indexOf('ammo_') === 0) categoryId = 'categoryAmmo';
            else if (item.id === 'w_pump_shotgun') categoryId = 'categoryShotgun';
            else if (item.category === 'Прочее' || item.id === 'w_knife' || item.id === 'w_flashlight') categoryId = 'categoryOther';
            else if (item.requiresLicense) categoryId = 'categoryPistol';
            if (!categoryId) return null;
            const image = images[item.id] || invBase + 'ammo.png';
            return {
                categoryId,
                kind: 'catalog',
                catalogId: item.id,
                shopId: item.shopId,
                itemId: item.id,
                name: item.name || item.id,
                image,
                price: Number(item.price) || 0,
                weight: item.weight,
                ammo: item.packSize > 1 ? item.packSize : null,
                desc: item.isLocked ? 'Для покупки требуется лицензия на оружие' : '',
                isLocked: !!item.isLocked,
                buyCount: 1,
            };
        }).filter(Boolean);

        weaponShopOpened = true;
        if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(true);
        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('shop_weapon', { products });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/weaponshop', 'client:gunshop:openUI', e.toString());
    }
});

registerWeaponShopEvent('client.gunshop.buyCatalog', (shopId, itemId, count) => {
    try {
        mp.events.callRemote('server:gunshop:buyItem', Number(shopId), String(itemId), Number(count) || 1);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/weaponshop', 'client.gunshop.buyCatalog', e.toString());
    }
});

function closeWeaponShopMenu() {
    if (!weaponShopOpened) return;
    weaponShopOpened = false;
    if (typeof global.setBusinessShopNotify === 'function') global.setBusinessShopNotify(false);
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('shop_weapon');
    } else {
        mp.gui.emmit(`window.router.setHud()`);
    }
    global.menuClose();
}

global.closeWeaponShopMenu = closeWeaponShopMenu;

gm.events.add('client.weaponshop.close', () => {
    global.binderFunctions.c_weaponshop();
});

global.binderFunctions.c_weaponshop = () => {
    closeWeaponShopMenu();
};
