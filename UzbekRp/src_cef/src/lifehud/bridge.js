import { get } from 'svelte/store';

import {
    lifeHudNotifyList,
    lifeHudMenusReady,
    mMenuVisible,
    mMenuItems,
    mMenuPosition,
} from './store';

import { initLifeHudMenus, BASE, fetchText } from './loader';
import { ensureLifeHudTaxiMenus } from './taxiMenusBootstrap';
import { getEmbeddedMenusEl, waitForMenusHost } from './menuHost';

import { initLifeHudCore } from './hudInit';

import { initLifeHudHudBridge } from './hudBridge';
import { initLifeHudChatBridge } from './chatBridge';

import { initNeptuneLifeHudBridge } from './neptuneBridge';
import { mapLegacyNotifyType } from './notifyIcons';

import { installLifeHudVisibilityApi } from './hudVisibility';

import { executeClient } from 'api/rage';



const MAX_NOTIFIES = 5;
const NOTIFY_LIFETIME_MS = 5700;
const NOTIFY_DEDUPE_MS = 800;

let menusContainer = null;
let lastNotifyKey = '';
let lastNotifyAt = 0;

let hudContainer = null;

let menusInitPromise = null;

let coreInitPromise = null;

let bridgeReady = false;



function shouldSkipDuplicateNotify(type, text) {
    const key = `${type}:${String(text || '')}`;
    const now = Date.now();
    if (key === lastNotifyKey && now - lastNotifyAt < NOTIFY_DEDUPE_MS) {
        return true;
    }
    lastNotifyKey = key;
    lastNotifyAt = now;
    return false;
}

function pushNotify(type, text) {
    const message = String(text || '').trim();
    if (!message) return;
    if (shouldSkipDuplicateNotify(type, message)) return;

    const id = Date.now() + Math.random();

    lifeHudNotifyList.update((list) => {
        const next = [{ id, type, text: message }, ...list];
        return next.slice(0, MAX_NOTIFIES);
    });

    setTimeout(() => {
        lifeHudNotifyList.update((list) => list.filter((n) => n.id !== id));
    }, NOTIFY_LIFETIME_MS);
}



