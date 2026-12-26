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



function formatMoney(value) {

    const num = parseInt(value, 10) || 0;

    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

}



const APARTMENT_CLASS_NAMES = ['Эконом', 'Стандарт', 'Комфорт', 'Люкс', 'Премиум'];



let doorMenuClickLock = false;



function fireDoorMenuAction(index) {

    if (doorMenuClickLock) return;

    doorMenuClickLock = true;

    setTimeout(function () {

        doorMenuClickLock = false;

    }, 500);



    const id = String(index);

    try {

        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {

            mp.trigger('__client_apartmentsDoorMenu_action', id);

        }

    } catch (e) {}

}



window.fireDoorMenuAction = fireDoorMenuAction;



function resolveClassName(data) {

    if (data.type || data.className) {

        return data.type || data.className;

    }

    const classType = parseInt(data.classType, 10);

    if (!Number.isNaN(classType) && classType >= 0 && classType < APARTMENT_CLASS_NAMES.length) {

        return APARTMENT_CLASS_NAMES[classType];

    }

    return 'Стандарт';

}



function buildApartmentDoorDialog(data) {

    const d = data || {};

    const num = d.number != null ? d.number : ((d.unitIndex || 0) + 1);

    const parking = d.parkingSlots != null ? d.parkingSlots : (d.parkingBase != null ? d.parkingBase : 0);

    const parkingBase = d.parkingBase != null ? d.parkingBase : parking;

    const maxResidents = d.maxResidents != null ? d.maxResidents : 6;

    const price = d.price != null ? d.price : 0;

    const tax = d.tax != null ? d.tax : 0;

    const owner = d.owner != null ? d.owner : '-';

    const showPrice = d.showPrice !== false && owner === '-';

    let residentsLine = '';



    if (Array.isArray(d.residents) && d.residents.length) {

        residentsLine = d.residents.join('<br>');

    }



    let raw =

        '{SF}Тип: {SC}' + resolveClassName(d) + '<br>' +

        '{SF}Парковочных мест: {SC}' + parking + ' (базово ' + parkingBase + ')<br>' +

        '{SF}Можно поселить людей: {SC}' + maxResidents + '<br>';



    if (showPrice) {

        raw += '{SF}Цена: {SC}' + formatMoney(price) + '$<br>';

    }



    raw +=

        '{SF}Налог: {SC}' + formatMoney(tax) + '$<br>' +

        '{SF}Владелец: {SC}' + owner + '<br>' +

        '{SF}Проживают:<br>' +

        (residentsLine ? residentsLine + '<br>' : '');



    const content = '<div>' + decodeDialogMarkup(raw) + '</div>';

    const buttons = Array.isArray(d.buttons) && d.buttons.length

        ? d.buttons

        : ['Купить', 'Посмотреть', 'Закрыть'];

    const colors = ['green', 'purple', ''];

    let btns = '';



    for (let i = 0; i < buttons.length; i++) {

        btns +=

            '<button type="button" class="dialog-btn yk-btn ' + (colors[i] || '') +

            ' s-18 list-mt-10" tabindex="-1" id="' + i + '" data-action="' + i +

            '" onclick="fireDoorMenuAction(' + i + ')">' + buttons[i] + '</button>';

    }



    return {

        type: 'MSG',

        header: 'КВАРТИРА #' + num,

        content: content,

        buttonsHtml: btns,

        options: {

            btnVerticalMode: true,

            textAlignLeft: false,

            widthLarge: false,

        },

    };

}



function bootApartmentDoorDialog(data) {

    const dialog = buildApartmentDoorDialog(data);

    const contentEl = document.getElementById('dialog-content');

    const buttonsEl = document.getElementById('dialog-buttons-area');

    const contentAreaEl = document.getElementById('dialog-content-area');

    const blockEl = document.getElementById('dialog-block');



    if (!contentEl || !buttonsEl || !blockEl) return;



    document.getElementById('dialog-header').innerHTML = '';

    contentAreaEl.innerHTML = '';

    buttonsEl.innerHTML = '';



    contentEl.classList.remove('buttons-vertical-mode', 'dialog-content-left');

    buttonsEl.classList.remove('buttons-vertical-mode');

    contentAreaEl.classList.remove('width-large');



    document.getElementById('dialog-header').innerHTML = dialog.header;

    contentAreaEl.innerHTML = dialog.content;

    buttonsEl.innerHTML = dialog.buttonsHtml;



    if (dialog.options.btnVerticalMode) {

        contentEl.classList.add('buttons-vertical-mode');

        buttonsEl.classList.add('buttons-vertical-mode');

    }



    if (dialog.options.textAlignLeft) {

        contentEl.classList.add('dialog-content-left');

    }



    if (dialog.options.widthLarge) {

        contentAreaEl.classList.add('width-large');

    }



    blockEl.style.display = 'inline-block';



    $('.dialog-btn').off('click').on('click', function (e) {

        e.preventDefault();

        fireDoorMenuAction(e.currentTarget.getAttribute('data-action') || e.currentTarget.id);

    });

}



function hideApartmentDoorDialog() {

    const blockEl = document.getElementById('dialog-block');

    if (blockEl) blockEl.style.display = 'none';

}



window.bootApartmentDoorDialog = bootApartmentDoorDialog;

window.hideApartmentDoorDialog = hideApartmentDoorDialog;


