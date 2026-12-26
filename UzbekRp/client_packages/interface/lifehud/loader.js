import { getEmbeddedFragment } from './fragments';

const BASE = 'package://interface/lifehud/';
const LIB_BASE = BASE + 'Smartphone2/Lib/js/';
const FETCH_BASE = 'lifehud/';

const loadedScripts = new Set();
const loadedStyles = new Set();

function loadStyle(href) {
    if (loadedStyles.has(href)) return Promise.resolve();
    loadedStyles.add(href);
    return new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href + '?r=' + Math.random();
        link.onload = () => resolve();
        link.onerror = () => resolve();
        document.head.appendChild(link);
    });
}

function loadScript(src) {
    if (loadedScripts.has(src)) return Promise.resolve();
    loadedScripts.add(src);
    return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = src + '?r=' + Math.random();
        script.onload = () => resolve();
        script.onerror = () => {
            console.error('[LifeHud] script failed:', src);
            resolve();
        };
        document.body.appendChild(script);
    });
}

function fetchTextXhr(url) {
    return new Promise((resolve) => {
        try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.onload = () => resolve(xhr.status === 200 ? xhr.responseText : '');
            xhr.onerror = () => resolve('');
            xhr.send();
        } catch (e) {
            resolve('');
        }
    });
}