function showMenuWrapper(name) {

    const map = {

        playerInventory: 'inventoryWrapper',

        shop_247: 'shop247Wrapper',

        bank: 'bankWrapper',

        pedTalk: 'pedTalkWrapper',

        shop_barbershop: 'barbershopWrapper',
        shop_clothes: 'shopClothesWrapper',
        shop_tatto: 'shopTattoWrapper',

        animMenu: 'animMenuWrapper',

        atm: 'atmWrapperHost',

        shop_weapon: 'shopWeaponWrapper',

        faction_gang_workshop: 'factionGangWorkshopWrapper',

        orgContractsMenu: 'orgContractsMenuWrapper',

        mazeBankArena: 'mazeBankArenaWrapper',

        taxiListMenu: 'taxiListMenuWrapper',

        taxiAcceptMenu: 'taxiAcceptMenuWrapper',

        taxiEndWork: 'taxiEndWorkWrapper',

        faction_clothes: 'factionClothesWrapper',

        faction_gov_locker: 'factionGovLockerWrapper',

        biz_info: 'bizInfoWrapper',

        business: 'businessWrapper',

        driverSchool_text: 'driverSchoolTextWrapper',

        driverSchool_test: 'driverSchoolTestWrapper',

        driverSchool_theoryConfirm: 'driverSchoolTheoryConfirmWrapper',

        driverSchool_practiceConfirm: 'driverSchoolPracticeConfirmWrapper',

        newbie_clothes: 'newbieClothesWrapper',

        apartmentsHouseMenu: 'apartmentsHouseMenuWrapper',

        apartmentsMenu: 'apartmentsMenuWrapper',

        apartmentsElevator: 'apartmentsElevatorWrapper',

        apartmentsDoorMenu: 'apartmentsDoorMenuWrapper',

        houseMenu: 'houseMenuWrapper',

        realEstateAgencyMenu: 'realEstateAgencyMenuWrapper',

        playerTrade: 'playerTradeWrapper',

        furniture_shop: 'furnitureShopWrapper',

        furniture_placement: 'furniturePlacementWrapper',

        faction: 'embeddedMenus',

        organization: 'embeddedMenus',

        faction_news_edit: 'factionNewsEditWrapper',

        faction_news_boss: 'factionNewsBossWrapper',

        playerDocumentMenu: 'embeddedMenus',

    };

    const id = map[name];

    if (!id) return;

    const el = document.getElementById(id);

    if (!el) return;

    el.style.display = (id === 'shop247Wrapper' || id === 'atmWrapperHost' || id === 'shopWeaponWrapper' || id === 'shopClothesWrapper' || id === 'shopTattoWrapper' || id === 'factionGangWorkshopWrapper' || id === 'orgContractsMenuWrapper' || id === 'mazeBankArenaWrapper' || id === 'taxiListMenuWrapper' || id === 'taxiAcceptMenuWrapper' || id === 'taxiEndWorkWrapper' || id === 'factionClothesWrapper' || id === 'factionGovLockerWrapper' || id === 'bizInfoWrapper' || id === 'businessWrapper' || id === 'factionNewsEditWrapper' || id === 'factionNewsBossWrapper' || id === 'driverSchoolTextWrapper' || id === 'driverSchoolTestWrapper' || id === 'driverSchoolTheoryConfirmWrapper' || id === 'driverSchoolPracticeConfirmWrapper' || id === 'newbieClothesWrapper' || id === 'apartmentsHouseMenuWrapper' || id === 'apartmentsMenuWrapper' || id === 'apartmentsElevatorWrapper' || id === 'apartmentsDoorMenuWrapper' || id === 'furnitureShopWrapper' || id === 'furniturePlacementWrapper') ? 'flex' : 'block';

    el.style.pointerEvents = 'auto';

    el.style.visibility = 'visible';

    el.style.opacity = '1';

    document.body.classList.add('lifehud-embedded-menu-front');

    if (name === 'faction' || name === 'organization') {
        const embedded = document.getElementById('embeddedMenus');
        if (embedded) {
            embedded.style.display = 'block';
            embedded.style.pointerEvents = 'auto';
            embedded.style.visibility = 'visible';
            embedded.style.opacity = '1';
        }
    }

    if (name === 'faction') el.className = 'menu-faction';

    else if (name === 'organization') el.className = 'menu-organization';

    else if (name === 'playerDocumentMenu') el.className = 'menu-documents';

    else if (name === 'bank') {
        document.body.classList.add('bank-open');
        el.classList.add('bank-open');
    }
    else if (name === 'pedTalk') {
        document.body.classList.add('pedTalk-open');
        el.classList.add('pedTalk-open');
    }
    else if (name === 'shop_barbershop') document.body.classList.add('barbershop-open');
    else if (name === 'shop_clothes') document.body.classList.add('shop-clothes-open');
    else if (name === 'shop_tatto') document.body.classList.add('shop-tatto-open');
    else if (name === 'animMenu') document.body.classList.add('animMenu-open');
    else if (name === 'shop_weapon') document.body.classList.add('shop-weapon-open');
    else if (name === 'shop_247') document.body.classList.add('shop-247-open');
    else if (name === 'faction_gang_workshop') {
        document.body.classList.add('faction-gang-workshop-open');
        el.classList.add('faction-gang-workshop-open');
    }
    else if (name === 'faction_clothes') {
        document.body.classList.add('faction-clothes-open');
        el.classList.add('faction-clothes-open');
    }
    else if (name === 'faction_gov_locker') {
        document.body.classList.add('faction-gov-locker-open');
        el.classList.add('faction-gov-locker-open');
    }
    else if (name === 'biz_info') {
        document.body.classList.add('biz-info-open');
        el.classList.add('biz-info-open');
    }
    else if (name === 'business') {
        document.body.classList.add('business-open');
        el.classList.add('business-open');
    }
    else if (name === 'newbie_clothes') {
        document.body.classList.add('newbie-clothes-open');
        el.classList.add('newbie-clothes-open');
    }
    else if (name === 'atm') {
        document.body.classList.add('atm-open');
        document.body.classList.add('lifehud-atm-open');
        el.classList.add('atm-open');
        const atmHost = document.getElementById('lifehudAtmHost');
        if (atmHost) atmHost.classList.add('lifehud-atm-active');
    }
    else if (name === 'playerTrade') {
        el.classList.add('player-trade-open');
    }

}



