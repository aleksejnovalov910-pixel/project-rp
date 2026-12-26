import { translateText } from 'lang';

const HIDDEN_ENTER_HINTS = new Set(['PortPoint', 'SellPort', 'ConstructionPoints']);

function stripActionPrefix(action) {
    if (!action) return '';
    if (action.startsWith('Нажмите, чтобы ')) return action.slice(15);
    if (action.startsWith('Нажмите чтобы ')) return action.slice(14);
    if (action.startsWith('Нажмите ')) return action.slice(8);
    return action;
}

function cleanHintText(text) {
    let action = stripActionPrefix(String(text || ''));
    const unknownMatch = action.match(/^Неизвестный ключ [^.]+\.(.+)$/);
    if (unknownMatch) action = unknownMatch[1];
    return action;
}

export function getEnterHints() {
    return {
        Warehouse: translateText('player2', 'Открыть склад'),
        DriveSchool: translateText('player2', 'Открыть меню автошколы'),
        RentCar: translateText('player2', 'Открыть меню аренды'),
        Festive: translateText('player2', 'Открыть обмен Coin'),
        SaluteShop: translateText('player2', 'Открыть магазин фейерверков'),
        BlackMarket: translateText('player2', 'Открыть чёрный рынок'),
        EvanShop: translateText('player2', 'Поговорить с Эваном'),
        BruceShop: translateText('player2', 'Поговорить с Брюсом'),
        EdAppearanceShop: translateText('player2', 'Поговорить с Эдом'),
        SolNewLifeShop: translateText('player2', 'Поговорить с Солом'),
        JacobHouseRobbery: translateText('player2', 'Поговорить с Джейкобом'),
        FortZancudoEmpPanel: translateText('player2', 'взаимодействовать с электрощитком'),
        FortZancudoRepairPanel: translateText('player2', 'чинить электричество Форта Занкудо'),
        PrisonEmpPanel: translateText('player2', 'взаимодействовать с электрощитком тюрьмы'),
        PrisonRepairPanel: translateText('player2', 'чинить электричество тюрьмы'),
        TankRoyale: translateText('player2', 'Регистрация Tank Royale'),
        Casino: translateText('player2', 'двери в казино'),
        Atm: translateText('player2', 'Открыть меню банкомата'),
        BankCashier: translateText('player2', 'Поговорить с кассиром'),
        Electrician: translateText('player2', 'Переодеться'),
        Repair: translateText('player2', 'Ремонтировать транспорт'),
        SeatingArrangements: translateText('player2', 'Взаимодействовать'),
        BuyPoints: translateText('player2', 'Купить алкоголь'),
        EnterGarage: translateText('player2', 'Войти в гараж'),
        ExitGarage: translateText('player2', 'Выйти из гаража'),
        EnterHouse: [
            {
                text: translateText('player2', 'Войти в дом'),
                key: 9
            },
            {
                text: translateText('player2', 'Открыть/закрыть дом'),
                key: 39
            }
        ],
        ExitHouse: translateText('player2', 'Выйти из дома'),
        HealkitHouse: translateText('player2', 'Использовать аптечку'),
        EnterHotel: translateText('player2', 'Войти в отель'),
        ExitHotel: translateText('player2', 'Выйти из отеля'),
        CarRentHotel: translateText('player2', 'Арендовать скутер'),
        FractionCityhallBeginWorkDay: translateText('player2', 'раздевалка'),
        FractionCityhallGunMenu: translateText('player2', 'оружейный склад'),
        FractionSheriff: translateText('player2', 'раздевалка'),
        FractionPolic: translateText('player2', 'раздевалка'),
        FractionArmy: translateText('player2', 'раздевалка'),
        FractionMPRI: translateText('player2', 'раздевалка'),
        FractionPrison: translateText('player2', 'раздевалка'),
        FractionEms: translateText('player2', 'раздевалка'),
        FractionLSNews: translateText('player2', 'раздевалка'),
        GovSupplyComputer: 'сделать заказ для гос. организаций',
        JobGoPosta: translateText('player2', 'Начать работу почтальона'),
        JobGoPostaCar: translateText('player2', 'Взять рабочий транспорт'),
        TakeMoney: translateText('player2', 'Взять мешок с деньгами'),
        ChangeAutoNumber: translateText('player2', 'Открыть меню смены номеров'),
        ElectionPoint: translateText('player2', 'Открыть меню выборов'),
        Bear: translateText('player2', 'Нажмите чтобы поднять мишку'),
        ImpoundLotPed: translateText('player2', 'Поговорить с охранником штрафстоянки'),
        Parking: translateText('player2', 'Поговорить с охранником штрафстоянки'),
        PortWork: 'Поговорить с прорабом',
        Construction: 'Поговорить с прорабом',
        ConstructionPoints: 'работать',
        BoatFix: translateText('player2', 'Нажмите чтобы починить лодку'),
        buyMetro: translateText('player2', 'Купить билет'),
        exitMetro: translateText('player2', 'Для выхода'),
        Seating: translateText('player2', 'Чтобы сесть'),
        SeatingUp: translateText('player2', 'Встать'),
        OrgCreate: translateText('player2', 'зарегистрировать организацию'),
        OrgCreatePoint: translateText('player2', 'зарегистрировать организацию'),
        OrgOfficeBuy: translateText('player2', 'купить офис'),
        OrgOfficeEnter: translateText('player2', 'войти в офис'),
        OrgOfficeGarageEnter: translateText('player2', 'войти в офис'),
        OrgOfficeExit: translateText('player2', 'выйти из офиса'),
        Contracts: 'открыть контракты',
        FamilyWar: translateText('player2', 'войти в войну семей'),
        TrainingClub: 'войти', // «Нажмите E чтобы войти»
        RouletteTable: 'сесть за стол',
        CommercialRent: 'войти',
        CommercialRentExit: 'выйти',
        DriverSchoolTheory: 'сдать теорию',
        DriverSchoolTest: 'сдать теорию',
        DriveLic: 'купить лицензию',
        BusinessAction: translateText('player2', 'войти'),
        GasStation: 'заправиться',
        BusinessInfo: translateText('player2', 'посмотреть информацию'),
        MansionBuy: translateText('player2', 'купить особняк'),
        MansionEnter: translateText('player2', 'войти в особняк'),
        DonateAutoroom: translateText('player2', 'войти в автосалон'),
        EliteAutoRoom: translateText('player2', 'войти в автосалон'),
        AirAutoRoom: translateText('player2', 'войти в автосалон'),
        ApartmentEntrance: 'войти в подъезд',
        ApartmentUnit: 'осмотреть',
        ApartmentLobbyElevator: 'воспользоваться лифтом',
        ApartmentLobbyExit: 'выйти',
        ApartmentLobbyGarage: 'войти в парковку',
        ApartmentInteriorExit: 'выйти',
        ApartmentGarageExit: 'выйти',
        HouseInteriorGarage: 'войти в парковку',
        FractionFbi: translateText('player2', 'раздевалка'),
        FractionFbiLift: 'лифт',
        FractionFbiGun: 'оружейный склад',
        FractionFbiStock: 'склад',
        FractionFbiRepair: 'ремонт транспорта',
        FractionFbiWarg: 'спец. раздевалка',
        FractionGarageEnter: translateText('player2', 'войти в гараж'),
        Rieltagency: 'поговорить и посмотреть ассортимент домов',
        RieltagencyDoor: 'войти в агентство недвижимости',
        ContrabandDelivery: 'сдать контрабанду',
        PrisonTurnerWork: 'взаимодействовать со станком',
        PrisonTurnerDelivery: 'сдать деталь',
        RouletteTable: 'сесть за рулетку',
    };
}

