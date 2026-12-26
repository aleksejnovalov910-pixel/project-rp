function apartmentServerCall(event, ...args) {
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('__call_remote_event', event, ...args);
        return Promise.resolve('ok');
    }
    if (typeof serverAPI !== 'undefined' && typeof serverAPI.send === 'function') {
        serverAPI.send(event, args.length <= 1 ? args[0] : args);
        return Promise.resolve('ok');
    }
    return Promise.reject('Нет связи с клиентом');
}

const apartmentsMenu = new MenuManager('apartmentsMenu', {
    data: {
        name: '',
        type: '',
        index: 0,
        bank: 0,
        price: 0,
        rent: 0,
        lock: true,
        warehouseLock: true,
        subTypeList: [],
        changeTypePrice: 0,
        tab: 0,
        selectedSubType: -1,
    },
    methods: {
        async toggleDoor() {
            try {
                await apartmentServerCall('server_apartment_toggleDoor');
                this.lock = !this.lock;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async toggleWarehouse() {
            try {
                await apartmentServerCall('server_apartment_toggleWarehouse');
                this.warehouseLock = !this.warehouseLock;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        sellToGov() {
            apartmentServerCall('server_apartment_sellToGov');
            this.currentMenu.close();
        },
        startFurnitureMenu() {
            apartmentServerCall('server_apartment_startFurnitureMenu');
            this.currentMenu.close();
        },
        async buyType(typeIndex) {
            try {
                await apartmentServerCall('server_apartment_change', typeIndex);
                this.currentMenu.close();
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
    },
    load(a) {
        const data = Array.isArray(a) ? null : a;
        const src = Array.isArray(a) ? {
            name: a[0],
            type: a[1],
            index: a[2],
            bank: a[3],
            price: a[4],
            rent: a[5],
            lock: a[6],
            warehouseLock: a[7],
            subTypeList: a[8],
            changeTypePrice: a[9],
        } : (data || a || {});

        this.name = src.name || '';
        this.type = src.type || '';
        this.index = src.index != null ? src.index : 0;
        this.bank = src.bank != null ? src.bank : 0;
        this.price = src.price != null ? src.price : 0;
        this.rent = src.rent != null ? src.rent : 0;
        this.lock = src.lock != null ? src.lock : true;
        this.warehouseLock = src.warehouseLock != null ? src.warehouseLock : true;
        this.subTypeList = (src.subTypeList || []).map((item, id) => {
            if (item && typeof item === 'object') {
                return {
                    id: item.id != null ? item.id : id,
                    image: item.image || '',
                    name: item.name || `Отделка #${id + 1}`,
                    price: item.price != null ? item.price : (25000 + id * 15000),
                    current: !!item.current,
                };
            }
            return {
                id,
                image: item || '',
                name: `Отделка #${id + 1}`,
                price: 25000 + id * 15000,
                current: id === (src.currentSubType || 0),
            };
        });
        this.changeTypePrice = src.changeTypePrice != null ? src.changeTypePrice : 0;
        this.selectedSubType = -1;
        this.tab = 0;
    },
    close() {
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'apartmentsMenu');
        }
    },
    mounted() {},
});

window.apartmentsMenu = apartmentsMenu;