function hideMenuWrapper(name) {

    const map = {

        playerInventory: 'inventoryWrapper',

        shop_247: 'shop247Wrapper',

        bank: 'bankWrapper',

        pedTalk: 'pedTalkWrapper',

        shop_barbershop: 'barbershopWrapper',
        shop_clothes: 'shopClothesWrapper',
        shop_tatto: 'shopTattoWrapper',

        animMenu: 'animMenuWrapper',

        atm: 'atmWrapperHost',

        shop_weapon: 'shopWeaponWrapper',

        faction_gang_workshop: 'factionGangWorkshopWrapper',

        orgContractsMenu: 'orgContractsMenuWrapper',

        mazeBankArena: 'mazeBankArenaWrapper',

        taxiListMenu: 'taxiListMenuWrapper',

        taxiAcceptMenu: 'taxiAcceptMenuWrapper',

        taxiEndWork: 'taxiEndWorkWrapper',

        faction_clothes: 'factionClothesWrapper',

        faction_gov_locker: 'factionGovLockerWrapper',

        biz_info: 'bizInfoWrapper',

        business: 'businessWrapper',

        driverSchool_text: 'driverSchoolTextWrapper',

        driverSchool_test: 'driverSchoolTestWrapper',

        driverSchool_theoryConfirm: 'driverSchoolTheoryConfirmWrapper',

        driverSchool_practiceConfirm: 'driverSchoolPracticeConfirmWrapper',

        newbie_clothes: 'newbieClothesWrapper',

        apartmentsHouseMenu: 'apartmentsHouseMenuWrapper',

        apartmentsMenu: 'apartmentsMenuWrapper',

        apartmentsElevator: 'apartmentsElevatorWrapper',

        apartmentsDoorMenu: 'apartmentsDoorMenuWrapper',

        houseMenu: 'houseMenuWrapper',

        realEstateAgencyMenu: 'realEstateAgencyMenuWrapper',

        playerTrade: 'playerTradeWrapper',

        furniture_shop: 'furnitureShopWrapper',

        furniture_placement: 'furniturePlacementWrapper',

        faction: 'embeddedMenus',

        organization: 'embeddedMenus',

        faction_news_edit: 'factionNewsEditWrapper',

        faction_news_boss: 'factionNewsBossWrapper',

        playerDocumentMenu: 'embeddedMenus',

    };

    const id = map[name];

    if (!id) return;

    const el = document.getElementById(id);

    if (!el) return;

    el.style.display = 'none';

    el.style.pointerEvents = 'none';

    if (id === 'embeddedMenus') {
        el.className = '';
        el.style.visibility = 'hidden';
        el.style.opacity = '0';
        document.body.classList.remove('lifehud-embedded-menu-front');
    }

    if (name === 'bank') {
        document.body.classList.remove('bank-open');
        el.classList.remove('bank-open');
    }
    if (name === 'pedTalk') {
        document.body.classList.remove('pedTalk-open');
        el.classList.remove('pedTalk-open');
    }
    if (name === 'shop_barbershop') document.body.classList.remove('barbershop-open');
    if (name === 'shop_clothes') document.body.classList.remove('shop-clothes-open');
    if (name === 'shop_tatto') document.body.classList.remove('shop-tatto-open');
    if (name === 'animMenu') document.body.classList.remove('animMenu-open');
    if (name === 'shop_weapon') document.body.classList.remove('shop-weapon-open');
    if (name === 'shop_247') document.body.classList.remove('shop-247-open');
    if (name === 'faction_gang_workshop') {
        document.body.classList.remove('faction-gang-workshop-open');
        el.classList.remove('faction-gang-workshop-open');
    }
    if (name === 'faction_clothes') {
        document.body.classList.remove('faction-clothes-open');
        el.classList.remove('faction-clothes-open');
    }
    if (name === 'faction_gov_locker') {
        document.body.classList.remove('faction-gov-locker-open');
        el.classList.remove('faction-gov-locker-open');
    }
    if (name === 'biz_info') {
        document.body.classList.remove('biz-info-open');
        el.classList.remove('biz-info-open');
    }
    if (name === 'business') {
        document.body.classList.remove('business-open');
        el.classList.remove('business-open');
    }
    if (name === 'newbie_clothes') {
        document.body.classList.remove('newbie-clothes-open');
        el.classList.remove('newbie-clothes-open');
    }
    if (name === 'atm') {
        document.body.classList.remove('atm-open');
        document.body.classList.remove('lifehud-atm-open');
        el.classList.remove('atm-open');
        const atmHost = document.getElementById('lifehudAtmHost');
        if (atmHost) atmHost.classList.remove('lifehud-atm-active');
    }
    if (name === 'playerTrade') {
        el.classList.remove('player-trade-open');
    }

    document.body.classList.remove('lifehud-embedded-menu-front');

}



function getMenuMap() {

    if (typeof menuManagerMap !== 'undefined') return menuManagerMap;

    if (typeof window.menuManagerMap !== 'undefined') return window.menuManagerMap;

    return null;

}



function ensureAtmMenuRegistered() {
    if (typeof window.initLifeHudAtmMenu === 'function') {
        return window.initLifeHudAtmMenu();
    }
    return !!(getMenuMap() && getMenuMap().get('atm'));
}

function getAtmMenuEntry() {
    const mapRef = getMenuMap();
    if (!mapRef) return null;

    let entry = mapRef.get('atm');
    if (entry && entry.vue) {
        const mountEl = document.querySelector('#atmWrapperHost #atm');
        if (mountEl && entry.vue.$el && mountEl !== entry.vue.$el && !mountEl.contains(entry.vue.$el)) {
            if (typeof window.initLifeHudAtmMenu === 'function') {
                window.initLifeHudAtmMenu();
            }
            entry = mapRef.get('atm');
        }
    }

    return entry;
}

async function openLifeHudAtm(type) {
    if (typeof window.syncLifeHudVisibility === 'function') {
        window.syncLifeHudVisibility(true);
    }

    if (typeof window.__lifeHudForceBoot === 'function') {
        await window.__lifeHudForceBoot();
    }

    await ensureMenusLoaded();

    if (typeof window.initLifeHudAtmMenu === 'function') {
        window.initLifeHudAtmMenu();
    }

    const bankType = typeof type === 'string' ? type : (type && type.type) || 'lombank';
    const ok = await openLifeHudMenuWithRetry('atm', bankType, 0);
    return ok;
}

