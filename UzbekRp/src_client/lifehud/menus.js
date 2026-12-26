let lifeHudActiveMenu = null;

function lifeHudPushMenuData(menu, data) {
    try {
        const payload = typeof data === 'string' ? data : JSON.stringify(data || {});
        mp.gui.emmit(
            `window.lifeHud_pushMenuData && window.lifeHud_pushMenuData(${JSON.stringify(menu)}, ${JSON.stringify(payload)})`
        );
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/menus', 'lifeHudPushMenuData', e.toString());
        return false;
    }
}

const BUSINESS_SHOP_MENUS = new Set([
    'shop_247',
    'shop_clothes',
    'shop_tatto',
    'shop_barbershop',
    'shop_weapon',
]);

function isBusinessShopUiOpen() {
    if (typeof global.isShopSessionActive === 'function' && global.isShopSessionActive()) return true;
    return !!(lifeHudActiveMenu && BUSINESS_SHOP_MENUS.has(lifeHudActiveMenu));
}

function lifeHudOpenMenu(menu, data) {
    try {
        const payload = typeof data === 'string' ? data : JSON.stringify(data || {});
        lifeHudActiveMenu = menu;
        if (menu && BUSINESS_SHOP_MENUS.has(menu) && typeof global.clearLifeHudEnterHint === 'function') {
            global.clearLifeHudEnterHint();
        }

        if (!global.lifeHudCefMenusReady) {
            if (typeof global.lifeHudForceBoot === 'function') {
                global.lifeHudForceBoot(0);
            }
        }

        mp.gui.emmit(
            `window.lifeHud_openEmbeddedMenu && window.lifeHud_openEmbeddedMenu(${JSON.stringify(menu)}, ${JSON.stringify(payload)})`
        );
        global.menuOpen(menu !== 'playerTrade');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/menus', 'lifeHudOpenMenu', e.toString());
    }
}

function lifeHudCloseMenu(menu) {
    try {
        mp.gui.emmit(`window.lifeHud_menuClose(${JSON.stringify(menu || '')})`);
        if (!menu || lifeHudActiveMenu === menu) {
            lifeHudActiveMenu = null;
        }
    } catch (e) {}
}

function closeLifeHudActiveMenu() {
    if (!lifeHudActiveMenu) return false;
    const menu = lifeHudActiveMenu;
    if ((menu === 'faction' || menu === 'organization') && typeof global.lifeHudAbortFractionMenuLoad === 'function') {
        global.lifeHudAbortFractionMenuLoad();
    } else if (menu === 'faction' || menu === 'organization') {
        if (typeof global.stopFractionMenuRadarKeepAlive === 'function') {
            global.stopFractionMenuRadarKeepAlive();
        }
    }
    if (menu === 'bank' && typeof global.closeBankMenu === 'function') {
        global.closeBankMenu();
        return true;
    }
    if (menu === 'mazeBankArena') {
        handleMenuManagerTaskClose(menu);
        return true;
    }
    if (menu === 'taxiListMenu' || menu === 'taxiAcceptMenu' || menu === 'taxiEndWork') {
        handleMenuManagerTaskClose(menu);
        return true;
    }
    if (menu === 'realEstateAgencyMenu') {
        // realEstateAgencyMenu Vue app intercepts ESC keydown to navigate sub-menus.
        // Returning true here prevents global c_globalEscape from hiding the cursor.
        return true;
    }
    lifeHudCloseMenu(menu);
    global.menuClose();
    return true;
}

function isLifeHudEmbeddedMenuOpen() {
    return lifeHudActiveMenu === 'faction' || lifeHudActiveMenu === 'organization';
}

global.lifeHudOpenMenu = lifeHudOpenMenu;
global.lifeHudPushMenuData = lifeHudPushMenuData;
global.lifeHudCloseMenu = lifeHudCloseMenu;
global.lifeHudSetActiveMenu = (menu) => {
    lifeHudActiveMenu = menu || null;
};
global.closeLifeHudActiveMenu = closeLifeHudActiveMenu;
global.isLifeHudEmbeddedMenuOpen = isLifeHudEmbeddedMenuOpen;
global.lifeHudActiveMenu = () => lifeHudActiveMenu;
global.isBusinessShopUiOpen = isBusinessShopUiOpen;