export function resolveEnterHint(text) {
    if (text === -1 || text === '-1' || text === false || text == null) return null;

    if (typeof text !== 'string') return String(text);

    if (HIDDEN_ENTER_HINTS.has(text)) return null;

    if (text === 1 || text === '1') return null;

    const hints = getEnterHints();
    const mapped = hints[text];
    if (typeof mapped === 'string') return cleanHintText(mapped);
    if (Array.isArray(mapped) && mapped[0] && mapped[0].text) return cleanHintText(mapped[0].text);

    // Unknown script keys must not become a leftover "войти" in the street.
    if (/^[A-Z][a-zA-Z0-9]+$/.test(text)) return null;

    if (/[А-Яа-яЁё]/.test(text) || /\s/.test(text)) return cleanHintText(text) || null;

    return null;
}

const SHOP_HINT_BODY_CLASSES = [
    'shop-clothes-open',
    'shop-tatto-open',
    'barbershop-open',
    'shop-247-open',
    'shop-weapon-open',
];

function isShopHudOverlayOpen() {
    const body = document.body;
    if (!body) return false;
    if (window.__lifeHudForceHide === true) return true;
    return SHOP_HINT_BODY_CLASSES.some((name) => body.classList.contains(name));
}

function hideNotifyHelpNode(block) {
    if (!block) return;
    const keyEl = block.querySelector('#notifyHelpKey');
    const textEl = block.querySelector('#notifyHelpText');
    if (keyEl) keyEl.textContent = '';
    if (textEl) textEl.textContent = '';
    block.classList.remove('notify-help-visible');
    block.style.setProperty('display', 'none', 'important');
    block.style.setProperty('visibility', 'hidden', 'important');
    block.style.setProperty('opacity', '0', 'important');
}