function openLifeHudMenu(menu, data) {

    if (menu === 'atm') {
        ensureAtmMenuRegistered();
    }

    if (menu === 'faction' || menu === 'organization') {
        const opposite = menu === 'faction' ? 'organization' : 'faction';
        const mapForClose = getMenuMap();
        if (mapForClose) {
            const otherEntry = mapForClose.get(opposite);
            if (otherEntry && otherEntry.vue) {
                otherEntry.vue.loaded = false;
            }
        }
        if (typeof window.lifeHudCloseEmbeddedMenus === 'function') {
            window.lifeHudCloseEmbeddedMenus();
        }
    }

    const mapRef = getMenuMap();

    if (mapRef) {

        const entry = menu === 'atm' ? getAtmMenuEntry() : mapRef.get(menu);

        if (entry) {

            showMenuWrapper(menu);

            entry.load(data);

            return true;

        }

    }

    if (menu === 'faction' && typeof window.factionMenu !== 'undefined' && window.factionMenu.load) {

        showMenuWrapper(menu);

        window.factionMenu.load(data);

        return true;

    }

    if (menu === 'organization' && typeof window.organizationMenu !== 'undefined' && window.organizationMenu.load) {

        showMenuWrapper(menu);

        window.organizationMenu.load(data);

        return true;

    }

    if (menu === 'playerDocumentMenu' && typeof window.playerDocumentMenu !== 'undefined' && window.playerDocumentMenu.load) {

        showMenuWrapper(menu);

        window.playerDocumentMenu.load(data);

        return true;

    }

    if (menu === 'apartmentsDoorMenu' && typeof window.apartmentsDoorMenu !== 'undefined' && window.apartmentsDoorMenu.load) {

        showMenuWrapper(menu);

        window.apartmentsDoorMenu.load(data);

        return true;

    }

    if (menu === 'apartmentsHouseMenu' && typeof window.apartmentsHouseMenu !== 'undefined' && window.apartmentsHouseMenu.load) {

        showMenuWrapper(menu);

        window.apartmentsHouseMenu.load(data);

        return true;

    }

    if (menu === 'houseMenu' && typeof window.houseMenu !== 'undefined' && window.houseMenu.load) {

        showMenuWrapper(menu);

        window.houseMenu.load(data);

        return true;

    }

    if (menu === 'realEstateAgencyMenu' && typeof window.realEstateAgencyMenu !== 'undefined' && window.realEstateAgencyMenu.load) {

        showMenuWrapper(menu);

        window.realEstateAgencyMenu.load(data);

        return true;

    }

    if (menu === 'furniture_placement' && typeof window.furniturePlacementMenu !== 'undefined' && window.furniturePlacementMenu.load) {

        showMenuWrapper(menu);

        window.furniturePlacementMenu.load(data);

        return true;

    }

    if (menu === 'furniture_shop' && typeof window.furnitureShopMenu !== 'undefined' && window.furnitureShopMenu.load) {

        showMenuWrapper(menu);

        window.furnitureShopMenu.load(data);

        return true;

    }

    if (menu === 'taxiEndWork' && typeof window.taxiEndWorkMenu !== 'undefined' && window.taxiEndWorkMenu.load) {

        showMenuWrapper(menu);

        window.taxiEndWorkMenu.load(data);

        return true;

    }

    if (menu === 'playerTrade' && typeof window.playerTradeMenu !== 'undefined' && window.playerTradeMenu.load) {

        showMenuWrapper(menu);

        window.playerTradeMenu.load(data);

        return true;

    }

    if (menu === 'newbie_clothes') {
        showMenuWrapper(menu);
        if (typeof window.initNewbieClothesMenu === 'function') window.initNewbieClothesMenu();
        return true;
    }

    return false;

}



async function openLifeHudMenuWithRetry(menu, data, attempt = 0) {
    const isArena = menu === 'mazeBankArena';
    const MAX_ATTEMPTS = isArena ? 30 : 80;
    const RETRY_MS = isArena ? 50 : 100;

    await waitForMenusHost();
    await ensureMenusLoaded();

    if (menu === 'taxiEndWork' || menu === 'taxiListMenu' || menu === 'taxiAcceptMenu') {
        await ensureLifeHudTaxiMenus();
    }

    if (menu === 'apartmentsDoorMenu' || menu === 'apartmentsBuyMenu') {
        await ensureMenusLoaded();
    }

    if (menu === 'realEstateAgencyMenu' && typeof window.ensureLifeHudRealEstateAgency === 'function') {
        await window.ensureLifeHudRealEstateAgency();
    }

    if (!getMenuMap()) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }

    const ok = openLifeHudMenu(menu, data);
    if (ok) {
        executeClient('client.lifehud.menu.openResult', menu, 'ok');
        return true;
    }

    if (attempt + 1 >= MAX_ATTEMPTS) {
        executeClient('client.lifehud.menu.openResult', menu, 'fail');
        console.error('[LifeHud] failed to open menu:', menu, {
            hasMap: !!getMenuMap(),
            hasAtm: !!(getMenuMap() && getMenuMap().get('atm')),
            atmMount: !!document.querySelector('#atmWrapperHost #atm'),
            menusInit: window.__lifeHudMenusInit,
            initAtmFn: typeof window.initLifeHudAtmMenu,
            factionMenu: !!window.factionMenu,
            organizationMenu: !!window.organizationMenu,
            embedded: !!getEmbeddedMenusEl(),
        });
        return false;
    }

    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    return openLifeHudMenuWithRetry(menu, data, attempt + 1);
}



