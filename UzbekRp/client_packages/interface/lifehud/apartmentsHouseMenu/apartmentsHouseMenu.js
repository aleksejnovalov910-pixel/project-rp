const APARTMENT_IMAGE_BASE = 'package://interface/lifehud/apartments/images/';
const APARTMENT_IMAGE_FALLBACK = `${APARTMENT_IMAGE_BASE}default.jpg`;
const APARTMENT_CLASS_NAMES = ['Эконом', 'Стандарт', 'Комфорт', 'Люкс', 'Премиум'];

function formatApartmentHouseMoney(value) {
    const num = parseInt(value, 10) || 0;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function getApartmentImageUrl(imageId) {
    const id = String(imageId == null || imageId === '' ? 'default' : imageId).trim();
    if (!id || id === 'default') return APARTMENT_IMAGE_FALLBACK;
    // Accept "1", "1.jpg", or a full URL from older dumps.
    if (/^https?:\/\//i.test(id)) return id;
    const file = id.endsWith('.jpg') || id.endsWith('.png') ? id : `${id}.jpg`;
    return `${APARTMENT_IMAGE_BASE}${file}`;
}

const apartmentsHouseMenu = new MenuManager('apartmentsHouseMenu', {
    data: {
        id: 0,
        name: '',
        street: '',
        image: '',
        imageUrl: APARTMENT_IMAGE_FALLBACK,
        priceList: [],
        free: 0,
    },
    methods: {
        formatPrice(value) {
            return formatApartmentHouseMoney(value);
        },
        enter() {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('__client_apartmentsHouseMenu_enter', this.id);
            } else {
                this.currentMenu.close();
            }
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
        if (Array.isArray(data)) {
            this.id = data[0];
            this.name = data[1];
            this.street = data[2];
            this.image = data[3];
            this.free = data[4];
            this.priceList = this.normalizePriceList(data[5] || []);
        } else if (data && typeof data === 'object') {
            this.id = data.id != null ? data.id : 0;
            this.name = data.name || '';
            this.street = data.street || '';
            this.image = data.image || String(data.id || '1');
            this.free = data.free != null ? data.free : 0;
            this.priceList = this.normalizePriceList(data.priceList || []);
        }
        this.imageUrl = getApartmentImageUrl(this.image);
    },
    normalizePriceList(list) {
        if (!Array.isArray(list)) return [];
        return list.map((item, index) => {
            if (Array.isArray(item)) return item;
            return [APARTMENT_CLASS_NAMES[index] || 'Класс', item];
        });
    },
    close() {
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'apartmentsHouseMenu');
        }
    },
    mounted() {},
});

window.apartmentsHouseMenu = apartmentsHouseMenu;