function getNotifyHelpElements() {
    const host = document.getElementById('lifehudCoreHost');
    const scope = host || document;
    return {
        block: scope.querySelector('#notifyHelpBlock'),
        keyEl: scope.querySelector('#notifyHelpKey'),
        textEl: scope.querySelector('#notifyHelpText'),
    };
}

export function setNotifyHelpBlock(key, text) {
    const action = cleanHintText(text);
    if (!action || isShopHudOverlayOpen()) {
        hideNotifyHelpBlock();
        return false;
    }

    const { block, keyEl, textEl } = getNotifyHelpElements();
    if (!block || !keyEl || !textEl) {
        window.__lifeHudPendingEnterHint = { key: key || 'E', text: action };
        return false;
    }

    keyEl.textContent = key || 'E';
    textEl.textContent = action;
    block.classList.add('notify-help-visible');
    block.style.setProperty('display', 'block', 'important');
    block.style.setProperty('visibility', 'visible', 'important');
    block.style.setProperty('opacity', '1', 'important');
    delete window.__lifeHudPendingEnterHint;
    return true;
}

export function hideNotifyHelpBlock() {
    document.querySelectorAll('#notifyHelpBlock').forEach(hideNotifyHelpNode);
    delete window.__lifeHudPendingEnterHint;
}

export function flushPendingEnterHint() {
    if (isShopHudOverlayOpen()) {
        hideNotifyHelpBlock();
        return;
    }
    const pending = window.__lifeHudPendingEnterHint;
    if (!pending) return;
    setNotifyHelpBlock(pending.key, pending.text);
}

export function applyLifeHudEnterHint(text) {
    if (isShopHudOverlayOpen() || text === -1 || text === '-1' || text === false || text == null) {
        hideNotifyHelpBlock();
        return;
    }
    if (HIDDEN_ENTER_HINTS.has(text)) {
        hideNotifyHelpBlock();
        return;
    }
    const resolved = resolveEnterHint(text);
    if (!resolved) {
        hideNotifyHelpBlock();
        return;
    }
    setNotifyHelpBlock('E', resolved);
}