async function openLifeHudMenuAsync(menu, data) {
    return openLifeHudMenuWithRetry(menu, data, 0);
}



function handlePlayerTradeEscape() {
    const wrap = document.getElementById('playerTradeWrapper');
    if (!wrap || wrap.style.display === 'none') {
        return false;
    }

    const mapRef = getMenuMap();
    const entry = mapRef && mapRef.get('playerTrade');
    if (!entry || !entry.isOpen || !entry.isOpen()) {
        return false;
    }

    entry.close();
    return true;
}

function handleAtmEscape() {
    const mapRef = getMenuMap();
    const entry = mapRef && mapRef.get('atm');
    const atmWrap = document.getElementById('atmWrapperHost');

    if (!entry || !entry.vue || !atmWrap || atmWrap.style.display === 'none') {
        return false;
    }

    if (!entry.isOpen || !entry.isOpen()) {
        return false;
    }

    if (entry.vue.menuMode !== 0) {
        entry.vue.menuMode = 0;
        return true;
    }

    entry.close();
    return true;
}

function closeLifeHudMenu(menu) {

    if (menu === 'taxiEndWork' && typeof window.taxiEndWorkMenu !== 'undefined' && typeof window.taxiEndWorkMenu.close === 'function') {

        window.taxiEndWorkMenu.close();

        hideMenuWrapper(menu);

        return;

    }

    const mapRef = getMenuMap();

    if (mapRef) {

        const entry = mapRef.get(menu);

        if (entry && entry.vue && entry.vue.loaded) {

            if (typeof entry.vue.__close === 'function') {

                entry.vue.__close();

            }

            entry.vue.loaded = false;

        }

    } else if (menu === 'playerDocumentMenu'
        && typeof window.playerDocumentMenu !== 'undefined'
        && window.playerDocumentMenu.isOpen
        && window.playerDocumentMenu.isOpen()) {

        window.playerDocumentMenu.close();

    }

    hideMenuWrapper(menu);

}



function ensureMenusHost() {

    if (menusContainer && menusContainer.isConnected) return menusContainer;

    const existing = document.getElementById('lifehudMenusHost');

    if (existing) {

        menusContainer = existing;

        return menusContainer;

    }

    menusContainer = document.createElement('div');

    menusContainer.id = 'lifehudMenusHost';

    menusContainer.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;';

    document.body.appendChild(menusContainer);

    return menusContainer;

}



function ensureHudHost() {
    if (hudContainer && document.body.contains(hudContainer)) return hudContainer;
    hudContainer = document.getElementById('lifehudCoreHost');
    if (hudContainer) return hudContainer;

    hudContainer = document.createElement('div');
    hudContainer.id = 'lifehudCoreHost';
    hudContainer.style.cssText = 'position:fixed;inset:0;z-index:8;pointer-events:none;';
    document.body.appendChild(hudContainer);
    return hudContainer;
}



function ensureCoreLoaded() {

    if (window.__lifeHudCoreInit === true) {
        initLifeHudHudBridge();
        initLifeHudChatBridge();
        return Promise.resolve(true);
    }

    if (window.__lifeHudCoreInit === 'loading' && coreInitPromise) {
        return coreInitPromise;
    }

    if (coreInitPromise) return coreInitPromise;

    coreInitPromise = Promise.resolve(ensureHudHost())
        .then((host) => {
            if (!host) {
                throw new Error('lifehudCoreHost is missing');
            }
            return initLifeHudCore(host);
        })
        .then((ok) => {

            if (ok) {
                initLifeHudHudBridge();
                initLifeHudChatBridge();
            }

            return ok;

        })

        .catch((e) => {

            console.error('[LifeHud] core load failed', e);
            coreInitPromise = null;
            window.__lifeHudCoreInit = false;

            return false;

        });

    return coreInitPromise;

}



function ensureMenusLoaded() {

    if (window.__lifeHudMenusInit === true) return Promise.resolve(true);

    if (menusInitPromise) return menusInitPromise;

    if (window.__lifeHudMenusInitPromise) return window.__lifeHudMenusInitPromise;

    menusInitPromise = waitForMenusHost()
        .then((host) => initLifeHudMenus(host || ensureMenusHost()))
        .then((ok) => {

            lifeHudMenusReady.set(!!ok);

            return ok;

        })
        .catch((e) => {

            console.error('[LifeHud] menu init failed', e);

            return false;

        });

    return menusInitPromise;

}



