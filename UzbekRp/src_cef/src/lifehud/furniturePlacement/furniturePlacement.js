const furniturePlacementMenu = new MenuManager('furniture_placement', {
    data: {
        propertyType: 0,
        items: [],
        hideMenu: false,
        clearAllObjectConfirm: false,
        waitRequest: false,
    },
    methods: {
        sellPrice(item) {
            const price = Number(item && item.price) || 0;
            return Math.floor(price * 0.75);
        },
        imageUrl(item, baseIndex) {
            const hash = String((item && (item.hashName || item.model)) || '')
                .trim()
                .toLowerCase();
            if (!hash) return '';
            const bases = [
                'https://files.gta5rp.com/FurnitureObjects/',
                'http://files.gta5rp.com/FurnitureObjects/',
                'https://cdn-ra3.ragemp.su/cloud/inventoryItems/furniture/',
            ];
            const base = bases[baseIndex || 0] || bases[0];
            return base + hash + '.png';
        },
        onItemImageError(event, item) {
            const img = event && event.target;
            if (!img) return;
            const attempt = parseInt(img.dataset.fallback || '0', 10) + 1;
            if (attempt >= 3) {
                img.style.opacity = '0.15';
                return;
            }
            img.dataset.fallback = String(attempt);
            img.src = this.imageUrl(item, attempt);
        },
        useAction(item, action) {
            if (!item || this.waitRequest) return;
            this.waitRequest = true;
            try {
                if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                    mp.trigger(
                        'client.furniture.placement.use',
                        this.propertyType,
                        item.id,
                        action
                    );
                }
                // Поставить/переместить — закрываем бар, включается editor
                if (action === 2 || (action === 1 && !item.isSet)) {
                    this.currentMenu.close();
                }
            } finally {
                this.waitRequest = false;
            }
        },
        findObject(item) {
            if (!item || !item.isSet) return;
            const x = Number(item.x);
            const y = Number(item.y);
            if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
                if (typeof serverAPI !== 'undefined' && serverAPI.notifyError) {
                    serverAPI.notifyError('Точка мебели недоступна');
                }
                return;
            }
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('clientFunc_setWaypoint', x, y);
            }
            if (typeof serverAPI !== 'undefined' && serverAPI.notifySuccess) {
                serverAPI.notifySuccess('Точка отмечена на карте');
            }
        },
        clearAllObject() {
            if (this.waitRequest) return;
            this.waitRequest = true;
            try {
                if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                    mp.trigger('client.furniture.placement.clearAll', this.propertyType);
                }
            } finally {
                this.waitRequest = false;
            }
        },
        scroll(delta) {
            const el = document.getElementById('furnitureScrollMenu');
            if (el) el.scrollLeft += delta;
        },
        keyHandler(e) {
            if (this.hideMenu) return;
            if (e.which === 27) {
                if (this.clearAllObjectConfirm) {
                    this.clearAllObjectConfirm = false;
                    return;
                }
                this.currentMenu.close();
            }
        },
    },
    load(data) {
        this.propertyType = data && data.propertyType != null ? data.propertyType : 0;
        this.items = (data && data.items) || [];
        this.hideMenu = false;
        this.clearAllObjectConfirm = false;
        this.waitRequest = false;
        if (this._keyHandlerBound) document.removeEventListener('keyup', this._keyHandlerBound);
        this._keyHandlerBound = this.keyHandler.bind(this);
        document.addEventListener('keyup', this._keyHandlerBound);
    },
    close() {
        if (this._keyHandlerBound) {
            document.removeEventListener('keyup', this._keyHandlerBound);
            this._keyHandlerBound = null;
        }
        this.clearAllObjectConfirm = false;
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client.furniture.placement.close');
        }
    },
});

window.furniturePlacementMenu = furniturePlacementMenu;