async function fetchText(url) {
    const relative = String(url || '')
        .replace(BASE, '')
        .replace(FETCH_BASE, '')
        .replace(/^package:\/\/interface\/lifehud\//, '');

    const xhrUrl = FETCH_BASE + relative;
    const xhrText = await fetchTextXhr(xhrUrl + '?r=' + Math.random());
    if (xhrText && xhrText.length > 100) return xhrText;

    const embedded = getEmbeddedFragment(relative);
    if (embedded && embedded.length > 100) return embedded;

    try {
        const res = await fetch(url + '?r=' + Math.random());
        if (res.ok) return res.text();
    } catch (e) {}

    console.error('[LifeHud] fragment not loaded:', relative);
    return embedded || '';
}

async function waitForMenusInitComplete() {
    if (window.__lifeHudMenusInit === true) return true;
    if (window.__lifeHudMenusInitPromise) {
        return window.__lifeHudMenusInitPromise;
    }
    const started = Date.now();
    while (window.__lifeHudMenusInit === 'loading' && Date.now() - started < 15000) {
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return window.__lifeHudMenusInit === true;
}

export async function initLifeHudMenus(container) {
    if (!container) return false;
    if (window.__lifeHudMenusInit === true) return true;
    if (window.__lifeHudMenusInit === 'loading') {
        return waitForMenusInitComplete();
    }

    window.__lifeHudMenusInit = 'loading';
    window.__lifeHudMenusInitPromise = (async () => {

    await Promise.all([
        loadStyle(BASE + 'css/fonts.css'),
        loadStyle(BASE + 'Menu/UI/style.css'),
        loadStyle(BASE + 'css/help.css'),
        loadStyle(BASE + 'Inventory/inventory.css'),
        loadStyle(BASE + 'playerTrade/playerInventory-slots.css?v=20260719trade5'),
        loadStyle(BASE + 'Inventory/fonts/items/style.css'),
        loadStyle(BASE + '24_7Shop/shop247.css'),
        loadStyle(BASE + 'FracMenu/css/menu.css'),
        loadStyle(BASE + 'OrgMenu/css/menu.css'),
        loadStyle(BASE + 'bank/bank.css'),
        loadStyle(BASE + 'pedTalk/pedTalk.css'),
        loadStyle(BASE + 'css/rangeslider.css'),
        loadStyle(BASE + 'shop_barbershop/shop_barbershop.css'),
        loadStyle(BASE + 'shop_clothes/shop_clothes.css'),
        loadStyle(BASE + 'shop_tatto/shop_tatto.css'),
        loadStyle(BASE + 'shop-tab-icons.css'),
        loadStyle(BASE + 'animMenu/animMenu.css'),
        loadStyle(BASE + 'atm/atm.css'),
        loadStyle(BASE + 'mazeBankArena/mazeBankArena.css'),
        loadStyle(BASE + 'faction_clothes/faction_clothes.css'),
        loadStyle(BASE + 'faction_gov_locker/faction_gov_locker.css'),
        loadStyle(BASE + 'biz_info/biz_info.css'),
        loadStyle(BASE + 'faction_mafia_war/faction_mafia_war.css'),
        loadStyle(BASE + 'business/business.css'),
        loadStyle(BASE + 'faction_gang_workshop/faction_gang_workshop.css'),
        loadStyle(BASE + 'orgContracts/orgContracts.css'),
        loadStyle(BASE + 'Documents/css/playerDocument.css'),
        loadStyle(BASE + 'PlayerDialog/style.css'),
    ]);
    await loadStyle(BASE + 'css/lifehud-typography.css');

    const embedded = document.createElement('div');
    embedded.id = 'embeddedMenus';
    embedded.style.cssText = 'display:none;position:fixed;inset:0;z-index:200;pointer-events:none;';

    const invWrap = document.createElement('div');
    invWrap.id = 'inventoryWrapper';
    invWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';

    const shopWrap = document.createElement('div');
    shopWrap.id = 'shop247Wrapper';
    shopWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';
    shopWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs>' +
        '<linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '<linearGradient id="ykTabGradActiveShop247" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '</defs></svg>';

    const bankWrap = document.createElement('div');
    bankWrap.id = 'bankWrapper';
    bankWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';

    const pedTalkWrap = document.createElement('div');
    pedTalkWrap.id = 'pedTalkWrapper';
    pedTalkWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';

    const barbershopWrap = document.createElement('div');
    barbershopWrap.id = 'barbershopWrapper';
    barbershopWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';
    barbershopWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs>' +
        '<linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '</defs></svg>';

    const shopClothesWrap = document.createElement('div');
    shopClothesWrap.id = 'shopClothesWrapper';
    shopClothesWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';
    shopClothesWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs>' +
        '<linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '</defs></svg>';

    const shopTattoWrap = document.createElement('div');
    shopTattoWrap.id = 'shopTattoWrapper';
    shopTattoWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';
    shopTattoWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs>' +
        '<linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '</defs></svg>';

    const animMenuWrap = document.createElement('div');
    animMenuWrap.id = 'animMenuWrapper';
    animMenuWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';

    const atmWrap = document.createElement('div');
    atmWrap.id = 'atmWrapperHost';
    atmWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:210;pointer-events:none;align-items:center;justify-content:center;';

    const shopWeaponWrap = document.createElement('div');
    shopWeaponWrap.id = 'shopWeaponWrapper';
    shopWeaponWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';
    shopWeaponWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs>' +
        '<linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '</defs></svg>';

    const factionGangWorkshopWrap = document.createElement('div');
    factionGangWorkshopWrap.id = 'factionGangWorkshopWrapper';
    factionGangWorkshopWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;';
    factionGangWorkshopWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs>' +
        '<linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient>' +
        '</defs></svg>';

    const orgContractsWrap = document.createElement('div');
    orgContractsWrap.id = 'orgContractsMenuWrapper';
    orgContractsWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;align-items:center;justify-content:center;';

    const mazeBankArenaWrap = document.createElement('div');
    mazeBankArenaWrap.id = 'mazeBankArenaWrapper';
    mazeBankArenaWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;align-items:center;justify-content:center;';

    const factionClothesWrap = document.createElement('div');
    factionClothesWrap.id = 'factionClothesWrapper';
    factionClothesWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:210;pointer-events:none;';

    const factionGovLockerWrap = document.createElement('div');
    factionGovLockerWrap.id = 'factionGovLockerWrapper';
    factionGovLockerWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:215;pointer-events:none;';

    const factionMafiaWarWrap = document.createElement('div');
    factionMafiaWarWrap.id = 'factionMafiaWarWrapper';
    factionMafiaWarWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:216;pointer-events:none;align-items:center;justify-content:center;';
    factionMafiaWarWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs><linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient></defs></svg>';

    const bizInfoWrap = document.createElement('div');
    bizInfoWrap.id = 'bizInfoWrapper';
    bizInfoWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:220;pointer-events:none;align-items:center;justify-content:center;overflow:visible;';

    const businessWrap = document.createElement('div');
    businessWrap.id = 'businessWrapper';
    businessWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:216;pointer-events:none;align-items:center;justify-content:center;';
    businessWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs><linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient></defs></svg>';

    const factionNewsEditWrap = document.createElement('div');
    factionNewsEditWrap.id = 'factionNewsEditWrapper';
    factionNewsEditWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:220;pointer-events:none;align-items:center;justify-content:center;';

    const factionNewsBossWrap = document.createElement('div');
    factionNewsBossWrap.id = 'factionNewsBossWrapper';
    factionNewsBossWrap.style.cssText = factionNewsEditWrap.style.cssText;

    const driverSchoolTextWrap = document.createElement('div');
    driverSchoolTextWrap.id = 'driverSchoolTextWrapper';
    driverSchoolTextWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;align-items:center;justify-content:center;';
    driverSchoolTextWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs><linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient></defs></svg>';

    const driverSchoolTestWrap = document.createElement('div');
    driverSchoolTestWrap.id = 'driverSchoolTestWrapper';
    driverSchoolTestWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;align-items:center;justify-content:center;';
    driverSchoolTestWrap.innerHTML = driverSchoolTextWrap.innerHTML;

    const driverSchoolTheoryConfirmWrap = document.createElement('div');
    driverSchoolTheoryConfirmWrap.id = 'driverSchoolTheoryConfirmWrapper';
    driverSchoolTheoryConfirmWrap.style.cssText = driverSchoolTestWrap.style.cssText;
    driverSchoolTheoryConfirmWrap.innerHTML = driverSchoolTextWrap.innerHTML;

    const driverSchoolPracticeConfirmWrap = document.createElement('div');
    driverSchoolPracticeConfirmWrap.id = 'driverSchoolPracticeConfirmWrapper';
    driverSchoolPracticeConfirmWrap.style.cssText = driverSchoolTestWrap.style.cssText;
    driverSchoolPracticeConfirmWrap.innerHTML = driverSchoolTextWrap.innerHTML;

    const newbieClothesWrap = document.createElement('div');
    newbieClothesWrap.id = 'newbieClothesWrapper';
    newbieClothesWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:190;pointer-events:none;align-items:center;justify-content:center;';

    const apartmentsHouseMenuWrap = document.createElement('div');
    apartmentsHouseMenuWrap.id = 'apartmentsHouseMenuWrapper';
    apartmentsHouseMenuWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:215;pointer-events:none;align-items:center;justify-content:center;';

    const apartmentsMenuWrap = document.createElement('div');
    apartmentsMenuWrap.id = 'apartmentsMenuWrapper';
    apartmentsMenuWrap.style.cssText = apartmentsHouseMenuWrap.style.cssText;

    const apartmentsElevatorWrap = document.createElement('div');
    apartmentsElevatorWrap.id = 'apartmentsElevatorWrapper';
    apartmentsElevatorWrap.style.cssText = apartmentsHouseMenuWrap.style.cssText;

    const apartmentsDoorMenuWrap = document.createElement('div');
    apartmentsDoorMenuWrap.id = 'apartmentsDoorMenuWrapper';
    apartmentsDoorMenuWrap.style.cssText = apartmentsHouseMenuWrap.style.cssText;

    const houseMenuWrap = document.createElement('div');
    houseMenuWrap.id = 'houseMenuWrapper';
    houseMenuWrap.style.cssText = apartmentsHouseMenuWrap.style.cssText;

    const playerTradeWrap = document.createElement('div');
    playerTradeWrap.id = 'playerTradeWrapper';
    playerTradeWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:2147483646;pointer-events:none;background:transparent;';

    const furnitureShopWrap = document.createElement('div');
    furnitureShopWrap.id = 'furnitureShopWrapper';
    furnitureShopWrap.style.cssText = apartmentsHouseMenuWrap.style.cssText;

    const furniturePlacementWrap = document.createElement('div');
    furniturePlacementWrap.id = 'furniturePlacementWrapper';
    furniturePlacementWrap.style.cssText = apartmentsHouseMenuWrap.style.cssText;

    const taxiListMenuWrap = document.createElement('div');
    taxiListMenuWrap.id = 'taxiListMenuWrapper';
    taxiListMenuWrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:220;pointer-events:none;align-items:center;justify-content:center;';

    const taxiAcceptMenuWrap = document.createElement('div');
    taxiAcceptMenuWrap.id = 'taxiAcceptMenuWrapper';
    taxiAcceptMenuWrap.style.cssText = taxiListMenuWrap.style.cssText;

    const taxiEndWorkWrap = document.createElement('div');
    taxiEndWorkWrap.id = 'taxiEndWorkWrapper';
    taxiEndWorkWrap.style.cssText = taxiListMenuWrap.style.cssText;

    const realEstateAgencyMenuWrap = document.createElement('div');
    realEstateAgencyMenuWrap.id = 'realEstateAgencyMenuWrapper';
    realEstateAgencyMenuWrap.style.cssText = taxiListMenuWrap.style.cssText;
    realEstateAgencyMenuWrap.innerHTML =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs><linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient></defs></svg>';

    const [embeddedHtml, documentsHtml, invHtml, shopHtml, bankHtml, pedTalkHtml, barbershopHtml, shopClothesHtml, shopTattoHtml, animMenuHtml, atmHtml, shopWeaponHtml, factionGangWorkshopHtml, orgContractsHtml, mazeBankArenaHtml, factionClothesHtml, factionGovLockerHtml, bizInfoHtml, factionMafiaWarHtml, businessHtml, factionNewsEditHtml, factionNewsBossHtml, driverSchoolTextHtml, driverSchoolTestHtml, driverSchoolTheoryConfirmHtml, driverSchoolPracticeConfirmHtml, newbieClothesHtml, apartmentsHouseMenuHtml, apartmentsMenuHtml, apartmentsElevatorHtml, apartmentsDoorMenuHtml, houseMenuHtml, playerTradeHtml, furnitureShopHtml, furniturePlacementHtml, taxiListMenuHtml, taxiAcceptMenuHtml, taxiEndWorkHtml, realEstateAgencyMenuHtml] = await Promise.all([
        fetchText(BASE + 'embedded-menus.html'),
        fetchText(BASE + 'Documents/documents.fragment.html'),
        fetchText(BASE + 'Inventory/inventory.fragment.html'),
        fetchText(BASE + '24_7Shop/shop247.fragment.html'),
        fetchText(BASE + 'bank/bank.fragment.html'),
        fetchText(BASE + 'pedTalk/pedTalk.fragment.html'),
        fetchText(BASE + 'shop_barbershop/shop_barbershop.fragment.html'),
        fetchText(BASE + 'shop_clothes/shop_clothes.fragment.html'),
        fetchText(BASE + 'shop_tatto/shop_tatto.fragment.html'),
        fetchText(BASE + 'animMenu/animMenu.fragment.html'),
        fetchText(BASE + 'atm/atm.fragment.html'),
        fetchText(BASE + 'shop_weapon/shop_weapon.fragment.html'),
        fetchText(BASE + 'faction_gang_workshop/faction_gang_workshop.fragment.html'),
        fetchText(BASE + 'orgContracts/orgContracts.fragment.html'),
        fetchText(BASE + 'mazeBankArena/mazeBankArena.fragment.html'),
        fetchText(BASE + 'faction_clothes/faction_clothes.fragment.html'),
        fetchText(BASE + 'faction_gov_locker/faction_gov_locker.fragment.html'),
        fetchText(BASE + 'biz_info/biz_info.fragment.html'),
        fetchText(BASE + 'faction_mafia_war/faction_mafia_war.fragment.html'),
        fetchText(BASE + 'business/business.fragment.html'),
        fetchText(BASE + 'faction_news_edit/faction_news_edit.fragment.html'),
        fetchText(BASE + 'faction_news_boss/faction_news_boss.fragment.html'),
        fetchText(BASE + 'driverSchool/driverSchool_text.fragment.html'),
        fetchText(BASE + 'driverSchool/driverSchool_test.fragment.html'),
        fetchText(BASE + 'driverSchool/driverSchool_theoryConfirm.fragment.html'),
        fetchText(BASE + 'driverSchool/driverSchool_practiceConfirm.fragment.html'),
        fetchText(BASE + 'newbieClothes/newbieClothes.fragment.html'),
        fetchText(BASE + 'apartmentsHouseMenu/apartmentsHouseMenu.fragment.html'),
        fetchText(BASE + 'apartmentsMenu/apartmentsMenu.fragment.html'),
        fetchText(BASE + 'apartmentsElevator/apartmentsElevator.fragment.html'),
        fetchText(BASE + 'apartmentsDoorMenu/apartmentsDoorMenu.fragment.html'),
        fetchText(BASE + 'houseMenu/houseMenu.fragment.html'),
        fetchText(BASE + 'playerTrade/playerTrade.fragment.html?v=20260719trade5'),
        fetchText(BASE + 'furnitureShop/furnitureShop.fragment.html'),
        fetchText(BASE + 'furniturePlacement/furniturePlacement.fragment.html'),
        fetchText(BASE + 'taxiListMenu/taxiListMenu.fragment.html'),
        fetchText(BASE + 'taxiAcceptMenu/taxiAcceptMenu.fragment.html'),
        fetchText(BASE + 'taxiEndWork/taxiEndWork.fragment.html'),
        fetchText(BASE + 'realEstateAgencyMenu/realEstateAgencyMenu.fragment.html'),
    ]);

    if (embeddedHtml) embedded.innerHTML = embeddedHtml;
    if (documentsHtml) embedded.insertAdjacentHTML('beforeend', documentsHtml);
    if (invHtml) invWrap.innerHTML = invHtml;
    if (shopHtml) {
        shopWrap.innerHTML = shopHtml;
    }
    if (bankHtml) bankWrap.innerHTML = bankHtml;
    if (pedTalkHtml) pedTalkWrap.innerHTML = pedTalkHtml;
    if (barbershopHtml) {
        barbershopWrap.innerHTML = barbershopHtml;
    }
    if (shopClothesHtml) {
        shopClothesWrap.innerHTML = shopClothesWrap.innerHTML.split('</svg>')[0] + '</svg>' + shopClothesHtml;
    }
    if (shopTattoHtml) {
        shopTattoWrap.innerHTML = shopTattoWrap.innerHTML.split('</svg>')[0] + '</svg>' + shopTattoHtml;
    }
    if (animMenuHtml) animMenuWrap.innerHTML = animMenuHtml;
    if (atmHtml) {
        atmWrap.innerHTML = atmHtml;
    }
    if (shopWeaponHtml) shopWeaponWrap.innerHTML = shopWeaponHtml;
    if (factionGangWorkshopHtml) factionGangWorkshopWrap.innerHTML = factionGangWorkshopHtml;
    if (orgContractsHtml) orgContractsWrap.innerHTML = orgContractsHtml;
    if (mazeBankArenaHtml) mazeBankArenaWrap.innerHTML = mazeBankArenaHtml;
    if (factionClothesHtml) factionClothesWrap.innerHTML = factionClothesHtml;
    if (factionGovLockerHtml) factionGovLockerWrap.innerHTML = factionGovLockerHtml;
    if (bizInfoHtml) bizInfoWrap.innerHTML = bizInfoHtml;
    if (factionMafiaWarHtml) factionMafiaWarWrap.innerHTML = factionMafiaWarWrap.innerHTML.split('</svg>')[0] + '</svg>' + factionMafiaWarHtml;
    if (businessHtml) businessWrap.innerHTML = businessWrap.innerHTML.split('</svg>')[0] + '</svg>' + businessHtml;
    if (factionNewsEditHtml) factionNewsEditWrap.innerHTML = factionNewsEditHtml;
    if (factionNewsBossHtml) factionNewsBossWrap.innerHTML = factionNewsBossHtml;
    if (driverSchoolTextHtml) driverSchoolTextWrap.innerHTML = driverSchoolTextWrap.innerHTML.split('</svg>')[0] + '</svg>' + driverSchoolTextHtml;
    if (driverSchoolTestHtml) driverSchoolTestWrap.innerHTML = driverSchoolTestWrap.innerHTML.split('</svg>')[0] + '</svg>' + driverSchoolTestHtml;
    if (driverSchoolTheoryConfirmHtml) driverSchoolTheoryConfirmWrap.innerHTML = driverSchoolTheoryConfirmWrap.innerHTML.split('</svg>')[0] + '</svg>' + driverSchoolTheoryConfirmHtml;
    if (driverSchoolPracticeConfirmHtml) driverSchoolPracticeConfirmWrap.innerHTML = driverSchoolPracticeConfirmWrap.innerHTML.split('</svg>')[0] + '</svg>' + driverSchoolPracticeConfirmHtml;
    if (newbieClothesHtml) newbieClothesWrap.innerHTML = newbieClothesHtml;
    if (apartmentsHouseMenuHtml) apartmentsHouseMenuWrap.innerHTML = apartmentsHouseMenuHtml;
    if (apartmentsMenuHtml) apartmentsMenuWrap.innerHTML = apartmentsMenuHtml;
    if (apartmentsElevatorHtml) apartmentsElevatorWrap.innerHTML = apartmentsElevatorHtml;
    if (apartmentsDoorMenuHtml) apartmentsDoorMenuWrap.innerHTML = apartmentsDoorMenuHtml;
    if (houseMenuHtml) houseMenuWrap.innerHTML = houseMenuHtml;
    if (playerTradeHtml) playerTradeWrap.innerHTML = playerTradeHtml;
    if (furnitureShopHtml) furnitureShopWrap.innerHTML = furnitureShopHtml;
    if (furniturePlacementHtml) furniturePlacementWrap.innerHTML = furniturePlacementHtml;
    if (taxiListMenuHtml) taxiListMenuWrap.innerHTML = taxiListMenuHtml;
    if (taxiAcceptMenuHtml) taxiAcceptMenuWrap.innerHTML = taxiAcceptMenuHtml;
    if (taxiEndWorkHtml) taxiEndWorkWrap.innerHTML = taxiEndWorkHtml;
    if (realEstateAgencyMenuHtml) realEstateAgencyMenuWrap.innerHTML = realEstateAgencyMenuWrap.innerHTML.split('</svg>')[0] + '</svg>' + realEstateAgencyMenuHtml;

    container.appendChild(embedded);
    container.appendChild(invWrap);
    container.appendChild(shopWrap);
    container.appendChild(bankWrap);
    container.appendChild(pedTalkWrap);
    container.appendChild(barbershopWrap);
    container.appendChild(shopClothesWrap);
    container.appendChild(shopTattoWrap);
    container.appendChild(animMenuWrap);
    container.appendChild(shopWeaponWrap);
    container.appendChild(factionGangWorkshopWrap);
    container.appendChild(orgContractsWrap);
    container.appendChild(mazeBankArenaWrap);
    container.appendChild(factionClothesWrap);
    container.appendChild(factionGovLockerWrap);
    container.appendChild(bizInfoWrap);
    container.appendChild(factionMafiaWarWrap);
    container.appendChild(businessWrap);
    container.appendChild(factionNewsEditWrap);
    container.appendChild(factionNewsBossWrap);
    container.appendChild(driverSchoolTextWrap);
    container.appendChild(driverSchoolTestWrap);
    container.appendChild(driverSchoolTheoryConfirmWrap);
    container.appendChild(driverSchoolPracticeConfirmWrap);
    container.appendChild(newbieClothesWrap);
    container.appendChild(apartmentsHouseMenuWrap);
    container.appendChild(apartmentsMenuWrap);
    container.appendChild(apartmentsElevatorWrap);
    container.appendChild(apartmentsDoorMenuWrap);
    container.appendChild(houseMenuWrap);
    container.appendChild(playerTradeWrap);
    container.appendChild(furnitureShopWrap);
    container.appendChild(furniturePlacementWrap);
    container.appendChild(taxiListMenuWrap);
    container.appendChild(taxiAcceptMenuWrap);
    container.appendChild(taxiEndWorkWrap);
    container.appendChild(realEstateAgencyMenuWrap);

    const atmHost = document.getElementById('lifehudAtmHost') || container;
    atmHost.appendChild(atmWrap);

    await loadScript(LIB_BASE + 'jquery.js');
    await loadScript(BASE + 'lib/Chart.min.js');
    await loadScript(LIB_BASE + 'vue.js');
    await loadScript(LIB_BASE + 'rage-rpc.min.js');
    await loadScript(BASE + 'neptune-bridge.js');
    // Catalog before productMeta (meta reads SHOP247_DAMP_CATALOG).
    await loadScript(BASE + '24_7Shop/shop247DampCatalog.js');
    await loadScript(BASE + '24_7Shop/shop247ProductMeta.js');
    await Promise.all([
        loadScript(BASE + 'lib/preventSelection.js'),
        loadScript(BASE + 'FracMenu/js/menuManager.js'),
        loadScript(BASE + 'FracMenu/js/mockData.js'),
        loadScript(BASE + 'OrgMenu/js/orgMockData.js'),
        loadScript(BASE + '24_7Shop/shop247MockData.js'),
        loadScript(BASE + 'Inventory/itemsMeta.js'),
        loadScript(BASE + 'Inventory/inventoryMockData.js'),
        loadScript(BASE + 'lib/rangeslider.min.js'),
        loadScript(BASE + 'shop_barbershop/barbershopPayload.js'),
        loadScript(BASE + 'shop_clothes/clothesPayload.js'),
        loadScript(BASE + 'shop_tatto/tattooPayload.js'),
        loadScript(BASE + 'animMenu/animMenuPayload.js'),
    ]);
    await Promise.all([
        loadScript(BASE + 'FracMenu/js/fracMenu.js'),
        loadScript(BASE + 'OrgMenu/js/orgMenu.js'),
        loadScript(BASE + 'Documents/js/playerDocument.js'),
        loadScript(BASE + 'PlayerDialog/dialog.js'),
        loadScript(BASE + '24_7Shop/shop247.js'),
        loadScript(BASE + 'Inventory/inventoryPopups.js'),
        loadScript(BASE + 'Inventory/inventoryWeaponUtils.js?v=lifehud118'),
        loadScript(BASE + 'Inventory/inventory.js?v=lifehud118'),
        loadScript(BASE + 'shop_barbershop/shop_barbershop.js'),
        loadScript(BASE + 'shop_clothes/shop_clothes.js'),
        loadScript(BASE + 'shop_tatto/shop_tatto.js'),
        loadScript(BASE + 'animMenu/animMenu.js'),
    ]);
    await loadStyle(BASE + 'driverSchool/driverSchool_dialog.css');
    await loadStyle(BASE + 'newbieClothes/newbieClothes.css');
    await loadStyle(BASE + 'playerTrade/playerInventory-slots.css?v=20260719trade5');
    await loadStyle(BASE + 'playerTrade/playerTrade.css?v=20260719trade5');
    await loadStyle(BASE + 'GMenu/css/yk-text.css');
    await loadStyle(BASE + 'listMenu/listMenu.css');
    await loadStyle(BASE + 'taxiEndWork/taxiEndWork.css');
    await Promise.all([
        loadScript(BASE + 'atm/atm.js'),
        loadScript(BASE + 'bank/bank.js'),
        loadScript(BASE + 'pedTalk/pedTalk.js'),
        loadScript(BASE + 'shop_weapon/shop_weapon.js'),
        loadScript(BASE + 'faction_gang_workshop/faction_gang_workshop.js'),
        loadScript(BASE + 'orgContracts/orgContracts.js'),
        loadScript(BASE + 'mazeBankArena/mazeBankArena.js'),
        loadScript(BASE + 'faction_clothes/faction_clothes.js'),
        loadScript(BASE + 'faction_gov_locker/faction_gov_locker.js'),
        loadScript(BASE + 'biz_info/biz_info.js'),
        loadScript(BASE + 'faction_mafia_war/faction_mafia_war.js'),
        loadScript(BASE + 'business/business.js'),
        loadScript(BASE + 'faction_news_edit/faction_news_edit.js'),
        loadScript(BASE + 'faction_news_boss/faction_news_boss.js'),
        loadScript(BASE + 'driverSchool/driverSchool_text.js'),
        loadScript(BASE + 'driverSchool/driverSchool_test.js'),
        loadScript(BASE + 'driverSchool/driverSchool_theoryConfirm.js'),
        loadScript(BASE + 'driverSchool/driverSchool_practiceConfirm.js'),
        loadScript(BASE + 'newbieClothes/newbieClothes.js'),
        loadScript(BASE + 'apartmentsHouseMenu/apartmentsHouseMenu.js'),
        loadScript(BASE + 'apartmentsMenu/apartmentsMenu.js'),
        loadScript(BASE + 'apartmentsElevator/apartmentsElevator.js'),
        loadScript(BASE + 'apartmentsDoorMenu/apartmentsDoorMenu.js'),
        loadScript(BASE + 'houseMenu/houseMenu.js'),
        loadScript(BASE + 'furnitureShop/furnitureShop.js'),
        loadScript(BASE + 'furniturePlacement/furniturePlacement.js'),
        loadScript(BASE + 'listMenu/listMenu.js'),
        loadScript(BASE + 'taxiListMenu/taxiListMenu.js'),
        loadScript(BASE + 'taxiAcceptMenu/taxiAcceptMenu.js'),
        loadScript(BASE + 'taxiEndWork/taxiEndWork.js'),
        loadScript(BASE + 'realEstateAgencyMenu/realEstateAgencyMenu.js'),
    ]);
    await loadScript(BASE + 'playerTrade/playerTrade.js?v=20260719trade5');

    if (typeof factionMenu !== 'undefined') window.factionMenu = factionMenu;
    if (typeof organizationMenu !== 'undefined') window.organizationMenu = organizationMenu;
    if (typeof playerDocumentMenu !== 'undefined') window.playerDocumentMenu = playerDocumentMenu;

    invWrap.classList.remove('inventory-center-mode');
    if (typeof window.applyInventoryLayoutMode === 'function') {
        window.applyInventoryLayoutMode(false);
    }

    window.__lifeHudCloseNewbieClothes = () => {
        if (typeof window.lifeHud_menuClose === 'function') window.lifeHud_menuClose('newbie_clothes');
    };

    if (typeof window.initLifeHudAtmMenu === 'function') {
        window.initLifeHudAtmMenu();
    }

    if (typeof window.__lifeHudNeptunePatch === 'function') {
        window.__lifeHudNeptunePatch();
    }

    window.__lifeHudMenusInit = true;
    return true;
    })().catch((e) => {
        console.error('[LifeHud] menu init failed', e);
        window.__lifeHudMenusInit = false;
        return false;
    }).finally(() => {
        window.__lifeHudMenusInitPromise = null;
    });

    return window.__lifeHudMenusInitPromise;
}

export { BASE, loadStyle, loadScript, fetchText };