function parsePayload(data) {

    let parsed = typeof data === 'string' ? JSON.parse(data) : data;

    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed);
        } catch (e) {}
    }

    return parsed;

}



function setMMenuChromeVisible(show) {
    document.body.classList.toggle('lifehud-mmenu-open', !!show);

    const chrome = document.getElementById('lifehudHudChrome');
    if (!chrome) return;

    if (show) {
        chrome.style.zIndex = '2147483645';
        chrome.style.pointerEvents = 'auto';
        document.body.appendChild(chrome);
    } else {
        chrome.style.zIndex = '';
        chrome.style.pointerEvents = '';
    }
}

function openSvelteMMenu(data) {
    const items = Array.isArray(data?.items) ? data.items : [];
    mMenuItems.set(items);
    mMenuPosition.set(data?.toPlayer || null);
    mMenuVisible.set(items.length > 0);
    if (items.length > 0) {
        if (typeof window.syncLifeHudVisibility === 'function') {
            window.syncLifeHudVisibility(true);
        }
        setMMenuChromeVisible(true);
    }
    return items.length > 0;
}

function updateSvelteMMenuPosition(pos) {
    if (!Array.isArray(pos) || pos.length < 2) return;
    mMenuPosition.set(pos);
}

function hideSvelteMMenu() {
    mMenuVisible.set(false);
    mMenuItems.set([]);
    mMenuPosition.set(null);
    setMMenuChromeVisible(false);
}



function ensureInventoryPopupsLoaded() {
    if (window.__lifeHudInvPopupsVersion === 14 && window.lifeHudInvPopups) return Promise.resolve();
    if (window.__lifeHudInvPopupsLoading) return window.__lifeHudInvPopupsLoading;

    window.__lifeHudInvPopupsLoading = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'package://interface/lifehud/Inventory/inventoryPopups.js?v=lifehud98';
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
    });

    return window.__lifeHudInvPopupsLoading;
}

window.lifeHudEnsureInvPopups = ensureInventoryPopupsLoaded;

window.lifeHud_pushInventoryBinds = function lifeHud_pushInventoryBinds() {
    try {
        var data = {};
        if (typeof localStorage !== 'undefined') {
            data = JSON.parse(localStorage.getItem('lifehudInvSlotBinds') || '{}');
        }
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client.lifehud.inventory.saveBinds', JSON.stringify(data));
        }
    } catch (e) {}
};

