const APARTMENT_CLASS_NAMES = ['Эконом', 'Стандарт', 'Комфорт', 'Люкс', 'Премиум'];
const APARTMENT_DOOR_BUTTON_COLORS = ['green', 'purple', 'default'];

function formatApartmentDoorMoney(value) {
    const num = parseInt(value, 10) || 0;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function showApartmentDoorMenuWrapper() {
    const wrap = document.getElementById('apartmentsDoorMenuWrapper');
    if (!wrap) return false;
    wrap.style.display = 'flex';
    wrap.style.pointerEvents = 'auto';
    wrap.style.visibility = 'visible';
    wrap.style.opacity = '1';
    wrap.classList.add('apartment-door-open');
    document.body.classList.add('lifehud-embedded-menu-front');
    return true;
}

const apartmentsDoorMenu = new MenuManager('apartmentsDoorMenu', {
    data: {
        number: 1,
        type: '',
        parkingSlots: 0,
        parkingBase: 0,
        maxResidents: 6,
        price: 0,
        tax: 0,
        owner: '-',
        residents: [],
        showPrice: true,
        buttons: ['Купить', 'Посмотреть', 'Закрыть'],
    },
    computed: {
        headerText() {
            return `КВАРТИРА #${this.number}`;
        },
    },
    methods: {
        formatMoney(value) {
            return formatApartmentDoorMoney(value);
        },
        onButton(index) {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('__client_apartmentsDoorMenu_action', String(index));
            }
            this.currentMenu.close();
        },
        buttonClass(index) {
            return APARTMENT_DOOR_BUTTON_COLORS[index] || 'default';
        },
    },
    load(a) {
        let data = a;
        if (typeof a === 'string') {
            try {
                data = JSON.parse(a);
            } catch (e) {
                data = {};
            }
        }
        data = data && typeof data === 'object' ? data : {};

        this.number = data.number != null ? data.number : ((data.unitIndex || 0) + 1);
        this.type = data.type || data.className || APARTMENT_CLASS_NAMES[data.classType] || 'Стандарт';
        this.parkingSlots = data.parkingSlots != null ? data.parkingSlots : (data.hasGarage ? 2 : 0);
        this.parkingBase = data.parkingBase != null ? data.parkingBase : this.parkingSlots;
        this.maxResidents = data.maxResidents != null ? data.maxResidents : 6;
        this.price = data.price != null ? data.price : 0;
        this.tax = data.tax != null ? data.tax : 0;
        this.owner = data.owner != null ? data.owner : '-';
        this.residents = Array.isArray(data.residents) ? data.residents : [];
        this.buttons = Array.isArray(data.buttons) && data.buttons.length
            ? data.buttons
            : ['Купить', 'Посмотреть', 'Закрыть'];
        this.showPrice = data.showPrice !== false && this.owner === '-';
        showApartmentDoorMenuWrapper();
    },
    close() {
        const wrap = document.getElementById('apartmentsDoorMenuWrapper');
        if (wrap) {
            wrap.style.display = 'none';
            wrap.style.pointerEvents = 'none';
            wrap.classList.remove('apartment-door-open');
        }
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'apartmentsDoorMenu');
        }
    },
    mounted() {},
});

window.apartmentsDoorMenu = apartmentsDoorMenu;