function handleMenuManagerTaskClose(menuName) {
    try {
        if (global.useLifeHudInventory && menuName === 'playerInventory') {
            if (typeof global.closeLifeHudInventory === 'function') {
                global.closeLifeHudInventory();
                return;
            }
        }
        if (menuName === 'shop_247' && global.fishingShopOpen) {
            global.fishingShopOpen = false;
            lifeHudCloseMenu('shop_247');
            global.menuClose();
            return;
        }
        if (menuName === 'shop_247' && typeof global.closeSM === 'function') {
            global.closeSM();
            return;
        }
        if (menuName === 'bank' && typeof global.closeBankMenu === 'function') {
            global.closeBankMenu();
            return;
        }
        if (menuName === 'pedTalk' && typeof global.closePedTalkMenu === 'function') {
            global.closePedTalkMenu();
            return;
        }
        if (menuName === 'shop_barbershop' && typeof global.closeBarbershopMenu === 'function') {
            global.closeBarbershopMenu();
            return;
        }
        if (menuName === 'shop_clothes' && typeof global.closeClothesShopMenu === 'function') {
            global.closeClothesShopMenu();
            return;
        }
        if (menuName === 'shop_tatto' && typeof global.closeTattooShopMenu === 'function') {
            global.closeTattooShopMenu();
            return;
        }
        if (menuName === 'animMenu' && typeof global.closeAnimMenu === 'function') {
            global.closeAnimMenu();
            return;
        }
        if (menuName === 'atm' && typeof global.closeAtmMenu === 'function') {
            global.closeAtmMenu();
            return;
        }
        if (menuName === 'shop_weapon' && typeof global.closeWeaponShopMenu === 'function') {
            global.closeWeaponShopMenu();
            return;
        }
        if (menuName === 'faction_gang_workshop' && typeof global.closeFractionCraftMenu === 'function') {
            global.closeFractionCraftMenu();
            return;
        }
        if (menuName === 'mazeBankArena') {
            try { mp.events.callRemote('server.mazeBankArena.uiClosed'); } catch (e) {}
            lifeHudCloseMenu(menuName);
            global.menuClose();
            return;
        }
        if (menuName === 'taxiListMenu' || menuName === 'taxiAcceptMenu' || menuName === 'taxiEndWork') {
            lifeHudCloseMenu(menuName);
            global.menuClose();
            return;
        }
        if ((menuName === 'faction' || menuName === 'organization')
            && typeof global.lifeHudAbortFractionMenuLoad === 'function') {
            global.lifeHudAbortFractionMenuLoad();
        }
        if (menuName === 'faction_clothes') {
            mp.events.call('client.lifehud.factionClothes.close');
            return;
        }
        if (menuName === 'faction_gov_locker') {
            if (typeof global.closeFactionGovLockerMenu === 'function') {
                global.closeFactionGovLockerMenu();
                return;
            }
        }
        if (menuName === 'biz_info') {
            if (typeof global.closeBizInfoMenu === 'function') {
                global.closeBizInfoMenu();
                return;
            }
        }
        if (menuName === 'faction_mafia_war') {
            if (typeof global.closeMafiaBizWarMenu === 'function') {
                global.closeMafiaBizWarMenu();
                return;
            }
        }
        if (menuName === 'business') {
            if (typeof global.closeBizManageMenu === 'function') {
                global.closeBizManageMenu();
                return;
            }
        }
        if (menuName === 'playerDocumentMenu') {
            if (typeof global.closeLifeHudDocumentsMenu === 'function') {
                global.closeLifeHudDocumentsMenu();
                return;
            }
        }
        if (menuName === 'driverSchool_text' || menuName === 'driverSchool_test' || menuName === 'driverSchool_theoryConfirm' || menuName === 'driverSchool_practiceConfirm') {
            if (typeof global.closeDriverSchoolMenu === 'function') {
                global.closeDriverSchoolMenu();
                return;
            }
        }
        if (menuName === 'newbie_clothes') {
            if (typeof global.closeNewbieClothesMenu === 'function') {
                global.closeNewbieClothesMenu();
                return;
            }
        }
        if (menuName === 'apartmentsHouseMenu' && typeof global.closeApartmentsHouseMenu === 'function') {
            global.closeApartmentsHouseMenu();
            return;
        }
        if (menuName === 'apartmentsMenu' && typeof global.closeApartmentsMenu === 'function') {
            global.closeApartmentsMenu();
            return;
        }
        if (menuName === 'apartmentsElevator' && typeof global.closeApartmentsElevatorMenu === 'function') {
            global.closeApartmentsElevatorMenu();
            return;
        }
        if (menuName === 'apartmentsBuyMenu' && typeof global.closeApartmentsBuyMenu === 'function') {
            global.closeApartmentsBuyMenu();
            return;
        }
        if (menuName === 'apartmentsDoorMenu' && typeof global.closeApartmentsDoorMenu === 'function') {
            global.closeApartmentsDoorMenu();
            return;
        }
        if (menuName === 'houseMenu' && typeof global.closeHouseMenu === 'function') {
            global.closeHouseMenu();
            return;
        }
        if (menuName === 'realEstateAgencyMenu' && typeof global.closeRealEstateAgencyMenu === 'function') {
            global.closeRealEstateAgencyMenu();
            return;
        }
        if (menuName === 'playerTrade' && typeof global.closePlayerTradeMenu === 'function') {
            global.closePlayerTradeMenu(false);
            return;
        }
        if (menuName === 'furniture_shop' && typeof global.closeFurnitureShopMenu === 'function') {
            global.closeFurnitureShopMenu();
            return;
        }
        if (menuName === 'furniture_placement') {
            if (typeof global.closeFurniturePlacementMenu === 'function') {
                global.closeFurniturePlacementMenu();
            } else {
                if (typeof global.lifeHudCloseMenu === 'function') global.lifeHudCloseMenu('furniture_placement');
                global.menuClose();
            }
            return;
        }
        lifeHudCloseMenu(menuName);
        global.menuClose();
    } catch (e) {}
}

gm.events.add('client_menuManager_taskClose', handleMenuManagerTaskClose);

gm.events.add('client.lifehud.menu.open', (menu, json) => {
    lifeHudOpenMenu(menu, json);
});

gm.events.add('client.lifehud.menu.close', (menu) => {
    lifeHudCloseMenu(menu);
    global.menuClose();
});

gm.events.add('client.lifehud.fraction.open', (json) => {
    lifeHudOpenMenu('faction', json);
});

gm.events.add('client.lifehud.organization.open', (json) => {
    lifeHudOpenMenu('organization', json);
});

gm.events.add('client.lifehud.shop.open', (json) => {
    lifeHudOpenMenu('shop_247', json);
});

gm.events.add('client.lifehud.inventory.open', (json) => {
    lifeHudOpenMenu('playerInventory', json);
});