export function initLifeHudBridge() {

    if (bridgeReady) return;

    bridgeReady = true;

    try {
        installLifeHudVisibilityApi();
        initNeptuneLifeHudBridge();
        initLifeHudChatBridge();
        initLifeHudHudBridge();
        ensureInventoryPopupsLoaded();
    } catch (e) {
        console.error('[LifeHud] bridge init failed', e);
    }

    if (!window.__lifeHudFragmentPrefetch) {
        window.__lifeHudFragmentPrefetch = fetchText(BASE + 'hud.fragment.html');
    }

    window.lifeHudBridge = {

        async initCore(root) {
            if (root) {
                hudContainer = root;
            }
            const ok = await ensureCoreLoaded();
            return !!ok;
        },

        async initMenus(root) {

            const host = root || document.getElementById('lifehudMenusHost') || ensureMenusHost();

            if (host) {

                host.id = 'lifehudMenusHost';

                menusContainer = host;

            }

            await ensureMenusLoaded();

        },

        openMMenu(data) {
            try {
                const payload = parsePayload(data);
                return openSvelteMMenu(payload);
            } catch (e) {
                console.error('[LifeHud] openMMenu failed', e);
                return false;
            }
        },

        hideMMenu(notifyClient = true) {
            hideSvelteMMenu();
            if (notifyClient) {
                executeClient('client_browser_mMenu_hide');
            }
        },

        async openMenu(menu, data) {

            const payload = parsePayload(data);

            await openLifeHudMenuAsync(menu, payload);

        },

        closeMenu(menu) {

            closeLifeHudMenu(menu);

        },

        notify(type, text) {

            pushNotify(type, text);

        },

    };



    window.lifeHud_mMenuOpen = (json) => window.lifeHudBridge.openMMenu(json);

    window.lifeHud_mMenuHide = () => window.lifeHudBridge.hideMMenu(false);

    window.lifeHud_mMenuSetPosition = (pos) => {
        if (get(mMenuVisible)) updateSvelteMMenuPosition(pos);
    };

    window.lifeHud_menuOpen = (menu, json) => window.lifeHudBridge.openMenu(menu, json);

    window.lifeHud_menuClose = (menu) => window.lifeHudBridge.closeMenu(menu);

    function applyInventoryPayloadToOpenMenu(payload) {
        const mapRef = getMenuMap();
        if (!mapRef) {
            return openLifeHudMenu('playerInventory', payload);
        }

        const entry = mapRef.get('playerInventory');
        if (!entry || !entry.vue) {
            return false;
        }

        const vm = entry.vue;
        if (vm.loaded) {
            if (typeof vm.applyPayload === 'function') {
                vm.applyPayload(payload);
            } else if (typeof entry.load === 'function') {
                entry.load(payload);
            } else if (typeof vm.load === 'function') {
                vm.load(payload);
            }
            showMenuWrapper('playerInventory');
            return true;
        }

        if (typeof entry.load === 'function') {
            entry.load(payload);
            return true;
        }

        return false;
    }

    function applyEmbeddedMenuPayloadToOpenMenu(menu, payload) {
        if (menu !== 'faction' && menu !== 'organization') return false;

        const mapRef = getMenuMap();
        if (!mapRef) return false;

        const entry = mapRef.get(menu);
        if (!entry || !entry.vue) return false;

        if (typeof entry.load === 'function') {
            showMenuWrapper(menu);
            entry.load(payload);
            return true;
        }

        return false;
    }

    window.lifeHud_applyInventoryPayload = (json) => {
        try {
            const payload = parsePayload(json);
            return applyInventoryPayloadToOpenMenu(payload);
        } catch (e) {
            console.error('[LifeHud] applyInventoryPayload failed', e);
            return false;
        }
    };

    window.lifeHud_pushMenuData = (menu, json) => {
        try {
            let payload = parsePayload(json);
            payload = normalizeLifeHudMenuPayload(menu, payload);
            if (menu === 'playerInventory' && applyInventoryPayloadToOpenMenu(payload)) {
                return true;
            }
            if (menu === 'playerTrade' && typeof window.lifeHud_applyPlayerTradePayload === 'function') {
                showMenuWrapper(menu);
                window.lifeHud_applyPlayerTradePayload(typeof json === 'string' ? json : JSON.stringify(payload));
                return true;
            }
            if (menu === 'playerTrade' && typeof window.playerTradeMenu !== 'undefined' && window.playerTradeMenu.load) {
                showMenuWrapper(menu);
                window.playerTradeMenu.load(payload);
                return true;
            }
            if ((menu === 'faction' || menu === 'organization') && applyEmbeddedMenuPayloadToOpenMenu(menu, payload)) {
                return true;
            }
            if (openLifeHudMenu(menu, payload)) return true;
            openLifeHudMenuAsync(menu, payload).catch((e) => {
                console.error('[LifeHud] pushMenuData failed', e);
            });
            return false;
        } catch (e) {
            console.error('[LifeHud] pushMenuData failed', e);
            return false;
        }
    };

function normalizeLifeHudMenuPayload(menu, payload) {
    if (menu === 'shop_barbershop' && typeof window.buildBarbershopPayload === 'function') {
        return window.buildBarbershopPayload(payload.gender, payload.menuList, payload.priceList);
    }
    if (menu === 'animMenu' && typeof window.buildAnimMenuPayload === 'function') {
        return window.buildAnimMenuPayload(payload.favoriteJson, payload.bindJson);
    }
    if (menu === 'atm') {
        return typeof payload === 'string' ? payload : (payload && payload.type) || 'lombank';
    }
    if (menu === 'shop_weapon' && payload && typeof payload === 'object') {
        return {
            weapons: payload.weapons,
            ammo: payload.ammo,
            products: payload.products,
        };
    }
    if (menu === 'faction_gang_workshop' && payload && typeof payload === 'object') {
        return payload;
    }
    return payload;
}

    window.lifeHud_openEmbeddedMenu = (menu, json) => {
        try {
            let payload = parsePayload(json);
            payload = normalizeLifeHudMenuPayload(menu, payload);
            if (menu === 'atm') {
                openLifeHudAtm(payload).catch((e) => {
                    console.error('[LifeHud] openAtm failed', e);
                    executeClient('client.lifehud.menu.openResult', menu, 'fail');
                });
                return;
            }
            if (window.__lifeHudMenusInit === true && openLifeHudMenu(menu, payload)) {
                executeClient('client.lifehud.menu.openResult', menu, 'ok');
                return;
            }
            openLifeHudMenuAsync(menu, payload).catch((e) => {
                console.error('[LifeHud] openEmbeddedMenu failed', e);
                executeClient('client.lifehud.menu.openResult', menu, 'fail');
            });
        } catch (e) {
            console.error('[LifeHud] openEmbeddedMenu failed', e);
            executeClient('client.lifehud.menu.openResult', menu, 'fail');
        }
    };

    window.lifeHud_openAtm = openLifeHudAtm;

    window.lifeHud_closeAtm = () => closeLifeHudMenu('atm');

    window.lifeHud_handleAtmEscape = handleAtmEscape;

    window.lifeHud_atmOnWithdrawResponse = function lifeHud_atmOnWithdrawResponse(data) {
        const resolve = window.__lifeHudAtmWithdrawResolve;
        if (typeof resolve !== 'function') return;
        window.__lifeHudAtmWithdrawResolve = null;
        resolve(data || { ok: false, error: 'Пустой ответ' });
    };

    window.lifeHud_atmCancelWithdraw = function lifeHud_atmCancelWithdraw() {
        window.__lifeHudAtmWithdrawResolve = null;
    };

    window.lifeHud_atmWithdrawRequest = function lifeHud_atmWithdrawRequest(amount) {
        const value = Math.floor(Math.abs(Number(amount) || 0));
        if (value <= 0) {
            return Promise.resolve({ ok: false, error: 'Введите корректное значение.' });
        }

        return new Promise((resolve) => {
            window.__lifeHudAtmWithdrawResolve = resolve;
            setTimeout(() => {
                if (window.__lifeHudAtmWithdrawResolve === resolve) {
                    window.__lifeHudAtmWithdrawResolve = null;
                    resolve({ ok: false, error: 'Таймаут операции' });
                }
            }, 8000);

            executeClient('client.lifehud.atm.withdraw.direct', value);
        });
    };

    window.UI_notify_send = (type, text) => {

        pushNotify(type, unescape(String(text || '')));

    };



    window.lifeHud_mMenuClick = (index) => {

        executeClient('client_mMenu_click', Number(index) || 0);

        window.lifeHudBridge.hideMMenu();

    };



    window.addEventListener('keydown', (e) => {

        if (e.keyCode !== 27) return;

        const phoneWrap = document.getElementById('phoneWrapper');
        const phoneView = document.getElementById('phoneAppView');
        if (phoneWrap && phoneWrap.classList.contains('open')) {
            if (phoneView && phoneView.classList.contains('open')) {
                if (typeof window.lifeHudPhoneCloseApp === 'function') {
                    window.lifeHudPhoneCloseApp();
                    e.preventDefault();
                    return;
                }
            }
            executeClient('client.phone.close');
            e.preventDefault();
            return;
        }

        if (handleAtmEscape()) {
            e.preventDefault();
            return;
        }

        if (handlePlayerTradeEscape()) {
            e.preventDefault();
            return;
        }

        const embedded = getEmbeddedMenusEl();

        if (!embedded || embedded.style.display === 'none') return;

        const mapRef = getMenuMap();

        if (!mapRef) return;

        for (const menuName of ['faction', 'organization', 'bank', 'pedTalk']) {

            const entry = mapRef.get(menuName);

            if (entry && entry.isOpen && entry.isOpen()) {

                entry.close();

                e.preventDefault();

                return;

            }

        }

    });



    try {

        if (typeof window.rpc === 'undefined' || typeof window.rpc.on !== 'function') {

            window.rpc = window.rpc || {};

            window.rpc.on = window.rpc.on || (() => {});

        }

        window.rpc.on('client_browser_mMenu_open', (data) => window.lifeHudBridge.openMMenu(data));

        window.rpc.on('client_browser_mMenu_hide', () => window.lifeHudBridge.hideMMenu());

        window.rpc.on('menuManager_menu_open', (payload) => {

            if (payload && payload.menu) {

                window.lifeHudBridge.openMenu(payload.menu, payload.data);

            }

        });

        window.rpc.on('menuManager_menu_close', (name) => {

            window.lifeHudBridge.closeMenu(name);

        });

    } catch (e) {

        console.error('[LifeHud] rpc bridge init failed', e);

    }



    window.notification = (json) => {
        if (json === false || json === 'false') {
            lastNotifyKey = '';
            lastNotifyAt = 0;
            return;
        }

        try {
            const list = typeof json === 'string' ? JSON.parse(json) : json;
            if (!Array.isArray(list) || !list.length) return;

            const item = list[0];
            if (!item || typeof item !== 'object') return;

            const mapType = mapLegacyNotifyType(item.type);
            const text = item.elements || item.text || '';
            pushNotify(mapType, text);
        } catch (e) {}
    };

}

