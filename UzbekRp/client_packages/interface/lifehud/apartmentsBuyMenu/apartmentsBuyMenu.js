function showApartmentsBuyWrapper(show) {
    const wrap = document.getElementById('apartmentsBuyMenuWrapper');
    if (!wrap) return;
    wrap.style.display = show ? 'flex' : 'none';
    wrap.style.pointerEvents = show ? 'auto' : 'none';
    wrap.style.visibility = show ? 'visible' : 'hidden';
    wrap.style.opacity = show ? '1' : '0';
    if (show) {
        document.body.classList.add('lifehud-embedded-menu-front');
    }
}

function formatApartmentMoney(value) {
    const num = parseInt(value, 10) || 0;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

const apartmentsBuyMenu = new MenuManager('apartmentsBuyMenu', {
    data: {
        id: 0,
        name: '',
        buildingName: '',
        street: '',
        className: '',
        price: 0,
        tax: 0,
        hasGarage: false,
    },
    methods: {
        formatMoney(value) {
            return formatApartmentMoney(value);
        },
        buy() {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('__client_apartmentsBuyMenu_action', 'buy');
            }
            this.currentMenu.close();
        },
        preview() {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('__client_apartmentsBuyMenu_action', 'int');
            }
            this.currentMenu.close();
        },
    },
    load(a) {
        const data = Array.isArray(a) ? a[0] : a;
        const parsed = typeof data === 'string' ? JSON.parse(data) : (data || {});
        this.id = parsed.id != null ? parsed.id : 0;
        this.name = parsed.name || `Квартира №${(parsed.unitIndex || 0) + 1}`;
        this.buildingName = parsed.buildingName || '';
        this.street = parsed.street || '';
        this.className = parsed.className || '';
        this.price = parsed.price != null ? parsed.price : 0;
        this.tax = parsed.tax != null ? parsed.tax : 0;
        this.hasGarage = !!parsed.hasGarage;
        showApartmentsBuyWrapper(true);
    },
    close() {
        showApartmentsBuyWrapper(false);
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'apartmentsBuyMenu');
        }
    },
    mounted() {},
});

window.apartmentsBuyMenu = apartmentsBuyMenu;
