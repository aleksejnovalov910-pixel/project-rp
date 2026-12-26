var HOUSE_GARAGE_TIERS = {
    1: { slots: 1, hasGarage: false },
    2: { slots: 2, hasGarage: true },
    6: { slots: 6, hasGarage: true },
    10: { slots: 10, hasGarage: true }
};

var HOUSE_CLASS_BY_KEY = {
    N: { name: 'Эконом', parkingBase: 1 },
    D: { name: 'Стандарт', parkingBase: 2 },
    C: { name: 'Комфорт', parkingBase: 6 },
    B: { name: 'Престиж', parkingBase: 10 }
};

var HOUSE_CLASS_BY_NAME = {
    'Эконом': 'N',
    'Стандарт': 'D',
    'Комфорт': 'C',
    'Престиж': 'B',
    'Премиум': 'B'
};

var doorMenuClickLock = false;

function decodeDialogMarkup(text) {
    return String(text || '')
        .replace(/{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g, '<font color="#$1">')
        .replace(/{SF}/g, '<font color="#6B7CA4">')
        .replace(/{SC}/g, '<font color="#fff">')
        .replace(/<t>/g, '&#9;')
        .replace(/\t/g, '')
        .replace(/\n/g, '<br>')
        .trim();
}

function formatHouseDoorMoney(value) {
    var num = parseInt(value, 10) || 0;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatHouseOwner(value) {
    if (value == null) return '-';
    var text = String(value).trim();
    return text || '-';
}

function resolveHouseClass(data) {
    var d = data || {};
    if (d.classKey && HOUSE_CLASS_BY_KEY[d.classKey]) {
        return HOUSE_CLASS_BY_KEY[d.classKey];
    }
    if (d.className && HOUSE_CLASS_BY_NAME[d.className]) {
        return HOUSE_CLASS_BY_KEY[HOUSE_CLASS_BY_NAME[d.className]];
    }
    if (d.type && HOUSE_CLASS_BY_NAME[d.type]) {
        return HOUSE_CLASS_BY_KEY[HOUSE_CLASS_BY_NAME[d.type]];
    }
    return HOUSE_CLASS_BY_KEY.D;
}

function resolveHouseParking(data, houseClass) {
    var d = data || {};
    var tier = null;

    if (d.garageTier != null && HOUSE_GARAGE_TIERS[d.garageTier]) {
        tier = HOUSE_GARAGE_TIERS[d.garageTier];
    } else if (d.parkingBase != null && HOUSE_GARAGE_TIERS[d.parkingBase]) {
        tier = HOUSE_GARAGE_TIERS[d.parkingBase];
    } else if (houseClass && HOUSE_GARAGE_TIERS[houseClass.parkingBase]) {
        tier = HOUSE_GARAGE_TIERS[houseClass.parkingBase];
    } else {
        tier = HOUSE_GARAGE_TIERS[2];
    }

    var parkingBase = d.parkingBase != null ? d.parkingBase : tier.slots;
    var parkingSlots = d.parkingSlots != null ? d.parkingSlots : parkingBase;
    var hasGarage = d.hasGarage;

    if (hasGarage == null) {
        hasGarage = tier.hasGarage && parkingBase > 1;
    }

    return {
        parkingSlots: parkingSlots,
        parkingBase: parkingBase,
        hasGarage: hasGarage
    };
}

function buildHouseResidentsLine(residents) {
    if (!residents || !residents.length) return '';
    return residents.join('<br>');
}

function buildHouseDoorButtons(data) {
    var d = data || {};
    if (Array.isArray(d.buttons) && d.buttons.length) {
        return d.buttons.slice();
    }

    var isOwned = d.owner && formatHouseOwner(d.owner) !== '-';
    if (!isOwned) {
        return ['Купить', 'Посмотреть', 'Закрыть'];
    }

    var parkingInfo = resolveHouseParking(d, resolveHouseClass(d));
    var buttons = ['Войти'];
    if (parkingInfo.hasGarage) {
        buttons.push('Гараж');
    }
    if (d.canHackDoor) {
        buttons.push('Взломать дверь');
    }
    buttons.push('Закрыть');
    return buttons;
}

function buildHouseDoorButtonColors(buttons) {
    var colors = [];
    for (var i = 0; i < buttons.length; i++) {
        var label = buttons[i];
        if (label === 'Войти' || label === 'Купить') colors.push('green');
        else if (label === 'Гараж' || label === 'Посмотреть') colors.push('purple');
        else if (label === 'Взломать дверь') colors.push('orange');
        else colors.push('');
    }
    return colors;
}

function buildHouseDoorDialog(data) {
    var d = data || {};
    var houseClass = resolveHouseClass(d);
    var parkingInfo = resolveHouseParking(d, houseClass);
    var number = d.number != null ? d.number : (d.id != null ? d.id : 0);
    var parking = parkingInfo.parkingSlots;
    var parkingBase = parkingInfo.parkingBase;
    var owner = formatHouseOwner(d.owner);
    var residentsLine = buildHouseResidentsLine(d.residents);
    var isOwned = owner !== '-';
    var doorsClosed = d.doorsClosed != null ? d.doorsClosed : (d.door != null ? !!d.door : true);
    var doorsText = doorsClosed ? 'Закрыты' : 'Открыты';
    var priceLabel = isOwned ? 'Гос. цена' : 'Цена';
    var priceValue = d.price != null ? d.price : 0;
    var tax = d.tax != null ? d.tax : 0;
    var maxResidents = d.maxResidents != null ? d.maxResidents : 6;

    var raw =
        '{SF}Класс: {SC}' + (d.className || d.type || houseClass.name) + '<br>' +
        '{SF}Парковочных мест: {SC}' + parking + ' (базово ' + parkingBase + ')<br>' +
        '{SF}Можно поселить людей: {SC}' + maxResidents + '<br>' +
        '{SF}' + priceLabel + ': {SC}' + formatHouseDoorMoney(priceValue) + ' $<br>' +
        '{SF}Налог: {SC}' + formatHouseDoorMoney(tax) + ' $<br>' +
        '{SF}Владелец: {SC}' + owner + '<br>';

    if (isOwned) {
        raw += '{SF}Проживают:<br>' + (residentsLine ? residentsLine + '<br>' : '');
        raw += '{SF}Двери: {SC}' + doorsText + '<br>';
    } else {
        raw += '{SF}Проживают:<br>';
    }

    raw += '{V_BTN}';

    var buttons = buildHouseDoorButtons(d);
    var colors = buildHouseDoorButtonColors(buttons);
    var btns = '';
    for (var i = 0; i < buttons.length; i++) {
        btns +=
            '<button class="dialog-btn yk-btn ' + (colors[i] || '') +
            ' s-18 list-mt-10" tabindex="-1" data-action="' + i + '">' + buttons[i] + '</button>';
    }

    var header = d.header || (isOwned ? 'ИНФОРМАЦИЯ О ДОМЕ' : 'ДОМ #' + number);
    var subHeader = isOwned ? 'Дом #' + number : '';

    return {
        type: 'MSG',
        header: header,
        subHeader: subHeader,
        content: '<div>' + decodeDialogMarkup(raw.replace('{V_BTN}', '')) + '</div>',
        buttonsHtml: btns,
        options: {
            btnVerticalMode: true,
            textAlignLeft: false,
            widthLarge: false
        }
    };
}

function fireHouseDoorMenuAction(index) {
    if (doorMenuClickLock) return;
    doorMenuClickLock = true;
    setTimeout(function () {
        doorMenuClickLock = false;
    }, 500);

    try {
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('__client_housesDoorMenu_action', String(index));
        }
    } catch (e) {}
}

function bootHouseDoorDialog(data) {
    var dialog = buildHouseDoorDialog(data);
    var contentEl = document.getElementById('dialog-content');
    var buttonsEl = document.getElementById('dialog-buttons-area');
    var contentAreaEl = document.getElementById('dialog-content-area');
    var blockEl = document.getElementById('dialog-block');

    if (!contentEl || !buttonsEl || !blockEl) return;

    var headerText = dialog.header;
    if (dialog.subHeader) {
        headerText += '<br><span style="font-size:16px;color:#fff;text-transform:none;">' + dialog.subHeader + '</span>';
    }

    document.getElementById('dialog-header').innerHTML = headerText;
    contentAreaEl.innerHTML = dialog.content;
    buttonsEl.innerHTML = dialog.buttonsHtml;

    contentEl.classList.add('buttons-vertical-mode');
    buttonsEl.classList.add('buttons-vertical-mode');
    blockEl.style.display = 'inline-block';

    $('.dialog-btn').off('click').on('click', function (e) {
        e.preventDefault();
        fireHouseDoorMenuAction(e.currentTarget.getAttribute('data-action') || e.currentTarget.id);
    });
}

function hideHouseDoorDialog() {
    var blockEl = document.getElementById('dialog-block');
    if (blockEl) blockEl.style.display = 'none';
}

window.buildHouseDoorDialog = buildHouseDoorDialog;
window.bootHouseDoorDialog = bootHouseDoorDialog;
window.hideHouseDoorDialog = hideHouseDoorDialog;
window.fireHouseDoorMenuAction = fireHouseDoorMenuAction;