async function forceLifeHudBoot() {
    try {
        const coreHost = document.getElementById('lifehudCoreHost');
        if (window.lifeHudBridge && coreHost) {
            await window.lifeHudBridge.initCore(coreHost);
        }

        ensureMenusHost();
        ensureMenusLoaded().catch(() => {});

        if (typeof window.resyncLifeHudState === 'function') {
            window.resyncLifeHudState();
        } else if (typeof window.syncLifeHudVisibility === 'function') {
            window.syncLifeHudVisibility(true);
        }

        if (window.__lifeHudCoreInit === true) {
            if (typeof window.__lifeHudNotifyReady === 'function') {
                window.__lifeHudNotifyReady();
            }
        }

        return window.__lifeHudCoreInit === true;
    } catch (e) {
        console.error('[LifeHud] force boot failed', e);
        return false;
    }
}

window.__lifeHudForceBoot = forceLifeHudBoot;

window.__lifeHudNotifyReady = function () {
    if (window.__lifeHudCoreInit !== true || window.__lifeHudPainted !== true || window.__lifeHudReadyNotified) return;
    window.__lifeHudReadyNotified = true;
    executeClient('client.lifeHud.ready');
};



export function getMMenuState() {
    return {
        visible: get(mMenuVisible),
        items: get(mMenuItems),
        position: get(mMenuPosition),
    };
}


