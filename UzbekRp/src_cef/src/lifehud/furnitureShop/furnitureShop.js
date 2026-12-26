const FURNITURE_IMAGE_BASES = [
    'http://files.gta5rp.com/FurnitureObjects/',
    'https://files.gta5rp.com/FurnitureObjects/',
    'https://cdn-ra3.ragemp.su/cloud/inventoryItems/furniture/',
];

function normalizeFurnitureModel(hashName) {
    return String(hashName || '').trim().toLowerCase();
}

const furnitureShopMenu = new MenuManager('furniture_shop', {
    data: {
        currentList: '',
        list: [],
        selectedItem: -1,
        estateType: -1,
        imageAttempts: {},
    },
    methods: {
        imageUrl(hashName, baseIndex) {
            const model = normalizeFurnitureModel(hashName);
            if (!model) return '';
            const attempt = Number.isInteger(baseIndex)
                ? baseIndex
                : (this.imageAttempts[model] || 0);
            const base = FURNITURE_IMAGE_BASES[attempt] || FURNITURE_IMAGE_BASES[0];
            return `${base}${model}.png?fa=${attempt}`;
        },
        itemImageStyle(hashName) {
            const url = this.imageUrl(hashName);
            if (!url) return { visibility: 'hidden' };
            return {
                backgroundImage: `url("${url}")`,
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
            };
        },
        setImageAttempt(model, attempt) {
            if (typeof Vue !== 'undefined' && typeof Vue.set === 'function') {
                Vue.set(this.imageAttempts, model, attempt);
                return;
            }
            this.imageAttempts[model] = attempt;
        },
        onItemImageError(event, hashName) {
            const model = normalizeFurnitureModel(hashName);
            if (!model) return;

            const next = (this.imageAttempts[model] || 0) + 1;
            if (next >= FURNITURE_IMAGE_BASES.length) return;

            this.setImageAttempt(model, next);

            const wrap = event && event.target && event.target.parentElement;
            const bg = wrap && wrap.querySelector('.furnituteShop-item-image-bg');
            if (bg) {
                Object.assign(bg.style, this.itemImageStyle(hashName));
            }
            if (event && event.target) {
                event.target.src = this.imageUrl(hashName, next);
            }
        },
        preloadFurnitureImages() {
            const items = Array.isArray(this.list) ? this.list : [];
            let index = 0;

            const probeImage = (item, attempt) => {
                const model = normalizeFurnitureModel(item.hashName);
                if (!model || attempt >= FURNITURE_IMAGE_BASES.length) return;

                const probe = new Image();
                probe.onload = () => {
                    this.setImageAttempt(model, attempt);
                };
                probe.onerror = () => {
                    probeImage(item, attempt + 1);
                };
                probe.src = this.imageUrl(item.hashName, attempt);
            };

            const loadBatch = () => {
                const batch = items.slice(index, index + 3);
                index += 3;
                batch.forEach((item) => probeImage(item, 0));
                if (index < items.length) {
                    setTimeout(loadBatch, 150);
                }
            };

            loadBatch();
        },
        buy(buyType) {
            const item = this.list[this.selectedItem];
            if (!item) return;
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('client.furniture.shop.buy', item.name, buyType, this.estateType, item.hashName || '', item.price || 0);
            }
            this.selectedItem = -1;
        },
        keyHandler(e) {
            if (e.which === 27) this.currentMenu.close();
        },
    },
    load(data) {
        this.estateType = (data && typeof data.estateType === 'number') ? data.estateType : -1;
        this.currentList = data.currentList || '';
        this.list = Array.isArray(data.list) ? data.list : [];
        this.selectedItem = -1;
        this.imageAttempts = {};
        if (this._keyHandlerBound) document.removeEventListener('keyup', this._keyHandlerBound);
        this._keyHandlerBound = this.keyHandler.bind(this);
        document.addEventListener('keyup', this._keyHandlerBound);
        if (this.$nextTick) {
            this.$nextTick(() => this.preloadFurnitureImages());
        } else {
            setTimeout(() => this.preloadFurnitureImages(), 0);
        }
    },
    close() {
        if (this._keyHandlerBound) {
            document.removeEventListener('keyup', this._keyHandlerBound);
            this._keyHandlerBound = null;
        }
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client.furniture.shop.close');
        }
    },
});

window.furnitureShopMenu = furnitureShopMenu;
